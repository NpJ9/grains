// Shapes in motion: pictures after particular films by Oskar Fischinger, Norman McLaren and Len Lye. Few shapes, flat colour, a lot of dark.
// Same rules as scenes.js. All of them take a palette.
const SHAPE_INK=LAB_LIGHT+`
float paper(vec2 p){return .80+.34*fbm(p*vec2(13.,17.));}
vec3 ink(float h){vec3 c=lamp(h);return c*(.62+.25*step(dot(c,vec3(.3,.6,.1)),.35));}
`;
Object.assign(SCENES,{
kreise:{name:'Rings opening',by:'Oskar Fischinger',group:'shapes',abc:['Circles','Rings','Gaps'],def:[.4,.45,.3],pal:7,ear:{b:['mids',.15]},glsl:SHAPE_INK+`
// After Kreise, 1933
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.45;float n=2.+floor(B*7.99);
  for(int i=0;i<9;i++){
    float K=float(i);if(K>.6+A*8.)break;
    float T=15.+9.*h1(K*3.1),u=t/T+h1(K*7.7+.3),y=floor(u),f=u-y;vec2 s=vec2(K,y);
    float R=(.40+.85*h2(s+1.))*(1.-exp(-f*3.4)),a0=h2(s+4.)*6.28;
    vec2 q=p-vec2((h2(s+2.)-.5)*2.5,(h2(s+3.)-.5)*1.2)-.22*vec2(cos(a0+f*2.4),sin(a0+f*2.4));
    float r=length(q);if(r>R)continue;
    float x=r/R*n,k=floor(x),g=x-k,ht=h2(s+vec2(k,5.)),w=mix(.42,.96,h2(s+vec2(k,8.))),aa=px*n/R*1.3;
    float an=fract(atan(q.y,q.x)/6.28318+ht+(ht-.5)*t*.035),opn=clamp((f-.035*k)*3.6,0.,1.),full=mix(1.004,1.-.8*h2(s+vec2(k,11.)),step(h2(s+vec2(k,13.)),C)*.9);
    float arc=smoothstep(opn*full+.003/(r+.02),opn*full,an);
    float m=step(.24,ht)*arc*smoothstep(aa,0.,abs(g-.5)-w*.5)*smoothstep(0.,.07,f)*smoothstep(1.,.74,f);
    c=mix(c,ink(ht*.9+K*.13)*(.55+1.05*ear(k/n,0.)),m*.93);}
  return c*paper(p)*1.15;}`},
allegretto:{name:'Diamonds',by:'Oskar Fischinger',group:'shapes',abc:['Diamonds','Circles behind','Echoes'],def:[.45,.35,.5],pal:3,ear:{b:['bass',.3]},glsl:SHAPE_INK+`
// After Allegretto, 1936
vec3 scene(vec2 p,float t,float px){
  vec2 o=vec2(.45*sin(t*.045),.12*cos(t*.06));float r=length(p-o),b=floor(r*(2.2+B*3.)-t*.10),bf=fract(r*(2.2+B*3.)-t*.10);
  vec3 c=uPal[0]*.5+mix(ink(h1(b*1.7+3.)),ink(h1(b*1.7+4.7)),smoothstep(1.-px*8.,1.,bf))*B*.42*exp(-r*.55)*(.6+.8*ear(clamp(r*.5,0.,1.),0.));
  for(int i=0;i<13;i++){
    float K=float(i);if(K>.6+A*12.)break;
    float T=17.+13.*h1(K*2.3),u=t/T+h1(K*5.9+.7),y=floor(u),f=u-y;vec2 s=vec2(K,y);float dir=h2(s)<.5?-1.:1.,sz=mix(.10,.36,pow(h2(s+3.),1.6))*(1.+.30*ear(h2(s+6.),0.)),sl=(h2(s+5.)-.5)*1.1;
    vec3 k=ink(h2(s+7.)),k2=ink(h2(s+7.)+.28);float el=mix(.55,1.,h2(s+8.));
    for(int j=4;j>=0;j--){float J=float(j);if(J>C*4.99)continue;
      float g=f-J*.022,x=dir*mix(-2.5,2.5,g);vec2 q=p-vec2(x,(h2(s+4.)-.5)*1.5+sl*(g-.5)*1.4);q=vec2(q.x/el,q.y);float S=sz*(1.-J*.13),d=abs(q.x)+abs(q.y)-S,e=px*1.6;
      if(j==0){c=mix(c,k,smoothstep(e,-e,d));c=mix(c,k2,smoothstep(e,-e,d+S*.52));}
      else c=mix(c,mix(k,k2,J*.25),smoothstep(e,-e,abs(d+.004)-.0045)*(1.-J*.19));}}
  return c*paper(p)*1.2;}`},
quadrate:{name:'Flying squares',by:'Oskar Fischinger',group:'shapes',abc:['Squares','Size','Twist'],def:[.5,.45,.4],pal:7,ear:{b:['bass',.35]},glsl:SHAPE_INK+`
// After Quadrate, 1934. Found from the front backwards, so the first one hit is the one you see
vec3 scene(vec2 p,float t,float px){
  float T=t*.16,st=floor(T),u=T-st,gap=mix(.55,.13,A),tw=mix(.10,1.15,C);vec2 q=p-vec2(.30*sin(t*.05),.16*sin(t*.037));
  vec3 bg=uPal[0]*.5;
  for(int i=0;i<34;i++){
    float K=float(i),z=(K+1.-u)*gap+.22,id=K+st,a=id*tw+t*.03;if(z>6.)break;
    vec2 o=(1.02+.45*B)*vec2(cos(a),sin(a)*.8)/z;float s=mix(.09,.40,B)/z*(1.+.30*ear(fract(id*.137),0.));vec2 d=abs(rot(a*.5)*(q-o))-s;float e=px*1.4,m=smoothstep(e,-e,max(d.x,d.y));
    if(m>.01){float fog=exp(-z*.42)*smoothstep(.22,.42,z);vec3 k=ink(fract(id*.071)),k2=ink(fract(id*.071)+.22);float in_=smoothstep(e,-e,max(d.x,d.y)+s*.42);
      vec3 v=mix(k,k2,in_*step(.45,h1(id*3.7)));bg=mix(bg,v*(.12+1.25*fog),m*smoothstep(.22,.34,z));if(m>.99&&z>.34)break;}}
  return bg*paper(p)*1.15;}`},
mopaint:{name:'Painted spirals',by:'Oskar Fischinger',group:'shapes',abc:['Spirals','Dabs','Brush marks'],def:[.45,.5,.5],pal:3,ear:{a:['level',.12]},glsl:SHAPE_INK+`
// After Motion Painting No. 1, 1947: each spiral is painted dab by dab, stays a while, and is painted over
vec3 scene(vec2 p,float t,float px){
  float fl=fbm(p*.9+3.)*5.,br=n2(rot(fl)*p*vec2(9.,70.)),b2=n2(rot(fl*.7+1.)*p*vec2(120.,16.));
  vec3 c=(uPal[0]*1.1+uPal[2]*.022+uPal[4]*.03*fbm(p*1.4+9.))*(.55+.9*mix(.5,br*.6+b2*.4,C));
  for(int i=0;i<11;i++){
    float K=float(i);if(K>.6+A*10.)break;
    float T=38.+20.*h1(K*4.7),u=t/T+h1(K*9.1+.2),y=floor(u),f=u-y;vec2 s=vec2(K,y),o=vec2((h2(s+1.)-.5)*3.1,(h2(s+2.)-.5)*1.6);float Rm=mix(.20,.62,h2(s+3.)),gap=mix(.036,.078,h2(s+4.)),w=h2(s+5.)<.5?-1.:1.;
    vec2 q=p-o;float r=length(q);if(r>Rm+gap)continue;
    float th=fract(w*atan(q.y,q.x)/6.28318+h2(s+6.)),k=floor(r/gap-th+.5),S=k+th;if(k<0.)continue;
    float far=abs(r/gap-S),N=Rm/gap,prog=clamp(f*2.3,0.,1.);prog=sqrt(prog)*N;
    float L=3.14159*gap*S*S,dl=mix(.030,.095,B),dab=floor(L/dl),hd=h2(vec2(dab,K+y*7.)),fd=fract(L/dl)-.5;
    float edge=.40-.10*hd-.22*fd*fd*4.*.5+.16*(br-.5)*C,m=smoothstep(edge+px/gap*1.5,edge-px/gap,far)*smoothstep(prog,prog-.12,S)*smoothstep(1.,.86,f);
    vec3 v=mix(ink(h2(s+7.)+.10*sin(S*.8)),ink(h2(s+8.)),step(.72,hd));
    v*=(.62+.55*mix(.5,b2,C))*(.8+.35*hd)*(1.+1.4*smoothstep(1.2,.0,prog-S)*step(prog,N-.01));
    c=mix(c,v*(.75+.8*ear(S/N,0.)),m*.96);}
  return c*1.25;}`},
poem:{name:'Paper moons',by:'Oskar Fischinger',group:'shapes',abc:['Discs','Size','Depth'],def:[.35,.5,.6],pal:10,ear:{b:['bass',.25]},glsl:SHAPE_INK+`
// After An Optical Poem, 1938: paper discs on threads, with their shadows
vec3 scene(vec2 p,float t,float px){
  vec3 c=(uPal[0]*1.3+uPal[1]*.03)*(1.1-.5*length(p-vec2(-.4,.5)))*paper(p*.7);
  for(int i=0;i<14;i++){
    float K=float(i);if(K>.6+A*13.)break;
    float z=(K+.5)/14.,h=h1(K*3.3+1.),g=h1(K*6.1+2.),v=.045+.05*g;vec2 o=vec2(1.25*sin(t*v+h*6.28),.62*sin(t*v*1.31+g*6.28));
    float R=mix(.07,.46,B)*(.35+1.1*z*(.4+.9*h))*(1.+.22*ear(g,0.)),dp=C*(.03+.16*z);
    vec2 q=p-o,sh=q-dp*vec2(.8,-1.);float e=px*1.5;c*=1.-.62*smoothstep(R*(1.+C*.5)+.012,R*(1.-C*.35)-.01,length(sh))*step(.01,C);
    float r=length(q),m=smoothstep(e,-e,r-R),n=1.+floor(h1(K*8.7)*3.);vec3 k=ink(h);
    float b=floor(r/R*n);k=mix(k,ink(h+.24+.13*b),mod(b,2.));k*=.70+.42*smoothstep(-R,R,dot(q,vec2(-.5,.8)));
    c=mix(c,k*paper(p*1.3+K*3.),m);c+=k*smoothstep(e*1.5,0.,abs(r-R+e))*.25;}
  return c*1.15;}`},
mosaic:{name:'Crossing points',by:'Norman McLaren',group:'shapes',abc:['Points','Size','Blinking'],def:[.45,.35,.3],pal:9,ear:{b:['hit',.4]},glsl:SHAPE_INK+`
// After Mosaic, 1965: a point wherever an upright line would cross a level one
vec3 scene(vec2 p,float t,float px){
  float dx=9.,dy=9.,ex=9.,ey=9.,ix=0.,iy=0.,lx=0.,ly=0.;float n=1.+A*17.,m=1.+A*10.;
  for(int i=0;i<18;i++){float K=float(i);if(K>n)break;float x=1.62*sin(t*(.035+.0042*K)+K*K*.37),d=p.x-x;lx+=exp(-abs(d)*160.);if(abs(d)<abs(dx)){ex=dx;dx=d;ix=K;}else if(abs(d)<abs(ex))ex=d;}
  for(int i=0;i<11;i++){float K=float(i);if(K>m)break;float y=.88*sin(t*(.031+.0051*K)+K*K*.53+1.),d=p.y-y;ly+=exp(-abs(d)*160.);if(abs(d)<abs(dy)){ey=dy;dy=d;iy=K;}else if(abs(d)<abs(ey))ey=d;}
  float h=h2(vec2(ix,iy)+4.),e=ear(fract(h*3.7),0.),s=mix(.008,.075,B)*(.45+1.1*e)*(.55+.9*h2(vec2(iy,ix)+9.));s=min(s,.46*min(abs(dx-ex),abs(dy-ey)));                       // never into its neighbour
  float bl=step(C*.75,h2(vec2(ix*3.+iy,floor(t*1.6+h*7.)))),d=length(vec2(dx,dy)),sq_=max(abs(dx),abs(dy)),D=mix(d,sq_,step(.55,h));
  vec3 k=ink(h*.8+ix*.04);vec3 c=uPal[0]*.35+k*(smoothstep(s+px*1.3,s-px*1.3,D)*(.8+1.1*e)+.16*exp(-D/(s+.004)*1.3))*bl;
  c+=(uPal[1]+uPal[2])*.5*(min(lx,1.)+min(ly,1.))*.035;return c*1.2;}`},
boogie:{name:'Painted boogie',by:'Norman McLaren',group:'shapes',abc:['Paint','Cracks','Dancing line'],def:[.5,.4,.45],pal:8,ear:{c:['hit',.4]},glsl:SHAPE_INK+`
// After Begone Dull Care, 1949: paint, dust and lace pressed onto clear film
vec3 scene(vec2 p,float t,float px){
  vec2 q=vec2(p.x*1.1+.35*fbm(vec2(p.y*1.2-t*.05,p.x*1.5)),p.y*.42-t*.045);
  float a=fbm(q*1.7+3.),b=fbm(q*vec2(9.,1.1)+a*2.),d=fbm(q*vec2(3.,2.)+20.),run=n2(vec2(p.x*46.+a*9.,p.y*.9-t*.12));
  float cut=mix(.62,.30,A),on=smoothstep(cut-.03,cut+.05,a*.6+b*.4);
  vec3 k=mix(ink(d*1.5+.1),ink(d*1.5+.45),smoothstep(.45,.55,b));vec3 c=uPal[0]*.5+k*on*(.30+1.15*b*b*2.)*(.7+.45*run);
  c+=ink(d*1.5+.7)*smoothstep(.035,.0,abs(a*.6+b*.4-cut))*.75;                                                       // the paint is thickest where it dried
  float cr=abs(n2(p*7.+vec2(a*3.,-t*.09))-.5),cr2=abs(n2(p*17.+vec2(3.,-t*.21)+b*2.)-.5);c*=1.-B*.92*max(smoothstep(.035,.008,cr),smoothstep(.05,.012,cr2)*.8);
  for(int i=0;i<4;i++){float K=float(i);if(K>=C*4.5)break;float hd=floor(t*5.+K*.3)*.37,x=(K-1.)*.42+.30*sin(t*.31+K*2.)+wav(fract(p.y*.24+.5+K*.07))*.20+.035*sin(p.y*(9.+K*4.)+t*2.3+hd)+.018*sin(p.y*31.-t*4.+K);float l=abs(p.x-x)/(1.+.4*K);
    c=mix(c,vec3(1.25,1.2,1.05),smoothstep(px*2.6+.004,px*.6,l)*step(.10,n2(vec2(p.y*16.-t*1.5,K*7.))));c+=ink(K*.21)*exp(-l*30.)*.14;}
  return c*1.1;}`},
tusalava:{name:'First cells',by:'Len Lye',group:'shapes',abc:['Cells','Rings','Reach'],def:[.35,.5,.55],pal:3,ear:{a:['bass',.15],b:['mids',.2]},glsl:SHAPE_INK+`
// After Tusalava, 1929
float smn(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
vec3 scene(vec2 p,float t,float px){
  vec3 bone=vec3(.86,.76,.58)*mix(vec3(1.),uPal[2]*1.2+.35,.35),dark=uPal[0]*.5+vec3(.006,.005,.004),c=dark;p+=(vec2(n2(p*9.),n2(p*9.+31.))-.5)*.014;
  float D=9.,near=9.,id=0.;vec2 q0=vec2(0),oa=vec2(0),ob=vec2(0);
  for(int i=0;i<7;i++){float K=float(i);if(K>1.4+A*5.6)break;float h=h1(K*4.1+.6);vec2 o=i==0?vec2(-.72+.10*sin(t*.11),.06*sin(t*.17)):i==1?vec2(.74+.09*sin(t*.09+2.),.12*sin(t*.13)):vec2(1.25*sin(t*.043+h*20.),.66*sin(t*.057+h*41.));
    float R=(i<2?.34:.15+.13*h)*(1.+.07*sin(t*(.6+h)+K*2.)+.18*(ear(h,0.)-.3)),d=length(p-o)-R;if(i==0)oa=o;if(i==1)ob=o;D=smn(D,d,.16);if(d/R<near){near=d/R;id=K;q0=(p-o)/R;}}
  float n=1.5+floor(B*5.),x=-D*n*4.6,b=floor(x),e=px*n*4.6*1.4,ins=smoothstep(px*1.5,-px*1.5,D);
  vec3 v=mix(bone,dark,step(.5,mod(b,2.)));v=mix(v,mix(dark,bone,step(.5,mod(b,2.))),smoothstep(1.-e,1.,fract(x)));
  float r=length(q0),eye=smoothstep(.30,.27,r);v=mix(v,ink(h1(id*2.7)*.9)*.95,eye);v=mix(v,dark,smoothstep(.15,.12,length(q0-.06*vec2(sin(t*.4+id),cos(t*.33+id)))));
  c=mix(c,v,ins);
  float an=atan(q0.y,q0.x)/6.28318*22.,ring=length(vec2((fract(an+t*.12)-.5)*6.28318/22.*r,r-1.24));c+=bone*smoothstep(.055,.040,ring)*(1.-ins)*step(near,.6)*.85;
  for(int j=0;j<18;j++){float J=float(j);if(J>C*18.)break;float f=(J+1.)/19.;vec2 w=mix(oa+vec2(.40,0),ob-vec2(.40,0),f*(.55+.45*C));w.y+=.16*sin(f*9.-t*.8)*sin(f*3.14);float s=.030+.020*sin(J*1.9+t*.9),d=length(p-w);
    c=mix(c,mod(J,3.)<.5?ink(.1)*.9:bone,smoothstep(px*1.5,-px*1.5,d-s)*(1.-ins));c=mix(c,dark,smoothstep(px*1.5,-px*1.5,d-s*.38)*(1.-ins));}
  return c*(.82+.3*fbm(p*20.))*1.1;}`},
colourbox:{name:'Colour box',by:'Len Lye',group:'shapes',abc:['Bands','Patterns','Wobble'],def:[.4,.45,.4],pal:7,ear:{c:['bass',.25]},glsl:SHAPE_INK+`
// After A Colour Box, 1935: paint straight onto the film, with combs and stencils
vec3 scene(vec2 p,float t,float px){
  float ro=(fbm(p*15.)-.5)*.018,N=1.6+A*6.,x=(p.x+ro+(.02+.15*C)*sin(p.y*2.3+t*.21)+.05*C*sin(p.y*6.1-t*.33)+1.9)*N*.5+t*.012,k=floor(x),f=x-k,wd=2./N;
  float h=h1(k*3.17+2.),ch=t*.05+h*9.,ck=floor(ch),cf=smoothstep(.88,1.,ch-ck);float ia=h2(vec2(k,ck)),ib=h2(vec2(k,ck+1.)),on=mix(step(.34,ia),step(.34,ib),cf);
  vec3 g=mix(ink(ia*1.3),ink(ib*1.3),cf)*on*.85+uPal[0]*.6;float lx=(f-.5)*wd,e=px*1.6,dir=h>.5?1.:-1.,y=p.y+ro+dir*t*.055;
  vec3 pc=mix(ink(ia*1.3+.42),vec3(.95,.88,.72),step(.6,h1(k*7.7)));if(on<.5)pc=ink(ia*2.7+.2);float ty=h1(k*5.3+1.),m=0.,sz=mix(.045,.16,h1(k*9.1))*(1.+.45*ear(h,0.));
  if(ty<.40){float r=wd*mix(.65,.22,B);r=max(r,.07);float nx=floor(lx/r+.5),ny=floor(y/r+.5);if(abs(nx*r)<wd*.5-r*.30)m=smoothstep(e,-e,length(vec2(lx-nx*r,y-ny*r))-r*.32*(1.+.5*ear(h,0.)));m*=smoothstep(.02,.03,B);}
  else if(ty<.70){float q=lx+.05*sin(y*8.+h*9.),w=mix(.13,.032,B);m=smoothstep(.22+e/w,.22-e/w,abs(fract(q/w)-.5));}
  else {float z=abs(fract(y*mix(1.2,3.6,B))-.5)*wd*.8,d=abs(lx-z+wd*.2);m=smoothstep(.018+e,.018-e,d);}
  vec3 c=mix(g,pc,m*.92);c*=1.-.8*smoothstep(.022,.0,min(f,1.-f)*wd-.004);                                              // where two colours met and dried
  float br=n2(vec2(p.x*90.,p.y*2.+t*.1)+k*5.);return c*(.72+.42*br)*1.15;}`},
particles:{name:'Dancing specks',by:'Len Lye',group:'shapes',abc:['Specks','How close','Shake'],def:[.5,.45,.35],pal:9,ear:{c:['hit',.5],b:['bass',.25]},glsl:SHAPE_INK+`
// After Particles in Space, 1979: specks scratched into black film, moving together like one thing
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.25;float N=14.+A*62.,hd=floor(t*7.);
  for(int i=0;i<76;i++){float K=float(i);if(K>N)break;
    float g=mod(K,4.),h=h1(K*1.73+.4),h_=h1(K*3.31+7.);float gt=t*(.10+.025*g)+g*2.4;vec2 G=vec2(.95*sin(gt)+.25*sin(gt*2.7+g),.52*sin(gt*1.37+1.)),v=vec2(cos(gt),cos(gt*1.37+1.));
    float sp=mix(.62,.14,B),a=h*6.28+t*(.24+.10*g)*(mod(g,2.)<.5?1.:-1.),rr=sqrt(h_)*sp*(1.+.35*sin(t*.5+g*1.7));vec2 o=G+vec2(cos(a),sin(a)*.75)*rr;
    o+=(vec2(h2(vec2(K,hd)),h2(vec2(K+50.,hd)))-.5)*.13*C;float e=ear(h,0.),an=a+1.57+(h2(vec2(K,hd)+9.)-.5)*2.*C,L=.010+.050*h_*(.5+e);vec2 q=p-o,dv=vec2(cos(an),sin(an));if(dot(q,q)>.05)continue;
    float s=clamp(dot(q,dv),-L,L),d=length(q-dv*s),w=.0045+.008*h1(K*9.)*(1.+e);
    c+=mix(vec3(1.05,1.,.9),ink(g*.25+.05)*1.5,.9*step(.42,h1(K*5.)))*(smoothstep(w+px*1.2,w*.4,d)*(.8+.9*e)+.10*exp(-d*46.));}
  return c*1.15;}`},
});
