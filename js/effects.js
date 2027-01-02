// Effects. Each one is a pass over the whole picture, run in the order shown in the Effects tab.
//   in:  uTex the picture so far, v position 0..1, uP[] this effect's controls in the order listed
//        uT seconds (already scaled by a control called speed, if there is one), uF film frame number, uRes size in pixels, uK pixel scale (1 at 810 lines)
//   out: vec4 o, linear light
// history:1 gives the pass its own previous output as uB; lead(p) is how many seconds an export has to run first, so that a part looks as it does in playback. age:1 on a control ties it to the Age dial.
// To add an effect: add an entry here. The interface picks it up.

const S = (k,label,min,max,def,x) => ({k,label,min,max,def,...x});
const DEG = {fmt:v=>Math.round(v)+'°',wrap:1};
const COUNT = v=>String(Math.round(v));
const FADES = p=>{ const k=p.trail>0?1-(1-p.trail)**2*.6-.012:0; return k?clamp(Math.log(.004)/Math.log(k)/24,1,20):0; };      // until a trail has gone, with the same k as in the shaders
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
multi:{name:'Step printing',params:[
  S('n','Copies',2,8,4,{step:1}),S('x','Across',-1,1,.35),S('y','Up',-1,1,0),S('turn','Turn',-60,60,0,{fmt:v=>Math.round(v)+'°'}),S('size','Grow or shrink',-1,1,-.2),S('hue','Colours',0,1,.4)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;vec3 c=vec3(0);float a=radians(uP[3])*.5;
 for(int i=0;i<8;i++){float k=float(i);if(k>uP[0]-.5)break;vec2 q=rot(a*k)*(p-vec2(uP[1],uP[2])*.42*k)/pow(1.+uP[4]*.45,k);
  vec2 u=q/as*.5+.5,e=smoothstep(vec2(0.),vec2(.16),u)*smoothstep(vec2(1.),vec2(.84),u);vec3 x=tx(u);if(i>0){x*=e.x*e.y*pow(.86,k);float L=lum(x);x=mix(x,(.5+.5*cos(6.2831*(k*.19+.02+vec3(0.,.33,.67))))*L*2.1,uP[5]);}      // each printing through its own coloured filter
  c=c+x-min(c,1.)*min(x,1.);}
 o=vec4(c,1);}`},
contact:{name:'Contact sheet',mips:1,params:[
  S('n','Across',2,9,4,{step:1}),S('vary','Each one different',0,1,.5),S('gap','Gap',0,1,.25),S('hue','Each its own colour',0,1,.35),S('near','Closer',0,1,.2),S('speed','How often they change',0,2,.4)],glsl:`
void main(){float n=uP[0];vec2 q=v*n,i=floor(q),f=q-i-.5,r0=h22(i+3.);float T=uT*.35+r0.x*5.+r0.y*3.,k=floor(T);vec2 r=h22(i+k*7.3+1.),r2=h22(i+k*3.1+40.);     // every frame is its own crop of the picture
 float z=mix(1.,.40,clamp(uP[4]+uP[1]*(r.x-.35)*.9,0.,1.));vec2 c=(r2-.5)*(1.-z)*uP[1]*1.0;vec2 g=f/(1.-uP[2]*.22);g.x*=uP[1]>.01&&r.y>.72?-1.:1.;vec2 u=.5+c+g*z;
 vec3 a=textureLod(uTex,mir(u),max(0.,log2(n*z/(1.-uP[2]*.22)))).rgb;a=hueT(a,(r0.y-.5)*6.2831*uP[3]);a*=1.+uP[1]*.7*(r2.x-.5);float ne=smoothstep(.985,1.,fract(T));a*=1.-.8*ne*uP[1];
 vec2 as=vec2(uRes.x/uRes.y,1.),d=(abs(f)-.5+uP[2]*.11)*as/n*2.;float w=1.5*uK/810.*2.,R=uP[2]*.03,m=length(max(d+R,0.))-R;o=vec4(a*smoothstep(w,-w*.3,m),1);}`},
slices:{name:'Sliding strips',params:[
  S('n','Strips',2,60,9,{log:1,fmt:COUNT}),S('amt','How far',0,1,.35),S('step','Out of step',0,1,.35),S('ang','Turn',-90,90,0,{fmt:v=>Math.round(v)+'\u00b0'}),S('gap','Gaps',0,1,.15),S('speed','Speed',0,2,.5)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;mat2 R=rot(radians(uP[3]));vec2 q=R*p;float g=uP[0]*.5,y=q.y*g+.5*step(.5,fract(floor(uP[0]+.5)*.5)),k=floor(y),f=y-k-.5;     // they part, and all come home together
 float s=sin(uT*.7+k*uP[2]*1.9),e=sin(uT*.23);q.x+=uP[1]*1.5*s*abs(s)*mix(1.,.5+.5*e,.7);vec3 c=tx((q*R)/as*.5+.5);float w=fwidth(y)*1.2,m=smoothstep(w,-w,abs(f)-.5+uP[4]*.30+w);o=vec4(c*mix(1.,m,step(.004,uP[4])),1);}`},
dials:{name:'Turning rings',params:[
  S('n','Rings',2,24,7,{log:1,fmt:COUNT}),S('amt','How far',0,1,.35),S('step','Out of step',0,1,.5),S('gap','Gaps',0,1,.15),S('in','Hold the middle',0,1,.1),S('speed','Speed',0,2,.5)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float r=length(p),y=r*uP[0]/2.04,k=floor(y),f=y-k-.5;     // the picture cut into rings like the tumblers of a safe
 float a=uP[1]*3.14159*sin(uT*.35+k*uP[2]*2.1)*(mod(k,2.)<.5?1.:-1.)*smoothstep(uP[4]*1.2-.01,uP[4]*1.2+.02,(k+.5)/uP[0]*2.04);vec3 c=tx((rot(a)*p)/as*.5+.5);
 float w=fwidth(y)*1.2,m=smoothstep(w,-w,abs(f)-.5+uP[3]*.28+w);o=vec4(c*mix(1.,m,step(.004,uP[3])),1);}`},
tilt:{name:'Tilted sheet',mips:1,params:[
  S('amt','Tip back',0,1,.6),S('turn','Turn',-180,180,0,DEG),S('size','Size',.3,4,1.2,{log:1}),S('curl','Curl',-1,1,0),S('fade','Fades away',0,1,.45),S('speed','Glide',0,2,.3)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float a=uP[0]*1.50,ca=cos(a),sa=sin(a),D=1.9;     // the picture as an endless sheet, seen from just above it. Past the horizon it comes back overhead
 vec3 d=normalize(vec3(p,D));d.y+=uP[3]*.16*p.x*p.x*sa;float dn=d.z*ca-d.y*sa,sd=dn<0.?-1.:1.;dn=max(abs(dn),.004);float T=D*ca/dn;if(uP[0]<.004){o=vec4(tx(v),1);return;}
 float h=mix(1.,.42,sa)/max(ca,.05);T*=h;vec3 P=d*T;vec2 u=vec2(P.x,P.y*ca+(P.z-D*h)*sa)/uP[2];u.y*=sd;u.y+=uT*.16*sa;u=rot(radians(uP[1]))*u;float far=max(T/D-1.,0.);
 vec2 dx=dFdx(u),dy=dFdy(u);float l=clamp(log2(max(1.,sqrt(max(dot(dx,dx),dot(dy,dy))*.5+.5*min(dot(dx,dx),dot(dy,dy)))*uRes.y*.5)),0.,6.);
 vec3 c=textureLod(uTex,mir(u/as*.5+.5),l).rgb;c*=exp(-far*uP[4]*.75)*smoothstep(0.,.02+.10*uP[4],dn/max(sa,.05));o=vec4(c*(sd<0.?mix(1.,.6,uP[4]):1.),1);}`},
warp:{name:'Liquid glass',params:[
  S('amt','Bend',0,1,.3),S('size','Ripple size',.2,4,1.2,{log:1}),S('speed','Flow',0,2,.5)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=v*as*3./uP[1];float t=uT*.2;
 vec2 d=vec2(fbm(p+t),fbm(p+9.-t))-.5;d+=.35*(vec2(fbm(p*2.5+d*3.-t),fbm(p*2.5+4.+d*3.))-.5);
 o=vec4(tx(v+d*uP[0]*.55/as),1);}`},
polar:{name:'Little planet',params:[
  S('amt','Wrap',0,1,1),S('size','Size',.2,3,1,{log:1}),S('n','Times round',1,6,2,{step:1}),S('turn','Turn',-180,180,0,DEG),S('out','Tunnel',0,1,0),S('speed','Spin',0,2,.2)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float r=length(p)/uP[1],a=atan(p.x,p.y)/6.28318+uP[3]/360.+uT*.03;     // the bottom edge becomes the middle, or with Tunnel the far end
 float y=mix(r*.72,1.-.32*log(1.+3./max(r,.02)),uP[4]);vec2 q=vec2(a*uP[2]*2.,y);float d=abs(fract(a*uP[2]+.5)-.5);vec2 u=mix(v,q,uP[0]);
 vec3 c=tx(u);c*=mix(1.,mix(smoothstep(2.2,1.2,r),smoothstep(.05,.45,r),uP[4]),uP[0]);o=vec4(c,1);}`},
reed:{name:'Reeded glass',params:[
  S('n','Ribs',3,90,20,{log:1,fmt:COUNT}),S('amt','Bend',0,1,.5),S('ang','Turn',-90,90,0,{fmt:v=>Math.round(v)+'\u00b0'}),S('soft','Frosting',0,1,.2),S('shade','Ridges',0,1,.35)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;mat2 R=rot(radians(uP[2]));vec2 q=R*p;float k=uP[0]*.5,x=fract(q.x*k)-.5;     // each rib is a thin upright lens
 float n=x*2.,b=(n*.6+n*n*n*.9)*uP[1]*(.10+.9/k);vec3 c=vec3(0);float j=h2(gl_FragCoord.xy);
 for(int i=0;i<6;i++){float f=(float(i)+j)/6.-.5;vec2 e=q+vec2(-b+f*uP[3]*.16,f*uP[3]*.05*sin(j*40.));c+=tx((e*R)/as*.5+.5);}c/=6.;
 float w=fwidth(q.x*k)*1.5,ed=smoothstep(.5-w-.09,.5,abs(x));c*=1.-uP[4]*(.75*ed+.30*(x+.5));c+=uP[4]*(.10+lum(c))*.5*smoothstep(.10,.0,abs(x+.27));o=vec4(c,1);}`},
ball:{name:'Glass ball',params:[
  S('size','Size',.1,1.4,.62),S('amt','Bulge',-1,1,.6),S('x','Across',-1,1,0),S('y','Up',-1,1,0),S('out','Outside',0,1,.35),S('rim','Bright rim',0,1,.45)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as,c0=vec2(uP[2]*as.x,uP[3]),d=p-c0;float R=uP[0],r=length(d)/R,w=2.5/uRes.y/R;vec3 bg=tx(v)*uP[4];
 float z=sqrt(max(0.,1.-r*r)),k=uP[1]>0.?mix(1.,mix(1.,.30,z),uP[1]):mix(1.,1.+1.5*z,-uP[1]);vec2 u=(c0+d*k)/as*.5+.5,s=d*k*.012*r*r/as;     // looking through the thick of the glass
 vec3 c=vec3(tx(u+s).r,tx(u).g,tx(u-s).b);c*=mix(1.,.30+.70*smoothstep(1.02,.62,r),.8);
 vec2 l=normalize(vec2(-.5,.75));float e=smoothstep(.80,.985,r)*smoothstep(1.,.985,r);c+=uP[5]*(e*(.18+1.3*pow(max(dot(d/R/max(r,.01),l),0.),3.))+.5*e*pow(max(dot(d/R/max(r,.01),-l),0.),5.))*vec3(1.,.93,.86);
 c+=uP[5]*.9*smoothstep(.17,.02,length((d/R-l*.60)*rot(.59)*vec2(.6,1.5)));bg*=1.-.55*smoothstep(1.35,1.,length((p-c0+vec2(0.,.05*R))/R));o=vec4(mix(c,bg,smoothstep(1.-w,1.+w,r)),1);}`},
rings:{name:'Water rings',params:[
  S('amt','Strength',0,1,.4),S('size','Spacing',.1,2,.45,{log:1}),S('x','Across',-1,1,0),S('y','Up',-1,1,0),S('fade','Dies away',0,1,.4),S('speed','Speed',0,3,1)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as,d=p-vec2(uP[2]*as.x,uP[3]);float r=length(d),k=11./uP[1];d/=max(r,.001);
 float f=exp(-r*uP[4]*2.6)*smoothstep(0.,.10,r),ph=r*k-uT*4.+.5*n1(r*3.),s=cos(ph)+.35*cos(ph*2.+.7);     // they run outwards from one point
 vec2 b=d*s*f*uP[0]*.085*min(1.,uP[1]*2.);vec3 c=tx(v-b/as);float g=dot(d,normalize(vec2(-.4,.8)))*s*f;c*=1.+g*uP[0]*1.1;c+=uP[0]*.35*pow(max(g,0.),4.)*(lum(c)+.12);o=vec4(c,1);}`},
cells:{name:'Stained glass',params:[
  S('size','Size of the panes',.15,3,.8,{log:1}),S('amt','One colour a pane',0,1,.85),S('lead','Lead',0,1,.4),S('vary','Uneven glass',0,1,.4),S('glow','Glow',0,1,.35),S('speed','Drift',0,2,.25)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float g=5./uP[0];vec2 q=p*g,b=floor(q),C=q,N=q;float m=9.;
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=b+vec2(x,y),r=h22(i+7.),c=i+.5+.40*sin(uT*.5+6.2831*r);float d=length(c-q);if(d<m){m=d;C=c;N=i;}}
 float e=9.;for(int y=-2;y<3;y++)for(int x=-2;x<3;x++){vec2 i=N+vec2(x,y);if(i==N)continue;vec2 c=i+.5+.40*sin(uT*.5+6.2831*h22(i+7.));e=min(e,dot(.5*(C+c)-q,normalize(c-C)));}     // how far to the nearest strip of lead
 vec2 u=C/g/as*.5+.5,h=vec2(.35)/g/as*.5;vec3 f=(tx(u)*2.+tx(u+h)+tx(u-h)+tx(u+h*vec2(1,-1))+tx(u-h*vec2(1,-1)))/6.,c=mix(tx(v+(h22(N)-.5)*.02*uP[3]),f,uP[1]);
 c*=1.+uP[3]*(.9*(h2(N+3.)-.5)+.5*(fbm(q*2.3+h2(N)*30.)-.5));c*=1.+uP[4]*1.4*smoothstep(.0,.5,e);float W=uP[2]*.13,w=fwidth(q.x)*1.2;float L=smoothstep(W+w,W-w,e)*step(.003,uP[2]);
 c=mix(c,vec3(.010,.009,.010)+.07*max(0.,1.-e/max(W,.001))*lum(f),L);o=vec4(c,1);}`},
slit:{name:'Stargate',params:[
  S('amt','Stretch',0,1,.7),S('ang','Turn',-180,180,0,DEG),S('pos','Slit',0,1,.5),S('gap','Dark between',0,1,.25),S('speed','Flow',0,2,.5),S('keep','Keep the picture',0,1,0)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=rot(radians(uP[1]))*(v-.5)*2.*as;float y=abs(p.y)+.045,z=1./y,sd=p.y>0.?1.:-1.;     // one line of the picture, drawn out into two endless walls
 float a=uP[0],far=log(z);vec2 b=vec2(.5+p.x*mix(.5/as.x,z*.17,a),uP[2]+sd*mix(p.y*.5*sd,.10*far,a)+uT*.045*a);float j=h2(gl_FragCoord.xy+mod(uF,64.)*7.)-.5;vec3 c=vec3(0);float w=0.;
 for(int i=0;i<14;i++){float s=(float(i)+.5+j)/14.-.5,k=1.-abs(s);c+=tx(b+vec2(s*.012*a*z*.3,s*a*.10))*k;w+=k;}
 c*=(1./w)*mix(1.,smoothstep(0.,.02+uP[3]*.75,abs(p.y))*(1.+.9*exp(-abs(p.y)*3.)),a);o=vec4(max(c,tx(v)*uP[5]),1);}`},
oil:{name:'Oil film',params:[
  S('amt','Colour',0,1,.75),S('bands','Bands',0,1,.4),S('swirl','Swirl',0,1,.5),S('vein','Veins',0,1,.4),S('sheen','Sheen on the dark',0,1,.2),S('speed','Flow',0,2,.4)],glsl:`
vec3 film_(float h){h=fract(h)*5.;vec3 a=vec3(1.,.42,.06),b=vec3(.95,.05,.30),c=vec3(.42,.06,.72),d=vec3(.05,.16,.72),e=vec3(.03,.58,.55);float f=smoothstep(.15,.85,fract(h));return h<1.?mix(a,b,f):h<2.?mix(b,c,f):h<3.?mix(c,d,f):h<4.?mix(d,e,f):mix(e,a,f);}     // amber, crimson, violet, blue, teal and round again as the film gets thicker
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float t=uT*.10;vec2 w=vec2(fbm(p*.9+t),fbm(p*.9+5.2-t))-.5;w=vec2(fbm(p*1.1+w*3.*uP[2]+t*.7),fbm(p*1.1+w*3.*uP[2]+8.3))-.5;
 vec3 a=tx(v+w*uP[2]*.10/as);float L=lum(toFilm(a)),h=.35+(w.x*1.7+w.y*.9+length(p)*.10)*(.35+uP[1]*1.5)+L*(.25+uP[1]*1.0)+t*.6;vec3 f=film_(h);
 float e=fract(h*1.5),vn=smoothstep(.10,.0,abs(e-.5)*2.),dk=smoothstep(.0,.16,abs(e-.62));vec3 c=mix(a,f*(L*2.0+lum(a)*.45),uP[0]);
 c*=mix(1.,.30+.70*dk,uP[3]);c+=uP[3]*vn*vec3(1.,.90,.80)*(.05+L*.45);c+=uP[4]*uP[4]*f*.55*(1.-L)*mix(1.,.3+.7*dk,uP[3]);o=vec4(c,1);}`},
relief:{name:'Raking light',params:[
  S('amt','Depth',0,1,.6),S('ang','Light from',-180,180,135,DEG),S('size','Coarseness',.5,8,2,{log:1}),S('gloss','Shine',0,1,.35),S('col','Keep the colours',0,1,.6)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),e=vec2(uP[2]*uK)/uRes;float h[9];int n=0;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++)h[n++]=lum(toFilm(tx(v+vec2(x,y)*e)))*.6+lum(toFilm(tx(v+vec2(x,y)*e*2.6)))*.4;     // bright is high, dark is low, and the lamp is almost level with the ground
 vec2 g=vec2(h[2]+2.*h[5]+h[8]-h[0]-2.*h[3]-h[6],h[6]+2.*h[7]+h[8]-h[0]-2.*h[1]-h[2]);float a=radians(uP[1]);vec3 N=normalize(vec3(-g*uP[0]*2.6,1.)),l=normalize(vec3(cos(a),sin(a),.55));
 float d=max(dot(N,l),0.),s=pow(max(dot(reflect(-l,N),vec3(0,0,1)),0.),18.);vec3 c=tx(v),b=mix(vec3(1.,.93,.86)*h[4]*h[4]*.9,c,uP[4]);o=vec4(b*mix(1.,d*2.05,min(1.,uP[0]*1.6))+uP[3]*s*vec3(1.,.94,.85)*.75*(.12+h[4]),1);}`},
paint:{name:'Oil paint',params:[
  S('size','Brush',.3,4,1.3,{log:1}),S('amt','Thickness',0,1,.4),S('sat','Pigment',0,1,.35),S('turn','Direction',-90,90,30,{fmt:v=>Math.round(v)+'\u00b0'}),S('speed','Repainting',0,2,.5)],glsl:`
void main(){vec2 px=1./uRes;float r=uP[0]*uK*2.1,T=floor(uT*6.);vec2 p=gl_FragCoord.xy/uK;float fl=radians(uP[3])+2.4*(fbm(p*.006+T*.013)-.5);mat2 R=rot(fl);vec3 best=vec3(0);float bv=1e9;
 for(int k=0;k<4;k++){vec2 s=vec2(k&1,k>>1)*2.-1.;vec3 m=vec3(0),q=vec3(0);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec3 c=min(tx(v+(vec2(x,y)*s*vec2(1.9,.7)*R)*r*px),vec3(8.));m+=c;c=toFilm(c);q+=c*c;}     // of four corners, the calmest one is what the brush picked up
  m/=16.;q/=16.;vec3 g=toFilm(m);float z=dot(abs(q-g*g),vec3(1.));if(z<bv){bv=z;best=m;}}
 float L=lum(best);best=max(mix(vec3(L),best,1.+uP[2]*.9),0.);vec2 b=p/(uP[0]*2.6)+T*3.1,d=vec2(1,0)*R,w=vec2(0,.55)*R;float a=0.,a2=0.;for(int i=-5;i<6;i++){vec2 q=b+d*float(i)*1.2;a+=n2(q);a2+=n2(q+w);}a/=11.;a2/=11.;best*=1.+uP[1]*(5.5*(a-a2)+1.1*(a-.5));o=vec4(max(best,0.),1);}`},
echo:{name:'Echo',history:1,lead:FADES,params:[
  S('trail','Trail',0,1,.6),S('zoom','Drift in or out',-1,1,.15),S('twist','Twist',-1,1,0),S('hue','Colour drift',0,1,0)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*as;p=rot(uP[2]*.03)*p*(1.-uP[1]*.03);
 vec3 c=tx(v),b=texture(uB,p/as+.5).rgb;b=hueT(b,uP[3]*.12);
 float k=1.-pow(1.-uP[0],2.)*.6-.012;k*=step(.001,uP[0]);
 b=max(b*k-.0006,0.);o=vec4(max(c,b)+.3*min(c,b),1);   // the brighter of the two, so a still picture never builds up to white
 o.rgb=min(o.rgb,vec3(30.));}`},
smoke:{name:'Smoke trails',history:1,lead:FADES,params:[
  S('trail','How long it hangs',0,1,.7),S('rise','Rises or sinks',-1,1,.35),S('swirl','Swirl',0,1,.5),S('size','Size of the swirls',.2,4,1.1,{log:1}),S('hue','Colour drift',0,1,.1),S('soft','Spreads',0,1,.35)],glsl:`
float psi(vec2 p){return n2(p+vec2(uT*.11,-uT*.07))+.5*n2(p*2.1-vec2(uT*.13,uT*.05)+9.);}
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=v*as,s=p*3./uP[3],e=vec2(.04,0);     // what was bright a moment ago is carried off by a slow wind that turns on itself
 vec2 w=vec2(psi(s+e.yx)-psi(s-e.yx),psi(s-e)-psi(s+e))*12.5;vec2 d=w*uP[2]*.0042+vec2(0.,uP[1]*.0050);vec2 u=v-d/as,h=(.35+uP[5]*2.2)*uK/uRes;
 vec3 b=(texture(uB,u+h).rgb+texture(uB,u-h).rgb+texture(uB,u+h*vec2(1,-1)).rgb+texture(uB,u-h*vec2(1,-1)).rgb)*.25;b=hueT(b,uP[4]*.10);float k=1.-pow(1.-uP[0],2.)*.6-.012;k*=step(.001,uP[0]);
 vec2 g=smoothstep(vec2(0.),vec2(.02),u)*smoothstep(vec2(1.),vec2(.98),u);b=max(b*k-.0005,0.)*g.x*g.y;vec3 c=tx(v);o=vec4(min(max(c,b),30.),1);}`},       // the brighter of the two, and never their sum: a still picture must not build up to white
scan:{name:'Slow scanner',history:1,lead:p=>p.speed>0?Math.min(60,1/(.17*p.speed)+.5):1,params:[
  S('n','Lines',1,8,1,{step:1}),S('ang','Direction',-180,180,0,DEG),S('soft','Soft edge',0,1,.15),S('glow','Lamp',0,1,.35),S('hue','New colour each time',0,1,0),S('speed','Speed',0,2,.6)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*as;float a=radians(uP[1]);vec2 d=vec2(sin(a),-cos(a));float y=dot(p,d)/(abs(d.x)*as.x+abs(d.y))+.5,x=uT*.17-y*uP[0],ph=fract(x),k=floor(x);     // ph: how long ago the lamp went past. Everything else is still the picture it saw then
 vec3 c=max(tx(v),vec3(2e-5)),b=texture(uB,v).rgb;c=hueT(c,uP[4]*k*1.1)+1e-5;float w=.035+uP[2]*.45,m=smoothstep(w,w*.25,ph);if(b.r+b.g+b.b<=0.)m=1.;vec3 q=mix(b,c,m);
 float l=min(ph,1.-ph)/uP[0]*2.;q+=uP[3]*(exp(-l*l*90000.)*.9+exp(-l*70.)*.10)*(vec3(1.,.90,.74)*.5+c*2.5);o=vec4(min(q,30.),1);}`},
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
drip:{name:'Running paint',params:[
  S('len','Length',0,1,.5),S('w','Width of the runs',0,1,.35),S('ang','Direction',-180,180,0,DEG),S('cut','Highlights only',0,1,.3),S('wave','Wander',0,1,.3)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*as;vec3 c=tx(v),m=vec3(0);if(uP[0]<.004){o=vec4(c,1);return;}
 mat2 R=rot(radians(uP[2]));vec2 up=vec2(0,1)*R,ac=vec2(1,0)*R;float X=dot(p,ac),Y=dot(p,up),g=mix(170.,14.,sqrt(uP[1])),k=mix(.03,.75,uP[3]),j=h2(gl_FragCoord.xy+mod(uF,64.)*3.);
 X+=uP[4]*(.030*(n1(Y*5.+3.)-.5)+.012*(n1(Y*19.+X*3.)-.5));float r=n1(X*g+7.),l=uP[0]*uP[0]*1.3*(.10+1.25*r*r*r+.25*n1(X*g*3.1));
 for(int i=0;i<30;i++){float s=(float(i)+j)/30.;vec2 q=ac*X+up*(Y+s*l);vec3 x=tx(q/as+.5);float L=lum(x);x*=smoothstep(k,k*1.7+.03,L)*pow(1.-s,.55)*(.72+.28*r);m=max(m,x);}
 o=vec4(max(c,m),1);}`},
glitch:{name:'Broken signal',params:[
  S('amt','Damage',0,1,.4),S('size','Block size',0,1,.45),S('slip','Colour slip',0,1,.4),S('smear','Smear',0,1,.3),S('speed','How often',0,3,1)],glsl:`
void main(){float A=uP[0];if(A<.004){o=vec4(tx(v),1);return;}float T=uT*2.6,st=floor(T),g=mix(46.,5.,uP[1]);vec2 u=v,G=vec2(g*uRes.x/uRes.y*.42,g),id=floor(v*G);
 float sub=step(.62,h2(id*.37+st));vec2 G2=G*(1.+3.*sub),i2=floor(v*G2);float ph=floor(T*(.5+h2(i2+3.))+h2(i2)*7.),h=h2(i2*1.7+ph),on=step(h,A*A*.62);
 float row=floor(v.y*g*.8),rh=h2(vec2(row,floor(T*.7+h1(row)*5.))),tear=step(rh,A*.34)*(h2(vec2(row,st+4.))-.5);
 u.x+=tear*A*.55;u+=on*(h22(i2+ph)-.5)*vec2(.75,.16)*A;
 float sm=step(h2(i2*2.3+ph),A*uP[3]*.6);u=mix(u,vec2((i2.x+.5)/G2.x,u.y),sm);                                          // a block that has stopped arriving keeps one column of itself
 float s=uP[2]*(.004+.05*A*(on+abs(tear)*2.)+.010*step(.8,h1(st)));vec3 c=vec3(tx(u+vec2(s,0)).r,tx(u).g,tx(u-vec2(s,0)).b);
 float q=on*step(.86,h2(i2+ph+9.));c=mix(c,c.gbr*1.3,q);c*=1.-.25*on*step(.5,fract(v.y*uRes.y/(4.*uK)));o=vec4(c,1);}`},
raster:{name:'Raised lines',mips:1,params:[
  S('n','Lines',0,1,.45),S('h','Height',0,1,.5),S('w','Thickness',0,1,.3),S('soft','Smooth ground',0,1,.4),S('col','Own colours',0,1,1),S('keep','Keep the picture',0,1,0)],glsl:`
float hg(vec2 u,float l){return lum(toFilm(textureLod(uTex,mir(u),l).rgb));}
void main(){float N=floor(mix(22.,120.,uP[0])),H=uP[1]*uP[1]*.42,l=1.+uP[3]*4.+log2(max(1.,uRes.y/810.)),y=v.y+H*.35,w=(.7+uP[2]*4.5)*uK/uRes.y;vec3 c=vec3(0);        // each line is lifted by the light under it, and hides what is behind
 float k0=floor((y-H)*N);for(int i=0;i<56;i++){float k=k0+float(i),Y=(k+.5)/N;if(Y>y+.02)break;if(k<0.)continue;float a=hg(vec2(v.x,Y),l),d=y-(Y+a*H);
  float sl=(hg(vec2(v.x+.004,Y),l)-hg(vec2(v.x-.004,Y),l))*H/.008*uRes.y/uRes.x,m=smoothstep(w*1.25,w*.45,abs(d)/sqrt(1.+sl*sl));
  if(m>.003){vec3 q=textureLod(uTex,mir(vec2(v.x,Y)),max(0.,l-1.5)).rgb;q=mix(vec3(.85,.95,1.)*(.12+a),q*1.7+.03,uP[4]);c=max(c,q*m);}if(d<-w&&H>.002)break;}
 o=vec4(max(c,tx(v)*uP[5]),1);}`},
pins:{name:'Pin screen',params:[
  S('n','Pins',20,150,64,{log:1,fmt:COUNT}),S('h','Height',0,1,.55),S('ang','Light from',-180,180,135,DEG),S('size','Width of the pins',0,1,.55),S('col','Keep the colours',0,1,.7),S('back','Board',0,1,.25)],glsl:`
float H(vec2 i,float g,vec2 as){return lum(toFilm(tx(i/g/as*.5+.5)));}
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float g=uP[0]*.5,a=radians(uP[2]);vec2 l=vec2(cos(a),sin(a)),q=p*g;q.x+=.5*mod(floor(q.y),2.);vec2 i=floor(q)+.5,f=q-i,ce=vec2(i.x-.5*mod(floor(q.y),2.),i.y);     // after the pin screen of Alexeieff and Parker, 1935
 vec3 c=tx(ce/g/as*.5+.5);float h=H(ce,g,as),R=mix(.16,.50,uP[3]),e=fwidth(q.y)*1.1,d=length(f)-R,sh=0.;
 for(int k=1;k<6;k++){float K=float(k)*.72;vec2 z=q+l*K;vec2 j=floor(z)+.5;float o2=.5*mod(floor(z.y),2.);float hh=H(vec2(j.x-o2,j.y),g,as);sh=max(sh,smoothstep(.0,.22,(hh-h*step(d,0.))*uP[1]*6.-K)*smoothstep(R+.22,R-.05,length(z-j)));}
 vec3 m=mix(vec3(1.,.95,.87)*h*.95,c,uP[4]);float li=.62+.55*dot(f/max(R,.01),l);vec3 s=m*li*(.75+.6*uP[1]*h)+m*.5*smoothstep(R*.5,0.,length(f-l*R*.45))*h;vec3 bo=(m*.35+vec3(.020,.018,.016))*uP[5]*(1.-.8*sh);o=vec4(mix(bo,s*(1.-.45*sh),smoothstep(e,-e,d))*1.35,1);}`},
loom:{name:'Woven cloth',params:[
  S('n','Threads',16,180,60,{log:1,fmt:COUNT}),S('kind','Weave',0,2,0,{opts:['Plain','Twill','Satin']}),S('deep','Depth',0,1,.6),S('run','Colours run',0,1,.3),S('loose','Gaps',0,1,.25),S('ang','Turn',-90,90,0,{fmt:v=>Math.round(v)+'\u00b0'})],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;mat2 R=rot(radians(uP[5]));float g=uP[0]*.5;vec2 q=R*p*g,i=floor(q),f=q-i-.5;int m=int(uP[1]+.5);float z=m==0?mod(i.x+i.y,2.):m==1?step(1.5,mod(i.x+i.y,4.)):step(.5,mod(i.x+i.y*2.,5.)-.0);bool up=z>.5;     // which thread lies on top here
 vec3 c=vec3(0);float L=.3+uP[3]*uP[3]*26.;vec2 b=up?vec2(i.x+.5,q.y):vec2(q.x,i.y+.5),d=up?vec2(0,1):vec2(1,0);for(int k=0;k<7;k++){vec2 u=b+d*(float(k)-3.)/3.*L;c+=tx((u*R)/g/as*.5+.5);}c/=7.;
 float x=up?f.x:f.y,l=up?f.y:f.x,w=.5-uP[4]*.24,e=fwidth(q.x)*1.2,t=smoothstep(w+e,w-e,abs(x)),ro=sqrt(max(0.,1.-sq(x/w)*.92)),di=m==0?cos(l*3.14159):.72+.28*cos(l*3.14159),fi=.80+.40*n2(up?vec2(q.x*9.,q.y*1.3+i.x*7.):vec2(q.y*9.,q.x*1.3+i.y*5.));
 c*=mix(1.,(.28+1.0*ro)*(.35+.85*di)*fi*(up?1.06:.92),uP[2]);o=vec4(c*mix(1.-.85*min(1.,uP[2]+uP[4]),1.,t)*(1.+.22*uP[2]),1);}`},
type:{name:'Typewriter',params:[
  S('n','Letters across',30,220,96,{log:1,fmt:COUNT}),S('set','Signs',0,2,0,{opts:['Typed signs','Noughts and ones','Strokes']}),S('con','Contrast',0,1,.35),S('col','Keep the colours',0,1,.85),S('worn','Worn ribbon',0,1,.3),S('keep','Keep the picture',0,1,.05)],glsl:`
float bit(int n,vec2 f){vec2 q=floor(f*vec2(-7.,7.)+2.5);if(q.x<0.||q.x>4.||q.y<0.||q.y>4.)return 0.;return float((n>>int(q.x+5.*q.y))&1);}     // each sign is 25 dots, five by five
void main(){vec2 g=vec2(uP[0],uP[0]*uRes.y/uRes.x*.84),q=v*g,i=floor(q),f=q-i-.5;vec2 h=vec2(.25)/g,u=(i+.5)/g;vec3 c=(tx(u+h)+tx(u-h)+tx(u+h*vec2(1,-1))+tx(u-h*vec2(1,-1)))*.25;float L=lum(toFilm(c)),x=clamp(pow(L,.62)*(1.+uP[2]*1.1)-uP[2]*.30,0.,1.),r=h2(i+3.);f+=(h22(i+9.)-.5)*.10*uP[4];float a;int m=int(uP[1]+.5);
 if(m==0){int n=x<.05?0:x<.12?4096:x<.20?65600:x<.30?163153:x<.42?15255086:x<.54?13121101:x<.66?15252014:x<.80?13195790:11512810;a=bit(n,f);}
 else if(m==1)a=bit(r<.5?15255086:4657284,f)*smoothstep(.03,.14,x);
 else{vec2 e=1./g;float gx=lum(toFilm(tx(u+vec2(e.x,0))))-lum(toFilm(tx(u-vec2(e.x,0)))),gy=lum(toFilm(tx(u+vec2(0,e.y))))-lum(toFilm(tx(u-vec2(0,e.y))));float an=abs(gx)+abs(gy)<.02?.785:atan(gy,gx)+1.5708;vec2 z=rot(an)*(f*vec2(1.,1.15));float w=.03+.17*x,aa=fwidth(q.y);a=smoothstep(w+aa,w-aa,abs(z.y))*step(abs(z.x),.46)*smoothstep(.03,.10,x);}
 vec3 k=mix(vec3(1.,.95,.86)*.95,c/(lum(c)+.03)*.62,uP[3])*(m==0?.42+1.0*x:.10+1.5*x*x);k*=1.-uP[4]*(.55*r*r+.35*n2(gl_FragCoord.xy/uK*.6));o=vec4(k*a*1.5+tx(v)*uP[5],1);}`},
contour:{name:'Contour lines',mips:1,params:[
  S('n','Lines',2,30,11,{log:1,fmt:COUNT}),S('w','Thickness',0,1,.3),S('soft','Simplify',0,1,.5),S('fill','Keep the picture',0,1,.12),S('col','Own colours',0,1,.8),S('speed','Climb',0,2,.3)],glsl:`
float hg(vec2 u,float l){vec2 e=exp2(l)*.5/uRes;vec3 c=textureLod(uTex,mir(u+e*vec2(1,.4)),l).rgb+textureLod(uTex,mir(u+e*vec2(-.4,1)),l).rgb+textureLod(uTex,mir(u-e*vec2(1,.4)),l).rgb+textureLod(uTex,mir(u-e*vec2(-.4,1)),l).rgb;return pow(lum(toFilm(c*.25)),.75);}
void main(){float l=1.+uP[2]*5.+log2(max(1.,uRes.y/810.)),a=hg(v,l);vec2 e=max(1.5,exp2(l)*.35)/uRes;vec2 g=vec2(hg(v+vec2(e.x,0),l)-hg(v-vec2(e.x,0),l),hg(v+vec2(0,e.y),l)-hg(v-vec2(0,e.y),l))/(2.*e*uRes);     // light as height: one line wherever it has climbed another step
 float x=a*uP[0]-uT*.16,s=length(g)*uP[0],k=floor(x+.5),d=abs(x-k)/max(s,1e-4),w=(.55+uP[1]*3.6)*uK*(mod(k,4.)<.5?1.7:1.),m=smoothstep(w+.8,w-.6,d)*smoothstep(.0006,.003,s*.5);
 vec3 c=textureLod(uTex,mir(v),max(0.,l-1.)).rgb,q=mix(vec3(1.,.95,.85)*(.35+.6*a),c/(lum(c)+.04)*(.16+.75*a),uP[4]);o=vec4(tx(v)*uP[3]+q*m*1.5,1);}`},
edge:{name:'Outlines',params:[
  S('amt','Strength',0,1,.7),S('w','Thickness',0,1,.25),S('cut','Strong edges only',0,1,.25),S('fill','Keep the picture',0,1,.1),pal0(),S('tint','Tint',0,1,0)],glsl:`
vec3 f(vec2 u){return toFilm(tx(u));}
void main(){vec2 e=(.8+uP[1]*5.)*uK/uRes;vec3 a=f(v+e*vec2(-1,1)),b=f(v+e*vec2(0,1)),c=f(v+e),d=f(v-e*vec2(1,0)),g=f(v+e*vec2(1,0)),h=f(v-e),i=f(v-e*vec2(0,1)),j=f(v+e*vec2(1,-1));
 vec3 X=c+2.*g+j-a-2.*d-h,Y=a+2.*b+c-h-2.*i-j,E=sqrt(X*X+Y*Y);float s=max(E.r,max(E.g,E.b)),k=mix(.06,1.4,uP[2]);s=smoothstep(k,k*1.8+.12,s);
 vec3 m=max(max(a,c),max(max(h,j),max(b,i)));m/=max(.12,max(m.r,max(m.g,m.b)));float an=atan(Y.g+Y.r+Y.b,X.g+X.r+X.b+1e-4)/6.2831+.5,q=an*4.;int n=int(q)%4;m=mix(m,mix(uPal[1+n],uPal[1+(n+1)%4],smoothstep(.2,.8,fract(q)))*1.3,uP[5]);
 o=vec4(mix(tx(v),tx(v)*uP[3]+m*s*1.7,uP[0]),1);}`},
cut:{name:'Cut paper',mips:1,params:[
  S('tones','Tones',2,8,4,{step:1}),S('flat','Simplify',0,1,.45),S('shade','Shadow',0,1,.5),pal0(),S('tint','Palette colours',0,1,.6)],glsl:`
vec3 lo(vec2 u,float l){vec2 e=exp2(l)*.5/uRes;return (textureLod(uTex,mir(u+e*vec2(1,.4)),l).rgb+textureLod(uTex,mir(u+e*vec2(-.4,1)),l).rgb+textureLod(uTex,mir(u-e*vec2(1,.4)),l).rgb+textureLod(uTex,mir(u-e*vec2(-.4,1)),l).rgb)*.25;}
float tone(vec2 u,float l,float N){return pow(lum(toFilm(lo(u,l))),.72)*N;}
void main(){float l=uP[1]*5.2+log2(max(1.,uRes.y/810.)),N=uP[0];vec2 as=vec2(uRes.x/uRes.y,1.);vec3 c=lo(v,l);float x=tone(v,l,N)+(fbm(v*as*34.)-.5)*.10*uP[1],k=min(floor(x),N-1.),w=fwidth(x);
 float up=min(floor(tone(v+vec2(-.007,.010)/as*(1.+uP[1]),l,N)),N-1.),up2=min(floor(tone(v+vec2(-.013,.019)/as*(1.+uP[1]),l,N)),N-1.);
 float L=(k+.30)/N;L=k<.5?.012:L*L*1.15+.04;vec3 n=c/(lum(c)+.02),own=clamp(mix(vec3(1.),n,1.15),0.,3.)*L;int i=int(mod(k+3.,4.));vec3 pc=k<.5?uPal[0]*1.4:uPal[1+i]*(.34+.75*L/(lum(uPal[1+i])+.30));
 vec3 q=mix(own,pc,uP[4]);q*=1.-uP[2]*(.42*step(k+.5,up)+.34*step(k+.5,up2));q*=.86+.26*fbm(v*as*vec2(210.,260.));q+=q*.35*smoothstep(1.6,.4,fract(x)/max(w,.001))*step(.5,k)*uP[2];o=vec4(q*1.25,1);}`},
print:{name:'Halftone',params:[
  S('shape','Shape',0,3,0,{opts:['Dots','Lines','Rings','Squares']}),S('size','Size',0,1,.35),S('ang','Turn',-90,90,20,{fmt:v=>Math.round(v)+'°'}),S('split','Colour plates',0,1,.4),S('ink','Contrast',0,1,.2)],glsl:`
float dotAt(vec2 f,float a,int ch,out vec2 at){float g=mix(4.,40.,uP[1]*uP[1]*.8+uP[1]*.2)*uK;mat2 R=rot(a);vec2 q=R*(f-uRes*.5)/g,i=floor(q)+.5;int m=int(uP[0]+.5);if(m==1)i.x=q.x;if(m==2){float r=length(q);i=q/max(r,.001)*(floor(r)+.5);}
 at=(i*R*g+uRes*.5)/uRes;float x=toFilm(tx(at))[ch];x=smoothstep(uP[4]*.22,1.-uP[4]*.45,x);float e=1.1/g;vec2 d=q-i;
 if(m==1)return smoothstep(x*.52+e,x*.52-e,abs(d.y))*step(.02,x);if(m==2)return smoothstep(x*.52+e,x*.52-e,abs(length(q)-floor(length(q))-.5))*step(.02,x);
 if(m==3)return smoothstep(sqrt(x)*.5+e,sqrt(x)*.5-e,max(abs(d.x),abs(d.y)))*step(.02,x);return smoothstep(sqrt(x)*.66+e,sqrt(x)*.66-e,length(d))*step(.02,x);}
void main(){vec2 f=gl_FragCoord.xy,at;float a=radians(uP[2]),s=uP[3]*.55;vec3 m,x;                                      // three plates, each turned a little further, as in colour printing
 m.r=dotAt(f,a-s,0,at);x.r=tx(at).r;m.g=dotAt(f,a,1,at);x.g=tx(at).g;m.b=dotAt(f,a+s,2,at);x.b=tx(at).b;
 o=vec4(m*(toLight(min(toFilm(x)*.35+.55*step(.02,toFilm(x)),.95))),1);}`},
matte:{name:'Cut-out',params:[
  S('shape','Shape',0,6,0,{opts:['Circle','Square','Diamond','Triangle','Slot','Ring','Half']}),S('size','Size',0,1,.55),S('n','How many',1,9,1,{step:1}),S('ang','Turn',-180,180,0,DEG),S('soft','Soft edge',0,1,.06),S('out','Outside',0,1,0)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float n=uP[2],g=2./n;vec2 q=p;if(n>1.5){vec2 c=vec2(mod(n,2.)<.5?.5:0.);q=(fract(p/g+c+.5)-.5)*g;}q=rot(radians(uP[3]))*q;
 float R=uP[1]*(n>1.5?1.35/n:1.75),d;int m=int(uP[0]+.5);vec2 a=abs(q);
 if(m==0)d=length(q)-R;else if(m==1)d=max(a.x,a.y)-R*.86;else if(m==2)d=(a.x*1.15+a.y*.86)*.8-R*.9;else if(m==3)d=max(a.x*.866+q.y*.5,-q.y)-R*.55;else if(m==4)d=max(a.x-R*.24,a.y-R*1.5);else if(m==5)d=abs(length(q)-R*.78)-R*.20;else d=max(length(q)-R,q.y);
 float s=.004*uK+uP[4]*uP[4]*.6;d+=(fbm(p*21.)-.5)*.010;vec3 c=tx(v);o=vec4(c*mix(uP[5],1.,smoothstep(s,-s,d)),1);}`},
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
rays:{name:'Light beams',params:[
  S('amt','Strength',0,1,.55),S('len','Length',0,1,.6),S('x','Lamp across',-1.5,1.5,0),S('y','Lamp up',-1.5,1.5,.5),S('cut','Only the brightest',0,1,.3),S('dust','Smoke',0,1,.4)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),l=vec2(uP[2],uP[3])*.5+.5,d=(l-v)*mix(.15,.97,uP[1])/28.;float j=h2(gl_FragCoord.xy+mod(uF,61.)*3.7),k=1.;vec3 a=tx(v),c=vec3(0);vec2 u=v+d*j;     // every bright spot throws a shaft away from the lamp
 for(int i=0;i<28;i++){vec3 q=min(tx(u),vec3(6.));c+=q*smoothstep(uP[4]*uP[4]*1.6,uP[4]*uP[4]*1.6+.45,lum(q)+.02)*k;k*=.955;u+=d;}
 vec2 p=(v-l)*as;float s=.55+.9*fbm(vec2(atan(p.y,p.x)*5.,length(p)*.8-uT*.07))*fbm(p*2.2+vec2(uT*.05,0.))*2.2;c*=uP[0]*uP[0]*5./28.*mix(1.,s,uP[5]);o=vec4(a+c/(1.+.9*lum(c)),1);}`},
spin:{name:'Spin and zoom',params:[
  S('turn','Turn',-1,1,.35),S('zoom','Rush',-1,1,0),S('x','Across',-1,1,0),S('y','Up',-1,1,0),S('keep','Sharp picture',0,1,.15)],glsl:`
void main(){vec2 as=vec2(uRes.x/uRes.y,1.),c0=vec2(uP[2]*as.x,uP[3]),p=(v-.5)*2.*as-c0;float j=h2(gl_FragCoord.xy+mod(uF,53.)*5.3);vec3 c=vec3(0);float a=uP[0]*abs(uP[0])*1.4,z=uP[1]*abs(uP[1])*.9,W=0.;     // the camera turned on its own axis while the shutter was open
 for(int i=0;i<30;i++){float f=(float(i)+j)/30.,w=1.-.5*f;vec2 q=rot(a*(f-.5))*p*exp(-z*f);vec3 x=tx((q+c0)/as*.5+.5);c+=x*w*(1.+.8*smoothstep(.8,3.,lum(x)));W+=w;}
 o=vec4(mix(c/W,tx(v),uP[4]),1);}`},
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
 for(int i=0;i<4;i++){float k=float(i),e=floor(uT*.21+k*.37),x0=h2(vec2(e,k+3.))*as.x;if(abs(p.x-x0)>.013+7.8/uRes.y*max(1.,uK))continue;     // too far away for this scratch to show
  float x=x0+(n1(uT*1.3+k*9.)-.5)*.02+(n1(p.y*1.4+uT*2.+k)-.5)*.004;
  float on=step(h2(vec2(e,k+20.)),uP[1]*.9)*smoothstep(.15,.5,n2(vec2(p.y*3.+uF*.7,e+k)));
  float w=1./uRes.y*mix(.6,1.3,h2(vec2(e,k+8.)))*max(1.,uK),l=exp(-sq((p.x-x)/w));
  c=h2(vec2(e,k+31.))<.4?c*(1.-l*on*.75):c+vec3(.55,.60,.50)*l*on*(.25+.35*h1(uF+k));}
 for(int i=0;i<3;i++){float k=float(i),e=floor(uT*.32+k*.33);if(h2(vec2(e,k+60.))>uP[2]*.8)continue;
  vec2 q=p-vec2(h2(vec2(e,k+61.))*as.x,h2(vec2(e,k+62.)));if(dot(q,q)>.024)continue;q=rot(h2(vec2(e,k+63.))*6.28)*q;
  float L=.05+.09*h2(vec2(e,k+64.));float y=.05*sin(q.x/L*2.6+k)+.02*sin(q.x/L*7.);
  float dd=abs(q.y-y*L*9.*.35);c*=1.-.8*smoothstep(2.1*uK/uRes.y,.7*uK/uRes.y,dd)*smoothstep(L,L*.9,abs(q.x));}
 o=vec4(c,1);}`},
burn:{name:'Film burn',params:[
  S('amt','Burn',0,1,.35),S('size','Size of the holes',0,1,.6),S('glow','Glowing edge',0,1,.7),S('char','Scorching',0,1,.6),S('lamp','Light behind',0,1,.5),S('speed','Flicker',0,2,.6)],glsl:`
void main(){float A=uP[0];if(A<.004){o=vec4(tx(v),1);return;}vec2 as=vec2(uRes.x/uRes.y,1.),p=(v-.5)*2.*as;float g=mix(3.4,.75,uP[1]);vec2 pw=rot(.62)*p+.30*vec2(fbm(p*g*1.6+31.)-.5,fbm(p*g*1.6+57.)-.5);
 float n=fbm(pw*g+4.)*.72+.13*fbm(rot(1.1)*pw*g*4.+9.)+.10*n2(p*26.)+.13*length(p-vec2(.25,-.1))*uP[1],t=mix(.12,1.02,A)+.012*(n1(uT*5.)-.5),d=n-t;                                     // below nothing is left of the film
 vec2 e=vec2(.01,0);vec2 gr=vec2(fbm((p+e.xy)*g+4.)-fbm((p-e.xy)*g+4.),fbm((p+e.yx)*g+4.)-fbm((p-e.yx)*g+4.));float nr=exp(-max(d,0.)*16.);vec3 c=tx(v-gr*nr*1.6*uP[3]/as);
 c*=mix(vec3(1.),vec3(.55,.24,.10),clamp(uP[3]*1.3*exp(-max(d,0.)*11.),0.,1.));c*=1.-uP[3]*.96*smoothstep(.075,.012,d);
 float ri=exp(-abs(d-.006)*95.),fl=.65+.7*n2(vec2(uT*3.,p.x*5.+p.y*7.));c+=uP[2]*fl*(vec3(2.6,.72,.10)*ri*1.3+vec3(1.,.20,.03)*exp(-max(d,0.)*20.)*.35);
 vec3 L=vec3(1.5,1.18,.80)*uP[4]*uP[4]*1.6*(1.-.25*length(p))*(.9+.2*fl);o=vec4(mix(c,L+uP[2]*vec3(1.6,.5,.08)*exp(-abs(d)*60.),smoothstep(.004,-.010,d)),1);}`},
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
 if(abs(d)<.27)d+=(fbm(p*22.)-.5)*.012*uP[2];       // the rough edge only shows near the edge
float s=.003+uP[2]*.03;
 float on=step(.001,uP[0]+uP[1]);float m=mix(1.,smoothstep(s*.5,-s,d),on);
 float vg=dot(p/vec2(b.x,1.),p/vec2(b.x,1.));c*=mix(1.,exp(-vg*1.05),uP[3]);
 c+=vec3(.10,.035,.012)*exp(-abs(d)*60.)*uP[2]*on*.5;o=vec4(c*m,1);}`},
};

// What the little picture of each effect shows: one plain subject, with the effect turned up enough to read.
const SAMPLE={contact:{n:4,vary:.6,gap:.3,hue:.7},slices:{n:9,amt:.45,step:.6,gap:.25},dials:{n:6,amt:.5,step:.6,gap:.25},tilt:{amt:.72,size:.9,fade:.4},smoke:{trail:.93,rise:.9,swirl:1,size:1,soft:.5},scan:{n:3,ang:0,soft:.3,glow:1,hue:.6},pins:{n:44,h:.8,size:.6,back:.5},loom:{n:36,deep:.9,run:.4},type:{n:60,con:.5},contour:{n:12,w:.45,soft:.4,fill:0},oil:{amt:1,bands:.35,swirl:.6,vein:.6,sheen:.45},reed:{n:14,amt:.7,shade:.5},ball:{size:.62,amt:.8,out:.3,rim:.8},rings:{amt:.7,size:.5,fade:.2},cells:{size:1,amt:1,lead:.5},polar:{amt:1,size:.95,n:2},relief:{amt:.9,ang:135,size:2.4,gloss:.8,col:.5},paint:{size:3,amt:.8,sat:.7},rays:{amt:.95,len:.9,x:0,y:.2,cut:.15},spin:{turn:.55,zoom:.25,keep:.2},multi:{n:5,x:.3,y:.12,turn:12,size:-.3,hue:.9},slit:{amt:1,gap:.2,pos:.45},drip:{len:.75,w:.35,cut:.1},glitch:{amt:.8,size:.6,slip:.8,smear:.6},raster:{n:.25,h:.6,w:.5,soft:.2},edge:{amt:1,w:.5,cut:.1,fill:0},cut:{tones:4,flat:.35,shade:1,tint:1,pal:7},print:{size:.55,split:.7,ink:.2},matte:{shape:0,size:.42},burn:{amt:.42,size:.6,glow:1,char:.8,lamp:.6},mirror:{seg:8,ang:20,off:.1},warp:{amt:.7,size:1.4},echo:{trail:.72,zoom:.9,hue:.6},swoosh:{len:.62,ang:-14,bend:.5,hand:.35,keep:.1,burn:1},flare:{str:1,ghost:1,cut:.1,tint:.8},gel:{pal:8,amt:1,own:.5,sky:1},disp:{amt:.8,rad:.3},focus:{amt:.75,edge:0,breath:0},hal:{glow:2.4,rad:.8,warm:1,knee:.1},rev:{amt:1,pt:.45,split:.7},leak:{amt:1},tv:{lines:.9,curve:.7,bleed:.9,track:.6},stock:{type:4,amt:1,fade:.3},dust:{dust:1,scr:1,hair:1},grain:{amt:.95,size:2.6,col:.5},proj:{weave:.6,flick:1},gate:{frame:.9,corner:.7,soft:.6,vig:.8}};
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
