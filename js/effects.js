// Effects. Each one is a pass over the whole picture, run in the order shown in the Effects tab.
//   in:  uTex the picture so far, v position 0..1, uP[] this effect's controls in the order listed
//        uT seconds (already scaled by a control called speed, if there is one), uF film frame number, uRes size in pixels, uK pixel scale (1 at 810 lines)
//   out: vec4 o, linear light
// history:1 gives the pass its own previous output as uB. age:1 on a control ties it to the Age dial.
// To add an effect: add an entry here. The interface picks it up.

const S = (k,label,min,max,def,x) => ({k,label,min,max,def,...x});
const DEG = {fmt:v=>Math.round(v)+'°',wrap:1};
const STOCKS = ['Neutral','Faded Eastman','Kodachrome','Ektachrome','Two-strip','Silver','Cyanotype','Nitrate','False colour'];

const FX_COMMON = `
uniform sampler2D uTex,uB,uC;uniform vec2 uRes;uniform float uT,uF,uK;uniform float uP[6];
vec2 mir(vec2 u){return 1.-abs(mod(u,2.)-1.);}
vec3 tx(vec2 u){return texture(uTex,mir(u)).rgb;}
float lum(vec3 c){return dot(c,vec3(.30,.59,.11));}
vec3 toFilm(vec3 c){return 1.-exp(-max(c,0.));}
vec3 toLight(vec3 x){return -log(1.-clamp(x,0.,.985));}
vec3 hueT(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return max(vec3(0),c*q+cross(k,c)*s+k*dot(k,c)*(1.-q));}
`;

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
stock:{name:'Film stock',params:[
  S('type','Stock',0,8,1,{opts:STOCKS}),S('amt','Strength',0,1,.8),S('con','Contrast',.5,2,1.1),S('sat','Colour',0,2,1),S('fade','Fade',0,1,.25,{age:1})],glsl:`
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
const SAMPLE={mirror:{seg:8,ang:20,off:.1},warp:{amt:.7,size:1.4},echo:{trail:.72,zoom:.9,hue:.6},disp:{amt:.8,rad:.3},focus:{amt:.75,edge:0,breath:0},hal:{glow:2.4,rad:.8,warm:1,knee:.1},rev:{amt:1,pt:.45,split:.7},leak:{amt:1},tv:{lines:.9,curve:.7,bleed:.9,track:.6},stock:{type:4,amt:1,fade:.3},dust:{dust:1,scr:1,hair:1},grain:{amt:.95,size:2.6,col:.5},proj:{weave:.6,flick:1},gate:{frame:.9,corner:.7,soft:.6,vig:.8}};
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
