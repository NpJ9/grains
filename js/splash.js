// The first thing you see: the logo, drawn by the same film engine as everything else, and where to go from there.
// SPLASHES are the openings to choose from. Each is a picture (a hidden entry in SCENES) and the effects over it.
//   in the shader: t seconds since it began, B 0..1 while it leaves, logo(p) the logo in light, digit(n,p) a countdown number

const SPLASH_GLSL=`
float LW(){return min(uRes.x/uRes.y*.58,.28*uMA);}
const vec2 LC=vec2(0,.26);
vec3 inkAt(vec2 u){vec3 c=texture(uMedia,u).rgb;return c*c*1.9;}
vec3 logoAt(vec2 p,vec2 c,float w){vec2 u=(p-c)/vec2(w,w/uMA);if(max(abs(u.x),abs(u.y))>1.)return vec3(0);return inkAt(vec2(.5+u.x*.484,.3125-u.y*.2968));}
vec3 logo(vec2 p){return logoAt(p,LC,LW());}
float digit(float n,vec2 p){vec2 u=p/vec2(.333,.375);if(max(abs(u.x),abs(u.y))>1.)return 0.;return texture(uMedia,vec2((n-.5+u.x*.5)/3.,.8125-u.y*.1875)).r;}
`;
const SPLASHES=[
{id:'gather',name:'Gather',note:'Loose grains blow in and settle into the logo',wait:1.5,
 fx:{hal:{glow:.85,rad:.62,warm:.75,knee:.15},stock:{type:1,amt:.5,con:1.08,fade:.1},grain:{amt:.42,size:1.5,col:.3},dust:{dust:.2,scr:.1,hair:.1}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float in_=1.-smoothstep(0.,2.3,t),far=in_*in_*1.15+B*B*1.7;vec3 c=vec3(0);vec2 wind=vec2(.55,.16)*(in_*in_*.9+B*1.5);
 for(int k=0;k<5;k++){float K=float(k),g=.0062+.0021*K;vec2 q=p/g+K*17.3,id=floor(q),r=h22(id+K*31.7);
  float a=6.2831*h2(id+K*9.1),m=pow(h2(id*1.7+K*3.3),.6);vec2 at=(id+.5+(r-.5)*.5-K*17.3)*g;
  vec2 d=vec2(cos(a+t*.3*far),sin(a+t*.25*far))*m*(far+.004)-wind*(.3+m)+.05*far*vec2(n2(at*3.+t*.6)-.5,n2(at*3.-t*.5)-.5);
  vec3 l=logo(at+d);float R=g*(.26+.26*r.x);c+=l*smoothstep(R,R*.35,length(p-at))*(.75+.5*sin(t*(1.+r.y*2.)+a))*mix(vec3(1),vec3(1.25,.62,.5),min(1.,far*1.6));}
 float solid=smoothstep(1.3,2.7,t)*(1.-smoothstep(0.,.45,B));c=c*mix(1.15,.55,solid)+logo(p)*solid*(.62+.5*n2(p*180.+floor(t*12.)*7.));
 for(int k=0;k<3;k++){float K=float(k),g=.075+.05*K;vec2 q=(p+vec2(t*(.012+.008*K),sin(t*.1+K)*.02))/g,id=floor(q),r=h22(id+K*5.);c+=vec3(1.,.72,.55)*.32*smoothstep(.055,.0,length(q-id-.2-.6*r))*step(.62,r.x)*(.4+.6*sin(t*.5+r.y*30.));}
 return c+vec3(.016,.006,.009)*(1.2-length(p-LC)*.5);}`},
{id:'leader',name:'Countdown',note:'Three, two, one, like the start of every film reel',wait:2.7,
 fx:{proj:{weave:.8,flick:.6},hal:{glow:.8,rad:.5,warm:.6,knee:.3},stock:{type:1,amt:.6,con:1.12,fade:.15},grain:{amt:.55,size:1.6,col:.15},dust:{dust:.7,scr:.55,hair:.5}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float T=.84,n=3.-floor(t/T),f=fract(t/T),on=step(t,T*3.),r=length(p),w=max(px*1.6,.0032),as=uRes.x/uRes.y;
 float ln=max(smoothstep(w,w*.3,abs(p.x)),smoothstep(w,w*.3,abs(p.y))),ci=max(smoothstep(w*1.7,w*.7,abs(r-.70)),smoothstep(w*1.7,w*.7,abs(r-.61)));
 float a=fract(atan(p.x,p.y)/6.28318+1.),edge=smoothstep(.004,.0,abs(a-f)*r*3.);
 vec3 paper=vec3(.60,.55,.45)*(.85+.3*n2(p*90.))*(1.05-.28*dot(p,p)/as);
 vec3 lead=paper*mix(1.,.46,step(a,f));lead*=1.-.86*max(max(ln,ci),edge*step(r,2.));lead*=1.-.95*digit(clamp(n,1.,3.),p*.74);
 float u=t-T*3.,flash=exp(-max(u,0.)*7.)*step(0.,u);
 vec2 q=p-LC;float R=length(q),A2=fract(atan(q.x,q.y)/6.28318+1.),s=fract(u*.11);
 vec3 dark=vec3(.014,.010,.010)+vec3(.55,.46,.36)*(.10*max(smoothstep(w*1.6,w*.6,abs(R-.80)),smoothstep(w*1.6,w*.6,abs(R-.70)))+.05*max(smoothstep(w,w*.3,abs(q.x)),smoothstep(w,w*.3,abs(q.y))));
 dark+=vec3(.20,.15,.11)*.11*smoothstep(.36,0.,fract(s-A2+1.))*step(R,.80);
 dark=dark*(1.-.8*step(.02,logo(p).g))+logo(p)*smoothstep(.0,.12,u)*(1.-B);
 return mix(dark+flash*vec3(1.6,1.35,1.),lead,on)*(1.-B*.7);}`},
{id:'lamp',name:'Light painting',note:'A lamp writes the logo in the dark with the shutter open',wait:1.8,
 fx:{hal:{glow:.7,rad:.7,warm:.45,knee:.2},stock:{type:9,amt:.3,con:1.05,fade:.05},disp:{amt:.18,rad:.8},grain:{amt:.5,size:1.5,col:.4},dust:{dust:.15,scr:.12,hair:.08}},glsl:`
vec3 dye(float f){return f<.33?mix(vec3(1.,.9,.75),vec3(1.,.16,.34),f*3.):f<.66?mix(vec3(1.,.16,.34),vec3(.42,.10,1.),f*3.-1.):mix(vec3(.42,.10,1.),vec3(.03,.16,.9),f*3.-2.);}
vec3 scene(vec2 p,float t,float px){
 float as=uRes.x/uRes.y,w=LW(),e=ease_(clamp((t-.1)/2.,0.,1.)),X=mix(-w*1.25,w*1.6,e),live=smoothstep(.10,-.02,p.x-X),L=(1.15*exp(-max(t-1.2,0.)*1.35)+.42+.12*sin(t*.45)+B*2.2);vec3 c=vec3(0);
 float j=h2(gl_FragCoord.xy+floor(t*24.));
 for(int i=0;i<34;i++){float f=(float(i)+j)/34.,s=f*f;vec2 d=vec2(-1.,.16*sin(f*3.+t*.5)+.10*sin(t*.33))*L*s;vec3 l=logo(p-d*vec2(-1.,1.));c+=l*dye(f)*(1.-f)*(1.-f)*.24*smoothstep(.12,-.03,p.x-d.x*-1.-X);}
 c=c*1.15+logo(p)*live*(1.-B)*.5;
 vec2 h=vec2(X,LC.y+.10*sin(e*13.)+.03*sin(e*37.)),q=p-h;float on=step(t,2.2)*smoothstep(0.,.15,t);
 c+=on*(vec3(1.,.82,.6)*exp(-dot(q,q)*900.)*9.+vec3(1.,.25,.3)*exp(-length(q)*16.)*.8);
 for(int i=1;i<22;i++){float g=e-float(i)*.012;if(g<0.)break;vec2 z=p-vec2(mix(-w*1.25,w*1.6,g),LC.y+.10*sin(g*13.)+.03*sin(g*37.));c+=on*dye(float(i)/22.)*exp(-dot(z,z)*2600.)*1.3*(1.-float(i)/22.);}
 return c*(1.-B*.5)+vec3(.006,.003,.013);}`},
{id:'slit',name:'Slit scan',note:'The logo pulled out into a corridor of colour',wait:1.4,
 fx:{hal:{glow:1.2,rad:.7,warm:.3,knee:.15},disp:{amt:.3,rad:1},stock:{type:3,amt:.45,con:1.08,fade:.1},grain:{amt:.5,size:1.5,col:.4},dust:{dust:.2,scr:.15,hair:.1}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float amp=.62+1.9*exp(-t*1.25)+.16*sin(t*.31)+B*2.6,j=h2(gl_FragCoord.xy+floor(t*24.));vec2 c0=LC+vec2(.30*sin(t*.21),-.52+.12*sin(t*.17));vec3 c=vec3(0);
 for(int i=0;i<44;i++){float f=(float(i)+j)/44.,s=1.+f*amp*2.2;vec2 q=(p-c0)/s+c0;vec3 l=logo(q);float m=max(l.r,max(l.g,l.b));
  vec3 k=.5+.5*cos(6.28318*(f*1.15-t*.07+vec3(.0,.36,.62)));k=k*k;c+=m*k*(1.-f)*(1.-f)*.105*(.6+.8*step(.5,fract(f*9.-t*.35)));}
 float in_=smoothstep(.0,1.,t);
 return c*in_*(1.-B*.4)+logo(p)*smoothstep(.5,1.6,t)*(1.-B)*.9+vec3(.004,.003,.010);}`},
{id:'totality',name:'Totality',note:'An eclipse opens round the logo, like a 1970s space documentary',wait:1.6,
 fx:{hal:{glow:.62,rad:.7,warm:.65,knee:.3},stock:{type:3,amt:.6,con:1.1,fade:.22},grain:{amt:.48,size:1.6,col:.35},dust:{dust:.35,scr:.25,hair:.2}},glsl:`
vec3 scene(vec2 p,float t,float px){
 vec2 c0=vec2(0,.24);vec2 q=p-c0;float R=.60,r=length(q),a=atan(q.y,q.x),g=ease_(clamp(t/2.6,0.,1.)),go=g*(1.-B*.6);
 float ray=fbm(vec2(cos(a),sin(a))*2.6+t*.03)*.7+fbm(vec2(cos(a),sin(a))*9.-t*.02)*.4,d=max(r-R,0.);
 vec3 c=vec3(1.,.86,.74)*(exp(-d*(9.-4.*ray))*.75*ray+exp(-d*2.4)*.13*ray)*step(R,r)*go;
 c+=vec3(1.,.30,.26)*smoothstep(.013,0.,abs(r-R))*1.1*go;
 float b=mix(2.55,.86,g)+t*.012+B*1.2;vec2 bd=q-R*vec2(cos(b),sin(b));float bl=length(bd);c+=(vec3(1.,.93,.82)*(exp(-bl*bl*700.)*9.+.012/(bl+.02))+vec3(1.,.9,.8)*exp(-abs(bd.y)*120.)*exp(-abs(bd.x)*3.4)*.7)*go;
 c+=stars(p+t*.0012,7.,.010,2.)*.55*step(R,r)*smoothstep(.0,.35,d);
 float w=min(R*.84,R*.46*uMA);return c+logoAt(p,c0,w)*smoothstep(1.,2.4,t)*(1.-B)*.8+vec3(.004,.004,.007);}`},
{id:'double',name:'Double exposure',note:'The logo burned into whichever preset you last used',wait:.9,over:true,
 fx:null,glsl:`
vec3 scene(vec2 p,float t,float px){float k=smoothstep(.2,1.6,t)*(1.-B),z=1.+.035*exp(-t*.9)+B*.25;vec2 q=(p-LC)/z+LC;return (logo(q)*1.15+logo((p-LC)/(z*1.012)+LC+vec2(.004,-.003))*vec3(.5,.18,.22))*k;}`},
{id:'flyby',name:'Flyby',note:'A probe drifts in over a banded giant and its rings',wait:1.8,
 fx:{hal:{glow:.7,rad:.7,warm:.6,knee:.3},stock:{type:3,amt:.55,con:1.1,fade:.18},grain:{amt:.5,size:1.6,col:.35},dust:{dust:.35,scr:.25,hair:.2}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float g=ease_(clamp(t/2.8+.12,0.,1.)),R=1.75;vec2 c0=vec2(.45-.45*g,-2.42+.62*g-B*.5);vec2 q=rot(.30)*(p-c0)/R;float r=length(q);vec3 c=stars(p+vec2(t*.004,0),7.,.010,2.)*.7+vec3(.006,.004,.010);
 vec2 e=vec2(q.x,(q.y-.02)/.16);float d=length(e),ringy=smoothstep(1.28,1.34,d)*smoothstep(2.2,2.1,d)*(.35+.65*n1(d*46.))*(1.-.85*smoothstep(.02,.0,abs(d-1.86)));
 vec3 ring=vec3(1.,.80,.62)*ringy*.6;c+=ring;
 if(r<1.){float z=sqrt(1.-r*r);vec3 n=vec3(q,z);float lat=q.y,lon=atan(q.x,z)-t*.035;
  vec2 u=vec2(lon*1.5,lat*7.);float w=fbm(u*vec2(1.6,.9)+vec2(t*.012,0))-.5,b=fbm(vec2(lat*8.5+w*1.0,3.)),f=fbm(u*vec2(3.2,2.4)+w*3.);
  vec3 a=mix(vec3(.36,.10,.07),vec3(.98,.70,.44),smoothstep(.36,.62,b));a=mix(a,vec3(.30,.16,.30),smoothstep(.55,.9,fbm(vec2(lat*4.+9.,1.)))*.7);a*=.72+.6*f;
  vec2 s=vec2(lon+t*.035-.05,(lat-.80)*2.6);a=mix(a,vec3(1.,.36,.20),smoothstep(.16,.05,length(s*vec2(.8,1.))));
  float l=max(dot(n,normalize(vec3(-.45,.72,.42))),0.);c=a*a*pow(l,.75)*2.0+vec3(1.,.62,.40)*pow(1.-z,4.)*l*.8;if(q.y<.0)c+=ring;}
 else c+=vec3(1.,.55,.38)*exp(-(r-1.)*34.)*.38*smoothstep(-.6,.9,dot(normalize(q),vec2(-.5,.85)));
 vec3 L=logo(p);c*=1.-.55*step(.03,L.g)*smoothstep(1.2,2.4,t);return c*(1.-B)+L*smoothstep(1.2,2.6,t)*(1.-B)*.95;}`},
{id:'orbits',name:'Slow orbits',note:'Points of light turn at different speeds and fall into a pattern, after John Whitney',wait:1.8,
 fx:{hal:{glow:.9,rad:.7,warm:.45,knee:.2},stock:{type:9,amt:.35,con:1.06,fade:.06},grain:{amt:.45,size:1.5,col:.35},dust:{dust:.2,scr:.12,hair:.1}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float T=t<2.6?.5*ease_(t/2.6):.5+(t-2.6)*.0035,far=1.+B*B*1.4,in_=smoothstep(0.,.5,t);vec2 q=p-LC;vec3 c=vec3(0);
 for(int i=1;i<=120;i++){float f=float(i)/120.,a=6.28318*T*float(i)*.25+1.5708,R=f*1.12*far;vec2 d=q-R*vec2(cos(a),sin(a))*vec2(1.25,1.);float k=dot(d,d);
  vec3 h=.55+.45*cos(6.28318*(f*.75+vec3(.0,.38,.60)+t*.01));c+=mix(h,vec3(1.,.9,.8),.35)*(exp(-k*9000.)*1.6+.000035/(k+.0004));}
 vec3 L=logo(p);float s=smoothstep(1.3,2.7,t)*(1.-B);c*=1.-s*.80*smoothstep(1.25,.75,length(q/vec2(LW()*1.05,LW()/uMA*1.25+.05)));
 return c*in_*(1.-B*.4)+L*s+vec3(.005,.004,.010);}`},
{id:'pulsar',name:'Pulsar',note:'The name comes in as a radio signal, one trace behind another',wait:1.6,
 fx:{hal:{glow:.55,rad:.5,warm:.5,knee:.25},stock:{type:1,amt:.45,con:1.1,fade:.08},grain:{amt:.5,size:1.5,col:.2},dust:{dust:.4,scr:.3,hair:.25}},glsl:`
float tone(vec2 p){vec3 l=logo(p);return min(1.,max(l.r,max(l.g,l.b)));}
vec3 scene(vec2 p,float t,float px){
 float g=.034,w=max(px*1.3,.0022),c=0.,in_=smoothstep(.2,2.2,t);float half_=max(LW(),.55);
 float lo=floor((p.y-.21)/g);
 for(int i=0;i<8;i++){float K=lo+float(i),y=K*g;if(y>p.y+g*.5)break;
  float env=exp(-pow(abs(p.x)/(half_*1.05),4.))*smoothstep(.95,.70,abs(y-LC.y)/.8),live=smoothstep(K*.045+.9,K*.045+1.3,t*1.1+.6);
  float h=(n1(p.x*9.+K*17.3+t*.35)*.6+n1(p.x*26.-K*9.1-t*.6)*.4);h=pow(h,2.4)*.13*env*(1.+B*2.)*mix(1.,.62,in_);
  float j=(n1(p.x*90.+K*31.+floor(t*12.))-.5)*.004;h+=j*(.4+env)+tone(vec2(p.x,y))*.030*in_*(1.-B);
  float d=y+h-p.y,sl=1.+.7*env*(1.-in_*.4);if(d>-w*2.){c=smoothstep(w*1.7,w*.5,abs(d)/sl)*live*(.34+.6*env)*smoothstep(-.44,-.30,y)*smoothstep(half_*1.75,half_*1.45,abs(p.x));if(c<.02)c=0.;break;}}
 c*=smoothstep(1.02,.86,abs(p.y-.12));vec3 L=logo(p);float s=smoothstep(1.5,3.,t)*(1.-B);
 c*=1.-s*(.52+.40*smoothstep(1.35,.75,length((p-LC)/vec2(LW()*1.05,LW()/uMA*1.2+.05))));
 return vec3(.96,.93,.88)*c*(1.-B*.6)+L*s+vec3(.006,.006,.007);}`},
{id:'picture',name:'First picture back',note:'Sent home line by line from a very long way off',wait:2.2,
 fx:{proj:{weave:.25,flick:.35},hal:{glow:.55,rad:.5,warm:.6,knee:.3},stock:{type:1,amt:.6,con:1.1,fade:.14},grain:{amt:.5,size:1.5,col:.12},dust:{dust:.4,scr:.35,hair:.25}},glsl:`
float ground(vec2 p){vec2 q=p*vec2(1.,1.5);float h=fbm(q*2.2+4.),s=0.;for(int k=0;k<3;k++){float g=.9/exp2(float(k)*1.05);vec2 u=q/g+float(k)*7.3,i=floor(u);vec2 r=h22(i+float(k)*3.);float R=(.16+.24*r.x)*step(.35,h2(i+9.));vec2 d=u-i-.3-.4*r;float l=length(d);if(R>0.&&l<R*1.5){float e=l/R;s+=(smoothstep(1.,.7,e)*dot(d/R,vec2(.75,-.6))*1.1+smoothstep(.25,.0,abs(e-1.05))*.32*dot(d/max(l,.001),vec2(-.75,.6)))/(1.+float(k)*.5);}}return .30+.45*h+s*.55;}
vec3 scene(vec2 p,float t,float px){
 float as=uRes.x/uRes.y,fine=smoothstep(2.3,3.4,t),g=mix(.030,.0034,fine);vec2 q=(floor(p/g)+.5)*g;float row=floor((1.-p.y)/.030),rows=67.;
 float T=clamp(t/2.2,0.,1.)*rows*(1.+B),got=step(row,T-1.),now=step(abs(row-floor(T)),.5)*step(p.x,mix(-as,as,fract(T)));got=max(got,now);
 float slip=step(.94,h1(row+floor(t*3.)*7.))*(1.-fine*.8)*(h1(row*3.1)-.5)*.10;q.x+=slip;
 float v=ground(q+vec2(t*.004,0.))*.42;v*=smoothstep(1.7,.5,length(q/vec2(as,1.)))*1.0;v=mix(floor(v*9.+h2(q*91.)*.6)/9.,v,fine*.7);
 vec3 L=mix(logo(q),logo(p),fine);v*=1.-.72*step(.03,L.g)*step(q.y,2.)-.25*smoothstep(.5,.0,abs(p.y-LC.y));
 vec3 c=vec3(1.,.90,.74)*v+L*(.82+.18*fine);c+=(h2(q*57.+floor(t*12.))-.5)*.06*(1.-fine);
 c*=got;c+=vec3(1.,.72,.5)*.8*step(abs(row-floor(T)),.5)*(1.-now)*step(t,2.2)*.12;
 vec2 m=mod(p+vec2(0.,.06)+.21,.42)-.21;float cr=step(max(abs(m.x),abs(m.y)),.022)*step(min(abs(m.x),abs(m.y)),max(px*.8,.0014));c=mix(c,vec3(.0),cr*.85*got);
 return c*(1.-B)+vec3(.005,.005,.006);}`},
{id:'oil',name:'Liquid light',note:'Oil, ink and heat on an overhead projector, as at a 1968 concert',wait:1.3,
 fx:{hal:{glow:.6,rad:.7,warm:.55,knee:.35},disp:{amt:.18,rad:.8},stock:{type:3,amt:.4,con:1.12,fade:.08},grain:{amt:.45,size:1.5,col:.35},dust:{dust:.2,scr:.15,hair:.15}},glsl:`
vec3 scene(vec2 p,float t,float px){
 float T=t*.10+B*.5,in_=smoothstep(0.,1.4,t);vec2 q=p*.85*(1.+.5*exp(-t*1.2))/(1.+B*.7);vec2 w=vec2(fbm(q*1.1+T),fbm(q*1.1+5.2-T));w=vec2(fbm(q*1.2+w*2.2+T*.7),fbm(q*1.2+w*2.2+8.3));
 float m=9.,m2=9.,id=0.;vec2 u=q*2.1+w*2.4;vec2 b=floor(u);for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=b+vec2(x,y),r=h22(i);vec2 d=i+.5+.42*sin(T*3.+6.28*r)-u;float k=dot(d,d)*(.7+.6*r.x);if(k<m){m2=m;m=k;id=h2(i+3.);}else m2=min(m2,k);}
 float e=sqrt(m2)-sqrt(m),rim=smoothstep(.0,.16,e),h=id*3.+w.x*1.2;
 vec3 a=vec3(1.,.33,.05),k1=vec3(.86,.04,.20),k2=vec3(.10,.05,.42),k3=vec3(.02,.42,.45);h=fract(h*.5)*4.;vec3 c=h<1.?mix(a,k1,h):h<2.?mix(k1,k2,h-1.):h<3.?mix(k2,k3,h-2.):mix(k3,a,h-3.);
 c*=rim*(.35+1.1*smoothstep(.9,.0,sqrt(m)))*1.05;c+=vec3(1.,.8,.55)*smoothstep(.05,.0,abs(e-.20))*.22;c*=smoothstep(1.75,.35,length(p*vec2(.72,1.)));
 vec3 L=logo(p+(w-.5)*.10*(exp(-t*1.1)+B));float s=smoothstep(.5,1.8,t)*(1.-B),near=smoothstep(1.35,.55,length((p-LC)/vec2(LW()*1.1,LW()/uMA*1.2+.06)));
 return c*in_*(1.-B*.7)*mix(1.,.30,near*s)+L*s;}`},
{id:'terrella',name:'Artificial aurora',note:'Gas glowing round a magnetised globe, in a glass tank',wait:1.6,
 fx:{hal:{glow:.75,rad:.75,warm:.3,knee:.2},stock:{type:3,amt:.45,con:1.08,fade:.12},grain:{amt:.5,size:1.6,col:.4},dust:{dust:.35,scr:.25,hair:.2}},glsl:`
vec3 scene(vec2 p,float t,float px){
 vec2 c0=vec2(0,.24);float R=.56,go=smoothstep(.1,2.,t),fl=.88+.12*n1(t*7.)+.5*exp(-pow((t-.55)*7.,2.));vec2 q=rot(.20)*(p-c0);float r=length(q),a=atan(q.y,q.x);vec3 c=vec3(0);
 vec3 vi=vec3(.42,.20,1.),pk=vec3(1.,.22,.48),gr=vec3(.20,1.,.62);
 float z=sqrt(max(0.,R*R-r*r));vec3 n=vec3(q,z)/R;float in_=step(r,R);
 for(int k=0;k<2;k++){float s=k==0?1.:-1.,lat=n.y*s,lon=atan(n.x,n.z);float edge=.72+.035*sin(lon*3.+t*.5+float(k)*2.)+.02*sin(lon*7.-t*.8);
  float band=exp(-pow((lat-edge)*17.,2.)),ray=.45+.8*pow(n2(vec2(lon*13.+t*.25,t*.35+float(k)*9.)),1.6);c+=in_*(mix(gr,pk,smoothstep(edge-.02,edge+.10,lat))*band*ray*1.15+vi*exp(-abs(lat-edge)*7.)*.16);
  vec2 h=vec2(q.x,q.y*s);float x=abs(h.x),L=pow(max(cos(atan(h.y,x)),.02),2.),sh=r/(L*R*5.6);float f=exp(-pow((sh-.36)*11.,2.))*step(R,r);c+=mix(pk,vi,smoothstep(R,R*1.7,r))*f*step(0.,h.y)*(.40+.6*n2(vec2(a*16.,t*.4)))*.42*exp(-(r-R)*2.2);}
 float l=max(dot(n,normalize(vec3(-.5,.6,.5))),0.);c+=in_*(vec3(.10,.085,.11)*l+vec3(.55,.42,.50)*pow(l,26.)*.35+vi*.16*pow(1.-z/R,2.));
 float d=max(r-R,0.);c+=step(R,r)*(vi*exp(-d*5.)*.30+pk*exp(-d*19.)*.30);
 c=c*go*fl+vi*.012;float as=uRes.x/uRes.y;vec2 g=abs(p-vec2(0,.12))-vec2(min(as*.80,1.35),1.02);float ln=smoothstep(px*2.2,px*.6,abs(max(g.x,g.y)));c+=vec3(.5,.45,.8)*ln*.10*go;
 float w=min(R*1.75,LW());vec3 lg=logoAt(p,c0,w);float s=smoothstep(1.,2.4,t);c*=1.-s*.62*smoothstep(1.3,.6,length((p-c0)/vec2(w*1.02,w/uMA*1.1+.05)));
 return c*(1.-B)*(1.+B*2.)+lg*s*(1.-B)*.95;}`},
{id:'chart',name:'Orbit chart',note:'An astronomer\'s drawing of the planets, inked while you watch',wait:1.7,
 fx:{proj:{weave:.25,flick:.2},hal:{glow:.55,rad:.55,warm:.4,knee:.25},stock:{type:1,amt:.35,con:1.06,fade:.12},grain:{amt:.5,size:1.5,col:.25},dust:{dust:.5,scr:.35,hair:.35}},glsl:`
vec3 scene(vec2 p,float t,float px){
 vec2 q=rot(-.16)*(p-LC);float w=max(px*1.1,.0018),as=uRes.x/uRes.y;vec3 paper=vec3(.020,.042,.085)*(.75+.5*fbm(p*3.))+vec3(.012,.010,.02),ink=vec3(.70,.86,.98),c=paper;float l=0.,tk=0.;vec3 pl=vec3(0);
 for(int k=0;k<7;k++){float K=float(k),R=.30+.205*K+.02*K*K,e=.52;vec2 o=vec2(.045*K,0.);vec2 u=(q-o)/vec2(1.,e);float r=length(u),a=atan(u.y,u.x),sp=.42/pow(R,1.5),a0=1.3*K+t*sp*.5;
  float dr=clamp((t-.12*K)/1.5,0.,1.);dr=ease_(dr)*(1.-B);float arc=fract((a-a0)/6.28318+1.),on=step(1.-arc,dr);float grad=length(vec2(u.x/r,u.y/r/e)),d=abs(r-R)/grad;
  float dash=k==4?step(.45,fract(a*28.)):1.;l+=on*dash*smoothstep(w*1.5,w*.4,d)*(k==3?.95:.55);
  float n=k==3?180.:60.,f=abs(fract(a/6.28318*n+.5)-.5)/n*6.28318*R;tk+=on*(k==3?1.:.0)*smoothstep(w*1.3,w*.4,f)*step(R,r)*step(r,R+(mod(floor(a/6.28318*n+.5),15.)==0.?.045:.02))*.7;
  vec2 b=o+R*vec2(cos(a0),sin(a0)*e);float D=length(q-b),s=.010+.010*h1(K*7.7);vec3 hue=k==2?vec3(1.,.42,.40):vec3(1.,.93,.82);pl+=hue*(smoothstep(s,s*.7,D)+.0016/(D*D*8.+.004)*.25)*dr;l+=.5*smoothstep(w*1.4,w*.4,abs(D-s*2.4))*dr*(k==5?1.:0.);}
 float ray=abs(fract(atan(q.y/.52,q.x)/6.28318*12.+.5)-.5)/12.*6.28318*length(q);l+=smoothstep(w*1.2,w*.3,ray)*.16*smoothstep(.0,1.8,t)*step(.30,length(q/vec2(1.,.52)));
 vec3 L=logo(p);float s=smoothstep(1.,2.3,t)*(1.-B),near=smoothstep(1.22,.92,length((p-LC)/vec2(LW()*1.06,LW()/uMA*1.15+.05)));
 c+=(ink*(l+tk)*.62+pl)*(1.-.88*near*s);return c*(1.-B*.7)+L*s+ink*0.;}`},
];
SPLASHES.forEach(s=>{ SCENES['splash_'+s.id]={own:1,splash:1,name:s.name,abc:['A','B','C'],def:[0,0,0],glsl:'float ease_(float x){return x*x*(3.-2.*x);}'+SPLASH_GLSL+s.glsl}; });

const Splash = (() => {
  const $=id=>document.getElementById(id), KEY='grains.look', calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let look={name:'Grains',logo:'swing',splash:'gather',skip:false}; try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&typeof s==='object') look={name:Logo.clean(s.name)||look.name,logo:LOGOS.some(q=>q.id===s.logo)?s.logo:look.logo,splash:SPLASHES.some(q=>q.id===s.splash)?s.splash:look.splash,skip:!!s.skip}; }catch{}
  const tight=matchMedia('(max-width:700px)');      // only room for the mark
  const keep=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(look)); }catch{} };
  const logo=()=>Logo.find(look.logo,look.name), logos=()=>Logo.list(look.name);
  const now=()=>SPLASHES.find(s=>s.id===look.splash);
  let on=false, slot=null, patch=null, t0=0, last=0, frame=0, out=0, after=null, choosing=false, engine=null, up=false, clock=0;

  // The logo and the numbers of the countdown, side by side on one picture for the shader.
  let drawing=0;
  async function film(){
    const my=++drawing, l=logo(), c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=1024; x.fillStyle='#000'; x.fillRect(0,0,1024,1024);
    x.drawImage(await Logo.image(l,'full'),16,16,992,608); x.fillStyle='#fff'; x.textAlign='center'; x.textBaseline='middle'; await document.fonts.load('500 100px Jost').catch(()=>{}); x.font='500 400px Jost,Futura,sans-serif'; for(let i=0;i<3;i++) x.fillText(i+1,1024/6*(2*i+1),846);
    if(my!==drawing||!engine) return; slot??={tex:null}; engine.upload(slot,c); slot.w=l.w; slot.h=l.h;
  }
  function make(){                           // the chosen opening as an ordinary patch
    const s=now(), layer={scene:'splash_'+s.id,seed:0};
    if(s.over){ const p=structuredClone(App.patch||REELS[0]); p.layers.forEach(l=>{ l.p.level=(l.p.level??1)*.5; if(l.m) delete l.m.level; }); patch=cleanPatch({...p,layers:[...p.layers.slice(0,3),{...layer,blend:0}]}); }
    else patch=cleanPatch(reel('','',[layer],s.fx));
  }
  const programs=()=>engine.keysFor(patch);
  function play(){ make(); up=false; t0=0; out=0; frame=0; engine.forget(); }

  function resize(){ if(!on||!engine) return; const cv=engine.canvas, w=innerWidth, h=innerHeight, H=Math.round(Math.min(h*Math.min(2,devicePixelRatio||1),810)), W=Math.round(H*w/h); if(engine.size(W,H)||cv.width!==W){ cv.width=W; cv.height=H; } }
  function tick(t){                          // draws the opening in place of the film
    if(t-last<1000/30-2) return; const dt=Math.min(.1,(t-last)/1000); last=t; if(!slot?.tex||!engine.all(programs())) return;
    if(!t0){ t0=1; clock=calm?8:0; } clock+=dt; frame++; if(!up){ up=true; document.body.classList.add('lit'); }
    if(clock>now().wait) $('splash').classList.add('open');
    if(after){ out+=dt/(calm?.01:.6); if(out>=1){ const f=after; after=null; return done(f); } }
    const l=patch.layers.at(-1); l.p.b=Math.min(1,out);
    engine.frame(patch,{t:20+clock,frame,src:App.src,move:1,age:1,react:0,phase:q=>q===l?clock:q.seed+clock*(q.p.speed??1),media:q=>q===l?slot:null},1.1*(after&&now().over?1:1),0);
  }

  // ---- the choices
  const {el}=UI.kit, when=ms=>{ const d=(Date.now()-ms)/864e5, D=new Date(ms), t=D.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}); return d<1&&new Date().getDate()===D.getDate()?`today at ${t}`:d<2?`yesterday at ${t}`:D.toLocaleDateString([],{day:'numeric',month:'long'}); };
  let had=null, films=[];                    // the film in progress, and the ones saved lately
  function menu(){
    const door=(id,name,note,go,pic)=>el('button',{class:'door',id,onclick:go},pic?el('img',{src:pic,alt:''}):null,el('b',{},name),el('span',{},note)), song=el('input',{type:'file',id:'start-song-file',accept:'audio/*,.wav,.mp3,.flac,.aiff,.aif,.m4a,.ogg',hidden:true,onchange:e=>{ const f=[...e.target.files]; e.target.value=''; if(f.length) Files.fresh(f).then(ok=>ok&&leave()); }});
    $('splash-in').replaceChildren(el('nav',{id:'doors','aria-label':'Start'},
      had?door('go-on','Continue',`${had.name}, ${had.when?'changed '+when(had.when):'where you left it'}`,()=>leave(()=>Cut.open()),had.poster):null,
      door('go-song','Make a music video','Choose a song and cut pictures to it',()=>song.click()),
      door('go-live','Play live','Visuals that follow you while you play',()=>leave(()=>Cut.close())),
      door('go-open','Open a film',Files.real?'A film you saved earlier':'A .grains file you saved earlier',()=>Files.open().then(ok=>ok&&leave())),song),
      ...films.length?[el('div',{id:'lately'},el('span',{},'Lately'),films.slice(0,4).map((f,i)=>el('button',{id:'late-'+i,title:'Changed '+when(f.when),onclick:()=>Files.open(f).then(ok=>ok&&leave())},f.name.replace(/\.grains$/i,''))))]:[],
      el('div',{id:'splash-foot'},el('button',{id:'go-learn',onclick:()=>leave(()=>Learn.open('start'))},'Show me how it works'),el('button',{id:'go-look',onclick:()=>choose(true)},'Change the name, logo and opening'),
        el('button',{id:'go-skip',role:'switch','aria-checked':String(!look.skip),onclick:()=>{ look.skip=!look.skip; keep(); menu(); $('go-skip').focus(); }},'Show this at the start')));
  }
  // Going through the names, logos and openings. What you see is what you have; there is nothing to confirm.
  const turn=(list,id,d)=>list[(list.findIndex(q=>q.id===id)+d+list.length)%list.length].id, names=()=>NAMES.map(q=>({...q,id:q.name}));
  function pickLogo(id){ look.logo=id; keep(); film(); badge(); picker(); }
  function pickSplash(id){ look.splash=id; keep(); play(); picker(); }
  function pickName(v){ look.name=Logo.clean(v)||NAMES[0].name; look.logo=logo().id; keep(); film(); badge(); picker(); }
  function type(v){ look.name=Logo.clean(v)||NAMES[0].name; keep(); film(); badge(); const [b,s]=$('slide-name').querySelector('.name').children; b.textContent=look.name; s.textContent=v?'Your own':NAMES[0].note; }        // while it is being typed; the rest of the picker catches up afterwards, so a click on it is not lost
  function shuffle(){ const any=(l,not)=>{ const q=l.filter(q=>q.id!==not); return q[Math.floor(Math.random()*q.length)].id; }; look.name=any(names(),look.name); look.logo=any(logos(),look.logo); look.splash=any(SPLASHES.filter(q=>!q.over),look.splash); keep(); film(); badge(); play(); picker(); }
  function picker(){
    const f=document.activeElement?.id, row=(k,title,list,cur,go,all,own)=>{ const i=list.findIndex(q=>q.id===cur), it=list[i]||own;
      return el('div',{class:'slide',id:'slide-'+k,role:'group','aria-label':title},el('span',{class:'of'},title),el('button',{class:'arrow',id:k+'-prev','aria-label':'Previous '+title.toLowerCase(),onclick:()=>go(turn(list,i<0?list[0].id:cur,-1))},UI.kit.svg(16,'M10.5 2.5L5 8l5.5 5.5')),
        el('div',{class:'name','aria-live':'polite'},el('b',{},it.name),el('span',{},it.note)),el('button',{class:'arrow',id:k+'-next','aria-label':'Next '+title.toLowerCase(),onclick:()=>go(i<0?list[0].id:turn(list,cur,1))},UI.kit.svg(16,'M5.5 2.5L11 8l-5.5 5.5')),
        all,el('span',{class:'count'},i<0?'Yours':`${i+1} of ${list.length}`)); };
    const all=(k,list,cur,go,face)=>el('div',{class:'all'},list.map((q,n)=>el('button',{id:`${k}-${q.id}`,'aria-pressed':String(q.id===cur),'aria-label':q.name,title:q.name,onclick:()=>go(q.id)},face(q,n)))), mine=names().some(q=>q.id===look.name)?'':look.name;
    $('splash-in').replaceChildren(el('div',{id:'picker'},
      row('name','Name',names(),look.name,pickName,el('div',{class:'all'},el('input',{class:'field',id:'name-own',type:'text',maxlength:18,placeholder:'Or type your own','aria-label':'Your own name',autocomplete:'off',spellcheck:'false',value:mine,oninput:e=>type(e.target.value),onchange:()=>setTimeout(()=>{ if(choosing) picker(); },300),onkeydown:e=>{ if(e.key==='Enter') e.target.blur(); }})),{name:look.name,note:'Your own'}),
      row('logo','Logo',logos(),logo().id,pickLogo,all('logo',logos(),logo().id,pickLogo,q=>Logo.node(Logo.find(q.id,look.name),'mark'))),
      row('opening','Opening',SPLASHES,look.splash,pickSplash,all('opening',SPLASHES,look.splash,pickSplash,(q,n)=>String(n+1))),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'look-done',onclick:()=>choose(false)},'Use these'),el('button',{class:'btn',id:'look-any',onclick:shuffle},'Surprise me'),el('button',{class:'btn',id:'look-again',onclick:()=>play()},'Play the opening again'),el('span',{},'Left and right: logo. Up and down: opening. Page Up and Page Down: name.'))));
    if(f&&$(f)) $(f).focus({preventScroll:true});
  }
  function choose(v){ choosing=v; $('splash').classList.toggle('choosing',v); document.body.classList.toggle('picking',v); v?picker():menu(); $(v?'name-next':'go-look')?.focus({preventScroll:true}); }

  // ---- coming and going
  const others=()=>['top','panel','dock','chain','bar'].map($).filter(Boolean);
  async function show(){                     // also from the logo at the top, at any time
    if(on||!App.engine||Cut.busy) return; if(Cut.on) Cut.play(false); on=true; engine=App.engine; choosing=false; document.body.classList.add('splashing'); document.body.classList.remove('lit','idle','picking'); $('splash').hidden=false; $('splash').classList.remove('open','choosing','going'); others().forEach(e=>e.inert=true);
    engine.canvas.removeAttribute('style'); resize(); play(); film(); menu(); [had,films]=await Promise.all([Cut.peek(),Files.recent()]); if(on&&!choosing&&!after){ const f=document.activeElement?.id; menu(); (f&&$(f)||$('go-on')||$('go-song')).focus({preventScroll:true}); }
  }
  function leave(then=()=>{}){ if(!on||after) return; $('splash').classList.add('going'); if(!up) return done(then); after=then; }
  function done(then){
    const live=!Cut.on; on=false; after=null; if(live) App.dissolve(); $('splash').hidden=true; $('splash').classList.remove('open','going'); document.body.classList.remove('splashing','lit','picking'); others().forEach(e=>e.inert=false);
    if(slot?.tex){ engine.gl.deleteTexture(slot.tex); slot=null; } patch=null; then(); Cut.on?Cut.resize():App.resize(); App.touch(); App.woke(); }
  function badge(){ const l=logo(), what=l.w/l.h>2.4&&!tight.matches?'full':'mark'; $('home').replaceChildren(Logo.node(l,what)); $('home').classList.toggle('wide',what==='full'); }
  addEventListener('keydown',e=>{ const k=e.key; if(!on||document.querySelector('dialog[open]')||(e.ctrlKey||e.metaKey)&&k.toLowerCase()==='o') return; e.stopImmediatePropagation();
    if(choosing){ if(e.target.id==='name-own'){ if(k==='Escape') e.target.blur(); return; } const pg={PageUp:-1,PageDown:1}[k]; if(pg){ e.preventDefault(); return pickName(turn(names(),names().some(q=>q.id===look.name)?look.name:NAMES[0].name,pg)); } const d={ArrowLeft:-1,ArrowRight:1}[k], u={ArrowUp:-1,ArrowDown:1}[k]; if(d){ e.preventDefault(); pickLogo(turn(logos(),logo().id,d)); } else if(u){ e.preventDefault(); pickSplash(turn(SPLASHES,look.splash,u)); } else if(k==='Escape') choose(false); return; }
    if(k==='F11') Desktop?.full(); if(!$('splash').classList.contains('open')&&k!=='Tab'&&!e.ctrlKey){ $('splash').classList.add('open'); }
    const L=[...$('splash-in').querySelectorAll('button')], i=L.indexOf(document.activeElement), d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[k]; if(d&&L.length){ e.preventDefault(); L[(i+d+L.length)%L.length].focus(); } },true);
  function init(){ badge(); tight.addEventListener('change',badge); $('home').onclick=show; $('splash').addEventListener('pointerdown',()=>$('splash').classList.add('open')); addEventListener('resize',resize); }
  return {init,show,leave,tick,resize,lost(){ slot=null; if(on){ film(); play(); } },get on(){return on;},get choosing(){return choosing;},get skip(){return look.skip;},get look(){return {...look};},pickName,pickLogo,pickSplash,choose};
})();
