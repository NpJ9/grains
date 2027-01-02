// Patterns in time: many of one simple thing, each keeping its own time, drifting apart and falling back into step.
// Relatives of Bouncing points, Pendulums, Plucked strings, Sliding bars, Phases and Weaving. Same rules as scenes.js, and every one takes a palette.
const BALL=`
vec3 ball(vec3 c,vec3 k,vec2 d,float R,float e,float E){float r=length(d)-R,sh=.34+.95*smoothstep(R,-R,dot(d,vec2(.45,-.8)));vec2 h=d-R*vec2(-.3,.4);      // a small painted sphere, lit from the upper left
  c*=1.-.45*exp(-max(r,0.)*24.)*step(0.,r);return mix(c,k*sh*(1.05+.8*E)+.22*exp(-dot(h,h)/(R*R*.05)),in_(r,e));}
`;
Object.assign(SCENES,{
metronomes:{name:'Metronomes',group:'time',abc:['How many','Swing','Blur'],def:[.45,.55,.5],pal:0,ear:{b:['bass',.2]},glsl:PLAY+`
// Each beats one and a half times more a minute than its neighbour, so the row fans out and closes again
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*12.),W=3.3/n,k0=floor((p.x+1.65)/W),L=1.28,fy=-.66;vec3 c=uPal[0]*(.7-.3*p.y);
  for(int j=-3;j<=3;j++){float k=k0+float(j);if(k<0.||k>=n)continue;float h=(k+.5)/n,w=6.28318*(13.+k*1.5)/60.,m=mix(.10,.66,B),a=m*sin(w*t),E=ear(h,0.);vec2 o=vec2((k+.5)*W-1.65,fy),d=p-o;vec3 q=lamp(h*.94+.02);
    float r=length(d),an=atan(d.x,d.y);if(d.y<-.1||r>L+.15)continue;
    for(int g=5;g>0;g--){float G=float(g);if(G>C*5.9)continue;float ag=m*sin(w*(t-G*.075));c+=q*.13*(1.-G/7.)*in_(abs(an-ag)*r-.004-.004*G,px*2.+.006)*in_(r-L,px*2.);}
    float be=exp(-abs(cos(w*t))*9.);vec2 e=vec2(sin(a),cos(a));float ro=abs(dot(d,vec2(e.y,-e.x))),al=dot(d,e);
    c+=q*in_(max(ro-.0055,abs(al-L*.5)-L*.5),px*1.4)*(.55+.9*E)+q*.05*exp(-ro*22.)*in_(abs(al-L*.5)-L*.5,.05)*(.5+2.*be);
    vec2 wp=vec2(ro,al-L*mix(.52,.86,h1(k*3.+.4)));float s=.052*(1.+.35*E);c=mix(c,q*(1.05+1.2*be+.8*E),in_(max(abs(wp.y)-s*.95,ro-s*(.78+.24*wp.y/s)),px*1.5));
    c+=q*(.10+1.3*be)*exp(-dot(d,d)*700.);}
  c+=lamp(.1)*.12*smoothstep(px*2.,0.,abs(p.y-fy))*step(abs(p.x),1.66);return c*1.15;}`},
clocks:{name:'Wall of clocks',group:'time',abc:['Clocks','Thickness','Out of step'],def:[.5,.4,.35],pal:2,ear:{b:['bass',.15]},glsl:PLAY+`
vec2 hands(float k,vec2 u,vec2 i,float t){float m=floor(h1(k*3.7+.2)*6.);vec2 s=mod(i,2.)*2.-1.;
  if(m<1.)return vec2(0.,PI)+.6*sin(t*.2);                                       // one long line through every dial
  if(m<2.)return vec2(s.x>0.?-PI*.5:PI*.5,s.y>0.?PI:0.);                          // four make a square
  if(m<3.){float a=atan(u.x,u.y);return vec2(a,a+PI);}                             // pointing away from the middle
  if(m<4.){float a=atan(u.x,u.y)+PI*.5;return vec2(a-.35,a+PI+.35);}               // going round it
  if(m<5.){float a=sin(u.x*2.1+u.y*1.3)*1.6;return vec2(a,a+PI*.55);}
  return vec2(PI*.25*s.x*s.y,PI*.25*s.x*s.y+PI);}
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*8.99),g=n*.5;vec2 q=p*g+mod(n,2.)*.5,i=floor(q),f=(q-i-.5)*2.;vec2 u=(i+.5-mod(n,2.)*.5)/g;float id=h2(i+5.),T=t/12.+2.-C*(.16*length(u)+.28*id),k=floor(T),m=es((T-k-.52)/.48);
  vec2 a=mix(hands(k,u,i,t),hands(k+1.,u,i,t),m)+vec2(6.28318,-6.28318)*(k+m);float e=px*g*2.*1.4,r=length(f),th=mix(.035,.15,B)*(1.+.5*(ear(id,0.)-.3)),L=.80;
  vec3 w=lamp(.10+.55*h1(floor(k*.5)+3.)+.10*u.x+.06*id),c=uPal[0]*.7+w*.035*in_(r-.90,e)+w*.09*smoothstep(e*1.5,0.,abs(r-.90));
  float d1=sg(f,vec2(0),L*vec2(sin(a.x),cos(a.x)))-th,d2=sg(f,vec2(0),L*.94*vec2(sin(a.y),cos(a.y)))-th,d=min(d1,d2);
  c+=w*.10*exp(-max(d,0.)*9.)*in_(r-.9,.1);return mix(c,mix(w,vec3(1.,.96,.88),.25)*(1.+.7*ear(id,0.))*(.82+.24*f.y),in_(d,e))*paper(p)*1.25;}`},
sequencer:{name:'Step sequencer',group:'time',abc:['Rows','How full','Afterglow'],def:[.45,.45,.5],pal:1,ear:{c:['level',.15]},glsl:PLAY+`
// Every row has a different number of steps, so they all start together only now and then
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*6.99),H=1.62/n,y=(p.y+.81)/H,k=floor(y);vec3 c=uPal[0]*.55;if(abs(p.x)>1.72||k<0.||k>=n)return c+lamp(.1)*.01*exp(-max(abs(p.y)-.8,0.)*5.);
  float r=h1(k*3.3+1.7),m=k<1.?16.:5.+floor(r*12.),W=3.3/m,x=(p.x+1.65)/W,i=floor(x);if(i<0.||i>=m)return c;
  float S=t*2.4+.001,s=floor(S),now=mod(s,m),ro=floor((s-i)/m),ago=mod(now-i,m)+fract(S),pat=floor(k*7.+floor((s-i)/m/4.)*3.),on=step(h2(vec2(i,pat)),.16+.66*B);
  if(mod(i,4.)<1.&&k<1.)on=1.;
  vec2 f=vec2((x-i-.5)*W,(y-k-.5)*H),z=vec2(W,H)*.5-vec2(.018,.022);z.y=min(z.y,W*.9);float R=min(.028,min(z.x,z.y)*.5),d=bx(f,z-R)-R,e=px*1.4,E=ear((k+.5)/n,0.);vec3 q=lamp(k/n*.92+.03);
  float hit=exp(-ago*mix(3.2,.42,C))*(.6+1.1*E),pr=1.+.35*exp(-ago*3.);
  c+=q*(in_(d,e)*(on>.5?.13+1.65*hit:.022+.10*step(ago,1.))+on*.30*hit*exp(-max(d,0.)*16.)*pr);
  c+=q*in_(abs(d+.006)-.002,e)*(.10+.35*step(ago,1.));return c*(.9+.2*fbm(p*6.))*1.1;}`},
musicbox:{name:'Music box',group:'time',abc:['Notes','Size','Ringing'],def:[.45,.45,.55],pal:3,ear:{b:['hit',.2]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=9.,cx=-.92,g=.21,V=.24,H=1.64/n;vec3 c=uPal[0]*.7+lamp(.12)*.020*step(cx,p.x)*(.6+.8*fbm(p*vec2(3.,11.)));
  c+=lamp(.1)*.05*smoothstep(px*1.5,0.,abs(abs(p.y)-.86))*step(cx,p.x);float y=(p.y+.82)/H,l0=floor(y);
  for(int j=-3;j<=3;j++){float l=l0+float(j);if(l<0.||l>=n)continue;float Y=(l+.5)*H-.82,h=(l+.5)/n,E=ear(h,0.),R=mix(.016,.062,B),X=(p.x-cx+t*V)/g,i0=floor(X);vec3 q=lamp(h*.9+.04);float ring=0.;
    for(int z=0;z<9;z++){float i=floor(t*V/g)-float(z);if(h2(vec2(i,l*3.1+2.))>.07+.34*A)continue;float u=t-(i+.5)*g/V;if(u<0.)continue;     // notes that have gone past the comb ring out
      float a=exp(-u*mix(4.5,.75,C)),rr=.05+u*.16;vec2 d=p-vec2(cx,Y);ring+=a;c+=q*a*(.55+.6*E)*in_(abs(length(d)-rr)-.003,px*1.5+.004+u*.003)*step(d.x,0.)*.8+q*a*a*.35*exp(-dot(d,d)*90.);}
    if(j==0){for(int z=-1;z<=1;z++){float i=i0+float(z);if(h2(vec2(i,l*3.1+2.))>.07+.34*A)continue;float x=(i+.5)*g-t*V+cx;if(x<cx)continue;vec2 d=p-vec2(x,Y);float ne=exp(-(x-cx)*2.2),D=length(d)-R*(.8+.3*h2(vec2(i,l)));
        c+=q*(in_(D,px*1.4)*(.42+1.5*ne)+.10*(.25+ne*1.5)*exp(-max(D,0.)*18.));}}
    float sw=ring*.012*sin(t*46.+l)*smoothstep(cx-.55,cx-.1,p.x)*smoothstep(cx+.01,cx-.12,p.x);
    c+=mix(q,vec3(.9,.86,.78),.5)*in_(abs(p.y-Y-sw)-.006,px*1.4)*step(p.x,cx)*step(cx-.60-.02*l,p.x)*(.16+.9*min(ring,1.5));}
  c+=vec3(1.,.93,.82)*.20*smoothstep(px*2.5,0.,abs(p.x-cx))*in_(abs(p.y)-.86,px);return c*1.15;}`},
chladni:{name:'Sand on a drum',group:'time',abc:['Pattern','Sand','Shaking'],def:[.4,.5,.4],pal:3,ear:{c:['bass',.45]},glsl:PLAY+`
// Sand jumps away from where a plate shakes and lies where it is still. After Ernst Chladni, 1787
float mode(vec2 q,float k){float n=1.+floor(h1(k*2.7+.3)*(1.5+A*4.)),m=n+1.+floor(h1(k*5.1+.8)*(1.+A*4.));float s=h1(k*7.)<.5?-1.:1.;q=q*.5+.5;return cos(n*PI*q.x)*cos(m*PI*q.y)+s*cos(m*PI*q.x)*cos(n*PI*q.y);}
vec3 scene(vec2 p,float t,float px){
  float S=.93,D=bx(p,vec2(S*1.0)-.05)-.05;vec3 c=uPal[0]*.6;float T=t/11.,k=floor(T),u=T-k,mv=es((u-.72)/.28),go=sin(mv*PI);
  c+=lamp(.12)*(.030*fbm(p*vec2(2.,9.)+4.)+.012)*in_(D,px*1.5)+lamp(.1)*.16*smoothstep(px*1.8,0.,abs(D));if(D>.06)return c;
  float E=ear(length(p)*.5,0.),sh=C*(.25+1.1*E)+go*1.2;
  for(int l=0;l<3;l++){float L=float(l),g=34.+17.*L;vec2 q=rot(L*.9)*p*g,i=floor(q),r=h22(i+L*37.),j=vec2(n2(r*40.+t*9.),n2(r*40.+70.-t*8.))-.5;vec2 a=i+.5+(r-.5)*.7+j*sh*.55,w=(a*rot(L*.9))/g;
    float f=mix(mode(w/S,k),mode(w/S,k+1.),mv),am=abs(f),pr=exp(-f*f*mix(70.,16.,min(1.,.35*sh)))*(.35+.75*B)+.012;float h=h2(i+L*11.+3.);if(h>pr*1.1||bx(w,vec2(S-.03))>0.)continue;
    float R=mix(.16,.40,h1(h*91.))*(.75+.5*B),m=in_(length(q-a)-R,px*g*1.4);vec3 s=mix(lamp(.06+.22*step(0.,mode(w/S*.5,k+.5))+.10*h),vec3(1.,.95,.84),.35);c=mix(c,s*(.55+.7*h1(h*37.))*(1.+.5*E),m*.95);}
  return c*1.2;}`},
abacus:{name:'Abacus',group:'time',abc:['Wires','Beads','Spread'],def:[.45,.5,.45],pal:7,ear:{b:['bass',.15]},glsl:PLAY+BALL+`
// Every wire counts at its own speed and sweeps its beads back when it is full
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*6.99),H=1.70/n,y=(p.y+.85)/H,k=floor(y);vec3 c=uPal[0]*.65+lamp(.1)*.012*fbm(p*vec2(1.,7.));float fr=smoothstep(px*2.5,0.,abs(abs(p.x)-1.62)-.008);c+=ink(.1)*.10*fr*step(abs(p.y),.92);
  if(k<0.||k>=n||abs(p.x)>1.62)return c;float Y=(k+.5)*H-.85,d=p.y-Y,h=(k+.5)/n,E=ear(h,0.),N=6.+floor(h1(k*5.3+.7)*5.),R=min(H*.44,mix(.045,.15,B))*(.94+.12*E),st=R*.92;
  c=mix(c,vec3(.55,.5,.45)*.5,in_(abs(d)-.0035,px*1.3)*.7);float T=t*(.55+.42*h1(k*2.3+.1))+h*9.,cy=N+2.,u=mod(T,cy),cn=floor(u),f=es((u-cn)*2.2),bk=step(N,u)*es((u-N)*.62);
  for(int j=0;j<11;j++){float J=float(j);if(J>=N)break;float on=J<cn?1.:J<cn+1.?f:0.;on*=1.-bk;float mv=sin(on*PI),
      x=mix(1.58-R-(N-1.-J)*st*1.12*(1.+C*.55),-1.58+R+J*st*1.12*(1.+C*.55),on);
    vec2 q=vec2(p.x-x,d);if(abs(q.x)>R*1.6)continue;q.x*=1.7;c=ball(c,ink(h*.9+.04+.22*step(N-1.5,J)),q,R,px*1.9,E*.6+mv*.5);}
  return c*paper(p)*1.3;}`},
mobile:{name:'Hanging mobile',group:'time',abc:['Arms','Size','Breeze'],def:[.55,.5,.5],pal:7,ear:{c:['bass',.25]},glsl:PLAY+`
// After Alexander Calder: every arm balances everything that hangs below it, and turns in its own time
vec3 scene(vec2 p,float t,float px){
  p*=.87;px*=.87;p.y-=.03;vec3 c=uPal[0]*(.8+.25*p.y)+lamp(.5)*.012*fbm(p*1.3);float n=2.+floor(A*5.99),dy=1.46/n;vec2 o=vec2(.06*sin(t*.11),.80);vec3 wi=vec3(.62,.57,.50)*.62;c=mix(c,wi,in_(sg(p,vec2(o.x*.5,1.3),o+vec2(0,.05))-.002,px*1.2)*.8);
  for(int i=0;i<8;i++){float K=float(i);if(K>=n)break;float h=h1(K*3.9+1.3),s=mod(K,2.)<.5?1.:-1.,ph=t*(.11+.07*h)*s+K*2.1+C*.7*sin(t*(.17+.06*h)+K),cs=cos(ph),sn=sin(ph),l=mix(1.02,.42,K/n),ti=C*.16*sin(t*(.43+.1*h)+K*1.7),E=ear(h,0.);
    vec2 a=o+vec2(-cs*l*.62*s,ti*.5+.035),b=o+vec2(cs*l*.34*s,-ti*.4+.035);float ar=sg(p,o+vec2(0,.05),a),br=sg(p,o+vec2(0,.05),b);c=mix(c,wi*(.9+.5*sn),in_(min(ar,br)-.0032,px*1.3));
    float R=mix(.07,.27,B)*mix(1.,.55,K/n)*(.8+.5*h)*(1.+.10*E),sl=.10+.06*h;vec2 dc=a-vec2(0,sl+R*.9);float tu=t*(.23+.12*h)+K*3.,w=max(abs(cos(tu)),.06);
    c=mix(c,wi*.8,in_(sg(p,a,dc+vec2(0,R*.9))-.0018,px*1.2)*.8);vec2 q=p-dc;float ty=h1(K*6.7+.2),D=ty<.62?(length(q/vec2(w,1.))-R)*mix(w,1.,.5):(max(abs(q.x)/w*.90+q.y*.5,-q.y)-R*.72)*mix(w,1.,.5);
    vec3 k=ink(h*.9+K*.13)*(cos(tu)>0.?1.:.62);c*=1.-.35*exp(-max(D,0.)*26.)*step(0.,D);c=mix(c,k*(.62+.55*w)*(.86+.28*q.y/R+.5*E),in_(D,px*1.4));
    vec2 nx=b-vec2(0,dy-.06);if(K+1.<n){c=mix(c,wi*.8,in_(sg(p,b,nx+vec2(0,.05))-.0018,px*1.2)*.8);}else{float r2=R*.8;vec2 z=p-b+vec2(0,.10+r2);c=mix(c,wi*.8,in_(sg(p,b,b-vec2(0,.12))-.0018,px*1.2)*.8);c=mix(c,ink(h+.45)*(.9+.5*E),in_(length(z)-r2,px*1.4));}
    o=nx;}
  return c*paper(p)*1.3;}`},
braid:{name:'Braid',group:'time',abc:['Strands','Width','Looseness'],def:[.35,.5,.45],pal:7,ear:{c:['bass',.2]},glsl:PLAY+`
float yy(float k,float n,float x,float t,out float z,out float s){float a=x*2.1-t*.16+k*6.28318/n,am=mix(.16,.62,C);z=sin(a*2.);s=am*2.1*cos(a);return am*sin(a)+.10*sin(x*.9+t*.11);}
vec3 scene(vec2 p,float t,float px){
  p=rot(.20+.06*sin(t*.05))*p;float n=3.+2.*floor(A*2.99),W=min(mix(.045,.19,B),mix(.16,.62,C)*sin(PI/n)*.56),top=-9.,cov=0.;vec3 c=uPal[0]*.7,T=vec3(0);
  for(int i=0;i<7;i++){float K=float(i);if(K>=n)break;float z,s,y=yy(K,n,p.x,t,z,s),q=1./sqrt(1.+s*s),E=ear((K+.5)/n,0.),w=W*(1.+.25*(E-.3)),d=(p.y-y)*q,m=in_(abs(d)-w,px*1.5);if(m<=0.)continue;
    float u=d/w;vec3 k=ink(K/n*.95+.03)*(.30+.80*sqrt(max(0.,1.-u*u*.92)))*(.72+.28*z)*(.84+.32*n2(vec2(p.x*7.+K*9.,u*9.)));k*=1.+.45*E;
    if(z>top){T=mix(T,k,m);if(m>.5)top=z;cov=max(cov,m);}else if(cov<1.){T=mix(k,T,cov);cov=max(cov,m);}}
  float sh=1.;for(int i=0;i<7;i++){float K=float(i);if(K>=n)break;float z,s,y=yy(K,n,p.x,t,z,s);float d=abs(p.y-y)/sqrt(1.+s*s)-W;if(d>-.004)sh*=1.-.62*exp(-max(d,0.)*mix(34.,15.,B))*smoothstep(0.,.35,z-top)*step(0.,d+.004);}
  return mix(c,T*sh,cov)*1.45;}`},
helix:{name:'Turning ladder',group:'time',abc:['Rungs','How many','Winding'],def:[.45,.3,.5],pal:6,ear:{c:['mids',.1]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.6;float N=1.+floor(B*3.99),Wd=3.5/N,x0=(p.x+1.75)/Wd,cn=floor(x0);if(cn<0.||cn>=N)return c;float sp=mix(.26,.072,A);p.x=(x0-cn-.5)*Wd;if(N<1.5)p=rot(.30)*p;float R=min(Wd*.40,.44)*(N<1.5?1.:.95),di=mod(cn,2.)<.5?1.:-1.;
  c+=lamp(cn*.23)*.020*exp(-p.x*p.x*3.);float y=p.y/sp+t*.16*di,k0=floor(y);
  for(int ps=0;ps<2;ps++)for(int j=-1;j<=1;j++){float k=k0+float(j),Y=(k+.5)*sp-t*.16*di*sp,a=Y*mix(.9,5.2,C)+t*.42*di+cn*1.3,cs=cos(a),sn=sin(a),id=h1(k*1.7+cn*31.),E=ear(id,0.);vec3 q=lamp(.5+.46*sin(k*.21+cn));
    if(ps==0){float d=abs(p.y-Y),m=in_(d-.0035-.002*(1.-abs(cs)),px*1.4)*step(abs(p.x),abs(cs)*R);float de=p.x/R*sn/max(abs(cs),.05)*sign(cs);c+=q*m*(.30+.16*de+.45*E);}
    for(int s=0;s<2;s++){float S=s==0?1.:-1.,z=sn*S;if((ps==0)!=(z<0.))continue;vec2 d=p-vec2(cs*S*R,Y);float r=min(sp*.47,.050)*(1.+.28*z)*(1.+.35*E),D=length(d)-r;vec3 b=mix(s==0?q:lamp(.5+.46*sin(k*.21+cn)+.28),vec3(1.),.10);
      c=mix(c,b*(.30+.62*(z*.5+.5))*(1.2+.8*E)*(.75+.5*smoothstep(r,-r,d.x-d.y)),in_(D,px*1.4));c+=b*.07*(.6+.5*z)*exp(-max(D,0.)*24.);}}
  return c*1.2;}`},
truchet:{name:'Turning tiles',group:'time',abc:['Tiles','Thickness','Lines'],def:[.3,.45,.2],pal:11,ear:{b:['bass',.2]},glsl:PLAY+`
// Quarter circles on square tiles. Now and then one turns, and every path running through it changes
vec3 scene(vec2 p,float t,float px){
  float g=1.2+A*3.8;vec2 q=rot(.14)*p*g+vec2(t*.03,.5),i=floor(q),f=q-i-.5;vec3 c=uPal[0]*.7;float r=h2(i+3.),T=t/(7.+6.*r)+r*9.,k=floor(T),u=T-k,s=floor(h2(i+k*7.1)*2.),z=floor(h2(i+(k+1.)*7.1)*2.),tu=es((u-.80)/.20);
  float a=(s+(mod(s+z,2.)*tu))*PI*.5;float ed=.5-max(abs(f.x),abs(f.y));f=rot(a)*f*(abs(cos(a))+abs(sin(a)));float in2=.5-max(abs(f.x),abs(f.y)),n=1.+floor(C*3.99),w=mix(.05,.30,B)*(.85+.45*ear(r,0.))/n*(n>1.5?.62:1.),e=px*g*1.4;
  vec2 o=f.x+f.y>0.?vec2(.5):vec2(-.5);float R=abs(length(f-o)-.5),an=atan(f.y-o.y,f.x-o.x),L=min(.38,w*n*1.55);float d=n>1.5?(R<L?abs(fract((length(f-o)-.5+L)/(2.*L)*n)-.5)*2.*L/n-w*.5:R-L+.02):R-w;if(n>1.5&&R>=L)d=max(d,.01);
  if(tu>.001)d=max(d,-in2);vec3 k1=lamp(.5+.42*sin(q.x*.50+q.y*.34+t*.05)+.04*sin(q.x*1.7-q.y*1.3)),q2=k1*(.72+.5*(1.-sq(min(R/max(w,.02),1.))));
  c+=k1*.035*exp(-max(d,0.)*7.);float gl=sin(tu*PI)*step(.001,tu);return mix(c,q2*(1.+.7*ear(r,0.)+.6*gl),in_(d,e))*paper(p)*1.15;}`},
flaps:{name:'Flap board',group:'time',abc:['Flaps','Shapes','How often'],def:[.35,.55,.5],pal:0,ear:{c:['hit',.35]},glsl:PLAY+`
vec3 card(vec2 f,float id,float e){vec3 a=ink(h1(id*3.1+.2)),b=ink(h1(id*3.1+.2)+.25+.5*h1(id*1.7));float ty=floor(h1(id*7.7+.4)*5.);if(h1(id*9.1)<.40)return uPal[0]*1.6+vec3(.02);a*=.72;
  float R=.46*mix(.45,1.,B),d=ty<1.?length(f)-R:ty<2.?max(length(f-vec2(0,-.5))-R*1.8,-1.):ty<3.?f.x+f.y*(h1(id*2.3)<.5?1.:-1.)+(.5-B)*.6:ty<4.?abs(length(f)-R*.72)-R*.24:abs(f.x)-R*.45;return mix(a,b,in_(d,e*1.5)*step(.02,B));}
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*7.99),g=n*.5;vec2 as=vec2(1.18,1.),q=p*g*as+vec2(.5,mod(n,2.)*.5),i=floor(q),f=q-i-.5;float e=px*g*1.4,r=h2(i+2.);vec3 c=uPal[0]*.45;
  float T=t/1.7+r*.35-(i.x*.09-i.y*.05),k=floor(T),u=T-k,ch=.04+.44*C;float id0=0.,id1=0.;for(int j=0;j<14;j++){float J=k-float(j);if(h2(i*1.3+J*5.3)<ch||mod(J,9.)<1.){if(id1==0.)id1=J+1000.;else{id0=J+1000.;break;}}}
  id0=id0*1.37+r*97.;float cu=id1;id1=id1*1.37+r*97.;float fl=(h2(i*1.3+k*5.3)<ch||mod(k,9.)<1.)?clamp(u*3.4,0.,1.):1.;vec2 m=f/vec2(.90,.92);if(max(abs(m.x),abs(m.y))>.5+e)return c;
  float y=m.y,E=ear(r,0.);vec3 s;float cs=cos(fl*PI);if(y>0.){s=card(m,id1,e);if(cs>0.&&y<.5*cs)s=card(vec2(m.x,y/max(cs,.01)),id0,e)*(.45+.55*cs);else s*=.55+.45*fl;}
  else{s=card(m,id0,e);if(cs<0.&&-y<-.5*cs)s=card(vec2(m.x,y/max(-cs,.01)),id1,e)*(.55-.5*cs);else if(fl<1.)s*=1.-.4*step(.5,fl);}
  float R=bx(m,vec2(.5)-.05)-.05;s*=1.-.85*in_(abs(y)-.006,e);s*=.84+.24*smoothstep(-.5,.5,y);return mix(c,s*(.85+.7*E),in_(R,e))*paper(p)*1.35;}`},
sundial:{name:'Long shadows',group:'time',abc:['Posts','Length','Second lamp'],def:[.35,.5,.55],pal:3,ear:{b:['bass',.2]},glsl:PLAY+`
float shade(vec2 q,vec2 l,float L,float e,float so){float s=1.;vec2 b=floor(q);for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 i=b+vec2(x,y),r=h22(i+4.);if(r.x>.80)continue;float h=L*(.45+.75*r.y);vec2 a=i+.5+(r-.5)*.22,d=q-a;float al=clamp(dot(d,l)/h,0.,1.);
    s=min(s,1.-in_(length(d-l*h*al)-.088,e+so*al));}return s;}
vec3 scene(vec2 p,float t,float px){
  float g=1.5+A*4.;vec2 q=rot(.22)*p*g+vec2(t*.02,.3);float a=t*.11,b=-t*.073+2.2,e=px*g*1.5,L=mix(.25,1.9,B);vec3 k1=lamp(.10+.02*sin(t*.05)),k2=lamp(.875);float gr=(.50+.6*fbm(p*3.+2.))*exp(-dot(p-vec2(.25*sin(t*.06),.1),p-vec2(.25*sin(t*.06),.1))*.75);
  float s1=shade(q,vec2(cos(a),sin(a)),L,e,.07),s2=C>.01?shade(q,vec2(cos(b),sin(b)),L*.85,e,.09):1.;float fa=1.-.30*dot(p*.5,vec2(cos(a),sin(a)));
  vec3 c=uPal[0]*.6+(k1*.40*s1*fa+k2*.62*C*s2)*gr;vec2 i=floor(q),r=h22(i+4.);if(r.x<=.80){vec2 o=i+.5+(r-.5)*.22,d=q-o;float E=ear(r.y,0.),D=length(d)-.10;c*=1.-.35*exp(-max(D,0.)*22.);
    c=mix(c,(k1*.95*(.62+.45*dot(normalize(d+1e-4),-vec2(cos(a),sin(a)))*smoothstep(0.,.1,length(d)))+k2*C*.45*(.6-.5*dot(normalize(d+1e-4),vec2(cos(b),sin(b)))*smoothstep(0.,.1,length(d))))*(1.1+.9*E)*(.25+.75*gr),in_(D,e));}
  return c*1.15;}`},
folds:{name:'Folding paper',group:'time',abc:['Squares','Paper','Out of step'],def:[.35,.5,.45],pal:8,ear:{b:['mids',.2]},glsl:PLAY+`
// Each square holds one triangle of paper that folds over its diagonal, showing the other side
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*6.99),g=n*.5;vec2 q=p*g+mod(n,2.)*.5,i=floor(q),f=q-i-.5;float r=h2(i+6.),e=px*g*1.5;vec3 c=uPal[0]*.8;if(h2(i+17.)>.35+.75*B)return c*paper(p);
  float di=mod(i.x+i.y+floor(r*2.)*step(.6,h2(i+1.)),2.)<.5?1.:-1.;vec2 u=vec2(f.x+di*f.y,f.x-di*f.y)*.70711;float T=t/6.5-C*(i.x*.11-i.y*.07+r*.9),k=floor(T),m=es((T-k-.45)/.55)+mod(k,2.),cs=cos(m*PI),E=ear(r,0.);
  float S=u.x*sign(cs),w=max(abs(cs),.012),H=.70711-abs(u.y),d=max(S/w-H,-S)*mix(w,1.,.3),li=abs(cs),up=cos(m*PI)>0.?1.:0.;vec3 a=ink(r*.55+.06*i.x),b=ink(r*.55+.06*i.x+.36);vec3 k1=mix(b*.9,a,up)*(.34+.72*li+.18*sign(cs)*(1.-li));
  c*=.9+.2*fbm(f*3.+i);float sh=max(u.x*sign(cs)-H*min(1.,w+.28*(1.-li)),-S);c=mix(c,c*.35,in_(sh,.10)*(1.-in_(d,e))*.9);float cr=in_(abs(u.x)-.004,e);
  c=mix(c,k1*(.9+.7*E)*(.92+.10*S),in_(d+.02,e));c+=a*.06*cr*step(abs(u.y),.69);return c*paper(p*1.4+r*5.)*1.4;}`},
curvetable:{name:'Table of curves',group:'time',abc:['Rows','Thickness','Trail'],def:[.4,.4,.65],pal:9,ear:{b:['mids',.15]},glsl:PLAY+`
// Two circles make every curve: one from the top of its column, one from the start of its row. After Jules Lissajous, 1857
vec3 scene(vec2 p,float t,float px){
  float n=3.+floor(A*3.99),g=n*.5,N=floor(n*1.7);vec2 q=vec2(p.x*g+N*.5,(1.-p.y)*g),i=floor(q),f=(q-i-.5)*vec2(1.,-1.)/.40;vec3 c=uPal[0]*.6;if(i.x<0.||i.x>=N||i.y<0.||i.y>=n||i.x+i.y<.5)return c;
  float e=px*g/.40*1.5,a=i.x<.5?i.y:i.x,b=i.y<.5?i.x:i.y,w=.27,T=t*w,th=mix(.012,.075,B)*(.8+.6*ear(h2(i),0.)),le=mix(.25,6.28318,C);vec3 k=lamp((i.x/N+i.y/n)*.48+.03);bool hd=i.x<.5||i.y<.5;
  if(hd){a=b=i.x<.5?i.y:i.x;}vec2 o=vec2(cos(a*T),sin(b*T)),P=o;float be=0.,gl=0.;
  for(int s=1;s<=56;s++){float S=float(s)/56.,u=T-S*le;vec2 Q=vec2(cos(a*u),sin(b*u));float d=sg(f,P,Q);be=max(be,in_(d-th*(1.-.5*S),e)*mix(1.,.16+.5*C*C,S));gl=max(gl,exp(-d*7.)*(1.-S));P=Q;}
  c+=k*(be*(hd?.42:.95)+gl*.10);float D=length(f-o)-th*1.6-.05;c+=mix(k,vec3(1.),.4)*(in_(D,e)*1.6+.20*exp(-max(D,0.)*8.));
  float v=in_(abs(f.x-o.x)-.006,e),z=in_(abs(f.y-o.y)-.006,e);c+=k*.05*(v+z);return c*1.1;}`},
pistons:{name:'Pistons',group:'time',abc:['Columns','Stroke','Light between'],def:[.45,.5,.55],pal:0,ear:{b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=3.+floor(A*14.99),W=3.56/n,x=(p.x+1.78)/W,k=floor(x),f=(x-k-.5)*2.,h=h1(k*2.9+.6),E=ear((k+.5)/n,0.);float w=6.28318*(6.+k*.5)/60.,m=mix(.06,.62,B)*sin(w*t),gp=.035+.10*(.5+.5*sin(w*t*2.))+.16*E*E;
  vec3 c=uPal[0]*.3,q=ink((k+.5)/n*.92+.03);float d=abs(p.y-m)-gp,R=.90,e=px/W*3.;float cy=sqrt(max(0.,1.-f*f/(R*R)));vec3 l=mix(lamp((k+.5)/n*.92+.03),vec3(1.,.93,.82),.35);
  float body=in_(abs(f)-R,e)*in_(-d,px*1.4);vec3 b=q*(.07+.42*pow(cy,1.4)*(.75-.35*f))*(.55+.25*exp(-d*1.3));
  b*=1.-.55*in_(abs(d-.07)-.006,px*1.4)-.35*in_(abs(d-.11)-.004,px*1.4);b+=l*C*.85*exp(-max(d,0.)*mix(22.,8.,C))*(.5+E)*(.45+.55*cy);c=mix(c,b,body);
  c+=l*(1.-body)*in_(d,px*2.+.01)*C*(1.1+1.3*E)*(1.-.35*f*f)*in_(abs(f)-1.,e);c+=l*C*.10*exp(-abs(p.y-m)*6.)*(1.-in_(abs(f)-R,e));return c*(.88+.24*n2(p*vec2(50.,4.)))*1.25;}`},
sunslices:{name:'Sliced sun',group:'time',abc:['Slices','Slide','Gaps'],def:[.4,.5,.35],pal:2,ear:{b:['bass',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  p.y-=.02*sin(t*.07);float R=.74,n=2.+floor(A*17.),y=(p.y/R*.5+.5)*n,k=floor(y),f=y-k-.5;vec3 c=uPal[0]*(.9+.5*p.y)+lamp(.05)*.045*exp(-max(length(p*vec2(.62,1.))-R*.8,0.)*2.4);
  float sw=sin(t*.19),am=mix(0.,1.35,B)*sw*sw*sw,E=ear((k+.5)/n,0.);if(k>=0.&&k<n){float h=(k+.5)/n,o=am*sin(h*6.28318*1.5+t*.23)+.05*B*sin(t*.5+k*2.4)+.10*(E-.3)*(mod(k,2.)*2.-1.);vec2 q=vec2(p.x-o,p.y);float d=length(q)-R,gp=.5-mix(.0,.40,C)*(1.-.75*h),m=in_(d,px*1.5)*in_(abs(f)-gp,px*n/R*.8);
    vec3 a=mix(lamp(.04),lamp(.30),smoothstep(0.,1.,h));a*=(.72+.55*smoothstep(-R,R,p.y))*(.86+.28*fbm(q*3.))*(1.+.35*E);c=mix(c,a*1.15,m);c+=a*.06*exp(-max(d,0.)*7.)*(1.-m)*step(0.,d);}
  return c*paper(p*.8)*1.25;}`},
beads:{name:'Bead curtain',group:'time',abc:['Strings','Beads','Draught'],def:[.45,.45,.5],pal:4,ear:{c:['bass',.35]},glsl:PLAY+BALL+`
vec3 scene(vec2 p,float t,float px){
  float n=6.+floor(A*20.),W=3.7/n,u=1.06-p.y;vec3 c=uPal[0]*(.9-.35*p.y)+lamp(.6)*.022*exp(-dot(p,p)*.9);
  for(int l=0;l<2;l++){float L=float(l),x0=floor((p.x+1.85)/W+.5*L);for(int j=-2;j<=2;j++){float k=x0+float(j),h=h1(k*1.9+L*40.),X=(k+.5-.5*L)*W-1.85,gu=1.6*sin(t*.13+L);
      float am=C*u*(.16*sin(X*2.1-t*.55+L)+.09*sin(X*4.3+t*.83)+.14*exp(-sq((X-gu)*2.5))*sign(X-gu+.01)),x=X+am*(.35+.35*u),B2=mix(.018,.072,B),R=min(B2,W*.62)*(l==0?.62:1.);if(abs(p.x-x)>R*2.2)continue;
      float le=1.55+.42*h1(k*5.+L*7.);c=mix(c,vec3(.4,.37,.33)*.35,in_(abs(p.x-x)-.0016,px)*step(u,le)*.7);float sp=R*2.25*(1.+.9*h),v=u/sp,i=floor(v);if((i+1.)*sp>le||i<0.)continue;float r=h2(vec2(k+L*50.,i)),E=ear(r,0.),z=R*(.62+.38*r);
      vec2 d=vec2(p.x-x,-(v-i-.5)*sp);vec3 q=ink(h*.5+.30*r+.05);if(r>.86)q=mix(q,vec3(1.,.95,.85),.6);c=ball(c,q*(l==0?.42:1.),d,z,px*1.5+(l==0?.006:0.),E);}}
  return c*1.35;}`},
veils:{name:'Hanging veils',group:'time',abc:['Veils','See-through','Folds'],def:[.45,.5,.5],pal:11,ear:{c:['bass',.15]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.9+lamp(.05)*.10*exp(-dot(p-vec2(.3*sin(t*.07),.1),p-vec2(.3*sin(t*.07),.1))*1.1);
  for(int i=0;i<7;i++){float K=float(i);if(K>.8+A*6.2)break;float h=h1(K*3.7+.9),g=h1(K*6.1+2.),E=ear(h,0.),X=1.25*sin(t*(.045+.035*h)+K*2.3),W=(.26+.40*g)*(1.+.12*sin(t*.11+K)),s=(1.-p.y)*.5;
    float sw=C*(.10*sin(p.y*1.9+t*.33+K)+.05*sin(p.y*3.7-t*.41+K*2.))*s,x=(p.x-X-sw)/W,bo=-.78-.16*h+.035*sin(x*5.+t*.4+K)*C,so=.012+.03*(1.-h);
    float m=smoothstep(so/W+.01,-so/W,abs(x)-1.)*smoothstep(-.03,.03,p.y-bo);if(m<=0.)continue;float fo=x*(5.+4.*g)+1.3*sin(p.y*1.1+t*.21+K)*C+K,la=.5+.5*sin(fo*2.2+.9*sin(fo*.9));la=mix(.72,la,C);
    vec3 k=lamp(h*.85+K*.07);float op=mix(.88,.34,B)*(.72+.38*(1.-la))*m;c=c*mix(vec3(1.),k*.7+.3,op*B)*(1.-op*.55)+k*op*(.16+.62*la*la)*(.85+.6*E);c+=k*.20*m*(smoothstep(.985,1.,abs(x))+in_(abs(p.y-bo-.03)-.006,.01))*.5;}
  return c*(.86+.22*n2(p*vec2(150.,120.)))*1.2;}`},
dominoes:{name:'Dominoes',group:'time',abc:['How many','Thickness','Rows'],def:[.5,.4,.3],pal:5,ear:{b:['bass',.1]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float M=1.+floor(C*2.99),H=M<1.5?.86:M<2.5?.56:.40,gapY=2./M,r0=floor((p.y+1.)/gapY);r0=clamp(r0,0.,M-1.);float fy=-1.+gapY*r0+(gapY-H)*.5-.03,di=mod(r0,2.)<.5?1.:-1.;vec3 c=uPal[0]*.7;vec2 q=vec2(p.x*di,p.y-fy);
  float n=7.+floor(A*19.),W=3.3/n,w=min(W*.62,mix(.018,.11,B)),k0=floor((q.x+1.65)/W),ref=1.;if(q.y<0.){q.y=-q.y;ref=.16*exp(-q.y*5.);}
  float T=t*.115+r0*.37,cy=fract(T),ro=floor(T),go=cy*2.,bk=step(1.,go);                 // over they go, and then up again
  for(int j=-9;j<=2;j++){float k=k0+float(j);if(k<0.||k>=n)continue;float h=(k+.5)/n,f=0.,la=min(1.45,1.5708-asin(clamp(w/W*1.05,0.,.97))),an=la;
    for(int z=5;z>=0;z--){float K=k+float(z);if(K>=n){an=la;continue;}float u=fract(go)*1.45-(K+.5)/n*1.12;f=clamp(u/.20,0.,1.);f=bk<.5?f*f:1.-es(clamp(u/.25,0.,1.));
      an=min(f*la,K>n-1.5?la:an+asin(clamp((W-w)/H*cos(an),0.,1.)));}
    vec2 o=vec2(k*W+(W+w)*.5-1.65,0.),d=rot(-an)*(q-o);vec2 b=d-vec2(-w*.5,H*.5);float D=bx(b,vec2(w,H)*.5-.008)-.008,E=ear(h,0.);if(D>.25)continue;vec3 a=ink(h*.9+ro*.13+r0*.31+.03);
    float fa=sin(f*PI);vec3 s=a*(.55+.55*smoothstep(-.5*H,.5*H,b.y))*(.95+.5*fa+.7*E);s*=1.-.45*in_(abs(b.y)-.004,px*1.3);c=mix(c,c*.55,exp(-max(D,0.)*30.)*ref);c=mix(c,s,in_(D,px*1.4)*ref);}
  c+=lamp(.1)*.09*smoothstep(px*1.8,0.,abs(p.y-fy))*step(abs(p.x),1.68);return c*paper(p)*1.3;}`},
gears:{name:'Clockwork',group:'time',abc:['Wheels','Teeth','Glow'],def:[.6,.5,.4],pal:3,ear:{c:['bass',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.6;float M=.0205,ph=t*.055;vec2 o=vec2(-.86,-.18);float Np=30.,aP=0.,A0=ph;float di=1.;
  for(int i=0;i<7;i++){float K=float(i);if(K>1.2+A*5.8)break;float N=i==0?34.:i==1?16.:i==2?26.:i==3?12.:i==4?30.:i==5?14.:20.;
    if(i>0){float di2=i==1?.55:i==2?-.50:i==3?.85:i==4?-.15:i==5?-1.75:1.9;float dd=(Np+N)*M;vec2 o2=o+dd*vec2(cos(di2),sin(di2));A0=di2+PI+PI/N-(A0-di2)*Np/N;o=o2;}                      // placed and turned so that its teeth meet the last one's
    Np=N;float R=N*M;vec2 d=p-o;float r=length(d);if(r>R+.6)continue;float an=atan(d.y,d.x)-A0,E=ear(h1(K*3.3+.3),0.),z=cos(an*N),th=M*mix(.25,1.05,B),D=(r-R-th*clamp(z*2.2,-1.,1.))*.85,e=px*1.5;vec3 k=ink(K*.163+.04);
    float sp=4.+mod(K,3.),sa=abs(mod(an+PI/sp,2.*PI/sp)-PI/sp)*r,ho=max(max(R*.28-r,r-R*.76),.030+R*.05-sa);float body=in_(D,e)*(1.-in_(ho,e))*(1.-in_(r-R*.09,e));
    vec3 s=k*(.50+.30*smoothstep(R,-R,dot(d,vec2(.5,-.8))))*(.86+.24*n2(vec2(r*90.,an*3.)))*(1.+.35*E);s+=k*.55*in_(abs(r-R*.86)-.004,e)+k*.45*in_(abs(ho)-.005,e);
    c*=1.-.45*exp(-max(D,0.)*20.)*step(0.,D);c=mix(c,s,body);c+=lamp(K*.163+.04)*C*(.16+.35*E)*exp(-abs(D)*16.)+lamp(.1)*C*.5*in_(r-R*.06,e);}
  return c*paper(p)*1.3;}`},
});
