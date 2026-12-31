// Points and swarms, and lines, bars and squares: relatives of Crossing points, Dancing specks, Flying squares, Shutters and Gliding lines.
// Same rules as scenes.js: few shapes, a lot of dark, and every one takes a palette.
const PLAY=SHAPE_INK+`
float in_(float d,float e){return smoothstep(e,-e,d);}
float bx(vec2 q,vec2 s){vec2 a=abs(q)-s;return length(max(a,0.))+min(max(a.x,a.y),0.);}
float sg(vec2 p,vec2 a,vec2 b){vec2 d=b-a,q=p-a;return length(q-d*clamp(dot(q,d)/max(dot(d,d),1e-6),0.,1.));}
float man(vec2 q){float b=bx(q-vec2(0,.30),vec2(.17,.52)-.13)-.13;return min(min(length(q*vec2(1.,.80)-vec2(0,.785))-.088,bx(q-vec2(0,.86),vec2(.034,.09))),b);}     // someone standing, one unit tall
float es(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
`;
Object.assign(SCENES,{
// ---- points and swarms
starlings:{name:'Starlings',group:'points',abc:['Birds','Gathering','Ripples'],def:[.55,.4,.5],pal:2,ear:{a:['level',.15],c:['bass',.35]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*(.7+.5*p.y)+lamp(.05)*.045*exp(-sq(p.y+1.1)*1.6);
  vec2 w=p+vec2(.26*sin(p.y*2.1+t*.31),.22*sin(p.x*1.7-t*.24));float D=0.;
  for(int i=0;i<4;i++){float K=float(i);vec2 o=vec2(1.05*sin(t*(.13+.021*K)+K*1.1),.50*sin(t*(.17+.016*K)+K*.8)),d=rot(t*.09+K*.9)*(w-o)*vec2(1.,2.1);D+=exp(-dot(d,d)*mix(2.,8.,B))*(1.-.13*K);}
  D*=mix(1.,.30+1.45*pow(n2(w*3.1+vec2(t*.5,-t*.35)),1.4),C);
  for(int l=0;l<4;l++){float L=float(l),g=15.+6.*L;vec2 q=rot(L*1.3+.2*sin(t*.11+L))*p*g+vec2(t*(1.1+.3*L),L*9.7+1.7*sin(t*.4+L*2.)),i=floor(q),r=h22(i+L*31.);
    float k=h2(i*1.3+L*17.+5.),s=clamp((D*(.35+1.5*A)-k)*2.4,0.,1.);if(s<=0.)continue;
    vec2 b=q-i-.5-(r-.5)*.46;b=rot(.7*sin(t*.9+r.x*6.))*b;b.x*=.52+.25*sin(t*(5.+4.*r.y)+r.x*40.);
    float R=(.07+.13*s)*(.75+.8*ear(r.y,0.)),e=px*g*1.2;c+=mix(vec3(1.05,.98,.86),lamp(r.x*.9),.55)*in_(length(b)-R,e)*(.34+.62*s);}
  return c*1.2;}`},
dotboard:{name:'Dot board',group:'points',abc:['Dots','How much is lit','Squareness'],def:[.4,.45,.1],pal:0,ear:{b:['bass',.25]},glsl:PLAY+`
float show(vec2 u,float id,float t){float k=floor(h1(id*3.1+.7)*5.),a=h1(id*7.3)*6.28;vec2 o=vec2(.8*sin(id*2.3),.35*cos(id*1.7)),v=rot(a)*u;
  if(k<1.)return .5+.5*sin(length(u-o)*5.5-t*1.3);
  if(k<2.)return .5+.5*sin(v.x*4.2-t*1.1);
  if(k<3.)return smoothstep(-.25,.35,sin(v.x*3.1+t*.6)*sin(v.y*3.1-t*.45));
  if(k<4.){vec2 m=vec2(1.05*sin(t*.33+a),.5*sin(t*.47));return smoothstep(.42,.0,abs(length(u-m)-.46));}
  return smoothstep(.35,.75,n2(u*2.1+vec2(t*.35,a)));}
vec3 scene(vec2 p,float t,float px){
  float n=5.+floor(A*16.),g=n*.5;vec2 q=p*g,i=floor(q),f=q-i-.5,u=(i+.5)/g;float T=t/13.+3.,k=floor(T),m=es((T-k-.72)/.28);
  float s1=show(u,k,t),s2=show(u,k+1.,t),v=mix(s1,s2,smoothstep(.0,1.,clamp(m*2.4-.5*(u.x*.5+.9),0.,1.)));
  v=clamp((v-(.92-B))*2.3,0.,1.)*(.62+.8*ear(clamp(abs(u.x)*.55,0.,1.),clamp(abs(u.y)*.3,0.,1.)));v=clamp(v,0.,1.);
  float R=.035+.40*v,d=mix(length(f),max(abs(f.x),abs(f.y)),C),e=px*g*1.3;vec3 h=ink(h1(k+mod(i.x+i.y,2.)*step(.6,h1(k*1.9))*3.)+.12*v);
  return uPal[0]*.35+h*(in_(d-R,e)*(.06+1.35*v)+.13*v*exp(-max(d-R,0.)*7.));}`},
joined:{name:'Joined dots',group:'points',abc:['Dots','Reach','Depth'],def:[.6,.5,.4],pal:9,ear:{b:['mids',.25]},glsl:PLAY+`
vec2 at(vec2 i,float t){vec2 r=h22(i);return i+.5+.38*sin(6.283*r+t*(.12+.16*r.yx));}
vec3 net(vec2 q,float t,float e,float s){
  vec2 b=floor(q);vec2 P[9];float on[9];vec3 c=vec3(0);float R=mix(.75,1.55,B);
  for(int k=0;k<9;k++){vec2 i=b+vec2(k%3-1,k/3-1);P[k]=at(i+s,t)-s;on[k]=step(h2(i+s+7.),.30+.70*A);float h=h2(i+s+3.),d=length(q-P[k]),E=ear(h,0.),r=.022+.030*h*(.5+E);
    c+=on[k]*lamp(h)*(in_(d-r,e*1.3)*(1.+1.4*E)+.10*exp(-d*11.)*(.3+E));}
  for(int k=0;k<9;k++){if(k==4)continue;float L=length(P[k]-P[4]),v=on[4]*on[k]*smoothstep(R,R*.55,L);if(v>0.)c+=mix(lamp(.2),vec3(.9),.35)*v*smoothstep(e*1.7+.004,e*.4,sg(q,P[k],P[4]))*.60;}
  for(int k=0;k<4;k++){int a=k*2+1,z=k==0?3:k==1?5:k==2?1:7;if(k==0){a=1;z=3;}else if(k==1){a=1;z=5;}else if(k==2){a=7;z=3;}else{a=7;z=5;}
    float L=length(P[a]-P[z]),v=on[a]*on[z]*smoothstep(R,R*.55,L);if(v>0.)c+=mix(lamp(.2),vec3(.9),.35)*v*smoothstep(e*1.7+.004,e*.4,sg(q,P[a],P[z]))*.60;}
  return c;}
vec3 scene(vec2 p,float t,float px){
  vec2 o=vec2(t*.030,.2*sin(t*.05));vec3 c=uPal[0]*.7+net(p*1.55+o*2.,t,px*1.55,3.);
  if(C>.01)c+=net(rot(.5)*p*2.7+o,t*.8,px*2.7+.03,40.)*.42*C;return c*1.15;}`},
bounce:{name:'Bouncing points',group:'points',abc:['Points','Size','Trails'],def:[.45,.45,.55],pal:1,ear:{b:['bass',.2]},glsl:PLAY+`
// Each one bounces once more a minute than its neighbour, so they drift apart and fall back into step
vec3 scene(vec2 p,float t,float px){
  float n=3.+floor(A*18.),W=3.3/n,x=(p.x+1.65)/W,k0=floor(x),fl=-.70;vec3 c=uPal[0]*.45;
  for(int j=-1;j<=1;j++){float k=k0+float(j);if(k<0.||k>=n)continue;float X=(k+.5)*W-1.65,w=(22.+k)/60.,h=k/n,E=ear(h,0.);vec3 q=lamp(h*.95+.02);
    float R=min(W*.46,mix(.022,.13,B))*(.8+.5*E),H=1.42-R;
    for(int g=0;g<7;g++){float G=float(g);if(G>.5&&G>C*6.9)break;float u=(t-G*.055)*w,f=fract(u),y=fl+R+H*4.*f*(1.-f)*(.72+.28*h1(k+9.));
      float land=exp(-min(f,1.-f)*34.);vec2 d=(p-vec2(X,y+R*land*-.22))/vec2(1.+.22*land,1.-.25*land);float D=length(d);
      c+=q*(g==0?in_(D-R,px*1.4)*(1.15+.8*E)+.12*exp(-max(D-R,0.)*13.):in_(D-R*(1.-G*.07),px*3.+.006)*.17*(1.-G/8.));}
    float f=fract(t*w),hit=exp(-f*7.),l=abs(p.x-X);c+=q*exp(-abs(p.y-fl)*90.)*smoothstep(W*.5*(1.2+f*2.),0.,l)*hit*1.3;
    c+=q*.28*exp(-sq((p.x-X)/(R*1.2)))*exp((p.y-fl)*5.)*step(p.y,fl)*(.25+hit);}
  c+=lamp(.1)*.10*smoothstep(px*2.,0.,abs(p.y-fl))*step(abs(p.x),1.7);return c*1.1;}`},
pendula:{name:'Pendulums',group:'points',abc:['Weights','Size','Swing'],def:[.6,.45,.55],pal:3,ear:{b:['bass',.2]},glsl:PLAY+`
// A pendulum wave: the longer the thread the slower it swings, in steps of one swing a minute and a half
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.6+lamp(.1)*.020*exp(-dot(p-vec2(0,.9),p-vec2(0,.9))*1.2);float n=3.+floor(A*19.);vec2 o=vec2(.12*sin(t*.05),1.22);
  for(int i=0;i<22;i++){float K=float(i);if(K>=n)break;float f=(K+.5)/n,w=6.28318*(40.-K*24./n)/90.,L=mix(.42,2.05,f),a=mix(.10,.92,C)*(1.-.35*f)*sin(w*t);vec2 b=o+L*vec2(sin(a),-cos(a));
    float E=ear(f,0.),R=mix(.016,.085,B)*(.75+.5*f)*(.85+.4*E),d=length(p-b);vec3 k=ink(f*.9+.03);
    c=mix(c,k*.40+.05,smoothstep(px*1.6,px*.2,sg(p,o,b))*.45);c*=1.-.55*exp(-max(d-R,0.)*22.)*step(R,d);
    float sh=.38+.95*smoothstep(R,-R,dot(p-b,vec2(.45,-.8)));c=mix(c,k*sh*(1.1+.8*E)+.25*exp(-dot(p-b-R*vec2(-.3,.4),p-b-R*vec2(-.3,.4))/(R*R*.05)),in_(d-R,px*1.4));}
  return c*paper(p)*1.25;}`},
fireflies:{name:'Fireflies',group:'points',abc:['How many','Glow','Wandering'],def:[.5,.5,.5],pal:8,ear:{b:['highs',.35]},glsl:PLAY+`
vec2 way(vec2 r,float t){return vec2(sin(t*(.31+.3*r.x)+r.y*6.28)+.4*sin(t*(.83+.4*r.y)+r.x*20.),cos(t*(.27+.3*r.y)+r.x*6.28)+.4*sin(t*(.71+.4*r.x)+r.y*20.));}
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*(.8-.4*p.y)+lamp(.5)*.018*fbm(p*vec2(1.2,2.)+t*.02)*smoothstep(1.,-1.,p.y);
  for(int l=0;l<3;l++){float L=float(l),g=1.25+L*.95;vec2 q=p*g+vec2(t*.02*(L+1.),L*5.3),b=floor(q);
    for(int k=0;k<9;k++){vec2 i=b+vec2(k%3-1,k/3-1),r=h22(i+L*23.);if(h2(i+L*11.+4.)>.18+.78*A)continue;
      float am=.10+.30*C,u=t*(.10+.09*r.x)+r.y*9.,f=fract(u),bl=smoothstep(0.,.10,f)*smoothstep(.62,.16,f);bl*=.7+.8*ear(r.x,0.);if(bl<.004)continue;
      vec2 a=i+.5+(r-.5)*.4+am*way(r,t),z=i+.5+(r-.5)*.4+am*way(r,t-.5);float d=sg(q,a,z)/g,dh=length(q-a)/g,s=(.0075+.005*r.y)*(1.3-.25*L)+px*.5;vec3 h=lamp(r.x*.55+.02);
      c+=h*bl*(exp(-dh*dh/(s*s))*3.2+exp(-d*d/(s*s*.6))*.55+(.05+.42*B)*exp(-dh*mix(26.,9.,B)))*(1.-.22*L);}}
  float gr=0.;for(int l=0;l<2;l++){float L=float(l),x=p.x*(17.+8.*L)+L*4.+.7*sin(t*.4+p.x*2.+L)*(p.y+1.),i=floor(x),h=-.96+.34*h1(i+L*50.)+.10*sin(i*.4);gr=max(gr,smoothstep(.02,-.02,abs(x-i-.5)-.36*clamp((h-p.y)*4.,0.,1.)));}
  return c*(1.-.85*gr);}`},
globe:{name:'Dot globe',group:'points',abc:['Dots','Size','Waves'],def:[.4,.5,.55],pal:9,ear:{b:['bass',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float R=.86,M=5.+floor(A*20.),r2=dot(p,p)/(R*R);vec3 c=uPal[0]*.6+lamp(.1)*.03*exp(-max(sqrt(r2)-1.,0.)*4.);if(r2>=1.)return c;
  float z=sqrt(1.-r2);
  for(int s=0;s<2;s++){vec3 n=vec3(p/R,s==0?-z:z);n.yz=rot(.42+.12*sin(t*.07))*n.yz;n.xy=rot(.25)*n.xy;
    float la=asin(clamp(n.y,-1.,1.)),ro=floor((la/PI+.5)*M),lc=((ro+.5)/M-.5)*PI,cnt=max(1.,floor(cos(lc)*M*2.)),lo=atan(n.x,n.z)+t*.11,u=lo/6.28318*cnt,i=floor(u);
    float lon=(i+.5)/cnt*6.28318;vec2 d=vec2((lo-lon)*cos(la),la-lc);float id=h2(vec2(mod(i,cnt),ro)),wv=.5+.5*sin(lc*4.+2.*sin(lon-t*.11)-t*.9);
    float E=ear(abs(lc)/1.6,0.),rad=PI/M*mix(.12,.46,B)*mix(1.,.25+1.*wv,C)*(.75+.6*E),e=px/R*1.5/max(z,.12);
    float m=in_(length(d)-rad,e);c+=ink((ro+.5)/M+.10*wv+.06*id)*m*(s==0?.16:1.15+.7*E)*smoothstep(0.,.25,z);}
  return c*1.1;}`},
confetti:{name:'Confetti',group:'points',abc:['Scraps','Size','Tumbling'],def:[.32,.5,.55],pal:7,ear:{b:['hit',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.7+uPal[2]*.010*(1.+p.y);
  for(int l=0;l<4;l++){float L=float(l),z=.42+.22*L,g=2.9/z*.62;vec2 q=p*g;q.x+=L*3.7+.18*sin(q.y*.7+t*.3+L);float cx=floor(q.x);
    for(int j=-1;j<=1;j++){float x=cx+float(j),h=h1(x*1.7+L*31.),y=q.y+t*(.30+.22*h)*(.7+.5*z)+h*19.,cy=floor(y);vec2 id=vec2(x,cy+L*57.),r=h22(id);if(h2(id+8.)>.14+.74*A)continue;
      float a=t*(.5+1.2*r.x)+r.y*20.,tu=t*(1.1+1.9*r.y)+r.x*9.;vec2 d=vec2(q.x-x-.5-(r.x-.5)*.45-.13*sin(a)*C,y-cy-.5-(r.y-.5)*.3);
      d=rot(r.x*6.28+.9*sin(a)*C)*d;float fl=mix(1.,cos(tu),C),s=mix(.10,.36,B)*(.65+.6*r.y)*(.85+.35*ear(r.x,0.)),sh=.40+.75*abs(fl);vec2 S=vec2(s,s*mix(.45,1.,step(.4,r.x))*max(abs(fl),.05));
      vec3 k=ink(r.y+.1);if(fl<0.)k=mix(k,vec3(.8,.74,.62),.45);float e=px*g*1.4+(L<.5?.05:0.),m=h1(r.x*91.)<.3?in_(length(d/vec2(1.,max(abs(fl),.05)))-s,e/max(abs(fl),.2)):in_(bx(d,S),e);
      c=mix(c,k*sh*(.30+.85*z),m);}}
  return c*paper(p)*1.15;}`},
// ---- lines, bars and squares
strings:{name:'Plucked strings',group:'bars',abc:['Strings','Swing','Thickness'],def:[.45,.45,.35],pal:3,ear:{b:['hit',.35]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=2.+floor(A*12.);vec3 c=uPal[0]*(.6+.6*fbm(p*vec2(.8,6.)+3.));float x=p.x/1.95;
  for(int i=0;i<14;i++){float K=float(i);if(K>=n)break;float f=(K+.5)/n,y0=(f-.5)*1.72,h=h1(K*3.7+.4),u=t*(.11+.10*h)+h*7.,k=floor(u),v=u-k,r=h2(vec2(K,k)),E=ear(f,0.);
    float m=1.+floor(r*3.99),en=exp(-v*3.6)*smoothstep(0.,.012,v),am=mix(.02,.34,B)*(en*(.5+.7*r)+.22*E)/sqrt(m)*1.5;am=min(am,1.5/n+.07);
    float sh=sin(3.14159*m*(x*.5+.5))*(1.-pow(abs(x),12.)),y=y0+am*sh*sin(t*(21.+7.*h))+wav(fract(x*.5+.5+h))*.012,be=abs(am*sh),d=abs(p.y-y),l=mix(.8,4.2,C)*px*(1.+.5*h)+.0008;
    vec3 q=lamp(f*.9+.04);c+=q*(smoothstep(l+px,l*.4,d)*(.42+1.7*en+.8*E)+.10*(.3+2.*en)*exp(-d*26.));
    c+=q*in_(abs(p.y-y0)-be,px*2.)*(.04+.10*en)*step(.004,be);}
  float peg=smoothstep(.02,.0,abs(abs(p.x)-1.72)-.004);return c+lamp(.1)*peg*.05;}`},
fan:{name:'Folding fan',group:'bars',abc:['Blades','Opening','See-through'],def:[.5,.55,.45],pal:7,ear:{b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.6;vec2 o=vec2(.22*sin(t*.06),-1.02);float n=3.+floor(A*17.),op=mix(.10,1.42,B)*(.62+.38*sin(t*.16)),le=.38*sin(t*.09);
  for(int i=0;i<20;i++){float K=float(i);if(K>=n)break;float f=n>1.?K/(n-1.)*2.-1.:0.,E=ear(K/n,0.),a=le+f*op+.05*sin(t*.31+K*.8);vec2 q=rot(a)*(p-o);float L=1.18+.26*E+.12*sin(t*.23+K*1.9),w=mix(.05,.15,q.y/L)*clamp(12./n+.35,.6,1.5);
    float d=max(max(abs(q.x)-w,.16-q.y),q.y-L-.35*w*(1.-sq(q.x/max(w,.01))));float m=in_(d,px*1.4),s=q.x/max(w,.01);if(d>.12)continue;
    c*=1.-.42*(1.-m)*exp(-max(d,0.)*30.)*step(0.,q.y);
    vec3 k=ink(K*.137+.05)*(.50+.62*smoothstep(-1.1,.9,s))*(.62+.55*smoothstep(0.,L,q.y));k+=ink(K*.137+.3)*.8*in_(abs(q.y-L*.84)-.022,px*1.5);
    c=mix(c,mix(k,c*.75+k*.85,C),m);}
  c=mix(c,ink(.6)*.5,in_(length(p-o)-.09,px*1.5));return c*paper(p)*1.15;}`},
sliding:{name:'Sliding bars',group:'bars',abc:['Lanes','Length','Tails'],def:[.4,.45,.4],pal:7,ear:{b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=3.+floor(A*15.),y=(p.y*.5+.5)*n,k=floor(y),f=y-k-.5,h=h1(k*2.3+1.),di=h1(k*5.9+.2)<.5?-1.:1.,L=mix(1.0,2.7,h1(k*7.1+3.)),x=(p.x*di-t*(.07+.17*h)-.09*sin(t*.35+k*1.7))/L+h*31.;vec3 c=uPal[0]*.6;
  float hh=.5-mix(.05,.34,h1(k*3.3+4.)),V=in_(abs(f)-hh,px*n*.7),i=floor(x);
  for(int j=0;j<2;j++){float I=i+float(j),r=h2(vec2(I,k)),r2=h2(vec2(I,k+40.));if(r2>.86)continue;float E=ear((k+.5)/n,0.),le=clamp(mix(.05,.62,B)*(.35+.9*r)*(.75+.7*E),.02,.9),s=(I+.95-x)*L,m=in_(-s,px*1.4)*in_(s-le*L,px*1.4),ta=step(le*L,s)*exp(-(s-le*L)/(.05+.9*C))*C*.65*smoothstep(1.,.75,s/L);vec3 q=ink(r*.9+k*.03);
    c=mix(c,q*(.75+.75*E),m*V);c+=q*ta*V*.55;}
  return c*paper(p)*1.15;}`},
richter:{name:'Growing squares',by:'Hans Richter',group:'bars',abc:['Shapes','Size','Colour'],def:[.45,.5,.35],pal:2,ear:{b:['bass',.2]},glsl:PLAY+`
// After Rhythmus 21, 1921: a shape lying over another turns light to dark
vec3 scene(vec2 p,float t,float px){
  float v=0.,id=0.;vec3 tint=vec3(0);
  for(int i=0;i<8;i++){float K=float(i);if(K>.8+A*7.2)break;float T=9.+6.*h1(K*3.3),u=t/T+h1(K*8.1+.6),k=floor(u),f=u-k;vec2 s=vec2(K,k);float ty=h2(s+1.),r=h2(s+2.);
    vec2 o=vec2(floor(h2(s+3.)*5.-2.)*.42,floor(h2(s+4.)*3.-1.)*.36),S=mix(.12,.78,B)*mix(.45,1.25,r)*vec2(1.,mix(.7,1.,h2(s+5.)))*(1.+.18*ear(r,0.));
    float g=es(f/.30),z=es((f-.70)/.30);
    if(ty<.34){S*=g*(1.-z);}                                                     // swells and shrinks
    else if(ty<.6){S.x=mix(2.4,S.x,g);S.y*=g*(1.-z);}                  // a bar that closes to a square
    else if(ty<.82){o.x+=mix(-3.4,0.,g)+3.4*z;}                                  // slides in, waits, slides out
    else{S.y=mix(1.6,S.y*.4,g);S.x*=.35+.65*g;S*=1.-z;}
    float m=in_(bx(p-o,S),px*1.4)*step(.004,min(S.x,S.y));v=abs(v-m);tint=mix(tint,ink(h2(s+6.)),m);}
  vec3 bone=vec3(.90,.86,.76),q=mix(bone,tint*1.25,C);return mix(uPal[0]*.7+vec3(.008),q,v)*(.82+.26*fbm(p*vec2(9.,11.)));}`},
eggeling:{name:'Diagonal symphony',by:'Viking Eggeling',group:'bars',abc:['Figures','Strokes','Curves'],def:[.5,.5,.5],pal:2,ear:{b:['mids',.2]},glsl:PLAY+`
// After Symphonie diagonale, 1924: figures drawn stroke by stroke and taken away again
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.6;p+=(vec2(n2(p*19.),n2(p*19.+9.))-.5)*.006;
  for(int i=0;i<5;i++){float K=float(i);if(K>.8+A*4.2)break;float T=11.+5.*h1(K*2.9),u=t/T+h1(K*6.7+.2),k=floor(u),f=u-k;vec2 s=vec2(K,k);float si=h2(s+1.)<.5?-1.:1.,S=mix(.42,.85,h2(s+2.));
    vec2 o=(h22(s+3.)-.5)*vec2(2.2,.9),q=rot(si*.785)*(p-o)/S;float e=px/S*1.4,g=es(f/.42)*1.15,z=es((f-.62)/.36)*1.15,n=3.+floor(B*9.),v=0.;
    float y=(q.y*.5+.5)*n,j=floor(y);if(j>=0.&&j<n){float w=.5+.5*sin(j*(.7+1.6*h2(s+5.))+h2(s+6.)*6.),le=(.12+.80*w)*(1.+.25*ear((j+.5)/n,0.)),ap=clamp((g-j/n*.6)*2.5,0.,1.),go=clamp((z-j/n*.6)*2.5,0.,1.),th=mix(.07,.34,h2(s+vec2(j,7.)));
      float x=q.x+.25;v=in_(abs(y-j-.5)-th,e*n*.5)*in_(x-le*ap,e)*in_(le*go-x,e)*smoothstep(0.,.06,ap-go);}
    if(C>.02){vec2 a=q-vec2(.18,-.05);float r=length(a),an=atan(a.y,a.x)/6.28318+.5,m=1.+floor(C*4.99),R=(r-.42)/.105,b=floor(R);if(b>=0.&&b<m){float ex=(.22+.34*h2(s+vec2(b,9.))),A0=fract(an+h2(s+11.)*.4);v=max(v,in_(abs(R-b-.5)-mix(.10,.32,h2(s+vec2(b,12.))),e*9.)*in_(A0-ex*clamp(g*1.4-b*.12,0.,1.),.006)*in_(ex*clamp(z*1.3-b*.1,0.,1.)-A0,.006)*step(z,g));}}
    vec3 h=mix(vec3(.95,.92,.84),ink(h2(s+8.)),.45);c=max(c,h*v*1.15);}
  return c*(.85+.2*fbm(p*14.));}`},
gratings:{name:'Crossed gratings',group:'bars',abc:['Fineness','Straight to round','Softness'],def:[.3,.45,.35],pal:1,ear:{c:['mids',.2]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=mix(9.,38.,A);vec2 o=vec2(.55*sin(t*.071),.30*sin(t*.093)),o2=vec2(.50*sin(t*.059+2.),.34*cos(t*.08)),u=rot(.35*sin(t*.043))*(p-o),v=rot(-.5*sin(t*.037+1.))*(p-o2);
  float a=mix(u.x,length(u),B)*n-t*.35,b=mix(v.x+.12*v.y,length(v),B)*n*1.06+t*.27,e=px*n*1.2,so=mix(.02,.5,C)+e;
  float x=smoothstep(.5-so,.5+so,abs(fract(a)-.5)*2.),y=smoothstep(.5-so,.5+so,abs(fract(b)-.5)*2.);float E=ear(clamp(length(p)*.5,0.,1.),0.);
  vec3 k=lamp(.12+t*.004),l=lamp(.47+t*.004);vec3 c=uPal[0]*.4+k*x*(1.-y)*.16+l*y*(1.-x)*.16+mix(k,l,.5+.5*sin(p.x*1.3+t*.11))*x*y*(.95+.9*E);
  return c*exp(-dot(p,p)*.42)*paper(p)*1.1;}`},
weave:{name:'Weaving',group:'bars',abc:['Ribbons','Width','Looseness'],def:[.22,.6,.45],pal:7,ear:{b:['mids',.2]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=1.4+A*4.6;vec2 q=rot(.42+.10*sin(t*.03))*p*n+vec2(t*.05,-t*.037);q+=C*.22*vec2(sin(q.y*1.3+t*.27),sin(q.x*1.1-t*.23));vec2 i=floor(q),f=q-i-.5;vec3 c=uPal[0]*.5;
  float e=px*n*1.4,wx=mix(.10,.47,B)*(.7+.35*h1(i.x*3.1))*(.85+.35*ear(h1(i.x*5.),0.)),wy=mix(.10,.47,B)*(.7+.35*h1(i.y*4.3+9.))*(.85+.35*ear(h1(i.y*7.),0.));wx=min(wx,.485);wy=min(wy,.485);
  float a=in_(abs(f.x)-wx,e)*step(.34,h1(i.x*7.7+2.)),b=in_(abs(f.y)-wy,e)*step(.34,h1(i.y*6.1+5.)),up=mod(i.x+i.y,2.);
  vec3 ka=ink(h1(i.x*1.9+.5)),kb=ink(h1(i.y*2.7+3.5));ka=mix(ka,ink(h1(i.x*1.9+.5)+.3),in_(abs(f.x)-wx*.26,e));kb*=.8+.35*step(.5,fract(q.x*2.+t*.15));
  float ba=1.-.62*smoothstep(.12,.5,abs(f.y))*(1.-up),bb=1.-.62*smoothstep(.12,.5,abs(f.x))*up;ka*=(.62+.5*(1.-sq(f.x/max(wx,.01))))*(up>.5?1.08:ba*.8);kb*=(.62+.5*(1.-sq(f.y/max(wy,.01))))*(up<.5?1.08:bb*.8);
  if(up>.5){c=mix(c,kb*(1.-.55*step(.34,h1(i.x*7.7+2.))*exp(-max(abs(f.x)-wx,0.)*9.)),b);c=mix(c,ka,a);}else{c=mix(c,ka*(1.-.55*step(.34,h1(i.y*6.1+5.))*exp(-max(abs(f.y)-wy,0.)*9.)),a);c=mix(c,kb,b);}
  return c*paper(p)*1.0;}`},
doorways:{name:'Doorways',group:'bars',abc:['Doors','Width','Sway'],def:[.45,.5,.45],pal:7,ear:{b:['bass',.2]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float T=t*.13,st=floor(T),u=T-st,gap=mix(1.25,.42,A);vec3 c=vec3(0);float fr=1.;
  for(int i=0;i<13;i++){float K=float(i),z=(K+1.-u)*gap+.18,id=K+st;vec2 o=C*vec2(.55*sin(t*.09+z*.55),.18*sin(t*.07+z*.4))*(1.-1./(1.+z*.5)),h=vec2(mix(.34,1.25,B),.98)/z,q=p-o;
    float d=bx(q,h),e=px*1.3,hit=in_(-d,e);float E=ear(fract(id*.21),0.);vec3 k=ink(id*.171),k2=ink((id+1.)*.171);
    float gl=exp(-max(d,0.)*mix(5.,2.4,B)*z*.55),fog=exp(-z*.16),near=smoothstep(.18,.18+gap*.8,z);
    vec3 w=k2*(.05+1.15*gl*(.6+.9*E))*fog+k*.045;w*=.72+.28*smoothstep(-1.,1.,q.y*z);
    c+=fr*hit*near*w;fr*=1.-hit*near;if(fr<.01)break;}
  c+=fr*ink((st+13.)*.171)*.5;return c*paper(p)*1.1;}`},
nails:{name:'Thread and nails',group:'bars',abc:['Threads','Pattern','Glow'],def:[.75,.05,.4],pal:6,ear:{c:['mids',.3]},glsl:PLAY+`
// Nail k is tied to nail k times m, and m creeps upwards
vec3 scene(vec2 p,float t,float px){
  float n=20.+floor(A*52.),m=2.+B*5.+.75*sin(t*.041),R=.90;vec3 c=uPal[0]*.6;float r=length(p);if(r>R+.35)return c;p=rot(t*.02)*p;
  for(int i=0;i<72;i++){float K=float(i);if(K>=n)break;float f=K/n,a=f*6.28318,b=a*m;vec2 P=R*vec2(cos(a),sin(a)),Q=R*vec2(cos(b),sin(b));float E=ear(abs(f*2.-1.),0.),d=sg(p,P,Q);
    c+=lamp(abs(f*2.-1.)*.9)*(exp(-d*d/(px*px*1.5))*(.30+.95*E)+.022*(.2+2.*C)*exp(-d*24.));c+=vec3(1.,.95,.85)*in_(length(p-P)-.008,px)*.7;}
  return c;}`},
});
