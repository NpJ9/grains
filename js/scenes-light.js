// Lights and grainy animation: lamps out of focus, projector beams, water, sand, charcoal, stipple.
// Same rules as scenes.js. The hand-made ones hold each drawing for a few frames, the way animators do.

const INKS = `
vec3 pal(float k,float c){                   // four sets of poster inks
  float m=floor(min(c*4.,3.99));vec3 a[5];
  if(m<1.){a[0]=vec3(.95,.62,.36);a[1]=vec3(.86,.20,.10);a[2]=vec3(.42,.07,.13);a[3]=vec3(.12,.05,.14);a[4]=vec3(1.,.86,.55);}
  else if(m<2.){a[0]=vec3(.20,.42,.52);a[1]=vec3(.07,.27,.36);a[2]=vec3(.04,.13,.24);a[3]=vec3(.015,.04,.11);a[4]=vec3(1.,.70,.42);}
  else if(m<3.){a[0]=vec3(.88,.60,.64);a[1]=vec3(.55,.24,.44);a[2]=vec3(.24,.10,.32);a[3]=vec3(.07,.03,.15);a[4]=vec3(1.,.92,.72);}
  else{a[0]=vec3(.70,.70,.50);a[1]=vec3(.28,.42,.24);a[2]=vec3(.09,.23,.17);a[3]=vec3(.02,.08,.08);a[4]=vec3(1.,.42,.16);}
  int i=int(clamp(k,0.,4.));return a[i];}
`;
const STIPPLE = `
// Grain that clumps into tone, like airbrush or pencil: 0 or nearly 1, more often 1 as k rises.
float stip(vec2 p,float k,float px,float s){float g=max(px*1.9,.0042);vec2 q=p/g;float n=h2(floor(q)+s*17.)*.62+n2(q*.55+s*31.)*.38;return smoothstep(n-.07,n+.07,k*1.12-.04);}
`;

Object.assign(SCENES,{
bokeh:{name:'City lights',group:'light',abc:['Size','Crowd','Rain on glass'],def:[.5,.5,.25],ear:{a:['bass',.25]},glsl:`
vec3 lamp(float h){return h<.38?vec3(1.,.42,.10):h<.56?vec3(1.,.72,.38):h<.70?vec3(1.,.09,.06):h<.82?vec3(.12,.75,.62):h<.92?vec3(.30,.48,1.):vec3(1.,.25,.55);}
vec3 scene(vec2 p,float t,float px){
  vec2 g=vec2(0);
  for(int k=0;k<2;k++){                      // drops running down a window
    float s=k==0?5.:11.;vec2 q=p*vec2(s,s*.6),i;i.x=floor(q.x);q.y+=t*(.05+.10*h1(i.x+float(k)*40.));i.y=floor(q.y);vec2 f=q-i-.5,h=h22(i+float(k)*9.);
    // a drop stays inside its own square and never folds the picture, so nothing gets cut
    vec2 d=(f-(h-.5)*.36)*vec2(1.,.72);float r=(.11+.11*h.x)*step(h.y,C*.95),l=length(d);if(r>.02)g+=(f-(h-.5)*.36)/vec2(s,s*.6)*smoothstep(r,r*.2,l)*.9;}
  p-=g;vec3 c=vec3(.010,.012,.026)+vec3(.05,.022,.012)*exp(-sq(p.y*1.3+.1));
  for(int L=0;L<3;L++){
    float z=float(L),s=mix(1.25,3.4,z*.5);vec2 q=p*s+vec2(t*.035*(1.+z)+z*7.3,z*3.1+.06*sin(t*.11+z));vec2 i=floor(q);
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
      vec2 n=i+vec2(x,y),h=h22(n+z*31.);if(h2(n+z*13.+5.)>.18+.62*B)continue;
      vec2 e=q-n-.5-(h-.5)*.8-.05*vec2(sin(t*.3+h.x*9.),cos(t*.23+h.y*9.));
      float R=mix(.10,.52,A)*mix(.7,1.15,h.y),far=exp(-sq((n.y+.5-z*3.1)/s*1.1)),a=atan(e.y,e.x);
      float d=length(e)*(1.+.035*cos(a*7.+h.x*6.));vec3 rr=R*vec3(1.03,1.,.97);vec3 m=smoothstep(rr+.02+px*s,rr-.02-px*s,vec3(d));
      float tw=.55+.45*n1(t*.5+h.x*50.);c+=lamp(h.x)*m*(.50+.75*smoothstep(R*.6,R,d))*tw*far*(.55+.3*z)*mix(1.6,.55,A);}
  }
  return c;
}`},
night:{name:'Night drive',group:'light',abc:['Out of focus','Traffic','Wet road'],def:[.45,.7,.7],ear:{b:['level',.3]},glsl:`
vec3 L1(vec2 p,vec2 c,float r,vec3 k,float px){vec2 d=p-c;float l=length(d);return k*(smoothstep(r+px,r*.75-px,l)*1.5+.30*exp(-l*l/(r*r*9.))+.10*exp(-l*l/(r*r*60.))+.22*exp(-abs(d.y)/(r*.35+px))*exp(-abs(d.x)/(r*9.)));}
vec3 road(vec2 p,float t,float px){
  vec3 c=vec3(0);float bend=.35*sin(t*.045)+.2*sin(t*.071+2.);
  for(int i=0;i<15;i++){
    float k=float(i),z=fract(k/15.-t*.055);z=.035+z*z;float f=smoothstep(1.03,.6,z)*mix(.22,1.,smoothstep(.04,.30,z)),x0=bend*z*z*1.4,r=(.010+.045*A)*(.35+.050/z);
    if(z<.75&&f>0.){c+=L1(p,vec2(x0+.115/z,.095/z+.03),r,vec3(1.,.47,.13),px)*f;c+=L1(p,vec2(x0-.135/z,.095/z+.03),r,vec3(1.,.47,.13),px)*f;}
    float q=fract(k*.381+t*.11);q=1.02-q;q=.03+q*q;float on=step(h1(k+floor(k*.381+t*.11)*7.),B*1.1),g=smoothstep(1.,.5,q)*on*mix(.10,1.,smoothstep(.03,.28,q)),y=-.030/q+.02,bx=bend*q*q*1.4;
    vec3 w=vec3(1.,.90,.72);if(g>0.)c+=(L1(p,vec2(bx-.050/q,y),r*.9,w,px)+L1(p,vec2(bx-.070/q,y),r*.9,w,px))*g*1.3;
    float s=fract(k*.27+t*.021);s=.05+s*s*.8;float o2=step(h1(k*3.+floor(k*.27+t*.021)*5.),B);y=-.032/s+.02;bx=bend*s*s*1.4;
    vec3 rd=vec3(1.,.05,.03);if(o2>0.&&s<.85)c+=(L1(p,vec2(bx+.030/s,y),r*.8,rd,px)+L1(p,vec2(bx+.052/s,y),r*.8,rd,px))*o2*smoothstep(.85,.5,s)*mix(.2,1.,smoothstep(.05,.25,s));
  }
  return c;}
vec3 scene(vec2 p,float t,float px){
  vec3 c=vec3(.006,.008,.020)+vec3(.10,.040,.030)*exp(-abs(p.y-.03)*4.)*(.7+.6*fbm(p*vec2(2.,5.)+vec2(t*.01,0.)));c+=road(p,t,px);
  if(p.y<-.02&&C>.01){vec2 q=vec2(p.x+(n2(vec2(p.x*9.,p.y*60.-t*2.))-.5)*.10*C,-p.y*.62+.02+(n2(p*vec2(20.,50.))-.5)*.05);c+=road(q,t,px)*vec3(.5,.52,.6)*C*.55*smoothstep(0.,.12,-p.y);}
  return c;
}`},
beam:{name:'Projector beam',group:'light',abc:['Smoke','Spread','Colour film'],def:[.55,.45,.4],ear:{a:['level',.3]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec2 s=vec2(1.75,.62),d=p-s;float r=length(d),a=atan(-d.y,-d.x)-.30,w=mix(.12,.42,B),u=a/w;
  float fr=floor(t*8.),ray=n1(u*9.+t*.25)*.6+n1(u*26.-t*.4)*.4;ray=mix(ray,n1(u*15.+fr*3.),.22);
  float cone=smoothstep(1.06,.86,abs(u))*(.35+1.1*ray*ray);
  vec2 q=p*vec2(1.5,2.)+vec2(t*.10,-t*.03);float sm=fbm(q+1.3*vec2(fbm(q*1.3+t*.04),fbm(q*1.1-t*.05+4.)));
  float smoke=mix(.35,smoothstep(.28,.75,sm)*1.7,A);
  vec3 film=mix(vec3(1.,.86,.62),.45+.9*vec3(n1(u*3.+t*.21),n1(u*3.4-t*.17+9.),n1(u*2.7+t*.13+20.)),C);
  vec3 c=vec3(.010,.009,.013)+film*cone*smoke*(.95/(.35+r*.8))*(.90+.14*h1(fr));
  c+=vec3(1.,.9,.72)*(.055/(r*r+.012))*(.9+.2*h1(fr+4.));
  for(int k=0;k<3;k++){float z=float(k),g=9.+z*7.;vec2 m=p*g+vec2(t*(.22+.1*z),t*.09*(z-1.)+z*5.)+.5*vec2(sin(t*.3+z),cos(t*.27));vec2 i=floor(m),f=m-i,h=h22(i+z*17.);
    float l=length(f-.2-.6*h)/g;c+=film*cone*step(h2(i+z*3.),.13)*exp(-l*l/sq(.0018+.0034*h.y*h.y+px*.6))*(1.1+1.1*sin(t*1.4+h.x*40.));}
  return max(c,0.);
}`},
leader:{name:'Film leader',group:'light',abc:['Wear','Tint','Negative'],def:[.45,.35,0],glsl:STIPPLE+`
float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float ar(vec2 p,vec2 c,float r,float m,float h){p=rot(radians(m))*(p-c);p.y=abs(p.y);h=radians(h);return atan(p.y,p.x)<h?abs(length(p)-r):length(p-r*vec2(cos(h),sin(h)));}
float digit(vec2 p,int n){
  if(n==8)return min(abs(length(p-vec2(0.,.145))-.130),abs(length(p-vec2(0.,-.135))-.155));
  if(n==7)return min(sg(p,vec2(-.155,.28),vec2(.155,.28)),sg(p,vec2(.155,.28),vec2(-.05,-.29)));
  if(n==6)return min(abs(length(p-vec2(0.,-.13))-.16),ar(p,vec2(.27,-.10),.435,-148.,33.));
  if(n==5)return min(min(sg(p,vec2(.14,.28),vec2(-.115,.28)),sg(p,vec2(-.115,.28),vec2(-.135,.03))),ar(p,vec2(-.01,-.115),.175,-8.,142.));
  if(n==4)return min(min(sg(p,vec2(.075,-.29),vec2(.075,.28)),sg(p,vec2(.075,.28),vec2(-.18,-.10))),sg(p,vec2(-.18,-.10),vec2(.17,-.10)));
  if(n==3)return min(ar(p,vec2(0.,.145),.135,30.,118.),ar(p,vec2(0.,-.135),.155,-30.,122.));
  return min(min(ar(p,vec2(0.,.135),.15,65.,103.),sg(p,vec2(.118,.043),vec2(-.16,-.28))),sg(p,vec2(-.16,-.28),vec2(.165,-.28)));}
vec3 scene(vec2 p,float t,float px){
  float n=floor(mod(t,7.)),f=fract(t),fr=floor(t*12.);p+=(h22(vec2(fr,3.))-.5)*.012*(.3+A);
  float r=length(p),a=mod(atan(p.x,p.y)+6.2831853,6.2831853)/6.2831853,ink=0.;
  float back=.62+.10*(fbm(p*1.6+9.)-.5);back*=mix(1.,.62,smoothstep(-.004,.004,f-a));
  float w=.0035+px*.5,e=px+.0015;
  ink=max(ink,smoothstep(w+e,w-e,min(abs(p.x),abs(p.y)))*.85);ink=max(ink,smoothstep(w+e,w-e,sg(p,vec2(0),1.9*vec2(sin(f*6.2831853),cos(f*6.2831853)))));
  ink=max(ink,smoothstep(.010+e,.010-e,min(abs(r-.80),abs(r-.70))));
  float rough=(n2(p*60.+fr)-.5)*.010*(.4+A);ink=max(ink,smoothstep(.036+e,.036-e,digit(p/1.45,8-int(n))*1.0+rough));
  float x=mix(back,.03,ink);x+=(fbm(p*3.+fr*1.7)-.5)*.10*A;
  float blot=smoothstep(.66-.06*A,.76,fbm(p*2.1+fr*9.1))*step(.3,h1(fr))*A;x=mix(x,1.25,blot*.8);
  float line=smoothstep(.004,.001,abs(p.x-1.1*(h1(floor(t*3.))-.5)*2.))*step(h1(floor(t*3.)+9.),A);x+=line*.3;
  x=mix(x,.74-x*.9,C);x*=.92+.16*h1(fr+2.)*A;
  x*=1.+.35*smoothstep(.10,0.,f)*A;
  return max(x,0.)*mix(vec3(1.),vec3(1.12,.86,.56),B);
}`},
water:{name:'Light through water',group:'light',abc:['Sharpness','Swell','Colour'],def:[.5,.5,.45],ear:{b:['bass',.35]},glsl:`
float net(vec2 p,float t){
  vec2 q=p;float c=0.;p+=.35*vec2(n2(p*.7+t*.10),n2(p*.7-t*.09+7.));
  for(int i=0;i<3;i++){float k=float(i);vec2 u=rot(.9*k+.3)*p*(1.7+.9*k)+vec2(t*.13*(1.-k),t*.11*(k-.5))+k*3.;vec2 b=floor(u),f=u-b;float m=9.,m2=9.;
    for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),h=h22(b+g+k*19.);h=.5+.40*sin(t*(.45+.1*k)+6.28*h);float d=length(g+h-f);if(d<m){m2=m;m=d;}else m2=min(m2,d);}
    c+=exp(-(m2-m)*mix(5.,19.,A))*(1.-.22*k);}
  return c;}
vec3 scene(vec2 p,float t,float px){
  vec2 w=p*1.25;w+=mix(.03,.30,B)*vec2(sin(w.y*2.1+t*.33)+.5*sin(w.y*4.3-t*.41),cos(w.x*1.9-t*.29)+.5*cos(w.x*3.7+t*.37));
  float s=.012;vec3 n=vec3(net(w*(1.-s),t),net(w,t),net(w*(1.+s),t));n=n*n*.62;
  vec3 deep=mix(vec3(.004,.050,.075),vec3(.075,.018,.055),smoothstep(.35,1.,C)),mid=mix(vec3(.03,.42,.46),vec3(.85,.22,.20),smoothstep(.35,1.,C));mid=mix(vec3(.10,.30,.12),mid,smoothstep(0.,.35,C));
  float l=.55+.75*smoothstep(-1.2,1.3,p.y+.35*p.x+.5*(fbm(p*.9+t*.03)-.5));
  return deep*(.5+l)+mid*n*l*.85+vec3(1.,.95,.80)*pow(n,vec3(2.4))*.55*l;
}`},
aurora:{name:'Aurora',group:'light',abc:['Height','Rays','Colour'],def:[.5,.55,.35],ear:{a:['level',.3]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec3 c=mix(vec3(.004,.012,.030),vec3(.001,.003,.012),smoothstep(-.6,1.,p.y));c+=stars(p,6.,px*1.2,1.)*.8+stars(p,11.,px,2.)*.5;
  for(int i=0;i<4;i++){
    float k=float(i),x=p.x*(.8+.18*k)+k*2.7,b=-.42+.20*k+.34*(fbm(vec2(x*.7+t*.020*(1.+k*.3),k*5.+t*.012))-.5)*2.+.08*sin(x*2.3+t*.09+k);
    float h=p.y-b,q=x+.35*fbm(vec2(x*1.6-t*.03,k+t*.02));float ray=mix(.65,pow(n1(q*13.+k*9.+t*.07),1.6)*1.1+.55*pow(n1(q*41.-t*.11),2.),B);
    float H=mix(.13,.62,A)*(.55+.9*n1(q*3.1+k*4.+t*.05)),v=smoothstep(-.035,.025,h)*exp(-max(h,0.)/H)*(.45+.9*n1(x*1.1+t*.045+k*11.));
    vec3 lo=mix(vec3(.08,1.,.42),vec3(.05,.72,.95),smoothstep(.45,1.,C)),hi=mix(vec3(.45,.12,.85),vec3(1.,.13,.25),smoothstep(.5,0.,C));
    c+=mix(lo,hi,smoothstep(.10,1.05,h/H*.42+.1*k))*v*ray*(1.05-.17*k);}
  float g=-.70+.15*fbm(vec2(p.x*1.4+3.,1.))+.05*n1(p.x*9.)+.030*abs(fract(p.x*17.)-.5)*step(.4,n1(p.x*5.));
  return mix(c,vec3(.002,.004,.007)+c*.03,smoothstep(px,-px,p.y-g));
}`},
neon:{name:'Neon tubes',group:'light',abc:['Buzz','Shapes','Wet floor'],def:[.4,.55,.55],ear:{a:['hit',.4]},glsl:`
vec3 tubes(vec2 p,float t,float px){
  vec3 c=vec3(0);
  for(int i=0;i<6;i++){
    float k=float(i);if(k>1.+B*4.6)break;float d;vec2 q=p-vec2(0.,.16);
    if(i==0)d=abs(length(q)-.52-.012*sin(t*.2));
    else if(i==1){q=rot(t*.045)*q;q=abs(q);d=max(abs(q.x+q.y-.44)*.707,max(q.x,q.y)-.445);}
    else if(i==2){float x=abs(mod(p.x+t*.02,.36)-.18);d=max(abs(p.y+.44-(x-.09)*1.1)*.68,0.);}
    else if(i==3){float x=abs(p.x);d=length(vec2(max(abs(p.y-.18)-.62,0.),x-1.02-.05*sin(p.y*7.+t*.35)));}
    else if(i==4){d=abs(length(q)-.17);}
    else {d=length(vec2(max(abs(p.x)-1.35,0.),abs(abs(p.y-.16)-.72)));}
    vec3 h=i==0?vec3(1.,.10,.16):i==1?vec3(.10,.42,1.):i==2?vec3(1.,.42,.06):i==3?vec3(.62,.12,1.):i==4?vec3(.08,.95,.72):vec3(1.,.16,.50);
    float e=floor(t*13.),s=h1(k*7.+floor(t*.37+k*.4)),on=1.-A*.92*step(s,.10+.5*A)*step(h1(e+k*31.),.55);on*=.93+.07*sin(t*50.+k);
    c+=on*(h*(.020/(d+.012)*exp(-d*3.2)+.9*smoothstep(.022+px,.010,d))+(.5+h*.5)*1.7*smoothstep(.009+px,.002,d));}
  return c;}
vec3 scene(vec2 p,float t,float px){
  float fl=-.62;vec3 c;
  if(p.y>fl||C<.01){float br=.5+.5*fbm(p*vec2(3.,6.));vec2 b=vec2(p.x*5.+.5*mod(floor(p.y*11.),2.),p.y*11.);b=abs(fract(b)-.5);float m=smoothstep(.5,.44,max(b.x+.01,b.y-.02));c=tubes(p,t,px);c+=(vec3(.010,.008,.013)+c*.055)*br*(.4+.6*m);}
  else {vec2 q=vec2(p.x,2.*fl-p.y);float dp=fl-p.y;q+=vec2(n2(vec2(p.x*7.,p.y*34.)+t*vec2(.1,.5))-.5,n2(vec2(p.x*5.+9.,p.y*22.-t*.4))-.5)*vec2(.09,.20)*(.3+dp*3.);
    c=tubes(q,t,px+.01)*C*.55*exp(-dp*1.1)+vec3(.006,.006,.012);}
  return c;
}`},
sand:{name:'Sand on glass',group:'light',abc:['Sand','Fingers','Warmth'],def:[.5,.5,.6],ear:{b:['mids',.3]},glsl:STIPPLE+`
vec3 scene(vec2 p,float t,float px){
  float T=floor(t*8.)/8.,fr=mod(floor(t*8.),4.);vec2 q=p*.52;
  vec2 w=vec2(fbm(q*.9+T*.035),fbm(q*.9+5.-T*.030));vec2 u=fbm(q*1.1+w*2.2+T*.02)*vec2(1.,-1.)+q;
  float f=fbm(u*1.5+w*1.8),comb=.5+.5*sin((f*7.+w.x*5.+u.y*1.2)*mix(4.,13.,B));
  float sw=smoothstep(.40,.62,fbm(q*.8+w*1.5+30.+T*.02));float d=mix(.25,1.05,A)+(comb-.5)*mix(.25,.95,B)*(.35+sw)+(f-.5)*1.3;
  float e=.02,lift=fbm((u+e)*1.5+w*1.8)-f;
  float g=stip(p,clamp(d,0.,1.),px,fr*.0+1.)*.80+stip(p*1.7+3.,clamp(d-.25,0.,1.),px*1.7,2.)*.35;
  float loose=step(h2(floor(p/max(px*2.2,.006))+floor(T*8.)*3.),.012);
  float light=1.-clamp(max(g*.94,loose*.8),0.,.985);
  vec3 lamp=mix(vec3(.86,.92,1.),vec3(1.,.58,.20),C)*(1.25-.45*dot(p,p)*.5);
  return lamp*light*light*1.25+mix(vec3(.05,.05,.06),vec3(.11,.045,.014),C)*g*(.45+lift*14.);
}`},
charcoal:{name:'Charcoal birds',group:'light',abc:['Flock','Smudge','Chalk on black'],def:[.5,.5,0],ear:{b:['level',.2]},glsl:STIPPLE+`
float sg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
float bird(vec2 q,float fl,float s){       // two bent wings and a body, redrawn a little differently each time
  float sx=sign(q.x+1e-4);q.x=abs(q.x);vec2 j=(h22(vec2(s,sx))-.5)*.07,a=vec2(.42,.20*fl)+j,b=vec2(1.,-.16*fl+.10)+j.yx;
  float d=min(sg(q,vec2(.02,0.),a)-.075*(1.-q.x*.7),sg(q,a,b)-.05*(1.05-q.x));return min(d,sg(vec2(q.x,q.y),vec2(0.,.10),vec2(0.,-.26))-.055);}
vec3 scene(vec2 p,float t,float px){
  float n=floor(t*8.),T=n/8.,bo=mod(n,3.);vec2 w=p+(vec2(n2(p*6.+bo*9.),n2(p*6.+bo*9.+40.))-.5)*.022;
  float tone=.10+.42*smoothstep(.45,.85,fbm(p*vec2(.9,1.8)+vec2(T*.030,3.)))+.45*smoothstep(-.35,-1.05,p.y+.22*fbm(vec2(p.x*1.3+T*.03,2.))),ink=0.;
  float ridge=p.y+.60-.22*fbm(vec2(p.x*1.2+T*.045,8.));ink=max(ink,smoothstep(.018,.0,abs(ridge+(n2(p*20.+bo*5.)-.5)*.03))*.9);
  for(int i=0;i<14;i++){
    float k=float(i);if(k>1.+A*13.)break;float z=.45+.75*h1(k*3.7),sp=.050+.045*z,L=3.9;
    for(int g=0;g<4;g++){float gh=float(g);if(g>0&&B<.02)break;float U=T-gh*.30;
      vec2 c=vec2(mod(U*sp+h1(k)*L,L)-L*.5,.32+.85*(h1(k+20.)-.5)+.06*sin(U*.5+k*2.));float sc=.19*z*z+.07;if(abs(p.x-c.x)>sc*1.3)continue;
      float fl=sin(U*(2.6+h1(k+5.))*1.5+k*2.);float d=bird(rot(.12*sin(k+U*.3))*(w-c)/sc,fl,k*5.+bo)*sc;
      float v=smoothstep(.010,-.004,d)*(g==0?1.:.34*B/gh);if(g==0)ink=max(ink,v);else tone=max(tone,v+smoothstep(.09,0.,d)*.10*B);}
  }
  tone+=(fbm(p*vec2(2.,9.)*rot(.5)+bo)-.5)*.18*(.3+B);
  float grain=max(stip(p,clamp(tone,0.,.95),px,bo+1.)*.62,stip(p*1.3,clamp(ink,0.,1.)*.94,px*1.3,bo+4.)),paper=.80+.10*(fbm(p*7.)-.5)+.05*(n2(p*120.)-.5);
  vec3 cr=vec3(paper)*vec3(1.,.93,.80),bl=vec3(.030,.030,.034);
  return mix(mix(cr,bl,grain),mix(bl*.6,vec3(.88,.86,.80),grain),C);
}`},
passing:{name:'Passing headlights',group:'light',abc:['Blinds','Leaves','Warmth'],def:[.35,.5,.6],ear:{c:['level',.2]},glsl:`
float win(vec2 q,float bl){q=abs(q);vec2 o=vec2(.36,.52);float w=smoothstep(.03,-.03,max(q.x-o.x,q.y-o.y));w*=smoothstep(.012,.034,abs(q.x-.0))*smoothstep(.012,.034,abs(q.y-.17));return w;}
vec3 scene(vec2 p,float t,float px){
  vec3 wall=vec3(.75,.68,.62)*(.75+.35*fbm(p*1.7+3.))*(.93+.14*n2(p*vec2(90.,70.)));vec3 c=wall*vec3(.010,.013,.026)*(1.+.5*p.y);
  for(int i=0;i<3;i++){
    float k=float(i),u=t*(.060+.017*k)+k*.37,y=floor(u),f=u-y;float dir=h2(vec2(k,y))<.5?-1.:1.,x=dir*(f*4.4-2.2),far=sq(x*.42);
    float amp=smoothstep(0.,.22,f)*smoothstep(1.,.72,f)*(.45+.75*h2(vec2(k,y+7.)));
    vec2 q=p-vec2(x,.12+.10*sin(k*3.+y));q.y+=q.x*x*.24;q.x/=1.+far*.9;q/=1.+.25*k;
    float s=.0+.02;float w=win(q,0.);float sl=.5+.5*sin(q.y*62.);w*=mix(1.,smoothstep(.25,.75,sl),A);
    vec2 v=q*3.2+vec2(y*3.+x*.35,.15*sin(t*.5+k));float lf=0.;for(int j=0;j<3;j++){float z=float(j);vec2 g=rot(.7*z+.12*sin(t*.35+z))*v*(1.+.5*z)+z*4.;vec2 b=floor(g),h=h22(b+z*7.+k);vec2 e=rot(h.x*6.28)*(g-b-.5-(h-.5)*.3);lf=max(lf,smoothstep(.06,-.04,length(e*vec2(1.,2.6+h.y))-.34)*step(h.y,.72));}
    w*=1.-B*.92*lf*smoothstep(-.6,.5,q.y+q.x*.6+.35);
    vec3 col=mix(vec3(.72,.86,1.),vec3(1.,.60,.24),clamp(C+.4*(h2(vec2(k,y+3.))-.5),0.,1.));c+=wall*col*amp*(w*1.25+.10*exp(-dot(q,q)*1.6));}
  return c;
}`},
embers:{name:'Embers',group:'light',abc:['Fire','Sparks','Wind'],def:[.45,.55,.35],ear:{a:['bass',.4],b:['hit',.3]},glsl:`
vec3 scene(vec2 p,float t,float px){
  vec2 q=vec2(p.x*1.3+.25*sin(p.y*2.-t*.8),p.y*.85-t*.42);float f=fbm(q*1.7+.8*vec2(fbm(q*2.3-t*.12),fbm(q*2.1+5.)));
  float y=(p.y+1.05)/mix(.5,2.1,A),h=smoothstep(.12,1.05,f*1.25+.30-y*.80-.10*p.x*p.x);vec3 c=heat(h*h*1.1)*.62+vec3(.012,.006,.010);
  c+=vec3(.10,.028,.010)*exp(-(p.y+1.)*1.2)*(.8+.3*n1(t*3.));
  for(int L=0;L<4;L++){
    float z=float(L),s=2.2+z*1.5;vec2 u=p*s;u.y-=t*(.55+.22*z);u.x-=C*(p.y+1.)*s*.35+.32*sin(u.y*.8+t*.35+z*2.)+z*3.3;
    vec2 i=floor(u),g=u-i,r=h22(i+z*23.);if(h2(i+z*5.+2.)>.10+.62*B)continue;
    vec2 d=g-.5-(r-.5)*.55;d.x+=.10*sin(t*(2.+r.x*3.)+r.y*30.);d=rot((r.x-.5)*1.1+C*.5)*d;float l=length(d*vec2(1.,.26+.3*r.y))/s,R=(.0028+.0030*r.y)+px*.7;
    float life=smoothstep(1.25,-.7,p.y+.7*r.x-.35)*(.5+.5*n1(t*6.+r.x*90.));
    c+=(vec3(1.,.50,.14)*2.4*exp(-l*l/(R*R))+vec3(1.,.22,.04)*.16*exp(-l/(R*4.)))*life;}
  return c;
}`},
hills:{name:'Stippled hills',group:'light',abc:['Sun','Grain','Colours'],def:[.5,.6,.2],ear:{a:['bass',.2]},glsl:INKS+STIPPLE+`
vec3 scene(vec2 p,float t,float px){
  float n=floor(t*8.),bo=mod(n,3.),G=.25+.75*B;p+=(vec2(n2(p*3.+bo*7.),n2(p*3.+bo*7.+9.))-.5)*.006;
  vec3 c=mix(pal(0.,C),pal(1.,C),stip(p,smoothstep(-.5,1.25,p.y+.15*fbm(p*2.+t*.02))*G,px,bo)*.75);
  vec2 s=p-vec2(.42+.10*sin(t*.021),.30+.10*sin(t*.033));float R=mix(.18,.50,A),r=length(s);
  c=mix(c,pal(4.,C),stip(p,smoothstep(R*2.6,R*.9,r)*.55*G,px,bo+2.)*.6);
  float sh=smoothstep(-.6,1.,dot(s,normalize(vec2(.5,-.8)))/R);c=mix(c,mix(pal(4.,C),pal(1.,C),stip(p,sh*.85*G,px,bo+5.)),smoothstep(px,-px,r-R));
  for(int i=0;i<4;i++){
    float k=float(i),x=p.x*(1.25-.18*k)+t*(.006+.011*k)+k*3.7,h=.10-.27*k+.34*(n1(x*.85)-.5)+.13*(n1(x*2.1+k)-.5),d=h-p.y;if(d<-px)continue;
    float sl=n1((x+.05)*.85)-n1(x*.85)+.4*(n1((x+.03)*2.1+k)-n1(x*2.1+k));float lit=clamp(.40-sl*7.5-d*1.25,0.,1.);
    vec3 b=mix(pal(min(k*.8+1.,3.),C),pal(3.,C),clamp(k*.28,0.,.8)),hi=mix(pal(max(k-1.,0.),C),pal(4.,C),.30);
    vec3 g=mix(b,hi,stip(p,lit*G,px,bo+k*3.+7.)*.9);g=mix(g,pal(3.,C)*.7,stip(p*1.1,clamp(d*1.5-.12,0.,.9)*G,px*1.1,bo+k*3.+20.)*.85);
    c=mix(c,g,smoothstep(-px,px,d));}
  return c*.92;
}`},
orbs:{name:'Grainy orbs',group:'light',abc:['How many','Grain','Colours'],def:[.5,.6,.3],ear:{a:['level',.2]},glsl:INKS+STIPPLE+`
vec3 scene(vec2 p,float t,float px){
  float fr=mod(floor(t*8.),3.),G=.3+.7*B;vec3 c=mix(pal(3.,C)*.8,pal(2.,C),stip(p,smoothstep(1.25,-1.1,p.y+.4*p.x+.3*fbm(p+t*.02))*.85*G,px,fr));
  vec2 L=normalize(vec2(-.55,.75));
  for(int i=0;i<9;i++){
    float k=float(i);if(k>1.5+A*8.)break;float z=h1(k*5.3+1.),R=mix(.14,.72,sq(h1(k*2.9+4.))),a=t*(.030+.03*z)+k*2.4;
    vec2 o=vec2(cos(a)*(.45+1.1*h1(k+8.)),sin(a*.83+k)*(.25+.50*h1(k+3.))),d=(p-o)/R;float r=length(d);
    c=mix(c,pal(3.,C)*.35,stip(p,smoothstep(1.55,.5,length(d-vec2(.30,-.42)))*.75*G,px,fr+k+30.)*.85);
    if(r>1.+px/R)continue;float n=sqrt(max(0.,1.-r*r)),lit=clamp(dot(d,L)*.62+n*.45+.10,0.,1.),rim=smoothstep(.70,1.,r)*smoothstep(.25,-.7,dot(d,L)),ink=mod(k,3.);
    vec3 base=ink<.5?pal(1.,C):ink<1.5?pal(0.,C):pal(4.,C);
    vec3 b=mix(mix(pal(3.,C),base,.14),base,stip(p,smoothstep(0.,.85,lit),px,fr+k*2.+1.));b=mix(b,mix(base,vec3(1.,.95,.86),.75),stip(p,smoothstep(.78,1.08,lit)*G,px,fr+k*2.+9.));
    b=mix(b,pal(ink<.5?0.:1.,C),stip(p,rim*.7*G,px,fr+k+50.));c=mix(c,b,smoothstep(px,-px,(r-1.)*R));}
  return c*.95;
}`},
});

const LIGHT_REELS=[
reel('Wet neon','City lamps through a rainy window',[
  L('bokeh',{a:.55,b:.5,c:.45},{x:['m2',.06],a:['m1',.15]},{seed:12}),
  L('bokeh',{level:.35,a:.15,b:.6,c:.2,size:.8,hue:-20},{},{seed:210})],
  {hal:{glow:.9,rad:.8,warm:.6,knee:.15},stock:{type:2,amt:.55,con:1.1,fade:.2},focus:{amt:.10,edge:.6,breath:.4}}),
reel('Last car home','A long empty road and other people\'s headlights',[
  L('night',{a:.5,b:.75,c:.75},{a:['m2',.3]},{seed:33})],
  {hal:{glow:1.1,rad:.7,warm:.7,knee:.1},stock:{type:1,amt:.6,fade:.25},echo:{trail:.45,zoom:.12},grain:{amt:.5,size:1.5,col:.35}}),
reel('Matinee','The beam above your head, with the film running through it',[
  L('beam',{a:.6,b:.5,c:.55},{c:['m2',.4],b:['m1',.15]},{seed:51})],
  {hal:{glow:.8,rad:.7,warm:.7,knee:.2},stock:{type:7,amt:.25,fade:.2},proj:{weave:.3,flick:.45},grain:{amt:.48,size:1.5,col:.2}}),
reel('Picture start','Counting down from eight',[
  L('leader',{a:.55,b:.45,c:0},{},{seed:0})],
  {hal:{glow:.35,rad:.5},stock:{type:7,amt:.45,con:1.15,fade:.3},dust:{dust:.75,scr:.7,hair:.5},proj:{weave:.7,flick:.6,slip:.15},grain:{amt:.55,size:1.8,col:.05}}),
reel('Swimming pool','Sunlight moving over the tiles',[
  L('water',{a:.5,b:.5,c:.42},{b:['m1',.3],x:['m2',.08]},{seed:70})],
  {hal:{glow:.7,rad:.6,warm:.4,knee:.3},stock:{type:3,amt:.6,fade:.25},disp:{amt:.14,rad:.4}}),
reel('Northern','Curtains of light over a dark ridge',[
  L('aurora',{a:.55,b:.6,c:.3},{a:['m1',.3],c:['m2',.35]},{seed:91})],
  {hal:{glow:.6,rad:.8,warm:.3,knee:.2},stock:{type:3,amt:.4,fade:.2},grain:{amt:.5,size:1.4,col:.4}}),
reel('Vacancy','Tubes that will not stay lit',[
  L('neon',{a:.45,b:.6,c:.6},{b:['m2',.2]},{seed:27})],
  {hal:{glow:1.2,rad:.7,warm:.5,knee:.1},stock:{type:2,amt:.5,fade:.2},tv:{lines:0,curve:0,bleed:.4,track:.05}}),
reel('Sand table','Drawn with fingers over a lamp',[
  L('sand',{a:.5,b:.55,c:.65},{a:['m2',.25],b:['m1',.3]},{seed:44})],
  {hal:{glow:.6,rad:.5,warm:.7,knee:.4},stock:{type:7,amt:.35,fade:.2},grain:{amt:.4,size:1.6,col:.15}}),
reel('Migration','Charcoal on paper, rubbed out and drawn again',[
  L('charcoal',{a:.6,b:.55,c:0},{b:['m2',.3]},{seed:15})],
  {hal:{glow:.15,rad:.4,warm:.3},stock:{type:1,amt:.4,fade:.3},dust:{dust:.45,scr:.25,hair:.3},proj:{weave:.5,flick:.35},grain:{amt:.4,size:1.6,col:.05}}),
reel('Three in the morning','Headlights crossing a bedroom wall',[
  L('passing',{a:.3,b:.55,c:.6},{c:['m2',.3]},{seed:8})],
  {hal:{glow:.5,rad:.8,warm:.6,knee:.2},stock:{type:1,amt:.65,con:1.05,fade:.3},focus:{amt:.14,edge:.2,breath:.3},grain:{amt:.55,size:1.7,col:.2}}),
reel('Bonfire','Sparks going up into the dark',[
  L('embers',{a:.45,b:.6,c:.4},{a:['m2',.25],c:['m1',.3]},{seed:60})],
  {hal:{glow:1,rad:.6,warm:.8,knee:.15},stock:{type:2,amt:.5,fade:.18},echo:{trail:.35,zoom:.05}}),
reel('Paper sun','Hills in grain, one ink at a time',[
  L('hills',{a:.5,b:.7,c:.1},{a:['m1',.25]},{seed:19})],
  {hal:{glow:.15,rad:.4,warm:.4},stock:{type:1,amt:.45,fade:.3},dust:{dust:.3,scr:.15,hair:.15},grain:{amt:.38,size:1.6,col:.2}}),
reel('Slow planets','Airbrushed spheres passing in front of each other',[
  L('orbs',{a:.5,b:.65,c:.3},{c:['m1',.2]},{seed:37})],
  {hal:{glow:.2,rad:.5,warm:.5},stock:{type:2,amt:.4,fade:.25},grain:{amt:.42,size:1.6,col:.25}}),
];
LIGHT_REELS.forEach(r=>r.group='light');
REELS.push(...LIGHT_REELS);
