// Effects. Each one is a pass over the whole picture, run in the order shown in the Effects tab.
//   in:  uTex the picture so far, v position 0..1, uP[] this effect's controls in the order listed
//        uT seconds (already scaled by a control called speed, if there is one), uF film frame number, uRes size in pixels, uK pixel scale (1 at 810 lines)
//   out: vec4 o, linear light
// history:1 gives the pass its own previous output as uB. age:1 on a control ties it to the Age dial.
// To add an effect: add an entry here. The interface picks it up.

const S = (k,label,min,max,def,x) => ({k,label,min,max,def,...x});
const DEG = {fmt:v=>Math.round(v)+'°',wrap:1};
const STOCKS = ['Neutral','Faded Eastman','Kodachrome','Ektachrome','Two-strip','Silver','Cyanotype','Nitrate','False colour','Tungsten slide','Cross-processed','Expired roll','Pushed three stops'];

// Colours of light at night, in linear light: the dark sky first, then four lamps.
const PALETTES = [
  ['Las Vegas',      [.010,.004,.010],[1,.07,.05],[1,.44,.06],[1,.10,.42],[.08,.72,.74]],
  ['Tokyo rain',     [.004,.005,.020],[1,.05,.40],[.04,.55,1],[.42,.08,1],[.30,1,.55]],
  ['Tungsten',       [.012,.005,.002],[1,.30,.05],[1,.55,.18],[1,.80,.48],[.85,.08,.03]],
  ['Sodium lamps',   [.010,.006,.002],[1,.36,.02],[1,.52,.05],[.95,.72,.22],[.10,.24,.80]],
  ['Mercury vapour', [.002,.010,.011],[.12,.80,.58],[.50,1,.78],[.06,.42,.62],[1,.50,.16]],
  ['Tail lights',    [.008,.002,.006],[1,.03,.02],[1,.86,.66],[.75,.01,.08],[1,.30,.05]],
  ['Ultraviolet',    [.006,.002,.022],[.36,.06,1],[.90,.08,.90],[.07,.16,1],[.55,.62,1]],
  ['Expired slide',  [.018,.004,.016],[.95,.16,.48],[.80,.78,.20],[.98,.46,.38],[.22,.62,.62]],
  ['Acid cross',     [.002,.010,.020],[.72,1,.06],[.02,.62,.60],[1,.46,.04],[.06,.14,.72]],
  ['Deep space',     [.002,.004,.014],[.32,.62,1],[.92,.95,1],[.12,.14,.75],[1,.28,.10]],
  ['Motel pastel',   [.012,.007,.013],[1,.42,.36],[.36,.90,.70],[1,.38,.66],[.42,.60,1]],
  ['Infrared',       [.014,.001,.008],[1,.05,.14],[1,.28,.16],[1,.66,.14],[.46,.03,.52]],
].map(([name,...c])=>({name,flat:new Float32Array(c.flat()),css:c.slice(1).map(q=>`rgb(${q.map(x=>Math.round(255*(1-Math.exp(-x*1.6))**(1/2.2))).join()})`)}));
const palSpec = def => S('pal','Palette',0,PALETTES.length-1,def,{opts:PALETTES.map(q=>q.name),swatch:PALETTES.map(q=>q.css)});

const FX_COMMON = `
uniform sampler2D uTex,uB,uC;uniform vec2 uRes;uniform float uT,uF,uK;uniform float uP[6];uniform vec3 uPal[5];
vec2 mir(vec2 u){return 1.-abs(mod(u,2.)-1.);}
vec3 tx(vec2 u){return texture(uTex,mir(u)).rgb;}
float lum(vec3 c){return dot(c,vec3(.30,.59,.11));}
vec3 toFilm(vec3 c){return 1.-exp(-max(c,0.));}
vec3 toLight(vec3 x){return -log(1.-clamp(x,0.,.985));}
vec3 hueT(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return max(vec3(0),c*q+cross(k,c)*s+k*dot(k,c)*(1.-q));}
`;

const pal0=()=>palSpec(1);
const EFFECTS = {
mirror:{name:'Mirror',params:[
  S('mode','Shape',0,8,4,{opts:MIRRORS,from:1}),S('seg','Facets',2,16,6,{step:1}),S('ang','Turn',-180,180,0,DEG),S('off','Offset',-1,1,0)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;p=fold(p,int(uP[0]+.5),uP[1],radians(uP[2]),uP[3]);o=vec4(tx(p/as*.5+.5),1);}`},
warp:{name:'Liquid glass',params:[
  S('amt','Bend',0,1,.3),S('size','Ripple size',.2,4,1.2,{log:1}),S('speed','Flow',0,2,.5)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=v*as*3./uP[1];float t=uT*.2;
 vec2 d=vec2(fbm(p+t),fbm(p+9.-t))-.5;d+=.35*(vec2(fbm(p*2.5+d*3.-t),fbm(p*2.5+4.+d*3.))-.5);
 o=vec4(tx(v+d*uP[0]*.55/as),1);}`},
echo:{name:'Echo',history:1,params:[
  S('trail','Trail',0,1,.6),S('zoom','Drift in or out',-1,1,.15),S('twist','Twist',-1,1,0),S('hue','Colour drift',0,1,0)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*as;p=rot(uP[2]*.03)*p*(1.-uP[1]*.03);
 vec3 c=tx(v),b=texture(uB,p/as+.5).rgb;b=hueT(b,uP[3]*.12);
 float k=1.-pow(1.-uP[0],2.)*.6-.012;k*=step(.001,uP[0]);
 b=max(b*k-.0006,0.);o=vec4(max(c,b)+.3*min(c,b),1);   // the brighter of the two, so a still picture never builds up to white
 o.rgb=min(o.rgb,vec3(30.));}`},
swoosh:{name:'Camera swoosh',params:[
  S('len','Length',0,1,.45),S('ang','Direction',-180,180,-12,DEG),S('bend','Curve',-1,1,.35),S('hand','Shaky hand',0,1,.3),S('keep','Keep the picture',0,1,.25),S('burn','Burn the lights',0,1,.6)],glsl:`
vec2 way(float s){float a=radians(uP[1]);vec2 q=vec2(s-.5,uP[2]*(.55*sin(s*3.14159)-.35));     // where the camera points while the shutter is open
 q+=uP[3]*vec2(.07*sin(s*11.+uT*.23),.13*sin(s*8.3-uT*.31)+.045*sin(s*21.+uT*.4));return rot(a)*q*uP[0]*uP[0]*1.5;}
void main(){vec2 as=vec2(uRes.x/uRes.y,1.);vec3 k=tx(v);if(uP[0]<.01){o=vec4(k,1);return;}
 float j=h2(gl_FragCoord.xy+mod(uF,64.)*7.),sum=0.;vec3 c=vec3(0),m=vec3(0);vec2 z=way(.5);
 for(int i=0;i<36;i++){float s=(float(i)+j)/36.;vec3 x=tx(v+(way(s)-z)/as);
  float hold=1.+1.6*exp(-s*14.)+.9*exp(-(1.-s)*18.);x*=1.+uP[5]*1.5*smoothstep(.25,1.6,lum(x));   // it lingers where the move starts and stops
  c+=x*hold;sum+=hold;m=max(m,x*(.55+.45*hold));}
 c=c/sum;c=mix(c,c+m*.22,uP[5]);o=vec4(mix(c,max(c,k),uP[4]),1);}`},
disp:{name:'Dispersion',params:[
  S('amt','Spread',0,1,.25),S('ang','Direction',-180,180,0,DEG),S('rad','From centre',0,1,.5)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.;float a=radians(uP[1]);
 vec2 d=mix(vec2(cos(a),sin(a))/as,p*.9,uP[2])*uP[0]*uP[0]*.34;vec3 c=vec3(0),s=vec3(0);
 float j=h2(gl_FragCoord.xy+mod(uF,64.)*7.)-.5;
 for(int i=0;i<18;i++){float x=(float(i)+.5+j*.8)/18.;vec3 w=spec(x)+.002;c+=tx(v+d*(x-.5))*w;s+=w;}
 o=vec4(c/s,1);}`},
focus:{name:'Defocus',mips:1,params:[
  S('amt','Softness',0,1,.2),S('edge','Edges only',0,1,.3),S('breath','Breathing',0,1,.2)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;
 float e=mix(1.,smoothstep(.15,1.5,length(p)),uP[1]),r=uP[0]*uP[0]*.075*e*(1.+uP[2]*(n1(uT*.6)-.5)*1.6);
 if(r<.0004){o=vec4(tx(v),1);return;}
 float l=max(0.,log2(r*uRes.y/3.2));vec3 c=vec3(0);float s=0.;
 for(int i=0;i<32;i++){float k=sqrt((float(i)+.5)/32.),a=float(i)*2.39996;
  vec3 q=textureLod(uTex,mir(v+vec2(cos(a),sin(a))*k*r/as),l).rgb;float w=.75+.5*k;c+=q*w;s+=w;}
 o=vec4(c/s,1);}`},
hal:{name:'Halation',params:[
  S('glow','Glow',0,2.5,1),S('rad','Reach',0,1,.5),S('warm','Warmth',0,1,.7),S('knee','Highlights only',0,1,.4)],glsl:`
void main(){vec3 c=tx(v),a=texture(uB,v).rgb,b=texture(uC,v).rgb;
 vec3 w=mix(vec3(1.),vec3(1.25,.34,.11),uP[2]);
 o=vec4(c+uP[0]*(a*mix(vec3(1),vec3(1.1,.62,.42),uP[2])*.42+(b*.35+lum(b)*.65)*w*.62),1);}`},
flare:{name:'Lens flare',mips:1,params:[
  S('str','Streaks',0,1,.5),S('ang','Streak turn',-180,180,0,DEG),S('ghost','Ghosts',0,1,.4),S('cut','Highlights only',0,1,.45),pal0(),S('tint','Tint',0,1,.5)],glsl:`
vec3 hi(vec2 u,float soft){vec3 c=textureLod(uTex,u,max(0.,soft+log2(uRes.y/810.))).rgb;vec2 e=smoothstep(vec2(0),vec2(.04),u)*smoothstep(vec2(1),vec2(.96),u);float l=lum(c),k=mix(.05,1.1,uP[3]);return min(c,vec3(6.))*smoothstep(k,k*2.2,l)*e.x*e.y;}
void main(){vec2 as=vec2(uRes.x/uRes.y,1.);float a=radians(uP[1]),j=h2(gl_FragCoord.xy+mod(uF,64.)*5.)-.5;vec2 d=vec2(cos(a),sin(a))/as;vec3 s=vec3(0),g=vec3(0);
 for(int i=0;i<22;i++){float x=(float(i)+.5+j)/22.;x=x*x*.85;float w=exp(-x*5.)*(x+.05);float l=1.+5.*sqrt(x);s+=(hi(v+d*x,l)+hi(v-d*x,l))*w;}
 s*=mix(vec3(1.),uPal[4]*1.6+.15,uP[5])*1.1;
 vec2 c=v-.5;for(int i=0;i<5;i++){float k=float(i),z=i==0?-1.5:i==1?-.75:i==2?-2.6:i==3?.55:-.42;vec2 u=c/z+.5;                  // the lens reflecting the picture back through itself
  vec3 q=vec3(hi(u+c*.010,3.).r,hi(u,3.).g,hi(u-c*.012,3.).b);for(int n=0;n<6;n++){float b=float(n)*1.0472+.4+k;q+=hi(u+vec2(cos(b),sin(b))*(.012+.006*k)/as,3.)*.67;}
  g+=q*.2*mix(vec3(1.),uPal[1+i%4]*1.7,uP[5])*(i==3?.5:1.);}
 s*=uP[0]*.75;g*=uP[2]*.45;s/=1.+.9*lum(s);g/=1.+1.2*lum(g);o=vec4(tx(v)+s+g,1);}`},        // held back, so a bright picture does not turn white
rev:{name:'Solarise',params:[
  S('amt','Amount',0,1,.5),S('pt','Turning point',0,1,.5),S('split','Split by colour',0,1,.3)],glsl:`
void main(){vec3 c=tx(v),x=toFilm(c);vec3 m=clamp(mix(.25,.85,uP[1])+vec3(-.18,.0,.18)*uP[2],.08,.95);
 vec3 y=mix(x/m,(1.-x)/(1.-m),smoothstep(m-.03,m+.03,x));o=vec4(mix(c,toLight(y*y*.92),uP[0]),1);}`},
leak:{name:'Light leaks',params:[
  S('amt','Amount',0,1,.4,{age:1}),S('speed','Drift',0,2,.5),S('hue','Colour',-180,180,0,DEG)],glsl:`
void main(){float t=uT*.12;vec3 c=tx(v);
 float a=pow(n2(vec2(v.y*1.3+t,t*.9)),2.)*exp(-v.x*mix(3.,9.,n1(t*.8+3.)));
 float b=pow(n2(vec2(v.y*1.1-t,t*.7+40.)),2.)*exp(-(1.-v.x)*mix(3.,9.,n1(t*.6+8.)));
 float d=pow(n2(vec2(v.x*1.5+t*.6,t+80.)),3.)*exp(-(1.-v.y)*5.);
 vec3 l=vec3(1.5,.32,.05)*a*1.8+vec3(1.4,.16,.12)*b*1.8+vec3(1.4,.62,.18)*d*1.5;l+=l.r*l.r*vec3(.5,.35,.12);
 o=vec4(c+hueT(l,radians(uP[2]))*uP[0]*1.7,1);}`},
tv:{name:'Television',params:[
  S('lines','Scan lines',0,1,.5),S('curve','Tube curve',0,1,.25),S('bleed','Colour bleed',0,1,.35),S('track','Tracking',0,1,.15)],glsl:`
void main(){vec2 p=(v-.5)*2.;p*=1.+uP[1]*.16*dot(p,p)*.5;vec2 u=p*.5+.5;
 float y=fract(uT*.05),b=exp(-sq((u.y-y)*9.));u.x+=uP[3]*(b*.03*(n2(vec2(u.y*140.,uF))-.5)+.0015*(n1(u.y*300.+uF*3.)-.5));
 vec3 c=tx(u);float L=lum(c);vec3 s=vec3(0);float w=0.;
 for(int i=0;i<9;i++){float k=exp(-float(i)*.35);s+=tx(u-vec2(float(i)*uP[2]*.0042,0.))*k;w+=k;}s/=w;
 c=mix(c,max(vec3(0),s-lum(s)+L),step(.001,uP[2]));
 float pe=max(3.,4.*uK),ln=.5+.5*cos(6.2831*gl_FragCoord.y/pe);
 c*=1.-uP[0]*.75*ln*(1.-.45*smoothstep(.3,3.,L));c*=1.+uP[0]*.35;c+=uP[3]*b*.05*h2(gl_FragCoord.xy+uF);
 c*=smoothstep(1.02,.985,abs(p.x))*smoothstep(1.02,.985,abs(p.y));o=vec4(c,1);}`},
gel:{name:'Palette',params:[
  pal0(),S('amt','Strength',0,1,.85),S('own','Follow its colours',0,1,.7),S('sky','Tint the dark',0,1,.4)],glsl:`
void main(){vec3 c=tx(v);float L=lum(c),x=lum(toFilm(c));vec3 n=c/(L+.001);                 // darkest to brightest: sky, then the four lamps by weight
 float h=atan(1.732*(n.g-n.b),2.*n.r-n.g-n.b)/6.2832+.5,g=clamp(x*1.15,0.,1.)*3.;int i=int(min(g,2.99));
 vec3 a=mix(uPal[1+i],uPal[min(2+i,4)],smoothstep(0.,1.,g-float(i)));float q=h*4.;int k=int(q)%4;vec3 b=mix(uPal[1+k],uPal[1+(k+1)%4],smoothstep(.3,.7,fract(q)));
 float e=uP[2]*smoothstep(.02,.35,max(n.r,max(n.g,n.b))-min(n.r,min(n.g,n.b)));a=mix(a,b,smoothstep(.25,.75,e+.25*(x-.5)));a=max(mix(vec3(lum(a)),a,1.35),0.);a=a/(lum(a)+.10)*.72;
 vec3 y=a*L*1.15+vec3(.55)*max(0.,L-1.1)+uPal[0]*uP[3]*2.5*exp(-L*4.);o=vec4(mix(c,y,uP[1]),1);}`},
stock:{name:'Film stock',params:[
  S('type','Stock',0,STOCKS.length-1,1,{opts:STOCKS}),S('amt','Strength',0,1,.8),S('con','Contrast',.5,2,1.1),S('sat','Colour',0,2,1),S('fade','Fade',0,1,.25,{age:1})],glsl:`
void main(){vec3 x=toFilm(tx(v));float L=lum(x);x=max(vec3(0),mix(vec3(L),x,uP[3]));L=lum(x);
 vec3 y=x;int m=int(uP[0]+.5);
 if(m==1){y=vec3(pow(x.r*.90+x.g*.12,.88),pow(x.g*.80+x.r*.06,1.08),x.b*.74+x.r*.10+.012);}
 else if(m==2){y=mix(vec3(L),x,1.28);y=max(y,0.);y=y*y*(3.-2.*y)*.45+y*.6;y*=vec3(1.08,.96,.88);}
 else if(m==3){y=x*vec3(.84,.98,1.14)+vec3(-.002,.008,.026);}
 else if(m==4){float r=x.r*.88+x.g*.14,g=x.g*.55+x.b*.45;y=vec3(r*1.05,g*.82+r*.10,g*.80+r*.05);}
 else if(m==5){y=vec3(1.,.985,.95)*pow(L,1.08)*1.06;}
 else if(m==6){y=mix(vec3(.004,.030,.095),vec3(.05,.27,.52),smoothstep(0.,.5,L));y=mix(y,vec3(.86,.94,.95),smoothstep(.35,1.,L));}
 else if(m==7){y=vec3(pow(L,.86)*1.05,pow(L,1.15)*.80,pow(L,1.7)*.50);}
 else if(m==8){y=vec3(x.g*.75+x.b*.35,x.r*.42+x.b*.10,x.r*.25+x.g*.30+x.b*.55);}
 else if(m==9){y=vec3(x.r*.80+x.g*.05,x.g*.92,x.b*1.20+.02)*mix(vec3(.72,.84,1.12),vec3(1.12,1.,.82),smoothstep(.05,.75,L));}   // blue shadows, warm lamps
 else if(m==10){vec3 s=x*x*(3.-2.*x);y=vec3(s.r*1.08,mix(x.g,s.g,.6)*1.02+.012,x.b*.62+.085);y=mix(vec3(lum(y)),y,1.3);}
 else if(m==11){y=vec3(pow(x.r,.82)*.96+.030,pow(x.g,1.16)*.84+.006,pow(x.b,.92)*.74+.050);y=mix(vec3(lum(y)),y,.86);}
 else if(m==12){vec3 s=smoothstep(.03,.80,x);y=mix(s,vec3(lum(s)),.22)*vec3(1.05,1.,.88)+vec3(.020,.026,.014);}
 y=mix(x,y,uP[1]);y=max(y,0.);
 y=pow(y,vec3(uP[2]))*mix(1.,1.12,step(1.,uP[2]));
 vec3 f=m==5||m==6||m==7?y*.84+vec3(.034,.032,.030):y*.84+vec3(.050,.022,.034);
 o=vec4(toLight(mix(y,f,uP[4])),1);}`},
dust:{name:'Dust and scratches',params:[
  S('dust','Dust',0,1,.3,{age:1}),S('scr','Scratches',0,1,.25,{age:1}),S('hair','Hairs',0,1,.2,{age:1})],glsl:`
float specks(vec2 p,float g,float s,float th){vec2 q=p*g,i=floor(q),f=q-i;float h=h2(i+s);if(h>th)return 0.;
 vec2 c=.3+.4*h22(i+s+5.);float r=.02+.085*pow(h2(i+s+9.),2.5);
 vec2 d=rot(h*900.)*(f-c);d.x*=mix(1.,.35,h2(i+s+2.));return smoothstep(r,r*.35,length(d)+(fbm(f*26.+s)-.5)*r*1.3);}
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=v*as;vec3 c=tx(v);float f=floor(uF*.5)*17.3;
 float d=uP[0];float bl=specks(p,9.,f,d*.030)+specks(p,22.,f+3.,d*.022),wh=specks(p,14.,f+40.,d*.030)+specks(p,34.,f+61.,d*.016);
 c=mix(c,c*.12,clamp(bl,0.,1.)*.85);c+=vec3(.62,.60,.54)*clamp(wh,0.,1.)*.55;
 for(int i=0;i<4;i++){float k=float(i),e=floor(uT*.21+k*.37),x=h2(vec2(e,k+3.))*as.x+(n1(uT*1.3+k*9.)-.5)*.02+(n1(p.y*1.4+uT*2.+k)-.5)*.004;
  float on=step(h2(vec2(e,k+20.)),uP[1]*.9)*smoothstep(.15,.5,n2(vec2(p.y*3.+uF*.7,e+k)));
  float w=1./uRes.y*mix(.6,1.3,h2(vec2(e,k+8.)))*max(1.,uK),l=exp(-sq((p.x-x)/w));
  c=h2(vec2(e,k+31.))<.4?c*(1.-l*on*.75):c+vec3(.55,.60,.50)*l*on*(.25+.35*h1(uF+k));}
 for(int i=0;i<3;i++){float k=float(i),e=floor(uT*.32+k*.33);if(h2(vec2(e,k+60.))>uP[2]*.8)continue;
  vec2 q=p-vec2(h2(vec2(e,k+61.))*as.x,h2(vec2(e,k+62.)));q=rot(h2(vec2(e,k+63.))*6.28)*q;
  float L=.05+.09*h2(vec2(e,k+64.));float y=.05*sin(q.x/L*2.6+k)+.02*sin(q.x/L*7.);
  float dd=abs(q.y-y*L*9.*.35);c*=1.-.8*smoothstep(2.1*uK/uRes.y,.7*uK/uRes.y,dd)*smoothstep(L,L*.9,abs(q.x));}
 o=vec4(c,1);}`},
grain:{name:'Grain',params:[
  S('amt','Amount',0,1,.4,{age:1}),S('size','Size',.5,4,1.4,{log:1}),S('col','Colour',0,1,.35)],glsl:`
vec3 gr(vec2 p,float s){return vec3(n2(p+s),n2(p+s+131.),n2(p+s+277.))-.5;}
void main(){vec3 c=tx(v);vec2 p=gl_FragCoord.xy/max(.75,uP[1]*uK);
 vec2 of=h22(vec2(mod(uF,977.),3.))*400.;
 vec3 g=gr(p*rot(.5)+of,1.)*1.25+gr(p*.47*rot(1.1)+of.yx,51.)*.75;
 g=mix(vec3(g.x+g.y*.4),g*1.25,uP[2]);
 float a=uP[0]*uP[0]*2.6;
 c=c*exp(g*a)+max(vec3(0),g+.35)*uP[0]*uP[0]*.045;o=vec4(c,1);}`},
proj:{name:'Projector',params:[
  S('weave','Gate weave',0,1,.3,{age:1}),S('flick','Flicker',0,1,.25,{age:1}),S('slip','Frame slip',0,1,0,{age:1})],glsl:`
void main(){float w=uP[0];vec2 d=vec2(n1(uT*1.1)-.5+.35*(h1(uF)-.5),n1(uT*1.7+50.)-.5+.5*(h1(uF+9.)-.5))*w*.016;
 float e=floor(uT*.4),q=fract(uT*.4);if(h1(e+7.)<uP[2]*.8)d.y+=exp(-q*16.)*.10*uP[2]*(h1(e)<.5?-1.:1.);
 vec3 c=tx(v+d);float f=1.+uP[1]*(.13*(h1(uF+3.)-.5)+.22*(n1(uT*.9)-.5));
 f*=1.+uP[1]*.10*(n2(vec2(v.x*2.,uT*3.))-.5);o=vec4(c*f,1);}`},
gate:{name:'Film gate',params:[
  S('frame','Square up',0,1,0),S('corner','Round corners',0,1,.35),S('soft','Soft edge',0,1,.35),S('vig','Vignette',0,1,.5)],glsl:`
void main(){float as=uRes.x/uRes.y;vec2 p=(v-.5)*2.*vec2(as,1.);vec3 c=tx(v);
 float in_=.02*min(1.,uP[0]*8.+uP[1]*3.);vec2 b=vec2(mix(as,min(as,1.36),uP[0]),1.)-in_*1.2;
 float r=uP[1]*.22+.001;vec2 a=abs(p)-b+r;float d=length(max(a,0.))+min(max(a.x,a.y),0.)-r;
 d+=(fbm(p*22.)-.5)*.012*uP[2];float s=.003+uP[2]*.03;
 float on=step(.001,uP[0]+uP[1]);float m=mix(1.,smoothstep(s*.5,-s,d),on);
 float vg=dot(p/vec2(b.x,1.),p/vec2(b.x,1.));c*=mix(1.,exp(-vg*1.05),uP[3]);
 c+=vec3(.10,.035,.012)*exp(-abs(d)*60.)*uP[2]*on*.5;o=vec4(c*m,1);}`},
};

// What the little picture of each effect shows: one plain subject, with the effect turned up enough to read.
const SAMPLE={mirror:{seg:8,ang:20,off:.1},warp:{amt:.7,size:1.4},echo:{trail:.72,zoom:.9,hue:.6},swoosh:{len:.62,ang:-14,bend:.5,hand:.35,keep:.1,burn:1},flare:{str:1,ghost:1,cut:.1,tint:.8},gel:{pal:8,amt:1,own:.5,sky:1},disp:{amt:.8,rad:.3},focus:{amt:.75,edge:0,breath:0},hal:{glow:2.4,rad:.8,warm:1,knee:.1},rev:{amt:1,pt:.45,split:.7},leak:{amt:1},tv:{lines:.9,curve:.7,bleed:.9,track:.6},stock:{type:4,amt:1,fade:.3},dust:{dust:1,scr:1,hair:1},grain:{amt:.95,size:2.6,col:.5},proj:{weave:.6,flick:1},gate:{frame:.9,corner:.7,soft:.6,vig:.8}};
const FX_SAMPLE=id=>({layers:[{scene:'neon',seed:4,p:{a:0,b:.45,c:.6}}],fx:[{id,on:true,p:SAMPLE[id]||{}}]});

const BLENDS = ['Screen','Add','Lighten','Multiply','Difference','Through highlights'];

// Internal passes used by the engine
const EXPOSE = `vec3 expose(vec3 a,vec3 b,int m){vec3 c;
 if(m==0)c=a+b-min(a,1.)*min(b,1.);else if(m==1)c=a+b;else if(m==2)c=max(a,b);
 else if(m==3)c=a*(.04+b*1.8);else if(m==4)c=abs(a-b);else c=a*.35+b*smoothstep(.05,.8,lum(a))*1.6;return c;}
`;
const PASSES = {
blend:EXPOSE+`void main(){o=vec4(expose(texture(uTex,v).rgb,texture(uB,v).rgb,int(uP[0]+.5)),1);}`,
// timeline tracks: uP[0] is 0 for Cover, or 1 + a blend; uP[1] is how much of the upper picture shows
mix:EXPOSE+`void main(){vec3 a=texture(uTex,v).rgb,b=texture(uB,v).rgb;int m=int(uP[0]+.5);o=vec4(mix(a,m==0?b:expose(a,b,m-1),uP[1]),1);}`,
bright:`void main(){vec2 e=1./vec2(textureSize(uTex,0));vec3 c=vec3(0);
 for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=tx(v+(vec2(x,y)*2.-1.)*e);c*=.25;
 float l=max(c.r,max(c.g,c.b));c*=smoothstep(uP[0]*.7-.05,uP[0]*1.5+.1,l);o=vec4(min(c,vec3(12.)),1);}`,
blur:`void main(){vec2 d=vec2(uP[0],uP[1])/uRes;vec3 c=tx(v)*.1964;float w=.1964;
 for(int i=1;i<9;i++){float k=.1964*exp(-float(i*i)/22.);c+=(tx(v+d*float(i))+tx(v-d*float(i)))*k;w+=2.*k;}o=vec4(c/w,1);}`,
copy:`void main(){o=vec4(texture(uTex,v).rgb,1);}`,
out:`void main(){vec3 c=1.-exp(-max(texture(uTex,v).rgb,0.)*uP[0]);
 if(uP[1]>.001){vec3 b=1.-exp(-max(texture(uB,v).rgb,0.)*uP[0]);c=mix(c,b,uP[1]);}
 c=c*c/(c+.045)*1.03;c=pow(c,vec3(1./2.2));c+=(h2(gl_FragCoord.xy+uF)-.5)/200.;o=vec4(c,1);}`,
};
