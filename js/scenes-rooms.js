// Soft shapes, and light in dark rooms: relatives of Soft forms and Passing headlights. Same rules as scenes.js, and every one takes a palette.
Object.assign(SCENES,{
// ---- soft shapes
phases:{name:'Phases',group:'soft',abc:['Moons','Soft shadow','Out of step'],def:[.3,.4,.5],pal:2,ear:{b:['mids',.15]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=1.+floor(A*5.99),g=n*.5;vec2 q=p*g;if(mod(n,2.)>.5)q+=.5;vec2 i=floor(q),f=(q-i-.5)*2.;float id=h2(i+7.),E=ear(id,0.),R=.74*(.92+.16*E),r=length(f)/R,ph=t*.16+C*(i.x*.8+i.y*1.7)+(n<1.5?0.:id*C*1.5);
  vec3 k=lamp(id*.8+.05),c=uPal[0]*.6;vec2 s=f/R;float y=sqrt(max(0.,1.-s.y*s.y)),cs=cos(ph),sn=sin(ph),e=px*g*2./R*1.4;vec3 N=vec3(s,sqrt(max(0.,1.-r*r)));
  float so=mix(.02,.9,B),li=smoothstep(-so*.35-e,so+e,dot(N,vec3(sn,.0,-cs)));float tex=.72+.5*fbm(s*2.6+i*5.);
  c+=k*(li*tex*(1.+.6*E)*(.62+.5*N.z)+.012)*in_(r-1.,e);c+=k*.10*exp(-max(r-1.,0.)*4.5)*step(1.,r)*(.5-.5*cs)*(.5+E);return c*1.15;}`},
wax:{name:'Slow wax',group:'soft',abc:['Wax','Stickiness','Heat'],def:[.5,.45,.5],pal:0,ear:{c:['bass',.35]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float F=0.;vec2 G=vec2(0);float H=0.,W=0.,ex=mix(2.6,1.3,B);
  for(int i=0;i<10;i++){float K=float(i);if(K>1.6+A*8.4)break;float h=h1(K*2.7+.3),g=h1(K*5.1+4.),s=.5-.5*cos(t*(.055+.05*h)+g*6.28);s=s*s*(3.-2.*s);vec2 o=vec2((g-.5)*2.5+.22*sin(t*.08+K*2.),mix(-1.12,1.05,s)),d=p-o;
    d.y*=1.-.28*sin(3.1416*s);float R=.15+.17*h+.03*ear(h,0.),q=dot(d,d)/(R*R)+.02,f=pow(q,-ex);F+=f;G+=-2.*ex*f/q*d/(R*R);H+=f*h;W+=f;}
  float pool=exp(-(p.y+1.12)*9.);F+=pool*1.3;G.y-=pool*11.;
  float gl=length(G),d=(F-1.)/max(gl,.5),hi=1.-1./max(F,1.),m=smoothstep(-px*1.5-.004,px*1.5+.004,d),up=smoothstep(1.1,-1.1,p.y);vec3 a=lamp(.06),b=lamp(.36+.2*(H/max(W,.01)-.5));
  vec3 c=uPal[0]*.8+a*(.012+.17*up*up*C)+a*.09*exp(-max(-d,0.)*7.)*up;float un=G.y/(gl+2.5)*(1.-hi*hi),rim=1.-hi;                        // un: how far the surface faces down, towards the lamp
  vec3 w=mix(b*.55,a,.30+.45*up)*(.34+.5*up*(.5+C)+.34*un)+a*rim*rim*(.30+.45*C)*(1.+.7*un);w*=.85+.35*hi;return mix(c,w,m)*1.15;}`},
petals:{name:'Opening petals',group:'soft',abc:['Petals','Opening','Layers'],def:[.4,.5,.5],pal:10,ear:{b:['bass',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  p-=vec2(.10*sin(t*.05),.05*cos(t*.07));float r=length(p)+1e-4,a=atan(p.y,p.x);vec3 c=uPal[0]*.7+lamp(.55)*.03*exp(-r*1.6);float n=3.+floor(A*9.);
  for(int i=4;i>=0;i--){float K=float(i);if(K>.8+C*4.2)continue;float br=.5+.5*sin(t*.17-K*.75),op=mix(.75,1.75,B)*(.72+.34*br),R=(.30+.21*K)*op*(1.+.20*ear(K*.2,0.)),z=a+(mod(K,2.)<.5?1.:-1.)*t*.035+K*.45,s=6.28318/n,k=floor(z/s+.5),th=z-k*s;
    float x=r/R,wd=s*.62*pow(max(0.,sin(3.14159*pow(clamp(x,0.,1.),.72))),.62),d=(abs(th)-wd)*r,e=px*1.6+.004;float m=in_(d,e)*in_(x-1.,.01);if(m<=0.)continue;
    float v=abs(th)/max(wd,.02);vec3 q=mix(lamp(K*.19+.03),lamp(K*.19+.20),x*.8);q*=(.20+.62*x)*(.62+.45*(1.-v*v))+.5*smoothstep(.72,1.,v)*x+.14*pow(abs(cos(th*n*5.)),12.)*(1.-x);
    c=mix(c,q*1.35,m*mix(.90,.66,x));}
  c+=lamp(.85)*in_(r-.045-.02*ear(0.,0.),.012)*1.1+lamp(.1)*.25*exp(-r*7.);return c*(.86+.2*fbm(p*9.))*1.05;}`},
fields:{name:'Colour fields',group:'soft',abc:['Fields','Soft edges','Breathing'],def:[.4,.5,.5],pal:11,ear:{c:['bass',.35]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=1.+floor(A*4.99),so=mix(.012,.20,B);vec2 w=p+(vec2(fbm(p*2.3+3.),fbm(p*2.3+17.))-.5)*(.03+.22*B);vec3 g=lamp(.5+t*.0025),c=uPal[0]*.9+g*.045*(.6+.8*fbm(p*1.4+t*.01));float y=1.86/n;
  for(int i=0;i<5;i++){float K=float(i);if(K>=n)break;float h=h1(K*3.9+1.),E=ear(h,0.),br=1.+C*(.34*sin(t*(.19+.07*h)+K*2.1)+.55*(E-.3));float yc=-.93+y*(K+.5)+.03*sin(t*.07+K),H=y*.5*(.83+.12*sin(t*.05+K*2.7)),W=1.42+.08*sin(t*.06+K);
    float d=bx(w-vec2(0,yc),vec2(W,H)-so*.6),m=smoothstep(so,-so*1.3,d);vec3 q=mix(lamp(h*.9+K*.21+t*.0025),lamp(h*.9+K*.21+.12+t*.0025),smoothstep(-W,W,p.x+p.y));
    float br2=.55+.75*fbm(p*vec2(2.6,4.1)+K*9.)*(.8+.4*n2(p*vec2(9.,60.)));c=mix(c,q*br2*br*.92,m*.93);c+=q*.08*C*exp(-max(d,0.)*5.)*(1.-m)*br;}
  return c*1.05;}`},
discs:{name:'Crossing discs',group:'soft',abc:['Discs','Size','Glow'],def:[.4,.5,.4],pal:1,ear:{b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float v=0.,cnt=0.,H=0.;vec3 S=vec3(0),gl=vec3(0);
  for(int i=0;i<7;i++){float K=float(i);if(K>1.6+A*5.4)break;float h=h1(K*4.3+.8),g=h1(K*2.1+6.);vec2 o=vec2((1.15-.3*h)*sin(t*(.075+.045*h)+K*2.4),.52*sin(t*(.09+.04*g)+K*1.3));float R=mix(.18,.74,B)*(.62+.6*g)*(1.+.14*ear(h,0.)),d=length(p-o)-R,m=in_(d,px*1.4);
    vec3 k=lamp(h*.7+K*.13);v=abs(v-m);cnt+=m;S+=k*m*(.42+.58*smoothstep(-R*1.6,.0,d));gl+=k*exp(-abs(d)*mix(40.,7.,C))*(.05+.22*C)*(.5+.7*ear(h,0.));}
  vec3 c=uPal[0]*.7;if(cnt>.01){vec3 q=S/max(cnt,1.);c=mix(c,mix(q*.22,q,v)*(1.+.18*(cnt-1.)),min(cnt,1.));}return (c+gl)*paper(p)*1.1;}`},
canyon:{name:'Paper canyon',group:'soft',abc:['Sheets','Winding','Shadow'],def:[.45,.45,.55],pal:7,ear:{b:['mids',.12]},glsl:PLAY+`
float hg(vec2 p,float t){p+=.28*(.3+B)*vec2(sin(p.y*2.3+t*.10),cos(p.x*2.1-t*.08));float w=mix(.7,1.7,B);vec2 o=vec2(.35*sin(t*.06),.16*sin(t*.08));return .62*length((p-o)*vec2(.72,1.))+.62*(n2(p*w+vec2(t*.035,3.))-.5)+.20*(n2(p*w*2.2-t*.03+9.)-.5);}
vec3 scene(vec2 p,float t,float px){
  float n=3.+floor(A*8.),h=hg(p,t)*n*.95+.42,k=floor(h),f=h-k,e=clamp(px*n*1.6,.002,.4);vec3 c=vec3(0);
  for(int s=0;s<2;s++){float j=clamp(k-1.+float(s),0.,n+2.),E=ear(clamp(j/n,0.,1.),0.);vec3 q=j<.5?uPal[0]*.5+lamp(.02)*(.06+.5*E*E):ink(j*.27+.02)*(.14+.62*sq(clamp(j/n,0.,1.))+.12)*(1.+.35*(E-.3));
    float sh=0.;for(int z=1;z<5;z++){float Z=float(z);vec2 d=vec2(-.62,.78)*Z*(.008+.030*C);sh+=smoothstep(-.05,.18,hg(p+d,t)*n*.95+.42-j-1.);}q*=1.-.72*sh*.25*smoothstep(0.,.1,C);
    q*=paper(p*1.2+j*3.);c=s==0?q:mix(c,q,k<.5?1.:smoothstep(0.,e,f));}
  c+=vec3(1.,.95,.85)*.07*smoothstep(e*2.+.03,0.,f)*step(.5,k);return c*1.25;}`},
ribbon:{name:'Folded ribbon',group:'soft',abc:['Ribbons','Width','Twist'],def:[.35,.5,.5],pal:0,ear:{b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*.8;p=rot(.22*sin(t*.04))*p;
  for(int i=0;i<6;i++){float K=float(i);if(K>.8+A*5.2)break;float h=h1(K*3.1+.9),x=p.x,y0=(K-2.*A)*.27+.34*sin(x*(1.05+.4*h)+t*(.13+.05*h)+K*1.7)+.12*sin(x*2.3-t*.17+K),dy=.34*(1.05+.4*h)*cos(x*(1.05+.4*h)+t*(.13+.05*h)+K*1.7)+.276*cos(x*2.3-t*.17+K);
    float tw=x*mix(.25,3.3,C)+t*(.20+.07*h)+K*2.,cs=cos(tw),W=mix(.05,.34,B)*(1.+.35*(ear(h,0.)-.3)),w=max(W*abs(cs),.006),d=(p.y-y0)/sqrt(1.+dy*dy),m=in_(abs(d)-w,px*1.5);
    c*=1.-.55*(1.-m)*exp(-max(abs(d+.03)-w,0.)*15.);if(m<=0.)continue;float s=d/w;vec3 q=cs>0.?ink(K*.23+.04):ink(K*.23+.30)*.75;q*=.28+.85*pow(abs(cs),.7)*(.78+.30*s*sign(cs));q+=q*.8*smoothstep(.80,.90,abs(s))*step(abs(s),.96)*.5;
    c=mix(c,q,m);}
  return c*paper(p*vec2(.4,1.4))*1.2;}`},
// ---- light in dark rooms
door:{name:'Door ajar',group:'room',abc:['Opening','Dust','Footsteps'],def:[.4,.5,.5],pal:3,ear:{a:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float fy=-.46,x0=.16,w=mix(.012,.52,A)*(.62+.38*sin(t*.12)),top=.80;vec3 k=lamp(.12+.03*sin(t*.03)),wl=vec3(.8,.75,.7)*(.75+.35*fbm(p*1.6+3.)),c=wl*uPal[0]*1.1+wl*k*.004;
  float u=t*.085+.2,b=floor(u),f=u-b,di=h1(b)<.5?-1.:1.,who=step(h1(b*3.7+1.),.25+.75*C)*step(.01,C),xs=di*mix(-1.,1.4,f*2.4)+x0,bob=.012*abs(sin(t*4.));
  float all=1.-.55*who*step(f,.42)*smoothstep(.24+w*.5,.05,abs(xs-x0-w*.5));
  float gap=smoothstep(-px*1.5,px*1.5,p.x-x0)*smoothstep(px*1.5,-px*1.5,p.x-x0-w)*smoothstep(px,-px,p.y-top)*step(fy,p.y);
  float hd=1.-.93*who*step(f,.42)*in_(man((p-vec2(xs,fy+.06+bob))*.98),.012);
  float dl=max(0.,p.y>fy?0.:fy-p.y);
  if(p.y<fy){float l=x0-dl*1.55,r=x0+w+dl*.55,m=smoothstep(-.012-dl*.10,.012+dl*.10,p.x-l)*smoothstep(.012+dl*.10,-.012-dl*.10,p.x-r);float bo=1.-.10*step(.5,fract((p.x+.3)/(.22*(1.+dl*2.6))));c=c*.7+k*m*(.95*exp(-dl*1.7))*all*bo*(.8+.3*fbm(vec2(p.x/(1.+dl*2.),dl*9.)*3.));}
  else{c+=wl*k*.17*exp(-abs(p.x-x0-w)*3.2)*step(x0+w,p.x)*w*2.*all;c+=wl*k*.05*exp(-length(p-vec2(x0,fy))*1.6)*all;
    float fr=smoothstep(.030,.024,abs(p.x-(x0+w+.03)))*step(p.y,top)+smoothstep(.028,.022,abs(p.y-top-.028))*step(x0-.62,p.x)*step(p.x,x0+w+.055);c+=k*fr*.16*all;
    float dr=step(x0-.60,p.x)*step(p.x,x0)*step(p.y,top);vec2 pn=abs(vec2(p.x-x0+.30,mod(p.y+.46,.63)-.315))-vec2(.19,.24);c*=1.-.35*dr;c+=wl*k*dr*.035*smoothstep(.012,.0,abs(max(pn.x,pn.y)));}
  c+=mix(k,vec3(1.,.95,.86),.25)*gap*hd*(1.35-.35*p.y);
  float hz=exp(-abs(p.x-x0-w*.5+max(0.,.4-p.y)*.35)*mix(9.,3.2,B))*smoothstep(1.,-.3,p.y)*all;c+=k*hz*B*.16*(.5+w*2.);
  for(int l=0;l<2;l++){vec2 q=p*(6.+4.*float(l))+vec2(sin(t*.1+float(l)),t*.09),i=floor(q),r=h22(i+float(l)*9.);c+=k*hz*B*1.3*step(.55,r.y)*smoothstep(.07,.0,length(q-i-.2-.6*r))*(.5+.5*sin(t*.8+r.x*30.));}
  return c*1.1;}`},
blades:{name:'Fan in the wall',group:'room',abc:['Blades','Smoke','Grille'],def:[.35,.55,.4],pal:3,ear:{b:['bass',.3]},glsl:PLAY+`
float open_(vec2 q,float t,float n,float soft){float r=length(q),a=atan(q.y,q.x)+t*.85+r*.55,s=6.28318/n,z=abs(mod(a,s)/s-.5)*2.;float bl=smoothstep(.54-soft,.54+soft,z);return bl*smoothstep(.70+soft*.1,.70-soft*.1,r)*smoothstep(.13-soft*.1,.13+soft*.1,r);}
vec3 scene(vec2 p,float t,float px){
  vec2 o=vec2(.42,.12),q=p-o;float n=3.+floor(A*5.99),r=length(q);vec3 k=lamp(.10+.02*sin(t*.04)),wl=vec3(.75,.72,.70)*(.7+.4*fbm(p*2.+5.));vec3 c=wl*uPal[0]*.9;
  float G=smoothstep(.0,.02+px,abs(fract(r*7.5)-.5)/7.5-.006)*smoothstep(0.,.012+px,abs(q.x)-.008)*smoothstep(0.,.012+px,abs(q.y)-.008);G=mix(1.,G,step(.02,C)*min(1.,C*2.));
  float L=open_(q,t,n,.03+px)*G;vec3 lit=mix(k,vec3(1.,.94,.84),.35)*(1.15+.35*(1.-r))*(.9+.4*ear(.1,0.));c=mix(c,vec3(0),smoothstep(.78,.76,r)*.8);c+=lit*L;c+=k*.10*smoothstep(.035,.0,abs(r-.755))*smoothstep(-.6,.6,-q.x);
  vec2 v=vec2(-.62,-.30);float s=0.,j=h2(floor(p/(px*2.))+3.);for(int i=0;i<11;i++){float f=(float(i)+j)/11.;vec2 w=(q-v*f*2.4)/(1.+f*1.15);s+=open_(w,t,n,.10+.10*f)*exp(-f*1.6);}
  float sm=.45+.95*fbm(p*2.1+vec2(t*.05,-t*.03));c+=k*s/11.*(.25+1.7*B)*sm;return c*1.15;}`},
mirrorball:{name:'Mirror ball',group:'room',abc:['Spots','Softness','Smoke'],def:[.3,.35,.35],pal:10,ear:{a:['level',.1],c:['bass',.3]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*(.6+.5*fbm(p*1.5));vec2 o=vec2(.0,.62);float M=5.+floor(A*11.);
  for(int l=0;l<3;l++){float L=float(l);vec2 q=p-o-vec2((L-1.)*.5,0.)*.7;float D=.62+.16*L,lo=atan(q.x,D)+t*(.085+.03*L)*(L==1.?-1.:1.),la=atan(q.y,length(vec2(q.x,D)));float y=la/3.14159*M*1.6+L*.37,ro=floor(y),sh=h1(ro+L*9.),x=lo/6.28318*floor(M*2.6*max(.35,cos(la)))+sh*7.,i=floor(x);
    vec2 f=vec2(x-i,y-ro)-.5,r=h22(vec2(i,ro+L*41.));f=rot((r.x-.5)*.5+.3*sin(lo))*(f-(r-.5)*.34);float so=mix(.03,.34,B)+px*M,E=ear(r.x,0.),d=bx(f,vec2(.20,.15)*(.7+.5*r.y)),tw=pow(.5+.5*sin(t*(.4+.5*r.y)+r.x*40.),2.);
    float m=smoothstep(so*.6,-so*.35,d)*step(.48,r.y)*(.35+.65*tw)*(.6+1.1*E);c+=lamp(L*.27+.03+.08*r.x)*m*.85*exp(-dot(q,q)*.14);}
  vec2 q=p-o;float r=length(q),a=atan(q.y,q.x);float ra=pow(n2(vec2(a*9.+t*.35,3.)),3.)+pow(n2(vec2(a*17.-t*.23,8.)),4.);c+=lamp(.05)*ra*C*.75*exp(-r*1.15)*smoothstep(.10,.32,r)*(.6+.6*fbm(p*2.-t*.05));
  float R=.125;if(r<R+px*2.){vec3 n=vec3(q/R,sqrt(max(0.,1.-r*r/(R*R))));float lo=atan(n.x,n.z)+t*.5,la=asin(clamp(n.y,-1.,1.));vec2 g=vec2(lo*5.,la*5.),i=floor(g);vec2 f=abs(g-i-.5);vec3 b=lamp(h2(i)*1.)*pow(h2(i+floor(t*2.+h2(i)*5.)),3.)*2.2+.03;b*=smoothstep(.5,.42,max(f.x,f.y));c=mix(c,b,in_(r-R,px*1.5));}
  c+=vec3(.5)*in_(abs(q.x)-.003,px)*step(R,q.y)*.10;return c*1.1;}`},
lighthouse:{name:'Lighthouse',group:'room',abc:['Beam','Fog','Sea'],def:[.4,.5,.55],pal:9,ear:{b:['mids',.2]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float hz=-.34;vec2 o=vec2(.52,.10);float a=t*.42,cs=cos(a),sn=sin(a),fg=fbm(p*vec2(1.3,2.6)+vec2(t*.03,0.));vec3 k=mix(lamp(.10),vec3(1.,.96,.88),.4),sk=uPal[0]*(1.6-.5*p.y)+uPal[3]*.020*exp(-abs(p.y-hz)*4.);
  vec2 q=p;float ref=1.;if(p.y<hz){float d=hz-p.y;q.y=2.*hz-p.y;q.x+=(n2(vec2(p.x*7./(d*3.+.25),d*42./(d*1.2+.25)+t*.7))-.5)*(.07+.55*d);q.y+=(n2(vec2(p.x*4.,d*60.-t*1.1))-.5)*.10*C;ref=(.18+.5*C)*exp(-d*1.1);}
  vec2 v=q-o;vec3 l=vec3(0);
  for(int j=0;j<2;j++){float S=j==0?1.:-1.,x=v.x*S*sign(cs),z=sn*S*sign(cs)*1.,s=abs(cs);if(x>0.){float w=(.012+x*mix(.035,.16,A)*(1.+.9*z))/(.25+.75*s),b=exp(-sq((v.y+x*.05*z)/w))*exp(-x*(1.05-.55*B)/(s+.12)*.8);l+=k*b*(.12+1.0*B*fg*1.5+.10)*(.55+.5*z);}}
  float face=pow(max(abs(sn),0.),60.),rr=length(v);l+=k*(exp(-rr*rr*2600.)*3.*step(hz,p.y)+exp(-rr*16.)*.30+face*(exp(-rr*3.2)*.55+exp(-rr*rr*180.)*3.*step(hz,p.y))*(.6+B*.6));
  vec3 c=(p.y<hz?sk*.55:sk+stars(p,4.,px*1.2,9.)*.25*(1.-B))+l*ref;c+=uPal[1]*.030*B*fg*exp(-sq((p.y-hz)*3.));
  float tw=in_(abs(q.x-o.x)-.022-.022*clamp((o.y-q.y)*2.,0.,1.),px*1.5)*step(q.y,o.y-.015)*step(hz-.01,q.y),rk=step(q.y,hz+.055*exp(-sq((p.x-o.x)*4.)))*step(hz,p.y);c*=1.-.9*max(tw*(p.y<hz?.4:1.),rk);
  c+=k*step(p.y,hz)*pow(n2(vec2(p.x*22.,(hz-p.y)*70.+t*.8)),7.)*C*.5*(.2+face+.35*exp(-sq((p.x-o.x-cs)*1.4)));return c*1.15;}`},
floors:{name:'Passing floors',group:'room',abc:['Gate','Warmth','Someone waiting'],def:[.5,.4,.5],pal:3,ear:{b:['level',.2]},glsl:PLAY+`
// Seen from inside an old lift that stops now and then
vec3 scene(vec2 p,float t,float px){
  float T=t*.21,k=floor(T),f=T-k,go=k*2.+2.*es(f*1.25),y=p.y*.42+go+.5,fl=floor(y),g=y-fl;float mv=1.-smoothstep(.72,.82,f);vec3 c=uPal[0]*.4;float r=h1(fl*3.7+1.),E=ear(r,0.);
  vec3 h=mix(lamp(r*.9),lamp(.1),B)*(.65+.7*E);float so=.006+.05*mv*sin(3.14*clamp(f*1.25,0.,1.)),hall=smoothstep(.13-so,.13+so,g)*smoothstep(.93+so,.93-so,g),fx=p.x;
  float di=.62,bk=in_(bx(vec2(fx-.10*(r-.5),g-.50),vec2(di,.26)),.006+so*.5);vec3 w=h*(.07+.36*exp(-sq((g-.86)*3.))+.10*exp(-abs(fx)*1.4));w=mix(w,h*(.12+.55*exp(-dot(vec2(fx,(g-.62)*2.),vec2(fx,(g-.62)*2.))*1.8)),bk);
  float lampx=(h1(fl*5.3)-.5)*1.3;w+=mix(h,vec3(1.,.95,.85),.4)*(exp(-dot(vec2(fx-lampx,(g-.80)*2.2),vec2(fx-lampx,(g-.80)*2.2))*46.)*1.8+.25*exp(-length(vec2(fx-lampx,(g-.80)*2.2))*4.));
  float dx=(h1(fl*7.9+2.)-.5)*1.7,dr=in_(bx(vec2(fx-dx,g-.42),vec2(.15,.27)),.005+so*.5);w=mix(w,h*.10,dr);
  if(C>.01&&h1(fl*2.9+4.)<C){float hx=(h1(fl*9.1)-.5)*1.5+.02*sin(t*.5);vec2 q=vec2(fx-hx,(g-.13)*2.38);w*=1.-.95*in_(man(q*.88+vec2(0,-.12)),.010+so);}
  c+=w*hall;c+=h*.05*(1.-hall);c+=vec3(.5,.45,.4)*.02*(1.-hall)*step(.94,g);
  vec2 q=vec2(p.x*3.1,p.y*2.1);float z=min(abs(fract(q.x+q.y)-.5),abs(fract(q.x-q.y)-.5))/3.7,bar=min(z,abs(fract(q.x+.5)-.5)/3.1);float gt=in_(bar-.019*A,px*1.4);c*=1.-gt*.96*smoothstep(0.,.10,A);
  float sd=smoothstep(1.18,1.26,abs(p.x));vec3 wsh=h*.16*hall*exp(-(abs(p.x)-1.2)*1.6)*(.7+.4*n2(p*vec2(60.,3.)));return mix(c,uPal[0]*.3+wsh,sd)*1.15;}`},
searchlights:{name:'Searchlights',group:'room',abc:['Beams','Width','Cloud'],def:[.45,.4,.5],pal:5,ear:{a:['level',.1],b:['bass',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float cl=fbm(vec2(p.x*1.1+t*.02,(p.y-.2)*2.6)+3.),air=.55+.75*fbm(p*2.2+vec2(t*.04,-t*.02));vec3 c=uPal[0]*(1.2-.5*p.y);
  for(int i=0;i<9;i++){float K=float(i);if(K>.8+A*8.2)break;float h=h1(K*2.9+.6);vec2 o=vec2((h1(K*6.1+2.)-.5)*3.0,-1.06);float a=(.30+.30*h)*sin(t*(.10+.09*h)+K*1.9)-o.x*.20,E=ear(h,0.);vec2 q=rot(a)*(p-o);if(q.y<0.)continue;
    float w=.010+q.y*mix(.018,.13,B)*(.7+.6*h),x=q.x/w,b=smoothstep(1.,.62,abs(x))*(.62+.38*(1.-x*x))+.18*exp(-x*x*.6);vec3 k=mix(lamp(h*.8),vec3(1.),.22);
    c+=k*b*air*(.50+.9*E)*exp(-q.y*.62)*.62/(1.+w*2.2);
    float yc=.62+.18*h,s=(yc-o.y)/max(cos(a),.3);vec2 e=(q-vec2(0,s))/vec2(.010+s*mix(.018,.13,B),.05+.05*B);c+=k*exp(-dot(e,e)*.9)*C*(.35+1.5*cl*cl)*(.7+E);}
  float sk=-.80+.10*floor(h1(floor(p.x*5.))*4.)*.5+.05*floor(h1(floor(p.x*13.))*3.)*.5;c=mix(c,uPal[0]*.25,in_(p.y-sk,px*1.4)*.96);return c*1.1;}`},
windows:{name:'Windows at night',group:'room',abc:['Lit','Closeness','Televisions'],def:[.4,.4,.45],pal:2,ear:{a:['level',.15],c:['hit',.25]},glsl:PLAY+`
vec3 scene(vec2 p,float t,float px){
  float n=mix(5.2,1.5,B);vec2 g=vec2(1.15,1.)*n,q=p*g+vec2(t*.010+.3,.2),i=floor(q),f=q-i-.5;vec3 c=uPal[0]*(.7+.35*fbm(p*3.))*(.8+.3*step(.5,fract(q.x/3.)));float r=h2(i+2.),r2=h2(i+13.),u=t*(.018+.022*r2)+r*9.,k=floor(u),v=u-k;
  float on=mix(step(h2(i+k*3.1),A),step(h2(i+(k+1.)*3.1),A),smoothstep(.985,1.,v)),e=px*n*1.5;vec2 s=vec2(.27,.33);float d=bx(f,s),W=in_(d,e);vec3 h=lamp(.02+.55*r*r),l=h*(.55+.65*exp(-dot(f-vec2((r2-.5)*.3,.12),f-vec2((r2-.5)*.3,.12))*9.));
  float cu=(.05+.20*h2(i+21.)),fold=.75+.25*sin(f.x*90.+r*9.);l*=mix(1.,.50*fold,smoothstep(-.006,.006,abs(f.x)-s.x+cu)*step(.35,r2));
  float tv=step(h2(i+31.),C*.75);if(tv>.5){float b=h2(vec2(floor(t*2.7+r*7.),r*50.)),b2=h2(vec2(floor(t*2.7+r*7.)+1.,r*50.));l=mix(lamp(.62),vec3(.55,.75,1.),.6)*(.16+.75*mix(b,b2,smoothstep(.6,1.,fract(t*2.7+r*7.))))*(1.25-length(f-vec2(0,-.25))*1.4)*(.7+.6*ear(r,0.));}
  float wx=mix(-.55,.55,fract(t*(.035+.03*r)+r2)),wk=step(h2(i+k+41.),.34);l*=1.-.86*wk*in_(man((f-vec2(wx,-.40))*1.75),.02+e*1.7);
  float br=smoothstep(.010,.020+e,abs(f.x))*smoothstep(.008,.018+e,abs(f.y-.10));c+=W*(l*on*1.25*(.8+.4*ear(r2,0.))+h*.006+.004)*mix(1.,br,.85);c+=h*on*.055*exp(-max(d,0.)*9.)*(1.-W);
  c+=vec3(.5,.45,.4)*.025*(1.-W)*in_(bx(f-vec2(0,-.375),vec2(.31,.022)),e)*(1.+4.*on);return c*1.1;}`},
train:{name:'Last train',group:'room',abc:['Traffic','Blur','Wet ground'],def:[.6,.35,.5],pal:3,ear:{b:['bass',.2]},glsl:PLAY+`
vec3 cars(vec2 p,float t,float px){vec3 c=vec3(0);
  for(int i=0;i<3;i++){float K=float(i),T=9.+4.*K,u=t/T+K*.37,k=floor(u),f=u-k;if(h2(vec2(K,k))>.42+.63*A)continue;float di=h2(vec2(K,k+5.))<.5?-1.:1.,s=i==0?1.:i==1?.62:.40,yc=i==0?.0:i==1?.27:.44,x=(p.x*di)/s-mix(-9.5,9.5,f),y=(p.y-yc)/s,L=6.6;
    if(abs(x)>L+1.||abs(y)>.5)continue;float bl=.008+.16*B+px/s,car=mod(x+L,2.2),cn=floor((x+L)/2.2),wi=mod(car-.10,.50)-.25,id=cn*4.+floor((car-.10)/.50);float in2=smoothstep(L,L-.05,abs(x))*step(.10,car)*step(car,2.10);
    float dw=max(abs(wi)-.185,abs(y-.045)-.13),w=smoothstep(bl,-bl*.8,abs(wi)-.185)*smoothstep(px/s*1.5+.006,-px/s*1.5,abs(y-.045)-.13);float r=h2(vec2(id,k+K*7.)),E=ear(fract(r*3.),0.);vec3 h=mix(lamp(.08+.10*h2(vec2(cn,k))),vec3(1.,.93,.80),.10);
    float pe=step(r,.5)*in_(man(vec2(wi-(r-.25)*.4,y+.155)*4.6),.05+bl*4.6);float body=step(abs(x),L)*step(abs(y+.03),.30);
    c=mix(c,uPal[0]*.35,body*.92);c+=h*w*in2*(1.-.85*pe)*(.75+.7*E)*(i==0?1.35:i==1?.75:.42);c+=h*.12*exp(-max(abs(y-.045)-.13,0.)*9.)*smoothstep(L+.3,L-.3,abs(x));c+=lamp(.02)*2.*exp(-(sq(x+L)+sq(y+.15))*500.)+h*1.6*exp(-(sq(x-L)+sq(y+.15))*160.);}
  return c;}
vec3 scene(vec2 p,float t,float px){
  float gy=-.42;vec3 c=uPal[0]*(1.-.4*p.y);if(p.y>gy)return c+cars(p,t,px)*1.1;
  float d=gy-p.y;vec2 q=vec2(p.x+(n2(vec2(p.x*9.,d*46.+t*.25))-.5)*.10*(.3+d*2.),2.*gy-p.y+(n2(vec2(p.x*3.,d*30.))-.5)*.05);vec3 r=cars(q,t,px*2.+.02*C)*.6+cars(q+vec2(0,.06),t,px*2.+.04)*.4;
  return c*.55+r*C*1.0*exp(-d*1.6)*(.45+.9*n2(vec2(p.x*2.2,d*19.)));}`},
});
