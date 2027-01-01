// Light trails and flares: long exposures of neon and lamps, with a camera that would not hold still.
// Same rules as scenes.js. In a real photograph like this every light draws the same squiggle, it burns
// brighter where the hand paused, and lamps on mains power break the line into beads.
// pal on a picture gives it the Palette control: uPal[0] is the dark sky, uPal[1..4] the lamps.

const TRAILS = `
vec3 lampc(float h){return uPal[1+int(fract(h)*3.999)];}
vec3 grad(float x){x=clamp(x,0.,1.)*3.;int i=int(min(x,2.99));return mix(uPal[1+i],uPal[2+i],smoothstep(0.,1.,x-float(i)));}
vec3 burn(vec3 c,float k){return c*k+(.30+.70*c)*k*k*.35;}          // the middle of a bright line goes white
vec2 hand(float s,float e,float t,float w){                         // where the camera points: s runs 0..1 while the shutter is open
  float a=h1(e*3.1+1.)*6.283;vec2 q=vec2(cos(a),sin(a)*.6)*(s-.5)*1.5;
  q+=vec2(sin(s*3.1+t*.11+e),cos(s*2.7-t*.09+e*2.))*.20;
  q+=w*vec2(sin(s*8.6+t*.17+e*5.),sin(s*7.1-t*.13+e*3.))*vec2(.24,.28);
  return q+w*w*.07*vec2(sin(s*21.+t*.27),cos(s*18.+t*.21+e));}
vec2 seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;p-=a;float h=clamp(dot(p,d)/max(dot(d,d),1e-7),0.,1.);return vec2(length(p-d*h),h);}
vec3 sky(vec2 p,float t){return uPal[0]*(.45+1.1*fbm(p*.8+t*.013))+uPal[0]*uPal[0]*0.;}
`;

Object.assign(SCENES,{
swoosh:{name:'Neon, swooshed',group:'trail',abc:['Swoosh','Mains flicker','Wobble'],def:[.6,.3,.45],pal:0,ear:{a:['hit',.25],c:['mids',.2]},glsl:TRAILS+`
vec4 sign4(vec2 p){                          // tubes of a sign: ring, arrow shaft, arrow head, zigzag
  p*=1.25;float h=p.x-.62+abs(p.y-.02)*.95;
  return vec4(length(p-vec2(-.58,.10))-.25,(p.y-.02-.10*p.x)*.97,h*.72,(p.y+.36-.10*(abs(fract(p.x*2.6+.1)-.5)*4.-1.))*.66);}
vec3 scene(vec2 p,float t,float px){
  p=rot(.10*sin(t*.05)-.10)*p;vec3 c=sky(p,t);vec4 I=vec4(0),J=vec4(0);const int N=24;float w=.0055+px,K=.25+A*2.5;vec3 m=vec3(0);
  vec2 a=p+hand(0.,2.,t,C)*K;vec4 d0=sign4(a);
  for(int i=0;i<N;i++){
    float s=(float(i)+1.)/float(N);vec2 q=p+hand(s,2.,t,C)*K;vec4 d=sign4(q),e=d-d0;e=mix(e,vec4(1e-3),lessThan(abs(e),vec4(1e-3)));
    vec4 k=abs((atan((d0+e)/w)-atan(d0/w))/e)*w;                                                    // light swept over this spot between two moments, worked out exactly
    vec4 on=vec4(1.,smoothstep(.50,.46,abs(q.x+.02)),smoothstep(.24,.20,abs(q.y-.02)),smoothstep(.72,.68,abs(q.x)));
    float x0=float(i)/float(N),ho=.30+3.4*exp(-s*11.)+2.6*exp(-(1.-s)*15.)+.8*exp(-sq((s-.52)*13.)),fl=mix(1.,float(i&1)*1.9+.05,B);I+=k*on*ho*fl;J+=sq(1.)*on/(1.+d*d*90.)*ho*.02;
    for(int j=0;j<5;j++){float z=float(j);vec2 l=vec2(-.62+.31*z,.42-.05*sin(z*2.)),g=seg(l,a,q);     // the bulbs along the top draw the hand itself
      float v=length(q-a)*float(N)/K;m=max(m,burn(lampc(z*.29+.1),smoothstep(.0085+px,.001,g.x)*(1.2/(.5+v))*(.5+.5*ho)*mix(1.,pow(.5+.5*cos((float(i)+g.y)*6.283*2.),1.5)*2.,B)));}
    a=q;d0=d;}
  I*=8./float(N);
  for(int j=0;j<4;j++){vec3 h=uPal[1+j];c+=burn(h,min(I[j],2.6))*.9+h*J[j];}
  return c+m*1.25;
}`},
squiggle:{name:'Night squiggles',group:'trail',abc:['How many lights','Squiggle','Mains flicker'],def:[.45,.5,.3],pal:1,ear:{b:['mids',.25],a:['level',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p,t);const int N=34;vec2 H[N+1];for(int i=0;i<=N;i++)H[i]=hand(float(i)/float(N),4.,t,B);      // every light follows the same hand, so it is worked out once
  for(int L=0;L<3;L++){
    float z=float(L),s=L==0?.62:L==1?1.15:2.1,k=mix(.55,1.35,B)*(L==0?1.25:L==1?1.75:1.5),w=L==0?.014:L==1?.0085:.007;vec2 o=p*s+vec2(t*.016*(1.+z)+z*9.3,z*5.7+t*.006);
    vec2 a=o+H[0]*k;vec3 m=vec3(0),g=vec3(0);
    for(int i=0;i<N;i++){
      vec2 b=o+H[i+1]*k,n=floor((a+b)*.5),h=h22(n+z*17.);
      if(h2(n+z*7.+3.)<.20+.72*A){
        vec2 d=seg(n+.5+(h-.5)*.46,a,b);float v=length(b-a)*float(N)/k,I=(.32+1.2*h.y*h.y)*1.8/(.35+v),x=(float(i)+d.y)/float(N);
        I*=mix(1.,pow(.5+.5*cos(x*6.283*58.),1.5)*2.2,C)*(1.+1.5*exp(-x*22.)+.9*exp(-(1.-x)*22.));float W=w*(.5+1.5*h.x*h.y);
        vec3 u=lampc(h.x+h.y*7.);float l=smoothstep(W+px*s,W*.25-px*s*.3,d.x);m=max(m,burn(u,l*I*1.6));g=max(g,u*I*sq(max(0.,1.-d.x/.25))*.040);}
      a=b;}
    c+=(m+g)*(L==0?.8:L==1?1.:.5);}
  return c;
}`},
silk:{name:'Light silk',group:'trail',abc:['Ribbons','Twist','Strands'],def:[.5,.55,.5],pal:9,ear:{b:['bass',.2],c:['highs',.3]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p*1.4,t);
  for(int i=0;i<6;i++){
    float k=float(i),on=clamp(1.4+A*5.-k,0.,1.);if(on<=0.)break;
    float a=.45*sin(k*2.1+t*.021)+k*.33;vec2 q=rot(a)*p;float x=q.x*(.75+.12*k)+t*.035+k*4.7;
    float y=.62*(n1(x*.9+k*3.)-.5)*2.*.8+.20*sin(x*2.1+t*.09+k),tw=mix(.5,2.6,B);
    float f=sin(x*tw+k*1.9+t*.13)+.55*sin(x*tw*1.73-t*.10+k),W=.05+.30*n1(x*.55+k*8.);float u=(q.y-y)/W;
    // A flat brush of fibres, turning over as it goes: edge-on it is thin and very bright.
    float r=f*.68,e=abs(r)+.045,z=u/e;if(abs(z)>1.6)continue;
    float body=smoothstep(1.+px/W/e,1.-px/W/e-.10,abs(z)),v=z*(r<0.?-1.:1.);
    float st=n1(v*16.+k*50.)*.55+n1(v*47.+k*90.+x*.15)*.45;st=mix(.55,pow(st,3.)*3.6,C);
    float along=.35+.9*n1(x*1.3-t*.22+k*7.)+.8*pow(n1(x*2.6+t*.31+k*13.),5.);
    vec3 h=mix(lampc(h1(k*3.7+1.)),grad(.5+.5*v),.55);c+=on*burn(h,body*st*along*.17/(e+.05));}
  return c;
}`},
burst:{name:'Zoom burst',group:'trail',abc:['Zoom','Spin','How many lights'],def:[.55,.2,.5],pal:0,ear:{a:['bass',.3],b:['mids',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p,t);vec2 o=vec2(.16*sin(t*.07),.12*cos(t*.053));p-=o;const int N=26;
  for(int L=0;L<4;L++){
    float z=float(L),g=1.35+z*1.45,w=.0055+.0025*z;float dr=fract(t*.021+z/4.),gg=g*mix(1.35,.72,dr),vis=sin(dr*PI);vec3 m=vec3(0),q=vec3(0);
    float al=z*2.1+t*.017,Z=.10+A*.95,R=B*1.9;vec2 a=rot(al-R*.3)*(p+.010*A*vec2(sin(t*.4+z),cos(t*.3)))*gg*exp(-Z*.5)+z*31.5;
    for(int i=0;i<N;i++){
      float s=float(i+1)/float(N);vec2 j=.010*A*vec2(sin(s*9.+t*.4+z)+.35*sin(s*27.),cos(s*11.-t*.3));
      vec2 b=rot(al+R*(s-.5)*(.6+.4*s))*(p+j)*gg*exp(Z*(s-.5))+z*31.5,n=floor((a+b)*.5),h=h22(n+z*11.);
      if(h2(n+z*5.+2.)<.10+.58*C){vec2 d=seg(n+.5+(h-.5)*.5,a,b);float I=(.22+2.1*h.y*h.y*h.y)*(1.+1.5*exp(-s*16.))*mix(1.35,.10,s*s)*1.25/(.35+A*.9+B*.5);float W=w*(.45+1.7*h.y*(1.-s*.7));
        vec3 u=lampc(h.x*3.+h.y);m=max(m,burn(u,smoothstep(W*gg+px*gg,W*.2,d.x)*I));q+=u*I*sq(max(0.,1.-d.x/.25))*.02;}
      a=b;}
    c+=(m+q)*vis;}
  return c;
}`},
motorway:{name:'Motorway',group:'trail',abc:['Traffic','Bend','City behind'],def:[.6,.5,.5],pal:5,ear:{a:['level',.3],c:['highs',.25]},glsl:TRAILS+`
float line(float d,float w,float px){return w/(w+px)*exp(-sq(d/(w+px)));}
vec3 scene(vec2 p,float t,float px){
  float hz=.16,y=hz-p.y;vec3 c=sky(p*vec2(.6,1.6),t)+uPal[3]*.035*exp(-abs(p.y-hz)*4.);
  float bd=mix(.1,1.9,B),b0=sin(t*.031)*.6+.8;
  for(int i=0;i<16;i++){                                     // the city, smeared sideways
    float k=float(i),h=h1(k*3.3+7.),x=fract(h1(k*7.1)+t*.004)*4.4-2.2,yy=hz+.015+.55*h*h*h,l=.08+.42*h1(k+20.);
    float d=length(vec2(max(abs(p.x-x)-l,0.),p.y-yy-.012*sin(p.x*9.+t*.2)));c+=burn(lampc(h*9.),line(d,.004+.004*h,px))*C*1.3;}
  for(int S=0;S<2;S++)for(int i=0;i<20;i++){
    float k=float(i),sd=S==0?-1.:1.,r=h1(k*5.7+float(S)*40.);if(r>.25+.75*A)continue;
    float hh=(i%4==3)?.34*h1(k+3.):.02+.05*h1(k*2.),yy=y+0.;     // lorry lamps ride higher
    // Solve for the depth at which this lamp's line crosses this row.
    float z=(1.-hh)/max(yy,.0015);if(yy<=0.)continue;float lane=sd*(.42+.95*h1(k*9.1+float(S)*13.)),wob=.02*sin(z*.9+k+t*.2);
    float cx=(lane+wob)/z+(bd*b0*.55)*exp(-yy*3.4)-bd*.22,d=p.x-cx,w=mix(.0025,.013,clamp(yy,0.,1.))*(.5+r);
    float sl=abs((lane)/(1.-hh)-bd*b0*1.87*exp(-yy*3.4));d/=sqrt(1.+sl*sl);
    float fl=.35+1.1*pow(n1(log(z+1.)*5.+sd*t*.55+k*17.),2.)+.6*exp(-yy*7.);
    vec3 u=S==0?mix(uPal[2],vec3(1.,.93,.82),.35*h1(k)):mix(uPal[1],uPal[4],step(.8,h1(k*4.)));c+=burn(u,line(d,w,px)*fl*1.5*(.4+1.2*h1(k*6.+2.)))+u*line(d,w*7.,px)*.05*fl;}
  return c;
}`},
tunnel:{name:'Tunnel lamps',group:'trail',abc:['Smear','Lamps','Swerve'],def:[.6,.5,.45],pal:3,ear:{a:['level',.25],c:['bass',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=vec3(0);vec2 o=vec2(sin(t*.13)+.5*sin(t*.31),.5*cos(t*.17))*.34*C;
  for(int L=0;L<3;L++){
    float z=float(L),n=L==0?6.:L==1?13.:27.;vec2 q=p-o;q-=o*1.6/(1.+6.*dot(q,q));q=rot(z*.7+.25*C*sin(t*.09)+z*t*.006)*q;
    float r=length(q)+1e-4,dp=.62/r,a=atan(q.y,q.x)/6.2832*n+dp*.10*C*sin(t*.11+z),i=floor(a),f=a-i-.5,h=h2(vec2(i+n*3.,z+2.));i=mod(i+n*2.,n);h=h2(vec2(i,z*7.+1.));
    if(h>.25+.75*B)continue;float w=(.010+.022*h1(h*91.))*(L==0?1.6:1.),wd=abs(f)/n*6.2832*r;
    float fr=mix(1.1,.35,h),x=dp*fr*(L==0?1.:1.5)+t*(.42+.3*h)+h*50.,g=fract(x),sm=mix(.05,.86,A),e=smoothstep(0.,.03,g)*(exp(-g/sm*2.2))*smoothstep(sm+.08,sm*.6,g);
    float I=(e*1.9+.05)*smoothstep(.02,.22,r)*(.5+h1(h*37.));w*=.25+r;
    c+=burn(lampc(h*13.),w/(w+px)*exp(-sq(wd/(w*.5+px)))*I*1.5)+lampc(h*13.)*I*exp(-wd/(w*4.))*.06*sq(1.-2.*abs(f));}
  vec2 q=p-o*2.;c+=mix(uPal[1],uPal[2],.5)*.10*exp(-dot(q,q)*7.);
  return c+sky(p*2.,t)*(1.+2.*smoothstep(.2,1.5,length(q)));
}`},
snaps:{name:'Snapped',group:'trail',abc:['Length','Loops','Spread'],def:[.6,.5,.5],pal:6,ear:{a:['hit',.2],b:['mids',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p,t);const int N=16;
  for(int k=0;k<3;k++){                                      // three pictures on one frame, each opening as another fades
    float x=t/11.+float(k)/3.+h1(float(k)*3.)*.08,e=floor(x)*3.+float(k),f=x-floor(x),op=1.-pow(1.-clamp(f/.30,0.,1.),2.5),v=smoothstep(0.,.02,f)*smoothstep(1.,.55,f);if(v<=0.)continue;
    float tt=e*7.3+f*1.4,K=mix(.35,1.5,A);vec2 a=hand(0.,e,tt,B)*K;vec3 m=vec3(0);
    vec2 at[4];vec3 dye[4];float wide[4];for(int j=0;j<4;j++){float jj=float(j);at[j]=(h22(vec2(e,jj*3.+1.))-.5)*vec2(2.7,1.5)*mix(.25,1.1,C)+vec2(.05*jj);wide[j]=.006+.012*h1(e+jj*5.);dye[j]=lampc(h1(e*1.7+jj*2.3));}
    for(int i=0;i<N;i++){
      float s0=float(i)/float(N),s=float(i+1)/float(N);if(s0>op)break;vec2 b=hand(min(s,op),e,tt,B)*K;float sp=length(b-a)*float(N)/K,I=(1.1+1.1*exp(-s*9.)+1.6*exp(-abs(op-s)*24.)*step(f,.32))*1.3/(.4+sp);
      for(int j=0;j<4;j++){
        vec2 d=seg(p-at[j],a,b);float w=wide[j];vec3 u=dye[j];
        m=max(m,burn(u,smoothstep(w+px,w*.3,d.x)*I*(.75+.25*cos((float(i)+d.y)*6.283*2.))));c+=u*I*v*.0011/(d.x*d.x*9.+.03);}
      a=b;}
    c+=m*v;}
  return c;
}`},
fair:{name:'Fairground',group:'trail',abc:['Smear','Bulbs','Tilt'],def:[.6,.6,.45],pal:0,ear:{a:['level',.25],b:['bass',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p,t);
  for(int W=0;W<3;W++){
    float w=float(W);vec2 q=p-(W==0?vec2(-.45+.10*sin(t*.05),-.08):W==1?vec2(1.02,.22+.08*sin(t*.07)):vec2(.25,-.95));float R=W==0?1.02:W==1?.74:.62;
    q=rot(.55*w-.35+.08*sin(t*.06+w))*q;q.x/=mix(1.,.30,C*(W==1?1.:.75));float bl=.010*(.4+w*.6);
    vec2 sh=bl*vec2(sin(q.y*5.+t*.3+w)+.5*sin(q.y*13.-t*.4),cos(q.x*6.-t*.24)+.5*cos(q.x*11.+t*.35));q+=sh*2.;float r=length(q)/R,a=atan(q.y,q.x)/6.2832,dir=W==1?-1.:1.;vec3 g=vec3(0);
    for(int j=0;j<9;j++){
      float k=float(j),rr=1.-k*.105-.03*h1(k+w);if(k>2.+B*6.9)break;float n=1.+floor(h1(k*4.1+w*7.)*5.),x=(a*dir+t*(.022+.02*h1(k*7.+w)))*n+h1(k*9.)*7.,i=floor(x),f=x-i;i=mod(i,n);
      float rh=h1(i*3.+k*11.+w*5.),d=abs(r-rr-.020*sin(a*12.566+k*2.+t*.1)*h1(k+4.))*R,sm=mix(.10,1.5,A)*(.5+rh),tail=exp(-(1.-f)/sm*2.4)*smoothstep(1.,1.-.012*n,f),wd=(.004+.010*h1(k*3.+w*9.))*(.45+.55*tail);
      vec3 u=lampc(h1(k*2.7+w*5.)+rh*.4);float I=tail*(.45+1.5*rh*rh)*mix(1.,.55+.45*cos(x/n*6.283*90.),.35);
      g+=burn(u,I*wd/(wd+px)*exp(-sq(d/(wd+px)))*2.1)+u*tail*(.4+rh)*(exp(-d*22.)*.10+exp(-d*6.)*.022);}
    c+=g*(W==0?1.:.62);}
  return c;
}`},
ghosts:{name:'Old lens',group:'trail',abc:['Streak','Ghosts','Dirty glass'],def:[.55,.55,.4],pal:9,ear:{a:['highs',.3],b:['level',.25]},glsl:TRAILS+`
float iris(vec2 p,float r,float a){p=rot(a)*p;float k=PI/6.,g=atan(p.y,p.x);return length(p)*cos(mod(g+k,2.*k)-k)-r;}
vec3 scene(vec2 p,float t,float px){
  vec3 c=sky(p,t);float dirt=fbm(p*3.1+4.)*fbm(p*9.+1.);
  for(int i=0;i<4;i++){
    float k=float(i),ph=t*(.031+.009*k)+k*1.9;vec2 l=vec2(1.55*sin(ph),.62*sin(ph*1.37+k*2.)),d=p-l;float r=length(d),pw=(.55+.45*sin(t*.21+k*2.4))*(i==0?1.2:.6);
    vec3 h=uPal[1+i];float y=d.y+.02*sin(d.x*2.+k);
    c+=burn(mix(h,vec3(1),.45),smoothstep(.030+px,.006,r)*2.2)*pw+h*pw*(.016/(r*r+.02)+.10*exp(-r*1.9));
    c+=pw*(h*.75+.10)*A*3.*(exp(-abs(y)/(.006+px))*exp(-abs(d.x)*mix(2.6,.8,A))+.22*exp(-abs(y)*28.)*exp(-abs(d.x)*1.3));
    float sg=atan(d.y,d.x);c+=h*pw*.10*pow(.5+.5*sin(sg*14.+k)*sin(sg*9.+t*.1),4.)*exp(-r*3.)*A;
    for(int j=0;j<6;j++){float m=float(j),z=m<1.?-.35:m<2.?.42:m<3.?-.82:m<4.?-1.25:m<5.?.68:-1.8,R=.05+.16*h1(m*3.+k);vec2 q=p-l*z;
      float e=iris(q,R,.3+m*.2+k*.1);if(e>.06)continue;vec3 g=lampc(h1(m*1.9+k*.7));c+=g*pw*B*(smoothstep(.012,-.012,e)*.13+.20*exp(-sq(e/.012)))*(.4+dirt*2.2);}
    float ar=length(p+l*.55)-.95;c+=grad(clamp(ar*5.+.5,0.,1.))*exp(-sq(ar/.07))*.16*pw*B*smoothstep(-.5,1.,dot(normalize(p+l*.55),normalize(-l+1e-3)));
    c+=h*pw*C*dirt*dirt*.9*exp(-r*1.4);}
  vec2 g=p*7.,n=floor(g);vec2 h=h22(n+2.);float sp=length(g-n-.5-(h-.5)*.6);c+=c*C*smoothstep(.22*h.x+.03,.02,sp)*step(h.y,.35)*.8;
  return c;
}`},
whip:{name:'Whip pan',group:'trail',abc:['Speed of the pan','Bend','How many lights'],def:[.6,.45,.5],pal:1,ear:{a:['bass',.2],b:['mids',.25],c:['level',.2]},glsl:TRAILS+`
vec3 scene(vec2 p,float t,float px){
  // Everything in the frame moved the same way at once, so the picture is only lines, bent by the path of the wrist.
  vec3 c=vec3(0);p=rot(.22*sin(t*.041)-.12)*p;float bk=.9*sin(t*.05)+1.4;
  for(int L=0;L<4;L++){
    float z=float(L),g=L==0?5.:L==1?11.:L==2?23.:48.,sh=z*.07;
    float x=p.x+sh,y=p.y+B*(.34*sin(x*bk+t*.09)+.13*sin(x*3.7-t*.12+1.)+.030*sin(x*9.3+t*.2)+.010*sin(x*24.-t*.15));
    float sl=B*(.34*bk*cos(x*bk+t*.09)+.48*cos(x*3.7-t*.12+1.)),nn=inversesqrt(1.+sl*sl);y+=t*.004*(z-1.5);
    for(int o=0;o<2;o++){
      float q=y*g+z*37.+float(o)*.5,i=floor(q),f=q-i-.5,h=h1(i*1.7+z*31.+float(o)*57.);if(h>.14+.56*C)continue;
      float r=h1(i*3.3+z*7.+float(o)*9.),r2=h1(i*5.9+z*3.),len=mix(.12,2.2,A)*(.35+r),per=len+1.3,u=x+t*(.05+.09*r2)*(r<.5?1.:-1.)+r2*17.,k=floor(u/per),v=u-k*per;
      if(v>len)continue;float e=smoothstep(0.,.012,v)*smoothstep(len,len-.012,v),W=(L==0?.030:L==1?.0105:L==2?.0055:.0030)*(.35+r2),d=abs(f)/g*nn;
      float I=(L==0?.20:L==1?.75:L==2?1.05:1.1)*(.35+1.6*r*r)*(1.+1.9*exp(-v*16.)+1.2*exp(-(len-v)*20.))*(.72+.28*cos(v*6.283*16.*(L==0?0.:1.)));
      vec3 h_=lampc(h1(i+k*13.+z*3.)+h);c+=e*(burn(h_,I*W/(W+px)*exp(-sq(d/(W+px)))*(L==0?1.:1.5))+h_*I*exp(-d*g*5.)*.05*sq(1.-2.*abs(f)));}}
  c+=uPal[1]*.05*fbm(vec2(p.x*.7+t*.03,p.y*7.+B*2.*sin(p.x*bk)))+uPal[3]*.03*fbm(vec2(p.x*.5,p.y*15.+4.));
  return c+sky(p,t);
}`},
});

const TRAIL_REELS=[
reel('Swoosh','One neon sign, one quick turn of the wrist',[
  L('swoosh',{a:.55,b:.3,c:.45,pal:0},{a:['m2',.35],c:['m1',.3]},{seed:18})],
  {hal:{glow:1.1,rad:.6,warm:.6,knee:.1},stock:{type:9,amt:.6,fade:.2},grain:{amt:.6,size:1.9,col:.4},disp:{amt:.14,rad:.7}}),
reel('Snatched','The whole street in one flick of the camera',[
  L('whip',{a:.65,b:.5,c:.55,pal:1},{b:['m1',.35],a:['m2',.3]},{seed:26})],
  {hal:{glow:1,rad:.7,warm:.5,knee:.1},stock:{type:9,amt:.55,fade:.22},grain:{amt:.64,size:2,col:.4},disp:{amt:.16,rad:.6}}),
reel('Shaky hands','Street lamps signing their names',[
  L('squiggle',{a:.4,b:.55,c:.35,pal:1},{b:['m2',.35]},{seed:41})],
  {hal:{glow:1,rad:.6,warm:.5,knee:.1},stock:{type:10,amt:.55,fade:.22},grain:{amt:.62,size:1.9,col:.45}}),
reel('Fibre','A brush of light turning over in the dark',[
  L('silk',{a:.5,b:.55,c:.6,pal:9},{b:['m1',.3],a:['m2',.2]},{seed:77}),
  L('stars',{level:.35,a:.2,b:.1,c:.1,speed:.5})],
  {hal:{glow:.9,rad:.8,warm:.35,knee:.15},stock:{type:3,amt:.5,fade:.2},disp:{amt:.2,rad:.6},grain:{amt:.55,size:1.7,col:.35}}),
reel('Pull the zoom','Twisting the lens with the shutter open',[
  L('burst',{a:.6,b:.25,c:.5,pal:0},{b:['m1',.5],a:['m2',.35]},{seed:9})],
  {hal:{glow:1,rad:.7,warm:.6,knee:.1},stock:{type:2,amt:.55,fade:.2},grain:{amt:.6,size:1.9,col:.4},disp:{amt:.22,rad:1}}),
reel('Flyover','Ten minutes of traffic in one frame',[
  L('motorway',{a:.65,b:.5,c:.55,pal:5},{b:['m1',.25]},{seed:30})],
  {hal:{glow:1.1,rad:.6,warm:.7,knee:.1},stock:{type:9,amt:.65,fade:.22},grain:{amt:.6,size:1.8,col:.35}}),
reel('Under the river','Sodium lamps going past the windscreen',[
  L('tunnel',{a:.65,b:.55,c:.5,pal:3},{c:['m2',.3]},{seed:22})],
  {hal:{glow:1.1,rad:.7,warm:.8,knee:.1},stock:{type:1,amt:.6,fade:.25},echo:{trail:.35,zoom:.25},grain:{amt:.62,size:2,col:.3},proj:{weave:.45,flick:.35}}),
reel('Contact sheet','Snap, wind on, snap again',[
  L('snaps',{a:.6,b:.5,c:.55,pal:6},{b:['m2',.3]},{seed:12})],
  {hal:{glow:1,rad:.7,warm:.4,knee:.1},stock:{type:12,amt:.45,fade:.25},grain:{amt:.68,size:2.1,col:.45},dust:{dust:.4,scr:.3,hair:.25}}),
reel('Last night of the fair','Big wheels on a slow shutter',[
  L('fair',{a:.65,b:.7,c:.45,pal:0},{a:['m2',.25]},{seed:50})],
  {hal:{glow:.9,rad:.7,warm:.6,knee:.12},stock:{type:11,amt:.6,fade:.25},grain:{amt:.6,size:1.9,col:.4},leak:{amt:.12}}),
reel('Uncoated glass','A cheap lens looking straight at the lamps',[
  L('ghosts',{a:.6,b:.65,c:.5,pal:9},{a:['m2',.3]},{seed:64})],
  {hal:{glow:.8,rad:.8,warm:.4,knee:.15},stock:{type:3,amt:.5,fade:.28},grain:{amt:.6,size:1.8,col:.35}}),
reel('Two frames, one night','The film did not wind on',[
  L('swoosh',{a:.6,b:.15,c:.5,pal:7,turn:-12},{a:['m1',.3]},{seed:18}),
  L('squiggle',{level:.7,a:.2,b:.7,c:.5,pal:7},{b:['m2',.4]},{seed:140})],
  {hal:{glow:1,rad:.8,warm:.6,knee:.1},stock:{type:11,amt:.65,fade:.15},grain:{amt:.66,size:2.1,col:.5},leak:{amt:.12}}),
reel('Re-entry','Silk and lamps, coming down fast',[
  L('burst',{a:.75,b:.1,c:.4,pal:11},{b:['m1',.3]},{seed:88}),
  L('silk',{level:.8,a:.35,b:.35,c:.7,pal:11},{b:['m2',.3]},{seed:61})],
  {hal:{glow:1.1,rad:.8,warm:.7,knee:.1},stock:{type:12,amt:.5,fade:.2},grain:{amt:.65,size:2,col:.35},warp:{amt:.10,size:2}}),
reel('Folded city','Trails caught in a kaleidoscope',[
  L('squiggle',{a:.85,b:.6,c:.2,pal:8,mir:4,seg:6,size:.75},{mang:['m1',.2],b:['m2',.3]},{seed:41}),
  L('whip',{level:.5,a:.4,b:.7,c:.25,pal:8,mir:4,seg:6},{b:['m1',.4]},{seed:200})],
  {hal:{glow:1,rad:.6,warm:.4,knee:.1},stock:{type:10,amt:.7,fade:.22},grain:{amt:.6,size:1.8,col:.4}}),
];
TRAIL_REELS.forEach(r=>r.group='trail');
REELS.push(...TRAIL_REELS);
