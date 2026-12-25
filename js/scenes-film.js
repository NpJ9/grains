// Pictures after the abstract film-makers. Same rules as scenes.js, plus two ways to hear:
//   ear(x, age)  live spectrum, x 0 low notes .. 1 high notes, age 0 now .. 1 about 2.5 seconds ago
//   wav(x)       live waveform, x 0..1, returns -1..1
// With no music playing both are filled with a slow made-up signal, so the pictures still move.

const FILM_DYES = `
vec3 dyeRun(float h){vec3 c=.5+.5*cos(6.2831*(h+vec3(0.,.31,.60)));c*=c;return mix(vec3(dot(c,vec3(.33))),c,.86)*vec3(1.15,.90,.92);}
vec3 gouache(float k){k=mod(floor(k),6.);
  return k<.5?vec3(.86,.11,.035):k<1.5?vec3(.035,.11,.58):k<2.5?vec3(.93,.50,.06):k<3.5?vec3(.02,.33,.20):k<4.5?vec3(.92,.84,.64):vec3(.66,.09,.27);}
`;

Object.assign(SCENES,{
dots:{name:'Turning dots',by:'John Whitney',abc:['Points','Dot size','Colour'],def:[.5,.45,.55],ear:{b:['bass',.3]},glsl:FILM_DYES+`
// Point i turns i times as fast as the first, so the crowd keeps falling into step at simple fractions.
vec3 scene(vec2 p,float t,float px){
  float N=floor(mix(36.,190.,A)),r=length(p)/.96,th=atan(p.y,p.x),T=t*.0085+.0021;
  float i0=floor(r*N);vec3 c=vec3(0);
  for(int k=-6;k<=6;k++){
    float i=i0+float(k);if(i<1.||i>N)continue;
    float f=i/N,R=f*.96,a=mod(th-i*T*(1.+0.)+3.14159*0.,PI);
    float e=ear(f,0.),s=mix(.005,.032,B)*(.45+.75*f)*(.75+1.1*e);
    float da=min(a,PI-a),d=length(vec2(da*length(p),length(p)-R));
    vec3 k3=dyeRun(C+f*.8+t*.004)+.08;
    c+=k3*(smoothstep(s+px,s-px,d)*(1.2+2.2*e)+.10*exp(-d*d/(s*s*7.)));
    float tr=PI-a;c+=k3*.28*exp(-tr*7.)*smoothstep(s*.5+px,s*.5-px,abs(length(p)-R));
  }
  return c;
}`},
curves:{name:'Harmonic curves',by:'John Whitney',abc:['Lobes','Fold','Colour'],def:[.3,.5,.1],ear:{b:['mids',.35]},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  float r=length(p)+1e-4,th=atan(p.y,p.x),n=floor(2.+A*6.),T=t*.013;vec3 c=vec3(0);
  float w=wav(abs(th)/PI)*.035;
  for(int i=0;i<30;i++){
    float f=float(i)/29.,ph=f*30.*T,a=n*th+ph,b=2.*n*th-ph*1.7;
    float R=.50+.27*sin(a)+.17*B*sin(b)+(f-.5)*.24*cos(T*3.)+w;
    float g=n*(.27*cos(a)+.34*B*cos(b))/r,d=abs(r-R)/sqrt(1.+g*g);
    float e=ear(f,0.);
    c+=dyeRun(C+f*.55+t*.003)*(exp(-d*d/(px*px*1.7))*(.55+1.1*e)+.035*exp(-d*28.));
  }
  return c;
}`},
squares:{name:'Following squares',by:'John Whitney',abc:['Followers','Spacing','Colour'],def:[.6,.45,.62],ear:{b:['bass',.2]},glsl:FILM_DYES+`
float box(vec2 q,float s){vec2 a=abs(q)-s;return abs(length(max(a,0.))+min(max(a.x,a.y),0.));}
vec3 scene(vec2 p,float t,float px){
  vec3 c=vec3(0);float N=8.+A*30.;
  for(int i=0;i<38;i++){
    float k=float(i);if(k>N)break;float f=k/N,s=t*.085-k*mix(.010,.085,B);
    vec2 o=vec2(1.05*sin(s*3.+.4),.62*sin(s*2.));float z=.5+.5*sin(s*1.0+1.),S=mix(.055,.20,z);
    vec2 q=rot(s*1.5)*(p-o),v=rot(s*2.)*vec2(S*.55,0.);
    float e=ear(f*.8,0.),w=px*px*1.5;
    float d=box(q,S),d2=box(q-v,S);
    c+=dyeRun(C+f*.45+t*.004)*(1.-f*.75)*((exp(-d*d/w)*1.5+exp(-d2*d2/w)*.6)*(.6+1.2*e)+.05*exp(-min(d,d2)*34.));
  }
  return c;
}`},
batik:{name:'Circle and square',by:'Harry Smith',abc:['Figures','Rings','Batik'],def:[.6,.5,.5],ear:{b:['bass',.25]},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  float sp=h2(floor(p/(px*2.5))+floor(t*3.)),wash=fbm(p*2.4+3.),cr=1.-abs(2.*fbm(p*3.4+9.)-1.);
  vec2 ro=(vec2(fbm(p*16.),fbm(p*16.+40.))-.5)*.022;
  vec3 c=mix(vec3(.012,.012,.045),vec3(.10,.018,.03),smoothstep(.35,.7,wash))*(.6+.9*wash);
  for(int i=0;i<8;i++){
    float k=float(i);if(k>1.+A*7.)break;
    float u=t*.055+h1(k*7.3+2.),y=floor(u),f=u-y;vec2 s=vec2(k,y);
    vec2 o=k<.5?vec2(0):vec2(floor(h2(s+1.)*5.)-2.,floor(h2(s+2.)*3.)-1.)*vec2(.62,.55);
    float R=(k<.5?.86:mix(.16,.46,h2(s+3.)))*(1.+.16*ear(h2(s+9.),0.));
    vec2 q=rot((h2(s+4.)-.5)*t*.12+.785*floor(h2(s+5.)*2.))*(p-o)+ro;float ty=h2(s+6.);
    float d=ty<.50?length(q):ty<.82?max(abs(q.x),abs(q.y)):max(abs(q.x)*.866+q.y*.5,-q.y);
    float gr=smoothstep(0.,.34,f),ho=smoothstep(.62,1.,f),e=px*1.5+.004;
    float m=smoothstep(R*gr+e,R*gr-e,d)*smoothstep(R*ho-e,R*ho+e,d+1e-4);
    float x=d/R*(1.+floor(1.+B*6.))-t*.10*(ty-.5)*2.,b=floor(x),g=fract(x),w=e/R*(2.+B*6.);
    float id=floor(h2(s+7.)*6.);
    vec3 a=gouache(id+b*2.+step(3.,mod(b,6.))),a2=gouache(id+(b+1.)*2.+step(3.,mod(b+1.,6.)));
    vec3 v=mix(a,a2,smoothstep(1.-w,1.,g));
    v*=(.45+.95*fbm(q*7.+id))*(1.-.75*C*smoothstep(.90,.985,cr));
    v*=mix(1.,.35+.9*step(.35,sp),C*.45);
    c=mix(c,v*1.25,m*.96);
  }
  return c;
}`},
soundtrack:{name:'Drawn soundtrack',by:'Norman McLaren',abc:['Columns','Stripes','Colour'],def:[.4,.45,.2],ear:{},glsl:FILM_DYES+`
// The optical soundtrack as the picture: stripe spacing is pitch, stripe length is loudness.
vec3 scene(vec2 p,float t,float px){
  float N=floor(1.+A*9.),W=3.3/N,u=(p.x+1.65)/W,k=floor(u),fx=fract(u)-.5,hold=floor(t*.05);
  vec3 bg=gouache(h2(vec2(k,hold)+3.)*6.+C*6.);
  if(k<0.||k>=N)return vec3(.012);
  float x=(k+.5)/N,age=clamp(.5-p.y*.5,0.,1.)*.75,e=ear(x*.85+.04,age);
  e=smoothstep(.12,.95,e);
  float q=mix(5.,34.,x)*mix(.5,1.7,B),y=p.y*q-t*1.1*0.-t*(1.+x*1.5);
  float aa=px*q*1.2+.05,du=mix(.22,.62,e),s=abs(fract(y)-.5)*2.;
  float st=smoothstep(du+aa,du-aa,s),wd=mix(.10,.47,e),m=st*smoothstep(wd+px/W*1.5,wd-px/W*1.5,abs(fx));
  float id=h2(vec2(k,hold)+3.)*6.+C*6.;
  vec3 fg=gouache(id+2.+floor(h2(vec2(k,hold)+8.)*3.));
  float paper=.72+.45*fbm(p*vec2(7.,9.)+k*4.);
  vec3 c=mix(bg*.34,fg*1.35,m)*paper;
  return c*mix(.12,1.,smoothstep(.5,.5-px/W*4.-.006,abs(fx)));
}`},
lines:{name:'Gliding lines',by:'Norman McLaren',abc:['Lines','Crossing','Colour'],def:[.5,.3,.34],ear:{b:['mids',.2]},glsl:FILM_DYES+`
float ln(vec2 p,float t,float px,float seed){
  float v=0.;
  for(int i=0;i<16;i++){
    float k=float(i);if(k>1.+A*15.)break;
    float a=t*(.045+.0052*k),x=1.62*sin(a+seed)*cos(a*.37+k*.05*seed);
    x+=wav(fract(p.y*.22+.5+k*.03))*.028*(.4+2.*ear(k/16.,0.));
    float d=abs(p.x-x);v+=exp(-d*d/(px*px*2.2))*(.85+1.2*ear(k/16.,0.))+.030*exp(-d*24.);
  }
  return v;}
vec3 scene(vec2 p,float t,float px){
  float g=.5+.5*p.y+.35*(fbm(p*.8+t*.02)-.5);
  vec3 bg=mix(dyeRun(C+t*.0035),dyeRun(C+.20+t*.0028),g)*.17*(.6+.8*fbm(p*vec2(3.,1.5)+7.));
  float a=ln(p,t,px,1.),b=ln(p.yx*vec2(1.55,1.),t+40.,px*1.5,1.7)*smoothstep(0.,.25,B)*(.3+B);
  return bg+vec3(1.,.93,.80)*a*1.5+mix(vec3(1.),dyeRun(C+.5),.55)*b*1.3;
}`},
engraved:{name:'Engraved sparks',by:'Norman McLaren',abc:['Sparks','Size','Afterimage'],def:[.55,.5,.5],ear:{a:['hit',.6]},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=vec3(.004,.004,.008);float fr=floor(t*10.);
  for(int i=0;i<7;i++){
    float k=float(i),u=t*(.42+.11*h1(k+4.))+h1(k*3.1),y=floor(u),f=u-y;vec2 s=vec2(k,y);
    if(h2(s+1.)>.12+A*.88)continue;
    vec2 o=(h22(s+2.)-.5)*vec2(2.7,1.5);float S=mix(.16,.85,B)*mix(.5,1.2,h2(s+3.));
    vec2 q=rot(h2(s+4.)*6.28+f*.5)*(p-o)/S;if(dot(q,q)>1.7)continue;
    q+=(h22(vec2(fr,k))-.5)*.035;
    float r=length(q),a=atan(q.y,q.x),ty=h2(s+5.),w=px/S*1.5+.010,v=0.,gr=smoothstep(0.,.16,f);
    float jag=n2(q*13.+fr)*.10;
    if(ty<.36){float n=floor(5.+h2(s+6.)*8.),z=abs(mod(a*n/6.2831+.5,1.)-.5)/n*6.2831*r;
      float L=gr*(.55+.45*h1(floor(a*n/6.2831+.5+n)+k));v=smoothstep(w*1.6,w*.4,z+jag*.12)*step(.12,r)*smoothstep(L,L-.05,r);
      v+=smoothstep(w*2.,w*.5,abs(r-.12));}
    else if(ty<.62){float z=abs(fract(r*3.6-a/6.2831)-.5)/3.6;v=smoothstep(w*1.4,w*.4,z+jag*.10)*smoothstep(gr*.85,gr*.85-.04,r);}
    else if(ty<.84){float x=q.x+.18*sin(q.y*3.+k);v=smoothstep(w*1.5,w*.4,abs(x)+jag*.1)*step(abs(q.y),gr*.9);
      float yb=q.y*9.,l=.42*(1.-abs(q.y))*gr;float z=abs(fract(yb-abs(x)*6.)-.5)/9.;v+=smoothstep(w*1.2,w*.3,z+jag*.08)*step(abs(x),l)*step(abs(q.y),gr*.9);}
    else {float n=3.+floor(h2(s+6.)*4.);float z=abs(r-gr*(.55+.28*cos(a*n+k)))*.8;v=smoothstep(w*1.6,w*.4,z+jag*.12)+.6*smoothstep(w*1.4,w*.3,abs(r-gr*.24));}
    float env=exp(-f*4.2)*3.4,af=exp(-f*2.)*.75*C*smoothstep(.15,.4,f);
    vec3 h=dyeRun(h2(s+7.));
    c+=clamp(v,0.,1.4)*(mix(vec3(1.,.95,.86),h,.55)*env+h.gbr*af);
    c+=h*env*.05*exp(-r*r*3.);
  }
  return c;
}`},
forms:{name:'Soft forms',by:'Walter Ruttmann',abc:['Forms','Softness','Tint'],def:[.55,.5,.12],ear:{b:['mids',.25]},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  vec3 b0=dyeRun(C+.52+t*.0016);vec3 c=mix(b0,vec3(.5,.42,.36),.6)*.030*(1.2+p.y*.5);float so=mix(.02,.34,B);
  for(int i=0;i<7;i++){
    float k=float(i);if(k>1.+A*6.)break;
    float h=h1(k*5.7+1.),w=t*(.075+.04*h)+h*6.283,side=mod(k,2.)*2.-1.;
    vec2 o=vec2(side*(1.25+.25*sin(w*.7)),-.9+1.8*h1(k*2.3))+vec2(-side*(.9+.5*sin(w)),.55*cos(w*1.1))*(.6+.4*sin(w*.5));
    float R=mix(.38,.98,h1(k+9.))*(1.+.22*ear(h,0.)),a=w*.8+k;
    vec2 q=rot(a)*(p-o);q.y*=mix(1.,1.7,h1(k+3.));q.x+=q.y*q.y*.7*side;
    float d=length(q)-R,cu=length(q-vec2(R*(.95+.35*sin(w*.6)),R*.16))-R*.80;
    float m=smoothstep(px*2.+.006,-so*R*1.6-.006,d)*smoothstep(-px*2.-.004,so*R*1.9+.008,cu);
    float sh=mix(.30,1.,smoothstep(-R,R*.4,-q.x));
    vec3 tint=dyeRun(C+(h-.5)*.22+(k>3.5?.45:0.));
    c=c*(1.-m*.55)+tint*m*sh*1.5;
  }
  return c;
}`},
slats:{name:'Shutters',by:'Walter Ruttmann',abc:['Bars','Softness','Tint'],def:[.4,.45,.08],ear:{},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  float N=floor(2.+A*13.),cut=.75*sin(t*.045),s=step(cut,p.x),y=(p.y*.5+.5)*N+s*.5*sin(t*.06),k=floor(y),f=fract(y);
  float w=t*.22+k*(.45+.25*sin(t*.02))*(s*2.-1.)+s*2.1;
  float open_=.5+.5*sin(w);open_=open_*open_*(3.-2.*open_);
  open_=clamp(open_*.82+.55*(ear((k+.5)/N*.8,0.)-.35),0.,1.);
  float aa=px*N*.6+.01,so=mix(.02,1.,B);
  float up=mod(k+s,2.),g=up<.5?f:1.-f;
  float m=smoothstep(open_+aa,open_-aa,g)*mix(1.,smoothstep(0.,1.,g/max(open_,.02)),so);
  float ed=smoothstep(0.,.03+so*.25,abs(p.x-cut));
  vec3 a=dyeRun(C+t*.0015),b=dyeRun(C+.44+t*.0015);
  vec3 c=mix(b*.030,mix(a,vec3(1.,.90,.72),.30)*1.15,m*mix(.35,1.,ed));
  float sw=exp(-sq((p.x-1.8*sin(t*.09))*2.2));
  return c*(.55+.75*sw)+a*.012;
}`},
inner:{name:'Inner eye',by:'Jordan Belson',abc:['Orb','Halos','Colour'],def:[.4,.5,.62],ear:{a:['bass',.3],b:['highs',.3]},glsl:FILM_DYES+`
vec3 scene(vec2 p,float t,float px){
  float r=length(p)+1e-4;vec2 u=p/r;float R=mix(.10,.52,A);
  float g=fbm3(vec3(u*2.2,r*1.5-t*.09)),g2=fbm3(vec3(u*6.5+g*1.4,r*3.6-t*.16));
  float e=ear(clamp(r*.62,0.,1.),0.);
  float o=max(0.,r-R),i=clamp(r/R,0.,1.);
  vec3 a=dyeRun(C+r*.22-t*.0045),b=dyeRun(C+.38+r*.14-t*.003);
  vec3 c=a*exp(-o*2.3)*(.10+1.15*g*g2*1.7)*(.7+.9*e);
  c+=b*pow(g2,3.)*exp(-o*1.1)*.85*smoothstep(0.,.4,o);
  float k=r*mix(9.,20.,B)-t*.16+(g-.5)*.8,ri=exp(-sq((fract(k)-.5)*mix(9.,5.,B)));
  c+=mix(a,vec3(1.,.90,.74),.45)*ri*B*(.12+1.0*e)*exp(-o*1.7)*smoothstep(0.,.10,o);
  float in_=smoothstep(R+.02,R-.02,r),gl=fbm3(vec3(p*3.2/R*.35,t*.10));
  vec3 orb=mix(vec3(1.,.93,.80)*1.9,b*1.5,smoothstep(.0,.95,i+(gl-.5)*.7))*(.55+.8*gl);
  orb*=mix(1.,.28,smoothstep(.75,1.,i));
  c=mix(c,orb,in_*.92)+mix(a,vec3(1.),.4)*exp(-abs(r-R)*42.)*.75;
  vec2 q=vec2(atan(p.y,p.x)*48./6.2831,log(r)*7.6-t*.10),z=fract(q)-.5;
  c+=a*smoothstep(.16,.05,length(z))*.32*B*exp(-o*1.0)*(1.-in_)*smoothstep(.0,.25,o);
  return c;
}`},
scratch:{name:'Free scratches',by:'Len Lye',abc:['Lines','Zigzag','Nerves'],def:[.5,.45,.45],ear:{b:['bass',.5],c:['hit',.3]},glsl:`
vec3 scene(vec2 p,float t,float px){
  float k=floor(t*9.),v=0.;float N=floor(2.+A*12.);
  for(int i=0;i<14;i++){
    float j=float(i);if(j>=N)break;
    float grp=floor(j/4.),a=t*(.55+.16*grp)+j*1.05+grp*1.7,z=sin(a);
    float cx=(grp-floor((N-1.)/4.)*.5)*.78+.10*sin(t*.13+grp*2.);
    float H=mix(.35,.95,h1(j*3.+floor(t*.08+h1(j)))),yy=p.y-.12*sin(t*.2+j);
    float lean=.30*sin(t*.17+j*.9),jt=(h2(vec2(j,k))-.5)*C*.045;
    float zz=(n1(yy*7.+j*13.+k*C*.18)-.5)*.34*B+(n1(yy*26.+j*7.+k*3.)-.5)*.035*C+wav(clamp(yy*.42+.5,0.,1.))*(.04+.24*B)*(.35+.65*h1(j+2.));
    float x=cx+(.27+.12*h1(j+5.))*cos(a)+lean*yy*z+zz+jt;
    float w=px*mix(1.0,3.4,.5+.5*z)*(.6+.8*n1(yy*17.+k+j*3.)),d=abs(p.x-x)*.80;
    float br=smoothstep(.20,.34,n1(yy*9.+j*17.+k*1.7));
    v=max(v,smoothstep(w+px,w-px*.6,d)*smoothstep(H,H-.03,abs(yy))*br*mix(.35,1.35,.5+.5*z));
  }
  float dust=step(.9985,h2(floor(p/(px*3.))+k*7.));
  return vec3(1.,.965,.90)*(v*1.7+dust*.30)+vec3(.004);
}`},
});

const FILMMAKER_REELS=[
reel('Music box','Whole-number motion, after John Whitney',[
  L('dots',{a:.55,b:.45,c:.55},{turn:['m1',.2],c:['m2',.3]},{seed:71}),
  L('curves',{level:.3,a:.2,b:.4,c:.65,size:1.25},{},{seed:30})],
  {echo:{trail:.45,zoom:.05},hal:{glow:1,rad:.5,warm:.4,knee:.1},stock:{type:3,amt:.5,con:1.1,fade:.2},disp:{amt:.12,rad:1}}),
reel('Harmonic series','Curves that part and rejoin, after John Whitney',[
  L('curves',{a:.3,b:.5,c:.05,size:1.15},{b:['m1',.5],c:['m2',.3],turn:['m1',.1]},{seed:48})],
  {echo:{trail:.6,zoom:.2,twist:.15,hue:.25},hal:{glow:1.1,rad:.6,warm:.45,knee:.1},stock:{type:2,amt:.5},disp:{amt:.18,rad:1}}),
reel('Follow the leader','A train of squares, after John Whitney',[
  L('squares',{a:.75,b:.4,c:.6},{b:['m1',.4],c:['m2',.3]},{seed:26}),
  L('squares',{level:.55,a:.6,b:.5,c:.05,size:1.5,mir:3},{b:['m2',.3]},{seed:140})],
  {echo:{trail:.5,zoom:.1},hal:{glow:1.1,rad:.5,warm:.5,knee:.1},stock:{type:1,amt:.5,fade:.2}}),
reel('Heaven and earth','Batik circles and squares, after Harry Smith',[
  L('batik',{a:.75,b:.5,c:.6},{turn:['m1',.04]},{seed:37}),
  L('nebula',{level:.18,a:.5,c:.3},{},{seed:15})],
  {stock:{type:2,amt:.75,con:1.1,fade:.15},hal:{glow:.45,rad:.5},proj:{weave:.5,flick:.3},dust:{dust:.5,scr:.35,hair:.3},grain:{amt:.44,size:1.6}}),
reel('Alchemist','Hand-dyed shapes in a turning mirror, after Harry Smith',[
  L('batik',{a:.6,b:.7,c:.4,mir:4,seg:8,size:1.2},{mang:['m1',.2],x:['m2',.25]},{seed:90}),
  L('painted',{level:.25,a:.4,c:.3,mir:4,seg:4},{mang:['m1',-.2]},{seed:8})],
  {stock:{type:1,amt:.7,fade:.25},hal:{glow:.6,rad:.6},proj:{weave:.45,flick:.25},dust:{dust:.45,scr:.3,hair:.2}}),
reel('Drawn sound','You see what you hear, after Norman McLaren',[
  L('soundtrack',{a:.45,b:.45,c:.2},{},{seed:12})],
  {stock:{type:2,amt:.7,con:1.05,fade:.15},hal:{glow:.45,rad:.4},proj:{weave:.45,flick:.25},dust:{dust:.4,scr:.3,hair:.2}}),
reel('Lines, gliding','Drifting verticals, after Norman McLaren',[
  L('lines',{a:.6,b:.3,c:.34},{b:['m1',.5],c:['m2',.3]},{seed:55})],
  {hal:{glow:1,rad:.6,warm:.5,knee:.3},stock:{type:3,amt:.6,fade:.2},echo:{trail:.3,zoom:0},proj:{weave:.4,flick:.2}}),
reel('Blink','Engraved into black film, after Norman McLaren',[
  L('engraved',{a:.6,b:.55,c:.7},{},{seed:21}),
  L('oil',{level:.035,a:.2,b:.8,c:.6},{},{seed:9})],
  {echo:{trail:.35,zoom:.1,hue:.3},hal:{glow:1.2,rad:.5,warm:.5,knee:.1},stock:{type:2,amt:.5},dust:{dust:.4,scr:.3,hair:.1}}),
reel('Play of light','Tinted shapes that swing and lean, after Walter Ruttmann',[
  L('forms',{a:.65,b:.5,c:.10},{c:['m1',.2],b:['m2',.3]},{seed:34})],
  {hal:{glow:.7,rad:.7,warm:.6},stock:{type:1,amt:.6,con:1.15,fade:.25},proj:{weave:.6,flick:.45},dust:{dust:.6,scr:.6,hair:.3},grain:{amt:.55,size:1.9,col:.1}}),
reel('Opus','Bars opening and closing, after Walter Ruttmann',[
  L('slats',{a:.4,b:.5,c:.08},{b:['m2',.4]},{seed:18}),
  L('forms',{level:.4,a:.3,b:.7,c:.1},{},{blend:4,seed:70})],
  {stock:{type:5,amt:.75,con:1.15,fade:.2},hal:{glow:.6,rad:.6,warm:.4},proj:{weave:.6,flick:.45},dust:{dust:.6,scr:.65,hair:.3},grain:{amt:.55,size:1.9,col:.05}}),
reel('Samadhi','Light behind closed eyes, after Jordan Belson',[
  L('inner',{a:.38,b:.5,c:.62},{a:['m1',.3],c:['m2',.4]},{seed:63}),
  L('nebula',{level:.22,a:.5,b:.3,c:.2,mir:4,seg:10},{mang:['m1',.3]},{seed:200})],
  {hal:{glow:1.2,rad:.8,warm:.5,knee:.1},focus:{amt:.14,edge:.4,breath:.5},echo:{trail:.4,zoom:.3},stock:{type:3,amt:.5,fade:.2},disp:{amt:.12,rad:1}}),
reel('Free scratches','A needle on black leader, after Len Lye',[
  L('scratch',{a:.6,b:.45,c:.45},{},{seed:29})],
  {stock:{type:5,amt:1,con:1.2,fade:.12},hal:{glow:.55,rad:.4,warm:.2},proj:{weave:.55,flick:.35},dust:{dust:.5,scr:.4,hair:.2},grain:{amt:.5,size:1.7,col:0}}),
reel('Dye box','Scratches over painted colour, after Len Lye',[
  L('painted',{a:.8,b:.6,c:.10,speed:.8},{c:['m1',.35]},{seed:41}),
  L('scratch',{level:.8,a:.3,b:.6,c:.4},{},{blend:0,seed:80}),
  L('batik',{level:.35,a:.3,b:.6,c:.7},{},{blend:0,seed:14})],
  {stock:{type:2,amt:.85,con:1.1,fade:.12},hal:{glow:.4},proj:{weave:.6,flick:.3},dust:{dust:.5,scr:.4,hair:.3}}),
];
FILMMAKER_REELS.forEach(r=>r.group='film');
REELS.push(...FILMMAKER_REELS);

// A video or photograph of your own, used by clips on the timeline. The curve undoes the print
// stage in the engine's out pass, so a clip with no effects looks the way it was filmed.
SCENES.own={own:1,name:'Your file',abc:['Fill the frame','Contrast','Soft edges'],def:[1,.5,0],glsl:`
vec3 scene(vec2 p,float t,float px){
  float as=uRes.x/uRes.y,s=mix(min(as/uMA,1.),max(as/uMA,1.),A);vec2 u=p/(vec2(uMA,1.)*s),e=1.-abs(u);
  if(min(e.x,e.y)<=0.)return vec3(0);
  vec3 y=pow(texture(uMedia,vec2(u.x,-u.y)*.5+.5).rgb,vec3(2.2));
  if(abs(B-.5)>.004)y=.18*pow(max(y,1e-5)/.18,vec3(exp2((B-.5)*2.)));
  y=min(y/1.03,.94);vec3 x=(y+sqrt(y*y+.18*y))*.5,c=-log(1.-min(x,.985))/1.1;
  return C>.002?c*smoothstep(0.,C*.8,e.x*uMA*s)*smoothstep(0.,C*.8,e.y*s):c;
}`};
