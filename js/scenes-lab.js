// Pictures drawn for the experiments: glowing sea life, nerves, wet glass, pools and broken screens. All of them take a palette.
const LAB_LIGHT=`
vec3 lamp(float h){h=fract(h)*4.;vec3 a=mix(uPal[1],uPal[2],smoothstep(.75,1.,h));a=mix(a,uPal[3],smoothstep(1.75,2.,h));a=mix(a,uPal[4],smoothstep(2.75,3.,h));return mix(a,uPal[1],smoothstep(3.75,4.,h));}
`;
Object.assign(SCENES,{
medusa:{name:'Jellyfish',group:'lab',abc:['Pulse','Tentacles','How many'],def:[.5,.55,.5],pal:9,ear:{a:['bass',.5],b:['mids',.25]},glsl:LAB_LIGHT+`
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*(.35+.5*smoothstep(-1.2,1.3,p.y))+uPal[2]*.05*fbm(vec2(p.x*2.2+p.y*.5+t*.02,p.y*.35-t*.01))*smoothstep(-.9,1.1,p.y);
  for(int i=0;i<8;i++){
    float K=float(i);if(K>1.5+C*6.5)break;
    float z=i==0?1.:.30+.62*h1(K*7.3+2.),ph=t*(.75+.35*h1(K+.7))+K*2.1,s1=pow(.5+.5*sin(ph),1.7),pu=A*s1,s=.46*z;
    vec2 o=i==0?vec2(-.32+.16*sin(t*.09),.22+.10*sin(t*.12)+.05*sin(ph-.9)):vec2((h1(K*3.1+1.)-.5)*3.3+.18*sin(t*.11+K),mod(h1(K*5.7)*3.8+t*.030*(.6+z),3.8)-1.9+.03*sin(ph-.9));
    vec2 q=rot(.38*sin(t*.10+K*1.7)-.10)*(p-o)/s;if(abs(q.x)>2.4||q.y>1.5)continue;
    float W=1.05-.30*pu,H=.80+.30*pu,y=q.y/H,w=W*(y>0.?sqrt(max(0.,1.-y*y)):1.+.22*y*(1.-2.2*pu)),u=q.x/max(w,.001),au=min(abs(u),1.),an=asin(clamp(u,-1.,1.));
    float hem=-.20-.045*abs(cos(an*9.))-.03*sin(an*3.+ph),e=smoothstep(1.,.985,abs(u))*smoothstep(hem-.03,hem,y)*step(y,1.);
    vec3 k1=lamp(h1(K*2.3+.4)*.9),k2=lamp(h1(K*2.3+.4)*.9+.3);
    float skin=.10+.75*pow(au,7.)+.55*smoothstep(.10,.0,abs(y-hem-.04))*(.6+.4*cos(an*18.))+.30*pow(max(y,0.),5.),rib=pow(abs(cos(an*8.)),18.)*(.10+.34*smoothstep(.9,-.2,y))*sqrt(1.-au*au);
    vec2 g=vec2(q.x/W*1.1,(y-.30)*1.9);float ga=atan(g.y,g.x),gl=smoothstep(.12,.0,abs(length(g)-.30-.13*abs(cos(ga*2.+.4))));
    vec3 j=e*(k1*(skin+rib)+k2*gl*.75+mix(k1,vec3(1.),.4)*exp(-dot(g,g)*3.2)*(.30+.65*pu));
    float d=-.18-y;if(d>-.1){float L=1.1+3.4*B;
      for(int n=0;n<9;n++){float N=float(n),r=h1(N*3.7+K*11.),x=(N/8.-.5)*1.75*W*(1.-.10*d)+.13*d*sin(d*1.9-ph*.9+r*6.28)+.05*sin(d*5.3-ph*1.3+N)*min(d*2.,1.),l=L*(.55+.45*r),f=max(0.,1.-d/l);
        float a=abs(q.x-x),bead=.65+.35*sin(d*38.+r*20.);j+=step(0.,d)*f*mix(k1,k2,r)*(smoothstep(.022+px/s,.004,a)*.55*bead+exp(-a*26.)*.09);}
      for(int n=0;n<3;n++){float N=float(n)-1.,x=N*.20*W+.16*d*sin(d*1.5-ph*.8+N*1.3),l=L*.62,f=max(0.,1.-d/l),fr=.05+.055*n2(vec2(d*9.-t*.25,N*7.+K*3.));float a=abs(q.x-x);j+=smoothstep(-.02,.1,d)*f*k2*(smoothstep(fr,fr*.35,a)*.24+smoothstep(.018,.0,abs(a-fr))*.30);}}
    c=c*(1.-e*.35*z)+j*(.22+.78*z*z);
    c+=k1*exp(-dot(q,q)*1.3)*.055*(1.+2.*pu)*z;}
  for(int l=0;l<2;l++){vec2 q=p*(3.+3.*float(l))+vec2(t*.03,-t*.05+float(l)*9.),i=floor(q);vec2 r=h22(i+float(l)*17.);c+=lamp(r.x)*.30*smoothstep(.05,.0,length(q-i-.2-.6*r))*step(.6,r.y)*(.5+.5*sin(t*.7+r.x*40.));}
  return c*1.15;}`},
nerves:{name:'Nerve cells',group:'lab',abc:['Firing','Connections','Depth'],def:[.5,.6,.5],pal:6,ear:{a:['bass',.6],b:['mids',.2]},glsl:LAB_LIGHT+`
vec2 cell(vec2 i,float t){vec2 r=h22(i);return i+.5+.30*sin(6.28318*r+t*(.07+.09*r.yx));}
vec3 web(vec2 q,float t,float w,float s){
  q+=(vec2(n2(q*2.3+s),n2(q*2.3+s+31.))-.5)*.26+(vec2(n2(q*8.+s),n2(q*8.+s+17.))-.5)*.05;vec2 b=floor(q);vec3 c=vec3(0);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=b+vec2(x,y),a=cell(i,t),d=q-a;vec2 r=h22(i+s+5.);float l=length(d),th=atan(d.y,d.x),fire=pow(.5+.5*sin(t*(.5+.7*r.x)+r.y*6.28),7.)*A*2.4;
    vec3 k=lamp(r.x*.8+r.y*.2);if(l<1.1){float arms=.5+.5*cos(th*(4.+floor(r.x*4.))+r.y*6.+3.*n2(d*4.+s));
    c+=k*(exp(-l*mix(15.,7.5,arms*arms))*(.55+fire)+exp(-l*l*150.)*(.7+fire*1.2)+vec3(1.,.95,.9)*exp(-l*l*600.)*fire);}
    for(int n=0;n<3;n++){vec2 st=n==0?vec2(1,0):n==1?vec2(0,1):vec2(1,h1(dot(i,vec2(3.1,7.7)))>.5?1.:-1.),i2=i+st;float hh=h2(i*1.7+st*9.3+s);if(hh>.28+.80*B)continue;
      vec2 e=cell(i2,t)-a;float L=length(e),h=clamp(dot(d,e)/(L*L),0.,1.),far=length(d-e*h);if(far>.36+abs(hh-.4)*.42)continue;vec2 nn=vec2(-e.y,e.x)/L;float off=sin(h*3.14159)*(hh-.4)*.42+.022*sin(h*31.+hh*50.)*sin(h*3.14159),v=length(d-e*h-nn*off),wd=w*(.35+1.1*pow(abs(2.*h-1.),3.));
      float th_=smoothstep(wd+w*.8,wd*.25,v),go=fract(t*(.13+.10*hh)+hh*7.),sp=exp(-sq((h-(hh>.5?go:1.-go))*L*7.))*smoothstep(0.,.08,go)*smoothstep(1.,.92,go);
      vec3 kk=mix(k,lamp(hh+.2),h);c+=kk*(th_*.30+exp(-v*34.)*.10)+mix(kk,vec3(1.),.55)*sp*(th_*1.5+exp(-v*22.)*.75)*A*1.7;}}
  return c;}
vec3 scene(vec2 p,float t,float px){
  vec3 c=uPal[0]*(.5+.6*fbm(p*1.3+t*.01))+uPal[2]*.05*fbm(p*2.+9.-t*.015);
  c+=web(p*2.7+vec2(t*.012,4.),t,.030,40.)*.24*C+web(rot(.5)*p*1.75+vec2(-t*.010,t*.006),t,.022,7.)*.85;
  return c;}`},
wetglass:{name:'Wet window',group:'lab',abc:['Rain','Size of the lights','Mist'],def:[.55,.5,.4],pal:1,ear:{a:['level',.25],b:['bass',.25]},glsl:LAB_LIGHT+`
vec3 city(vec2 p,float t,float soft){
  vec3 c=uPal[0]*(.55+.5*smoothstep(1.,-.6,p.y))+uPal[1]*.05*exp(-abs(p.y+.12)*4.);
  for(int L=0;L<3;L++){float z=float(L),g=1.5+1.25*z;vec2 q=p*g+vec2(t*(.060-.035*z)+z*7.3,z*3.1),b=floor(q);
    for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=b+vec2(x,y),r=h22(i+z*13.);float hh=h2(i*1.3+z*5.);if(hh>.62-.35*smoothstep(-.1,.9,(i.y+.5-z*3.1)/g))continue;
      float R=mix(.10,.46,B)*(.55+.7*r.x),d=length(q-i-.25-.5*r);float disc=smoothstep(R*(1.+soft*.7),R*(1.-.12-soft*.75),d);
      c+=lamp(r.y+hh)*disc*(.34+.42*smoothstep(R*.55,R*.95,d)*(1.-soft))*(.75+.25*sin(t*(.4+r.x)+r.y*30.))*(1.-.18*z);}}
  return c;}
vec3 scene(vec2 p,float t,float px){
  vec2 n=vec2(0),o=p;float on=0.,clear=0.,sh=0.,edge=0.;
  for(int L=0;L<2;L++){float z=float(L),w=L==0?.30:.17,rows=L==0?1.05:.62;vec2 q=p+vec2(.013*sin(p.y*9.+z*4.)+.006*sin(p.y*23.),0.);float i=floor(q.x/w),r=h1(i*3.7+z*41.),r2=h1(i*7.9+z*11.);
    float T=t*(.05+.07*r)+r2*9.;T+=.55*sin(T*2.6)/2.6+.25*sin(T*6.1+r*9.)/6.1;float Y=q.y/rows+T,k=floor(Y),h=h2(vec2(i,k)+z*7.);if(h>.18+.78*A)continue;
    vec2 at=vec2((i+.28+.44*h1(k*5.3+i))*w,(k+.22-T)*rows),d=q-at;float R=w*(.13+.13*h1(k*9.1+i*2.)),l=length(d*vec2(1.,d.y>0.?.72:1.));
    if(l<R&&on<.5){n=d/R;o=at;on=1.;sh=l/R;}
    float up=d.y/rows;if(up>0.&&up<.76&&on<.5){float tr=smoothstep(R*.62,R*.35,abs(d.x))*smoothstep(.76,.35,up);clear=max(clear,tr);
      vec2 u=vec2(d.x,mod(d.y,R*1.7)-R*.85);float rr=R*.34*(1.-up*1.1)*(.5+.5*h1(floor(d.y/(R*1.7))+i*3.+k)),m=length(u);if(m<rr){n=u/rr;o=p-u;on=1.;sh=m/rr;}}}
  for(int L=0;L<2;L++){float g=L==0?.085:.047;vec2 q=p/g+float(L)*19.,i=floor(q),r=h22(i+3.);float h=h2(i+float(L)*8.),life=smoothstep(.15,.6,sin(t*(.05+.06*r.x)+h*30.));vec2 d=q-i-.28-.44*r;float R=(.10+.20*r.y)*life*step(h,.25+.55*A),m=length(d);if(m<R&&on<.5&&clear<.5){n=d/R;o=p-d*g;on=1.;sh=m/R;}}
  float fog=C*(1.-clear)*(.75+.5*n2(p*3.+4.));vec3 c;
  if(on>.5){c=city(o*.45-n*vec2(1.15,.95)*(.55+.6*sh*sh),t,.15);c*=1.28*(1.-.62*smoothstep(.62,1.,sh)*smoothstep(-.6,.8,n.y));c+=vec3(1.)*.55*smoothstep(.30,.12,length(n-vec2(-.35,.45)))+lamp(o.x*3.)*.10*smoothstep(.55,1.,sh)*smoothstep(.2,-.9,n.y);}
  else c=mix(city(p,t,.25+.75*fog),(uPal[1]+uPal[2]+uPal[3])*.05+uPal[0]*.6,fog*.42);
  return c*1.1;}`},
ripples:{name:'Ripple pool',group:'lab',abc:['Drops','Depth of the ripples','Sun'],def:[.5,.5,.5],pal:4,ear:{b:['bass',.6],c:['level',.25]},glsl:LAB_LIGHT+`
vec3 scene(vec2 p,float t,float px){
  vec2 g=vec2(0);float h=0.;
  for(int i=0;i<9;i++){float K=float(i);if(K>1.5+A*7.5)break;float T=7.+5.*h1(K*3.3),u=t/T+h1(K*7.1),k=floor(u),a=(u-k)*T;vec2 o=i==0?vec2(0.,.05):(h22(vec2(K,k)+.5)-.5)*vec2(3.2,1.9),d=p-o;float r=length(d)+1e-3,fr=a*.34,w=r-fr,f=20.+9.*h1(K+k);
    float e=exp(-sq(w*2.6))*smoothstep(fr+.05,fr-.10,r)*smoothstep(0.,.5,a)*smoothstep(T,T*.45,a)*(.45+.75*exp(-r*1.1));h+=sin(w*f)*e;g+=d/r*cos(w*f)*e*f;}
  g+=.9*vec2(n2(p*3.+t*.12)-.5,n2(p*3.+vec2(7.,-t*.10))-.5)+.5*(vec2(n2(p*8.-t*.2),n2(p*8.+vec2(3.,t*.17)))-.5);
  vec2 q=p+g*mix(.004,.034,B);vec2 c0=vec2(0.,.05);float r=length(q-c0),R=.20+.42*C;
  vec3 deep=mix(uPal[0]*.8+uPal[1]*.10,uPal[1]*.30,exp(-r*1.1));vec2 tl=abs(fract(q*3.2+.5)-.5)/3.2;float line=smoothstep(.012,.003,min(tl.x,tl.y));
  float ca=pow(max(0.,1.-abs(n2(q*4.2+t*.10)-n2(q*4.2+vec2(5.2,1.3)-t*.12))*2.6),7.);
  vec3 c=deep*(1.-.35*line)+lamp(r*.5+.1)*ca*.26*exp(-r*.7);
  float disc=smoothstep(R,R*.93,r),rings=.62+.38*cos(r/R*18.-t*.25);
  c=mix(c,mix(vec3(1.,.96,.88),lamp(r/R*.7+.35),smoothstep(.15,1.,r/R))*(.55+.55*rings),disc*.92);
  c+=lamp(.35)*exp(-max(r-R,0.)*4.2)*.34*(1.-disc);
  float sl=dot(g,vec2(.6,.8))*.04*B;c+=mix(lamp(.2+h*.15),vec3(1.),.5)*smoothstep(.16,.75,sl)*.9;c*=1.-.45*smoothstep(.10,.7,-sl);
  return c;}`},
reactor:{name:'Reactor core',group:'lab',abc:['Power','Rods','Glow in the water'],def:[.5,.4,.55],pal:4,ear:{a:['bass',.5],c:['level',.25]},glsl:LAB_LIGHT+`
vec3 scene(vec2 p,float t,float px){
  vec2 w=(vec2(n2(p*3.5+t*.16),n2(p*3.5+vec2(9.,-t*.14)))-.5)*.045+(vec2(n2(p*11.-t*.3),n2(p*11.+vec2(4.,t*.27)))-.5)*.010,q=p+w;q.y*=1.12;float N=3.+floor(B*8.);vec2 u=q*N;const vec2 s=vec2(1.,1.7320508);
  vec4 hc=floor(vec4(u,u-vec2(.5,1.))/s.xyxy)+.5,hd=vec4(u-hc.xy*s,u-(hc.zw+.5)*s);vec2 d=dot(hd.xy,hd.xy)<dot(hd.zw,hd.zw)?hd.xy:hd.zw,id=u-d;
  float r=length(q),ri=length(id)/N,in_=smoothstep(.98,.90,ri),l=length(d),h=h2(id*3.1+2.),e=ear(clamp(ri*.95,0.,1.),.0);
  float on=step(.10,h),pw=(.22+1.15*A)*(.55+.9*e+.35*sin(t*(.3+.5*h)+h*40.)*.6)*exp(-ri*ri*.9);
  vec3 k=mix(lamp(.05+ri*.5),lamp(.55+h*.3),.35*h),c=uPal[0]*.5;
  float rod=smoothstep(.40,.33,l),rim=smoothstep(.07,.0,abs(l-.37)),cap=smoothstep(.17,.11,l),pin=smoothstep(.05,.0,abs(l-.24))*(.5+.5*cos(atan(d.y,d.x)*6.));
  c+=in_*((1.-rod)*k*k*pw*1.5+rod*on*(k*pw*(.10+.35*cap)+mix(k,vec3(1.),.55)*pw*(rim*.85+pin*.30))+rod*(1.-on)*k*rim*.10);
  c+=in_*k*k*exp(-l*2.2)*pw*.16;
  float an=atan(q.y,q.x),ray=pow(fbm(vec2(an*3.8+3.,r*.6-t*.05))*fbm(vec2(an*9.-2.,t*.06+r*.4)),1.)*2.2,out_=max(0.,r-.86);
  c+=lamp(.05+r*.18)*(C*.85)*(.35+A*.8)*(exp(-out_*2.3)*(.12+ray*.60)*smoothstep(.55,1.05,r)+exp(-r*r*1.5)*.07);
  c+=lamp(.3)*smoothstep(.012,.0,abs(r-1.0))*.28;
  for(int L=0;L<2;L++){float z=float(L),n=22.+16.*z,i=floor((an/6.28318+.5)*n),hh=h1(i*3.1+z*50.),f=fract(t*(.035+.05*hh)+hh*9.);vec2 b=(.25+1.7*f)*vec2(cos(((i+.3+.4*hh)/n-.5)*6.28318),sin(((i+.3+.4*hh)/n-.5)*6.28318));float bd=length(q-b),R=.007+.014*hh*f+.004;c+=mix(k,vec3(1.),.5)*(smoothstep(.005,.0,abs(bd-R))*.7+smoothstep(R,0.,bd)*.10)*smoothstep(0.,.15,f)*smoothstep(1.,.6,f);}
  return c;}`},
cracked:{name:'Cracked screen',group:'lab',abc:['Damage','Dead lines','Ink'],def:[.45,.5,.45],pal:8,ear:{a:['hit',.6],b:['highs',.3]},glsl:LAB_LIGHT+`
vec3 pic(vec2 p,float t){
  float a=fbm(p*vec2(.9,1.4)+vec2(t*.05,-t*.03)),b=fbm(p*1.6+a*2.2+vec2(-t*.04,3.));vec3 c=mix(lamp(a*1.4+t*.006),lamp(b*1.3+.4),smoothstep(.3,.7,b));
  c*=.35+.75*smoothstep(.25,.75,a);c+=lamp(.7)*.5*smoothstep(.03,.0,abs(b-.5));return c;}
vec3 scene(vec2 p,float t,float px){
  vec2 ip=vec2(.42,.22),d=p-ip;float r=length(d)+1e-3,an=atan(d.y,d.x)/6.28318+.5,m1=9.,m2=9.;vec2 id=vec2(0);const float N=13.;
  vec2 q=vec2(an*N,log(r)*2.1+.7*n2(d/r*2.)),b=floor(q);
  for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 i=b+vec2(x,y),w=vec2(mod(i.x,N),i.y),e=i+.15+.7*h22(w+3.)-q;float k=dot(e,e);if(k<m1){m2=m1;m1=k;id=w;}else m2=min(m2,k);}
  float ed=(sqrt(m2)-sqrt(m1)),near=smoothstep(1.9,.1,r),cr=smoothstep(.055+.05*px/r*N,.0,ed)*(.25+.75*near);vec2 sh=(h22(id+9.)-.5);
  float st=floor(t*3.),row=floor((p.y+3.)*mix(7.,16.,h1(st*.37))),tear=step(.80-.38*A,h2(vec2(row,floor(t*3.+h1(row)*3.))))*(h2(vec2(row,st+2.))-.5);
  vec2 u=p+sh*(.10+.34*A)*near+vec2(tear*(.10+.85*A),0.);float sp=.010+.055*A*(near+.4);
  vec3 c=vec3(pic(u+vec2(sp,0.),t).r,pic(u,t).g,pic(u-vec2(sp,.004),t).b)*(.72+.5*h2(id+4.));
  float col=floor((p.x+4.)*46.),h=h1(col*1.7),grp=n1(p.x*2.6+7.+floor(t*.5)*0.);if(h<.05+.42*B*smoothstep(.35,.75,grp)){float on=step(.12,h1(col*5.1+floor(t*2.5+h*9.)));c=mix(c,lamp(h1(col*3.3))*1.15,on*.85*smoothstep(.5,.36,abs(fract((p.x+4.)*46.)-.5)+.02));}
  float bl=smoothstep(.95,.55,abs(p.y-.62*sin(col*3.7))*2.)*step(.93-.10*B,h1(col*9.9));c+=vec3(.9,1.,.95)*bl*.35;
  float ink=r*(.75+1.1*n2(d/r*1.7+3.))-1.0*C*(.30+1.1*fbm(d*2.6+t*.012+5.))+.12*fbm(d*11.),halo=smoothstep(.16,.0,abs(ink-.03));c=mix(c,vec3(.004,.004,.010)+uPal[0]*.15,smoothstep(.05,-.05,ink)*.97);c+=lamp(ink*4.+.3)*halo*.55*step(.02,C);
  c*=1.-.65*cr;c+=mix(lamp(an*2.),vec3(1.),.6)*smoothstep(.022,.004,abs(ed-.045))*(.10+.75*near*exp(-r*.9));c+=vec3(1.)*exp(-r*r*900.)*.7;
  vec2 g=fract((p+4.)*vec2(150.,75.));c*=.86+.22*step(.12,g.y)*smoothstep(.0,.3,g.x);
  return c*.95;}`},
});
