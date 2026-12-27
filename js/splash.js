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
];
SPLASHES.forEach(s=>{ SCENES['splash_'+s.id]={own:1,splash:1,name:s.name,abc:['A','B','C'],def:[0,0,0],glsl:'float ease_(float x){return x*x*(3.-2.*x);}'+SPLASH_GLSL+s.glsl}; });

const Splash = (() => {
  const $=id=>document.getElementById(id), KEY='grains.look', calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  let look={logo:'swing',splash:'gather',skip:false}; try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&typeof s==='object') look={logo:Logo.find(s.logo).id,splash:SPLASHES.some(q=>q.id===s.splash)?s.splash:look.splash,skip:!!s.skip}; }catch{}
  const tight=matchMedia('(max-width:700px)');      // only room for the mark
  const keep=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(look)); }catch{} };
  const now=()=>SPLASHES.find(s=>s.id===look.splash);
  let on=false, slot=null, patch=null, t0=0, last=0, frame=0, out=0, after=null, choosing=false, engine=null, up=false, clock=0;

  // The logo and the numbers of the countdown, side by side on one picture for the shader.
  let drawing=0;
  async function film(){
    const my=++drawing, l=Logo.find(look.logo), c=document.createElement('canvas'), x=c.getContext('2d'); c.width=c.height=1024; x.fillStyle='#000'; x.fillRect(0,0,1024,1024);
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
      el('div',{id:'splash-foot'},el('button',{id:'go-learn',onclick:()=>leave(()=>Learn.open('start'))},'Show me how it works'),el('button',{id:'go-look',onclick:()=>choose(true)},'Change the logo and opening'),
        el('button',{id:'go-skip',role:'switch','aria-checked':String(!look.skip),onclick:()=>{ look.skip=!look.skip; keep(); menu(); $('go-skip').focus(); }},'Show this when Grains opens')));
  }
  // Going through the logos and the openings. What you see is what you have; there is nothing to confirm.
  const turn=(list,id,d)=>list[(list.findIndex(q=>q.id===id)+d+list.length)%list.length].id;
  function pickLogo(id){ look.logo=id; keep(); film(); badge(); picker(); }
  function pickSplash(id){ look.splash=id; keep(); play(); picker(); }
  function picker(){
    const f=document.activeElement?.id, row=(k,title,list,cur,go,face)=>{ const i=list.findIndex(q=>q.id===cur), it=list[i];
      return el('div',{class:'slide',id:'slide-'+k,role:'group','aria-label':title},el('span',{class:'of'},title),el('button',{class:'arrow',id:k+'-prev','aria-label':'Previous '+title.toLowerCase(),onclick:()=>go(turn(list,cur,-1))},UI.kit.svg(16,'M10.5 2.5L5 8l5.5 5.5')),
        el('div',{class:'name','aria-live':'polite'},el('b',{},it.name),el('span',{},it.note)),el('button',{class:'arrow',id:k+'-next','aria-label':'Next '+title.toLowerCase(),onclick:()=>go(turn(list,cur,1))},UI.kit.svg(16,'M5.5 2.5L11 8l-5.5 5.5')),
        el('div',{class:'all'},list.map((q,n)=>el('button',{id:`${k}-${q.id}`,'aria-pressed':String(q.id===cur),'aria-label':q.name,title:q.name,onclick:()=>go(q.id)},face(q,n)))),el('span',{class:'count'},`${i+1} of ${list.length}`)); };
    $('splash-in').replaceChildren(el('div',{id:'picker'},row('logo','Logo',LOGOS,look.logo,pickLogo,q=>Logo.node(q,'mark')),row('opening','Opening',SPLASHES,look.splash,pickSplash,(q,n)=>String(n+1)),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'look-done',onclick:()=>choose(false)},'Use these'),el('button',{class:'btn',id:'look-again',onclick:()=>play()},'Play the opening again'),el('span',{},'Left and right change the logo, up and down the opening'))));
    if(f&&$(f)) $(f).focus({preventScroll:true});
  }
  function choose(v){ choosing=v; $('splash').classList.toggle('choosing',v); v?picker():menu(); $(v?'logo-next':'go-look')?.focus({preventScroll:true}); }

  // ---- coming and going
  const others=()=>['top','panel','dock','chain','bar'].map($).filter(Boolean);
  async function show(){                     // also from the logo at the top, at any time
    if(on||!App.engine||Cut.busy) return; if(Cut.on) Cut.play(false); on=true; engine=App.engine; choosing=false; document.body.classList.add('splashing'); document.body.classList.remove('lit','idle'); $('splash').hidden=false; $('splash').classList.remove('open','choosing','going'); others().forEach(e=>e.inert=true);
    engine.canvas.removeAttribute('style'); resize(); play(); film(); menu(); [had,films]=await Promise.all([Cut.peek(),Files.recent()]); if(on&&!choosing&&!after){ const f=document.activeElement?.id; menu(); (f&&$(f)||$('go-on')||$('go-song')).focus({preventScroll:true}); }
  }
  function leave(then=()=>{}){ if(!on||after) return; $('splash').classList.add('going'); if(!up) return done(then); after=then; }
  function done(then){
    const live=!Cut.on; on=false; after=null; if(live) App.dissolve(); $('splash').hidden=true; $('splash').classList.remove('open','going'); document.body.classList.remove('splashing','lit'); others().forEach(e=>e.inert=false);
    if(slot?.tex){ engine.gl.deleteTexture(slot.tex); slot=null; } patch=null; then(); Cut.on?Cut.resize():App.resize(); App.touch(); App.woke(); }
  function badge(){ const l=Logo.find(look.logo), what=l.w/l.h>2.4&&!tight.matches?'full':'mark'; $('home').replaceChildren(Logo.node(l,what)); $('home').classList.toggle('wide',what==='full'); }
  addEventListener('keydown',e=>{ const k=e.key; if(!on||document.querySelector('dialog[open]')||(e.ctrlKey||e.metaKey)&&k.toLowerCase()==='o') return; e.stopImmediatePropagation();
    if(choosing){ const d={ArrowLeft:-1,ArrowRight:1}[k], u={ArrowUp:-1,ArrowDown:1}[k]; if(d){ e.preventDefault(); pickLogo(turn(LOGOS,look.logo,d)); } else if(u){ e.preventDefault(); pickSplash(turn(SPLASHES,look.splash,u)); } else if(k==='Escape') choose(false); return; }
    if(k==='F11') Desktop?.full(); if(!$('splash').classList.contains('open')&&k!=='Tab'&&!e.ctrlKey){ $('splash').classList.add('open'); }
    const L=[...$('splash-in').querySelectorAll('button')], i=L.indexOf(document.activeElement), d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[k]; if(d&&L.length){ e.preventDefault(); L[(i+d+L.length)%L.length].focus(); } },true);
  function init(){ badge(); tight.addEventListener('change',badge); $('home').onclick=show; $('splash').addEventListener('pointerdown',()=>$('splash').classList.add('open')); addEventListener('resize',resize); }
  return {init,show,leave,tick,resize,lost(){ slot=null; if(on){ film(); play(); } },get on(){return on;},get choosing(){return choosing;},get skip(){return look.skip;},get look(){return {...look};},pickLogo,pickSplash,choose};
})();
