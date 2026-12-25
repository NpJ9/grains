// Pictures. Each scene is one GLSL function: vec3 scene(vec2 p, float t, float px)
//   p  screen position, y runs -1..1, already mirrored / sized / turned by the layer
//   t  the layer's own clock in seconds      px  size of one pixel in p units
//   A, B, C  the scene's three named controls, 0..1
// Return linear light; values above 1 bloom and burn towards white like film.
// ear lists the named controls that follow live music by default, e.g. {c:['bass',.7]}.
// Never multiply t by A, B or C: they can move, and the picture would jump.
// To add a picture: add an entry here. The interface and thumbnails pick it up.

const GLSL_COMMON = `
const float PI=3.14159265;
float sq(float x){return x*x;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float h1(float n){n=fract(n*.1031);n*=n+33.33;n*=n+n;return fract(n);}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n1(float x){float i=floor(x),f=x-i;f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float n3(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 e=vec2(0,1);
  return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),
             mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,-1.2,1.2,1.6)*p+7.3;a*=.5;}return s/.97;}
float fbm3(vec3 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*n3(p);p=p.yzx*2.03+5.1;a*=.5;}return s/.94;}
vec3 spec(float x){ // 0 violet .. 1 red
  vec3 d=(vec3(x)-vec3(.78,.50,.22))/vec3(.17,.15,.14);
  vec3 c=exp(-d*d);c.r+=.35*exp(-sq((x-.03)/.09));return c*smoothstep(-.12,.08,x)*smoothstep(1.12,.9,x);}
vec3 heat(float t){t=max(t,0.);return pow(vec3(t),vec3(.85,1.9,3.4))*vec3(1.7,1.05,.7);}
vec3 stars(vec2 p,float g,float R,float s){
  vec2 q=p*g,i=floor(q),f=q-i,r=h22(i+s*13.7);
  float b=pow(h2(i+s*5.1+3.3),7.),d=length(f-.25-.5*r)/g;
  vec3 c=mix(vec3(1.,.68,.42),vec3(.62,.78,1.),h2(i+s+91.));
  return c*b*(5.*exp(-d*d/(R*R))+.5*exp(-d*d/(R*R*22.)))*smoothstep(.25/g,.1/g,d);}
vec2 fold(vec2 p,int m,float n,float a,float o){
  if(m==0)return p;
  if(m==1||m==2||m==3||m==5||m==8){
    p=rot(a)*p;
    if(m==1)p.x=abs(p.x)-o;
    else if(m==2)p.y=abs(p.y)-o;
    else if(m==3)p=abs(p)-o;
    else if(m==5){float s=4./n;p=abs(mod(p+o+s*.5,2.*s)-s)-s*.5;}
    else {float s=3./n;p.x=abs(mod(p.x+s*.5,2.*s)-s)-s*.5+o+.18*floor(p.x/s+.5);}
    return rot(-a)*p;
  }
  if(m==4){float r=length(p),s=PI/n,b=atan(p.y,p.x)+a;b=abs(mod(b,2.*s)-s);return r*vec2(cos(b),sin(b))-vec2(o,o*.4);}
  if(m==6){p=rot(a)*p;for(int i=0;i<4;i++){p=abs(p)-vec2(.34,.2)*(1.+o);p=rot(PI/n+.4)*p;}return p;}
  float r=length(p)+1e-4;return vec2(abs(atan(p.y,p.x)+0.)/PI*n*.35-o,(log(r)+a)*.8);
}
`;

const MIRRORS = ['Off','Butterfly','Lake','Quarters','Kaleidoscope','Tiles','Crystal','Tunnel','Strips'];

const SCENES = {
nebula:{name:'Nebula',abc:['Gas','Dust lanes','Inner light'],def:[.5,.5,.5],ear:{c:['bass',.7]},glsl:`
vec3 scene(vec2 p,float t,float px){
  t*=.35;
  vec2 q=vec2(fbm(p*1.1+t*.06),fbm(p*1.1+5.2-t*.05));
  vec2 r=vec2(fbm(p*1.3+q*2.2+1.7+t*.07),fbm(p*1.3+q*2.2+8.3-t*.05));
  float f=fbm(p*1.15+r*2.3);
  float gas=smoothstep(.74-A*.36,1.12-A*.30,f+.25*r.y);gas*=smoothstep(.30,.62,fbm(p*.7+q*.8+20.+t*.02)+.1);
  float du=smoothstep(.42,.72,fbm(p*2.1+q*3.2+3.))*B*1.5;
  float ed=exp(-dot(p,p)*.35);
  vec3 c=mix(vec3(.10,.05,.34),vec3(.95,.13,.20),smoothstep(.35,.62,r.x));
  c=mix(c,vec3(.03,.42,.50),smoothstep(.5,.72,q.y)*.75);
  c=mix(c,vec3(1.,.50,.22),smoothstep(.58,.85,f)*.8);
  c*=(gas*1.25+.05*r.x)*(.30+ed);
  c+=vec3(1.,.66,.38)*pow(gas,2.6)*C*1.8*exp(-dot(p-.15,p-.15)*1.6);
  c*=max(0.,1.-du*.85);
  c+=stars(p,7.,px*1.3,1.)*(1.-gas*.6)+stars(p,3.,px*1.9,2.);
  return c+vec3(.010,.006,.016);
}`},
galaxy:{name:'Galaxy',abc:['Winding','Tilt','Core'],def:[.5,.55,.5],ear:{c:['bass',.6]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec2 q0=rot(-.45)*p,q=q0;q.y/=mix(1.,.25,B);
  float r=length(q)+1e-3,w=mix(1.,3.6,A),ph=atan(q.y,q.x)+w*log(r)+t*.05;
  vec2 u=r*vec2(cos(ph),sin(ph));
  float n=fbm(u*4.5+3.),arm=.5+.5*cos(2.*ph+(n-.5)*2.6);
  float disc=exp(-r*2.1)*smoothstep(1.9,.7,r);
  float lane=smoothstep(.48,.7,fbm(u*6.+20.))*smoothstep(.06,.35,r);
  vec3 c=vec3(.26,.42,1.)*pow(arm,1.8)*(.15+2.2*n*n)*2.6+vec3(1.,.55,.30)*.42;
  c+=vec3(1.,.16,.30)*pow(n2(u*13.),7.)*arm*9.;
  c*=disc*(1.-.8*lane);
  float k=length(q0*vec2(1.,1./mix(1.,.55,B)));
  c+=vec3(1.,.66,.36)*(exp(-k*k*90.)*3.+exp(-k*8.)*.8)*C*2.;
  return c+stars(p,6.,px*1.2,3.)+stars(p,2.6,px*1.8,4.)+vec3(.004,.004,.009);
}`},
stars:{name:'Stars',abc:['Number','Milky band','Bloom'],def:[.5,.4,.3],ear:{c:['highs',.5]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec3 c=vec3(.003,.004,.010);
  float g=mix(1.1,4.2,A);
  for(int i=0;i<7;i++){
    float k=float(i),z=fract(k/7.+t*.012),s=mix(4.5,.55,z);
    vec2 q=rot(k*1.3)*p*s+(k*17.3+floor(k/7.+t*.012)*5.7)/g;
    c+=stars(q,g,px*s*(1.+z*1.6+C*2.5),k)*smoothstep(0.,.3,z)*smoothstep(1.,.75,z)*1.5;
  }
  vec2 b=rot(.6)*p;float m=exp(-sq(b.y*1.9+(fbm(b*1.4)-.5)*.9));
  float d=fbm(b*vec2(2.,4.)+t*.01);
  c+=mix(vec3(.24,.17,.34),vec3(.62,.42,.30),d)*m*pow(d,2.4)*B*2.;
  return c;
}`},
sun:{name:'Sun',abc:['Disc','Boiling','Flares'],def:[.45,.5,.5],ear:{c:['bass',.8]},glsl:`
vec3 scene(vec2 p,float t,float px){
  float R=mix(.38,1.15,A),d=length(p)+1e-4;vec2 u=p/d;vec3 c=vec3(0);
  if(d<R+px*2.){
    vec3 n=vec3(p/R,sqrt(max(0.,1.-d*d/(R*R))));float a=t*.03;
    n.xz=rot(a)*n.xz;
    float w=fbm3(n*3.+t*.03);
    float g=fbm3(n*mix(6.,13.,B)+w*3.2+vec3(0,0,t*.07));
    float fil=1.-abs(2.*fbm3(n*4.+w*2.+9.)-1.);
    float act=smoothstep(.55,.8,fbm3(n*2.2+4.));
    float limb=pow(max(0.,1.-d*d/(R*R)),.32);
    float v=(.14+1.0*pow(g,1.9))*mix(.45,1.,limb)*(1.-.55*pow(fil,9.))+act*.65*g;
    c=heat(v*1.08)*smoothstep(R+px,R-px,d);
  }
  float o=max(0.,d-R),e=fbm3(vec3(u*2.6,d*2.2-t*.05)),e2=fbm3(vec3(u*7.,d*7.-t*.1));
  float out_=smoothstep(R-px,R+px,d);
  c+=out_*(vec3(1.,.20,.05)*exp(-o*5.)*.42*(.5+e)+
     vec3(1.6,.34,.10)*smoothstep(.44,.72,e*.6+e2*.45)*exp(-o*mix(20.,7.,C))*C*3.4+
     vec3(1.4,.42,.14)*exp(-o*55.));
  return c;
}`},
eclipse:{name:'Eclipse',abc:['Disc','Streamers','Diamond'],def:[.42,.5,.45],ear:{b:['bass',.5],c:['hit',.7]},glsl:`
vec3 scene(vec2 p,float t,float px){
  float R=mix(.22,.8,A),d=length(p)+1e-4;vec2 u=p/d;
  float o=max(0.,d-R);
  float s=fbm3(vec3(u*1.7,d*.35-t*.012)),f=n3(vec3(u*13.,d*.9+t*.03)),g=n3(vec3(u*30.,d*.5));
  float k=mix(6.,2.1,B)*(1.25-.75*s);
  float cor=pow(R/max(d,R),k)*(.22+1.6*s*s)*(.7+.4*f+.2*g);
  vec3 c=mix(vec3(.55,.68,.95),vec3(1.,.93,.84),smoothstep(.8,0.,o))*cor*1.15;
  c+=vec3(1.5,.22,.28)*exp(-o*70.)*(.5+1.2*n3(vec3(u*6.,t*.05)));
  c*=smoothstep(R-px*1.5,R+px*1.5,d);
  float a=.7+t*.025;vec2 b=p-R*vec2(cos(a),sin(a));float q=dot(b,b);
  vec2 l=rot(-.5)*b;
  c+=vec3(1.,.95,.88)*C*(.010/(q+.0009)+.10*exp(-abs(l.y)*70.)*exp(-abs(l.x)*2.2)*3.);
  return c+stars(p,3.,px*1.4,7.)*.5*step(R,d)+vec3(.003,.004,.007);
}`},
planet:{name:'Planet',abc:['Bands','Rings','Light'],def:[.5,.6,.42],glsl:`
vec3 scene(vec2 p,float t,float px){
  float R=.56,la=mix(-.5,2.2,C);vec3 L=normalize(vec3(cos(la),.28,sin(la)+.12));
  vec2 q=rot(-.32)*p;float d=length(q);
  vec3 c=stars(p,5.,px*1.3,11.)*.8,body=vec3(0);float in_=smoothstep(R+px,R-px,d);
  if(d<R+px*2.){
    vec3 n=vec3(q/R,sqrt(max(0.,1.-d*d/(R*R))));
    vec3 m=n;float ti=.30;m.yz=mat2(cos(ti),-sin(ti),sin(ti),cos(ti))*m.yz;
    float lo=atan(m.x,m.z)+t*.035,la2=m.y;
    float tu=fbm(vec2(lo*2.6,la2*9.)+fbm(vec2(lo*4.,la2*14.)+t*.01)*1.4);
    float b=fbm(vec2(la2*mix(3.,11.,A)+(tu-.5)*.55,2.)),b2=n1(la2*22.+tu*2.);
    vec3 k=mix(vec3(.50,.20,.085),vec3(.98,.80,.56),smoothstep(.36,.62,b));
    k=mix(k,vec3(.80,.36,.16),b2*.35);
    vec2 so=vec2(sin(lo-.6)*.9,(la2+.32)*2.6);float st=exp(-dot(so,so)*26.);
    k=mix(k,vec3(.78,.20,.09),st*.85);
    float li=dot(n,L),day=smoothstep(-.06,.9,li);
    body=k*k*day*.95+vec3(.9,.55,.35)*pow(1.-n.z,3.)*day*.5;
  }
  float si=.30;vec2 g=vec2(q.x,q.y/si);float r=length(g)/R;
  float pr=(.35+.65*n1(r*34.))*(.6+.5*n1(r*110.))*smoothstep(1.28,1.42,r)*smoothstep(2.32,2.2,r);
  pr*=1.-.92*smoothstep(.05,.02,abs(r-1.93));
  pr*=mix(.45,1.,smoothstep(1.4,1.65,r));
  vec3 P=vec3(g.x,0.,-g.y);float al=dot(P,L);
  float sh=al<0.?smoothstep(R*.93,R*1.04,length(P-L*al)):1.;
  vec3 ring=vec3(.98,.80,.58)*pr*sh*B*1.5;float op=clamp(pr*B*1.6,0.,.92);
  float front=step(q.y,0.);
  c=mix(c,ring,op);
  vec3 withBody=mix(c,body,in_);
  if(front>.5)withBody=mix(withBody,ring,op*in_);
  return withBody;
}`},
moon:{name:'Moonscape',abc:['Craters','Horizon','Sun height'],def:[.6,.6,.3],glsl:`
vec3 scene(vec2 p,float t,float px){
  float y=mix(-.3,.95,B)-p.y-.07*p.x*p.x;
  vec3 sky=stars(p,4.,px*1.3,21.)*.7+vec3(.002);
  if(y<0.)return sky;
  float z=.62/(y+.045);vec2 w=vec2(p.x*z,z*1.9+t*.05);
  float foot=z*z*px*3.;vec2 g=vec2(0);float s=.55;
  for(int i=0;i<10;i++){
    float k=float(i);vec2 q=rot(k*2.4)*w*s+k*9.1,c=floor(q),f=q-c;
    float R=mix(.10,.46,pow(h2(c+k*3.),1.6)),on=step(h2(c+k*7.7),A*(k<3.?.75:1.05));
    vec2 v=f-(R+(1.-2.*R)*h22(c+k));float d=length(v)/R;
    float sl=d<1.?d*d*1.5:-1.15*exp(-(d-1.)*5.);
    sl*=smoothstep(0.,.1,1.45-d)*smoothstep(.9,1.02,abs(d-1.)*12.+.86);
    g+=(rot(-k*2.4)*(v/(d*R+1e-3)))*sl*on*smoothstep(.55,.12,foot*s)*mix(.85,.34,k/9.);
    s*=1.52;
  }
  float e=.02+foot;float h0=fbm(w*2.3);
  g+=vec2(fbm(w*2.3+vec2(e*2.3,0))-h0,fbm(w*2.3+vec2(0,e*2.3))-h0)/e*.32;
  vec3 N=normalize(vec3(-g.x,1.,-g.y)),L=normalize(vec3(.9,mix(.12,1.1,C),.35));
  float l=max(0.,dot(N,L));
  float al=.45+.6*fbm(w*.8+4.);
  vec3 c=vec3(1.,.95,.87)*al*pow(l,1.15)*mix(1.5,.9,C);
  c*=mix(.55,1.,smoothstep(0.,.5,y))+.35*exp(-y*14.);
  return mix(sky,c,smoothstep(0.,px*2.,y));
}`},
orbits:{name:'Orbits',abc:['Bodies','Trails','Tilt'],def:[.5,.6,.6],ear:{b:['mids',.5]},glsl:`
vec3 scene(vec2 p,float t,float px){
  float k=mix(1.,.22,C);vec2 e=rot(-.18)*p,q=vec2(e.x,e.y/k);
  float r=length(q)+1e-4,a=atan(q.y,q.x),gr=length(vec2(q.x,q.y/k))/r;
  vec3 c=vec3(.006,.010,.022)+stars(p,5.,px*1.1,31.)*.35;
  int N=int(3.+A*6.);
  for(int i=0;i<N;i++){
    float f=float(i),R=.20+.17*f+.018*f*f,w=px*1.25;
    float d=abs(r-R)/gr,line=exp(-d*d/(w*w)),gl=exp(-d*d/(w*w*30.));
    float an=t*.10/pow(R+.15,1.5)+h1(f+3.)*6.28,da=mod(an-a,2.*PI);
    float tr=exp(-da*mix(3.5,.5,B))*B*2.;
    float dash=mod(f,2.)<.5?1.:smoothstep(.35,.45,abs(fract(a*R*9.)-.5)*2.);
    vec3 k3=mix(vec3(.55,.75,1.),vec3(1.,.55,.32),h1(f+9.));
    c+=k3*(line*(.30*dash+tr*2.)+gl*tr*.35);
    vec2 b=e-R*vec2(cos(an),sin(an)*k);float s=.010+.016*h1(f+1.),l=length(b);
    c+=k3*(smoothstep(s+px,s-px,l)*3.+.25*exp(-l*l/(s*s*9.)));
  }
  float l=length(e);
  c+=vec3(1.,.72,.42)*(smoothstep(.052+px,.052-px,l)*4.+.9*exp(-l*l*160.)+.20*exp(-l*5.));
  return c;
}`},
corridor:{name:'Slit scan',abc:['Streaks','Split','Hue run'],def:[.5,.3,.5],glsl:`
vec3 scene(vec2 p,float t,float px){
  float s=sign(p.x),ax=abs(p.x)+B*.10+.004,d=.55/ax;
  vec2 w=vec2(p.y*d*1.6,d+t*.55);
  float f=mix(1.4,6.5,A);
  float a=n2(vec2(w.x*f+s*31.,w.y*.22)),b=n2(vec2(w.x*f*3.7+s*7.,w.y*.5+9.)),g=n2(vec2(w.x*f*9.,w.y*.12));
  float v=pow(a,3.2)*4.*(.25+1.3*b*b)+pow(g,9.)*3.;
  float cut=smoothstep(.35,.65,n1(w.y*.7+s*3.+floor(w.x*1.5)*2.7));
  v*=.35+cut;
  float h=w.x*.13*(.4+C)+d*.09*C+s*.12+t*.024;
  vec3 c=mix(vec3(1.,.36,.10),vec3(.13,.26,.95),smoothstep(.2,.8,.5+.5*cos(6.2831*h)));c=mix(c,vec3(.80,.10,.34),smoothstep(.55,1.,.5+.5*cos(6.2831*(h*1.7+.3))));c=mix(c,vec3(1.,.86,.66),smoothstep(.7,1.,b)*.8);
  float fade=smoothstep(.0,.42,ax)*.85+.15;
  c=max(c,0.)*v*fade*1.7*exp(-sq(p.y*.55));
  c+=vec3(1.,.72,.5)*exp(-ax*16.)*exp(-p.y*p.y*3.)*.8;
  return c;
}`},
spectra:{name:'Spectra',abc:['Lines','Plates','Continuum'],def:[.5,.45,.2],ear:{c:['mids',.35]},glsl:`
vec3 scene(vec2 p,float t,float px){
  float N=floor(1.+B*7.),y=(p.y*.5+.5)*N*.86+.07*N,ro=floor(y),fy=fract(y)-.5;
  if(ro<0.||ro>=N)return vec3(0);
  float w=p.x*.44+.5+.02*fy*fy*4.;
  float sh=.05*sin(t*.045+ro*1.9)*(N>1.?1.:.4),sm=0.;
  float bw=px*.9;
  for(int i=0;i<18;i++){
    float k=float(i);if(k>4.+A*14.)break;
    float x=h2(vec2(k,floor(ro/2.)+3.)),st=pow(h2(vec2(k+40.,ro)),2.4);
    x=x*1.02+sh*(.4+x);
    float wd=mix(.0014,.008,sq(h2(vec2(k,ro+70.))))+bw*.3;
    sm+=st*(exp(-sq((w-x)/wd))+.10*exp(-abs(w-x)/(wd*7.)));
  }
  float m=smoothstep(.43,.36,abs(fy));
  m*=.8+.4*n2(vec2(w*7.,y*22.));
  float br=.75+.25*n1(t*.5+ro*8.);
  vec3 s=spec(w);
  vec3 c=s*(sm*4.2*br+C*.9*(1.-.8*smoothstep(.4,.7,n1(w*90.+ro*50.))));
  c+=vec3(.9)*sm*sm*.10*s.g;
  return c*m+s*.012;
}`},
tracks:{name:'Bubble chamber',abc:['Particles','Curl','Beading'],def:[.55,.45,.5],glsl:`
vec3 scene(vec2 p,float t,float px){
  float v=0.;float w=px*1.35;
  for(int i=0;i<30;i++){
    float k=float(i);if(k>6.+A*24.)break;
    float c0=t*.022+h1(k*3.7),cy=floor(c0),f=c0-cy;vec2 s=vec2(k,cy);
    float beam=step(h2(s+1.),.45);
    vec2 o=mix(vec2(h2(s+2.)*2.4-1.2,h2(s+3.)*1.6-.8),vec2(-1.95,h2(s+3.)*1.7-.85),beam);
    float a=mix(h2(s+4.)*6.283,(h2(s+4.)-.5)*.16,beam);
    float cu=mix(.10,5.,B*pow(h2(s+5.),2.))*(1.-.93*beam),sg=h2(s+6.)<.5?-1.:1.,R=1./cu;
    vec2 n=sg*vec2(-sin(a),cos(a)),ce=o+n*R,q=p-ce,st=-n;
    float th=mod(sg*(atan(q.y,q.x)-atan(st.y,st.x)),6.28318),L=th*R;
    float len=mix(.5+1.7*h2(s+7.),4.2,beam)*smoothstep(0.,.35,f);
    float Rs=R*(1.-.10*th*(1.-beam));
    float d=abs(length(q)-Rs);
    float be=mix(1.,smoothstep(.25,.75,n1(L/(px*5.)+k*9.))*1.6,B>=0.?C:0.);
    v+=exp(-d*d/(w*w))*be*smoothstep(len,len-.06,L)*smoothstep(1.,.72,f)*(.35+.9*h2(s+8.));
  }
  vec2 g=abs(fract(p*1.25+.5)-.5)/1.25;float cr=smoothstep(px*1.6,px*.6,min(g.x,g.y))*step(max(g.x,g.y),.035);
  float mu=fbm(p*1.6+t*.01);
  vec3 c=vec3(.012,.026,.050)*(.5+1.3*mu)+vec3(.72,.88,1.)*v*1.9+vec3(.8,.35,.25)*cr*.7;
  float bu=pow(h2(floor(p/(px*3.))+floor(t*.5)),70.);
  return c+vec3(.6,.8,1.)*bu*.5;
}`},
oil:{name:'Oil and ink',abc:['Cells','Heat','Dye'],def:[.4,.5,.5],ear:{b:['bass',.22]},glsl:`
vec3 dye(float h){h=fract(h)*4.;vec3 a=vec3(.86,.10,.05),b=vec3(.98,.50,.04),c=vec3(.05,.34,.42),d=vec3(.42,.04,.30);
  vec3 r=mix(a,b,smoothstep(0.,1.,h));r=mix(r,c,smoothstep(1.,2.,h));r=mix(r,d,smoothstep(2.,3.,h));return mix(r,a,smoothstep(3.,4.,h));}
vec2 vor(vec2 q,float t,out float id){
  vec2 i=floor(q),f=q-i;float a=9.,b=9.;id=0.;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),r=h22(i+g);
    vec2 v=g+.5+.42*sin(t*(.3+r.x*.5)+6.283*r)-f;float d=length(v)*(.75+.5*r.y);
    if(d<a){b=a;a=d;id=h2(i+g+3.);}else if(d<b)b=d;}
  return vec2(a,b);}
vec3 scene(vec2 p,float t,float px){
  t*=.5;vec2 fl=vec2(fbm(p*.9+t*.10),fbm(p*.9+7.-t*.09))-.5;
  vec2 q=p+fl*(.5+B*2.);float id,id2;
  vec2 a=vor(q*mix(.9,3.,A),t,id),b=vor(q*mix(2.4,7.,A)+4.,t*1.4,id2);
  float e=a.y-a.x,e2=b.y-b.x;
  float ch=fbm(q*3.+id*20.);
  vec3 c=dye(id*.45+C+.12*ch+t*.012);c=c*(.18+1.35*ch*ch);
  c*=smoothstep(.0,.16,e)*.95+.05;
  c*=mix(1.,smoothstep(.02,.22,e2),.55*step(.5,id2));
  c+=dye(id*.45+C+.1)*exp(-sq((e-.20)/.05))*.35;
  c+=vec3(1.,.92,.8)*smoothstep(.16,.05,b.x)*step(.8,id2)*.35;
  return c*1.75*exp(-dot(p,p)*.22);
}`},
fringes:{name:'Thin film',abc:['Rings','Flow','Thickness'],def:[.45,.5,.4],ear:{b:['mids',.2]},glsl:`
vec3 scene(vec2 p,float t,float px){
  t*=.4;vec2 f=vec2(fbm(p*.8+t*.06),fbm(p*.8+4.-t*.05))-.5;
  vec2 q=p+f*B*2.6;
  float r=dot(q-vec2(.25*sin(t*.07),.1),q-vec2(.25*sin(t*.07),.1));
  float th=.5+C*2.6+r*mix(.4,5.,A)+2.2*(fbm(q*1.1+vec2(0,t*.04))-.5)*(.4+B);
  vec3 w=cos(6.2831*th*vec3(.84,1.,1.24));
  vec3 a=exp(-abs(th)*vec3(.10,.12,.16));
  vec3 c=.5-.5*w*a;c=pow(c,vec3(2.4));c=mix(vec3(dot(c,vec3(.33))),c,.72)*vec3(1.12,.94,.90);
  float sh=smoothstep(.25,.8,fbm(q*1.4+9.));
  return c*(.07+1.15*sh)*vec3(1.05,.92,1.)*exp(-dot(p,p)*.18);
}`},
console:{name:'Console lamps',abc:['Lit','Lamp size','Colours'],def:[.45,.5,.35],ear:{a:['level',.35]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec2 g=vec2(3.2,4.6)*mix(1.5,.75,B);vec2 q=p*g;vec3 c=vec3(0);
  vec2 b0=floor(q);
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
    vec2 i=b0+vec2(x,y),f=q-i-.5;
    float ro=h1(i.y+50.),st=floor(t*.8*(.35+ro)+ro*9.),fr=fract(t*.8*(.35+ro)+ro*9.);
    float dir=ro<.5?-1.:1.;
    float s0=step(h2(vec2(i.x+dir*st,i.y+7.)),A),s1=step(h2(vec2(i.x+dir*(st+1.),i.y+7.)),A);
    float on=mix(s0,s1,smoothstep(.55,1.,fr));
    vec2 a=abs(f)-vec2(.30,.17);float d=length(max(a,0.))+min(max(a.x,a.y),0.)-.07;
    float h=h2(vec2(floor(i.x/4.),i.y)+3.)*mix(.55,1.25,C);
    vec3 k=h<.45?vec3(1.,.74,.46):h<.68?vec3(1.,.30,.07):h<.84?vec3(1.,.07,.05):h<.94?vec3(.35,.80,1.):vec3(.35,1.,.50);
    float fil=.7+.5*exp(-dot(f*vec2(2.,4.),f*vec2(2.,4.)));
    c+=k*(smoothstep(.02,-.05,d)*(on*2.6*fil+.022)+on*.16*exp(-max(d,0.)*6.5));
  }
  return c;
}`},
painted:{name:'Painted film',abc:['Marks','Jitter','Dye'],def:[.5,.4,.3],glsl:`
vec3 ink(float h){vec3 c=.5+.5*cos(6.2831*(h+vec3(0.,.33,.67)));c=c*c;return mix(vec3(dot(c,vec3(.33))),c,.78)*vec3(1.15,.88,.80);}
vec3 scene(vec2 p,float t,float px){
  float k=floor(t*6.),j=B*.12;vec2 q=p;q.y+=t*.12;
  float wob=(n2(vec2(p.y*3.,t*.3))-.5)*.25;
  float s=smoothstep(-.03,.03,p.x+wob+.5*sin(t*.05)),wash=fbm(q*vec2(5.,1.2)+k*.0);
  vec3 a=ink(C+.08*sin(t*.04)),b=ink(C+.38+.08*sin(t*.03+2.));
  vec3 c=mix(a,b,s)*(.03+.42*wash*wash);
  float rough=n2(q*vec2(60.,26.)+k*3.);
  for(int i=0;i<7;i++){
    float f=float(i);if(f>1.+A*6.)break;
    float ju=(h2(vec2(f,k))-.5)*j,x=(f+.5)/7.*3.4-1.7+.12*sin(t*.11+f*2.);
    float ty=mod(f,3.);vec3 m=ink(C+.55+f*.17)*1.7+.12;float v=0.;
    if(ty<.5){float d=abs(p.x-x-ju-.13*sin(q.y*(5.+f)+f+h2(vec2(k,f+4.))*j*9.));v=smoothstep(.030,.018,d+rough*.012);}
    else if(ty<1.5){vec2 g=vec2(p.x-x-ju,(fract(q.y*2.6)-.5)/2.6);g+=(h22(vec2(floor(q.y*2.6),k))-.5)*j*.5;v=smoothstep(.105,.085,length(g)+rough*.03);v-=smoothstep(.05,.035,length(g)+rough*.02);}
    else {float z=abs(fract(q.y*1.8+ju)-.5)*2.;float d=abs(p.x-x-(z-.5)*.24);v=smoothstep(.034,.020,d+rough*.015)*step(.22,fract(q.y*.9+f));}
    c=mix(c,m*(.65+.6*rough),clamp(v,0.,1.)*.95);
  }
  float sc=smoothstep(.93,.99,n2(vec2(p.x*46.,q.y*.8+floor(t*2.)*9.)));
  return c+vec3(1.,.95,.85)*sc*.5*A;
}`},
};
