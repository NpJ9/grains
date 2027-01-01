// Ties it together: the clock, loading and saving reels, keys, and picture size.
const App = (() => {
  const $=id=>document.getElementById(id), KEY='grains.v1';
  const store={ get(){ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } }, put(o){ try{ localStorage.setItem(KEY,JSON.stringify(o)); return true; }catch{ return false; } } };
  const DEF={pace:1,light:0,age:1,move:1,fps:24,detail:0,cycle:0,bpm:90,react:1,smooth:.45,sens:1,ears:1};      // ears: whether anything follows the sound at all
  const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

  const src={}, phases=[0,.3,.6,0], layerPhase=new Map(), fxClock=new WeakMap();
  const A={ patch:null, set:{...DEF}, mine:[], racks:[], favs:new Set(), current:'reel:0', src, phases, paused:calm };
  const env=A.env={t:20,frame:0,src,get move(){return A.set.move;},get age(){return A.set.age;},get deaf(){return !A.set.ears||!!A.patch?.deaf;},get react(){return Ear.on&&!env.deaf?A.set.react:0;},clock:f=>fxClock.has(f)?fxClock.get(f):env.t*(f.p.speed??1),phase:l=>layerPhase.get(l.id)??l.seed};
  // Live, a beat counter stands in for the timeline. Kicks and snares come from the music, or from the counter when nothing is playing.
  let beat=0, since=0; A.moverClock=i=>({loop:phases[i]||0,local:since,bs:60/A.set.bpm,trig:k=>Ear.on&&!env.deaf?Ear.trig(k):gridTrig(k,beat,60/A.set.bpm)}); A.again=()=>{ since=0; dirty=true; };
  for(let i=0;i<MOVER_MAX;i++) SOURCES['m'+(i+1)]={mover:i,name:()=>{ const m=(Cut.on?Cut.target():A.patch).movers[i]; if(m) return `${i+1} ${m.name||SHAPES[m.shape]}`; }};

  // ---- history and storage
  const past=[], ahead=[]; let at='', dirty=true;         // at: the step being looked at, also while its picture is still being prepared
  const pack=p=>({name:p.name,note:p.note,...isDeaf(p),layers:p.layers.map(({id,...l})=>l),fx:p.fx,movers:p.movers});
  const snap=()=>JSON.stringify([A.current,pack(A.patch)]);
  const persist=()=>store.put({set:A.set,mine:A.mine,racks:A.racks,favs:[...A.favs],current:A.current,patch:pack(A.patch)});
  // On the timeline these belong to the film, not the live reel.
  A.touch=()=>{ if(Cut.on) return Cut.stir(); dirty=true; };
  A.commit=()=>{ if(Cut.on){ persist(); return Cut.commit(); } dirty=true; const s=snap(); if(s!==at){ if(at){ past.push(at); ahead.length=0; } if(past.length>80) past.shift(); at=s; } UI.turns(); persist(); };
  A.canUndo=()=>past.length>0; A.canRedo=()=>ahead.length>0;
  const turn=(from,to,none)=>{ const s=from.pop(); if(!s) return UI.say(none); to.push(at); at=s; const [cur,p]=JSON.parse(s); use(p,cur,true); };
  A.undo=()=>turn(past,ahead,'Nothing to undo'); A.redo=()=>turn(ahead,past,'Nothing to redo');

  // ---- reels
  let fade=0, waiting=0, lastChange=performance.now();
  const find=k=>{ const [t,i]=k.split(':'); return t==='reel'?REELS[+i]:t==='mine'?A.mine.find(r=>r.key===i)?.patch:null; };
  async function use(raw,key,keepLooks){
    const p=cleanPatch(raw), my=++waiting, t0=performance.now();
    if(engine) while(!engine.all(engine.keysFor(p))){ if(performance.now()-t0>400) UI.title({name:p.name,note:'Developing'}); await new Promise(r=>setTimeout(r,30)); if(my!==waiting) return; }
    if(A.patch&&engine?.hold()) fade=1;
    engine?.forget(); layerPhase.clear(); since=0;
    A.patch=p; A.current=key; lastChange=performance.now(); UI.title(p);
    if(!keepLooks) UI.fresh();
    A.commit(); UI.draw();
  }
  A.show=p=>use(p,'pasted');                // something to look at that is not a reel, from the Learn tab
  A.load=k=>{ const r=find(k); if(r) return use(r,k); };
  A.step=d=>{ const l=UI.order(), i=l.indexOf(A.current); return A.load(l[i<0?(d>0?0:l.length-1):(i+d+l.length)%l.length]); };
  // Favourites, by what they are called inside. Something changed or shuffled has to be saved before it can be one.
  A.like=(k=A.current)=>{ const r=/^(reel|mine):/.test(k)&&find(k); if(!r) return UI.say('Save this preset first, then it can be a favourite'); const on=!A.favs.has(k), name=k.startsWith('mine:')?A.mine.find(m=>'mine:'+m.key===k).name:r.name; on?A.favs.add(k):A.favs.delete(k); persist(); UI.liked(k); UI.say(on?`${name} is a favourite`:`${name} is no longer a favourite`); };
  const pick=a=>a[Math.random()*a.length|0], rnd=(a,b)=>a+Math.random()*(b-a);
  A.shuffle=()=>{
    const base=structuredClone(pick(REELS)), names=PICTURES(), n=pick([2,2,2,3]), got=[];
    while(got.length<n){ const s=pick(names); if(!got.includes(s)) got.push(s); }
    base.layers=got.map((scene,i)=>({scene,seed:rnd(0,400),blend:i?pick([0,0,0,1,2,4,5]):0,
      p:{level:i?rnd(.25,.7):1,speed:rnd(.5,1.2),size:Math.exp(rnd(-.1,.7)),hue:i?rnd(-60,60):0,a:rnd(.3,.75),b:rnd(.2,.8),c:rnd(.2,.8),
        mir:Math.random()<.35?1+(Math.random()*8|0):0,seg:pick([3,4,5,6,8,10])},
      m:{c:{s:'m2',d:rnd(.1,.4)},size:{s:'m1',d:rnd(.03,.15)},...(Math.random()<.5?{mang:{s:'m1',d:rnd(-.3,.3)}}:{x:{s:'m2',d:rnd(-.15,.15)}})}}));
    const st=base.fx.find(f=>f.id==='stock'); st.p={...st.p,type:1+(Math.random()*8|0),amt:rnd(.5,.9)};
    for(const [id,ch] of [['echo',.25],['disp',.5],['warp',.2],['leak',.3]]){ const f=base.fx.find(f=>f.id===id); f.on=Math.random()<ch; if(f.on) f.p={}; }
    base.name=got.slice(0,2).map((s,i)=>i?SCENES[s].name.toLowerCase():SCENES[s].name).join(' over '); base.note='Shuffled. Save it if you like it.';
    return use(base,'shuffle');
  };
  A.save=name=>{ const p=pack(A.patch); p.name=(name||p.name).slice(0,60); p.note=name&&name!==A.patch.name?'Your preset':p.note;
    const key=Date.now().toString(36); A.mine.push({key,name:p.name,patch:structuredClone(p)}); A.patch.name=p.name; A.patch.note=p.note; A.current='mine:'+key; UI.title(p);
    A.commit(); jobs.push(['mine:'+key]); UI.draw(); UI.say(persist()?`Saved ${p.name}. It is under Presets, Yours.`:'Saved until you close this page. This browser is not keeping data.'); };
  A.forget=key=>{ const i=A.mine.findIndex(r=>r.key===key); if(i<0) return; const [r]=A.mine.splice(i,1), fav=A.favs.delete('mine:'+key); persist(); UI.draw(); UI.say(`Deleted ${r.name}`,['Undo',()=>{ A.mine.splice(i,0,r); if(fav) A.favs.add('mine:'+key); persist(); UI.draw(); UI.say(`${r.name} is back`); }]); };
  // Racks you have saved: just the effects and how they are set, without anything drawn on a timeline.
  A.saveRack=(r,name)=>{ const bare=({a,...f})=>f, c=cleanRack({...bare(r),id:'',name:name||r.name,on:true,fx:r.fx.map(bare)}), i=A.racks.findIndex(q=>q.name===c.name); if(i>=0) A.racks[i]=c; else A.racks.push(c);
    jobs.push(['rack:'+c.id]); UI.draw(); UI.say(persist()?`Saved ${c.name}. It is under Racks.`:'Saved until you close this page. This browser is not keeping data.'); };
  A.forgetRack=id=>{ const i=A.racks.findIndex(r=>r.id===id); if(i<0) return; const [r]=A.racks.splice(i,1); persist(); UI.draw(); UI.say(`Deleted ${r.name} from your racks`,['Undo',()=>{ A.racks.splice(i,0,r); persist(); UI.draw(); UI.say(`${r.name} is back`); }]); };
  A.findRack=k=>typeof k==='number'?RACKS[k]:A.racks.find(r=>r.id===k);
  A.copy=()=>{ const t=JSON.stringify(pack(A.patch),(k,v)=>typeof v==='number'?+v.toFixed(4):v); (navigator.clipboard?.writeText(t)??Promise.reject()).then(()=>UI.say('Settings copied'),()=>{ const c=$('load-code'); if(!c) return UI.say('Copying is not allowed here'); c.value=t; c.select(); UI.say('Copy the selected text'); }); };
  A.paste=t=>{ let o; try{ o=JSON.parse(t); }catch{} if(!Array.isArray(o?.layers)) return UI.say('That text is not a preset'); use(o,'pasted'); };

  // ---- live music
  A.heard=t=>{ if(t) UI.say(t); $('music').textContent=Ear.on?'Listening':'Music'; UI.draw(); };
  A.listen=async(kind,id)=>{ A.set.ears=1; const no=await Ear.start(kind,id); A.heard(no||(Ear.on?`Listening to ${Ear.label}`:'')); };
  A.deaf=()=>{ Ear.stop(); A.heard('Stopped listening'); };

  // ---- tempo
  let taps=[];
  A.tap=()=>{ const n=performance.now(); if(taps.length&&n-taps.at(-1)>2200) taps=[]; taps.push(n); taps=taps.slice(-8);
    beat=Math.round(beat); A.patch.movers.forEach((m,i)=>{ if(m.sync) phases[i]=Math.round(phases[i]*m.beats)/m.beats; });
    if(taps.length>1){ A.set.bpm=clamp(60000*(taps.length-1)/(taps.at(-1)-taps[0]),30,300); const b=$('bpm'); if(b) b.value=A.set.bpm.toFixed(1); persist(); UI.say(`${A.set.bpm.toFixed(1)} beats a minute`); } else UI.say('Keep tapping'); };

  // ---- picture size
  let engine=null; const detail=new Detail();
  const cv=$('screen');
  A.resize=()=>{
    if(!engine) return; if(Splash.on) return Splash.resize(); if(Cut.on) return Cut.resize();
    const w=cv.clientWidth, h=cv.clientHeight, d=Math.min(2,devicePixelRatio||1); if(!w||!h) return;
    const H=Math.round(Math.min(h*d,A.set.detail||Math.max(400,Math.min(810,h*d)*detail.scale))), W=Math.round(H*w/h);
    if(engine.size(W,H)||cv.width!==W){ cv.width=W; cv.height=H; } dirty=true;
  };
  // ---- small pictures, one at a time when idle
  const jobs=[]; let jobAt=0, taking=null, later=[];     // later: shaders to prepare in the background, a few at a time so the film never waits
  const prepare=()=>{ later=engine.allKeys().filter(k=>!engine.asked([k])); };
  const stillEnv=()=>({t:7.3,frame:11,src:{},move:0,age:.8,phase:l=>l.seed+8});
  const shelve=(k,url)=>{ const [kind,...r]=k.split(':'), id=r.join(':'); ({rack:UI.rackStills,fx:UI.fxStills,scene:UI.sceneStills}[kind]||UI.stills)[UI.stills&&/^(reel|mine)$/.test(kind)?k:id]=url; };
  // the empty places on the screen that are waiting for this picture
  const slotsFor=k=>{ const [kind,id]=k.split(':'), at={reel:['reel-','add-reel-'],fx:['add-fx-','learn-fx-'],rack:['add-rack-'],scene:['add-pic-','learn-pic-']}[kind]||[]; return [...at.map(p=>$(p+id)?.querySelector('i')).filter(Boolean),...[...document.querySelectorAll(`[data-still="${k}"]`)].filter(b=>!b.querySelector('img'))]; };
  function doJob(now){
    if(later.length&&engine.busy()<4) engine.want(later.shift());
    if(taking){ if(!taking.shot.ready()) return; const {k,shot}=taking; taking=null; return finish(k,shot.url()); }
    if(!jobs.length||now<jobAt||fade>0) return; jobAt=now+60;
    let first=-1; for(let i=0;i<jobs.length;i++){ const [e]=slotsFor(jobs[i][0]); if(!e) continue; if(first<0) first=i; const y=e.getBoundingClientRect().top; if(y>40&&y<innerHeight-40){ first=i; break; } } if(first>0) jobs.unshift(...jobs.splice(first,1));       // what can be seen comes first
    const [k]=jobs[0], scene=k.startsWith('scene:')&&k.slice(6), fx=k.startsWith('fx:')&&k.slice(3), rk=k.startsWith('rack:')&&k.slice(5), rack=rk&&A.findRack(isRackId(rk)?rk:+rk);
    const raw=rack?{...FX_SAMPLE(''),fx:[{...rack,id:'',on:true}]}:fx?FX_SAMPLE(fx):scene?{layers:[{scene,seed:40}],fx:['hal','grain'].map(id=>({id,on:true,p:{glow:.7,amt:.3}}))}:find(k);
    if(!raw) return void jobs.shift();
    const p=cleanPatch(raw), need=engine.keysFor(p); if(!engine.asked(need)||!engine.all(need)){ const q=need.find(q=>!engine.asked([q])); if(q&&engine.busy()<4) engine.want(q); jobAt=now+20; jobs.push(jobs.shift()); return; }
    jobs.shift(); const shot=engine.still(p,stillEnv(),240,135,fx==='echo'||rack&&rack.fx.some(f=>f.id==='echo')?14:0,true); if(shot) taking={k,shot};
  }
  function finish(k,url){
    if(!url) return void jobs.push([k]); shelve(k,url); Stills.put(k,url);
    for(const slot of slotsFor(k)){ const im=new Image(); im.alt=''; im.draggable=false; im.src=url; slot.matches('i')?slot.replaceWith(im):slot.prepend(im); }
    if(!jobs.length) Stills.save(k=>find(k)||!/^(mine|rack:r)/.test(k)||!!A.findRack(k.slice(5)));
  }

  // ---- clock
  let prev=0, due=0;
  A.dissolve=()=>{ if(engine?.hold()) fade=1; };        // whatever is on the screen melts into the next picture
  A.woke=()=>{ prev=performance.now(); detail.fresh(); wake(); };
  let opened=performance.now();
  function tick(now){
    requestAnimationFrame(tick);
    if(!engine||engine.gl.isContextLost()) return; if(Splash.on){ Splash.tick(now); if(now-opened>6000) doJob(now); return; } if(!A.patch) return;
    if(Cut.on){ Cut.tick(now); if(!Cut.playing&&!Cut.busy) doJob(now); return; }
    const gap=1000/A.set.fps; if(now<due-2) return;
    due=Math.max(due+gap,now-gap); if(due<now) due=now+gap*.5;
    const real=(now-prev)/1000, dt=Math.min(.12,Math.max(0,real)); prev=now;
    if(!A.paused){
      if(!A.set.detail&&detail.late(real*1000,gap)) A.resize();
      env.t+=dt*Math.min(1.5,.4+.6*A.set.pace); env.frame=(env.frame+1)%100000;
      beat+=dt*A.set.bpm/60; since+=dt; A.patch.movers.forEach((m,i)=>phases[i]=(phases[i]||0)+dt/(m.sync?m.beats*60/A.set.bpm:m.secs));
      moversInto(src,A.patch.movers,A.moverClock); for(const k in SOURCES) if(SOURCES[k].get) src[k]=env.deaf?0:SOURCES[k].get();
      Ear.tick(dt,A.set.smooth,A.set.sens); engine.listen(Ear.data);
      const push=1+env.react*(.9*(src.level||0)+.5*(src.hit||0));   // music hurries the film along
      for(const f of flatFx(A.patch.fx)){ const s=fxParams(f).find(s=>s.k==='speed'); if(s) fxClock.set(f,env.clock(f)+dt*live(f,s,src,env)); }
      for(const l of A.patch.layers){ const s=LAYER_PARAMS.find(s=>s.k==='speed'); layerPhase.set(l.id,(layerPhase.get(l.id)??l.seed)+dt*live(l,s,src,env)*A.set.pace*(l.deaf?1:push)); }
      if(A.set.cycle&&now-lastChange>A.set.cycle*60000){ lastChange=now; A.step(1); }
    }
    if(A.paused&&!dirty&&fade<=0){ doJob(now); return; }
    dirty=false;
    if(fade>0) fade=calm?0:Math.max(0,fade-dt/2.6);
    engine.frame(A.patch,env,2**(A.set.light+.15*env.react*(src.hit||0))*1.1,fade*fade*(3-2*fade));
    if(A.paused&&!engine.all(engine.keysFor(A.patch))) dirty=true;
    UI.tickNow(); doJob(now);
  }
  A.pause=(v=!A.paused)=>{ A.paused=v; $('play').textContent=v?'Play':'Pause'; $('play').title=(v?'Play':'Pause')+' (Space)'; dirty=true; };
  A.full=()=>{ const no=()=>UI.say('Full screen is not available here'); if(document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen?.()??Promise.reject()).catch(no); };

  // ---- hands
  let idleT; const wake=()=>{ document.body.classList.remove('idle'); clearTimeout(idleT); idleT=setTimeout(()=>{ if(!Cut.on&&!Splash.on&&!A.paused&&$('panel').hidden) document.body.classList.add('idle'); },4500); };
  function hands(){
    $('prev').onclick=()=>A.step(-1); $('next').onclick=()=>A.step(1); $('play').onclick=()=>A.pause(); $('shuffle').onclick=()=>A.shuffle(); $('full').onclick=()=>Cut.on?Timeline.full():A.full(); $('music').onclick=()=>UI.music();
    cv.ondblclick=()=>{ if(!Cut.on) A.full(); };
    ['pointermove','pointerdown','keydown','focusin'].forEach(e=>addEventListener(e,wake,{passive:true}));
    addEventListener('keydown',e=>{
      const t=e.target, typing=t.matches?.('input:not([type=range]),textarea');
      // After using the mouse, Tab goes between Live and the timeline, as in Ableton Live. For anyone finding their way with the keyboard alone it moves on to the next button, as everywhere.
      if(e.key==='Tab'){ if(!Timeline.byHand||typing||e.ctrlKey||e.altKey||document.querySelector('dialog[open]')) Timeline.byHand=false; else { e.preventDefault(); if(e.repeat||Cut.busy) return; return e.shiftKey?Cut.on&&Timeline.flip():Timeline.latch('tab',()=>Cut.on?Cut.close():Cut.open()); } }
      if((e.ctrlKey||e.metaKey)&&(!typing||t.id==='find')&&UI.key(e)) return e.preventDefault();
      if(Cut.on) return Timeline.key(e,typing);
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&/^[zy]$/i.test(e.key)&&!typing){ e.preventDefault(); return e.shiftKey||/y/i.test(e.key)?A.redo():A.undo(); }
      if(typing||e.ctrlKey||e.metaKey||e.altKey) return;
      if(e.key===' '&&t.tagName!=='BUTTON'&&(t.tagName!=='SELECT'||Timeline.byHand)){ e.preventDefault(); return A.pause(); }
      if(t.type==='range'&&e.key.startsWith('Arrow')||t.tagName==='SELECT') return;
      const k={arrowleft:()=>A.step(-1),arrowright:()=>A.step(1),s:A.shuffle,f:A.full,c:()=>UI.toggle(),h:()=>UI.toggle(),t:A.tap,m:()=>UI.music(),q:()=>UI.swap(),l:()=>A.like(t.dataset?.k),'?':()=>Learn.open('start')}[e.key.toLowerCase()];
      if(k&&!(e.repeat&&e.key.length===1)){ e.preventDefault(); k(); }
    });
    addEventListener('resize',()=>A.resize()); new ResizeObserver(()=>A.resize()).observe(cv);
    document.addEventListener('visibilitychange',()=>{ prev=performance.now(); detail.fresh(); });
    cv.addEventListener('webglcontextlost',e=>e.preventDefault());
    cv.addEventListener('webglcontextrestored',()=>{ taking=null; if(Cut.film) Cut.lost(); engine.init(); Splash.lost(); engine.listen(Ear.data); A.resize(); prepare(); });
    wake();
  }

  A.start=(hot={})=>{
    const s=hot.set?hot:store.get();
    for(const k in DEF) if(typeof s.set?.[k]==='number'&&isFinite(s.set[k])) A.set[k]=s.set[k];
    if(![12,18,24,30,60].includes(A.set.fps)) A.set.fps=24; A.set.bpm=clamp(A.set.bpm,30,300);
    A.mine=(Array.isArray(s.mine)?s.mine:[]).filter(r=>r&&r.key&&r.patch).map(r=>({key:String(r.key),name:String(r.name||'Untitled preset').slice(0,60),patch:r.patch}));
    A.racks=(Array.isArray(s.racks)?s.racks:[]).slice(0,200).map(cleanRack);
    A.favs=new Set((Array.isArray(s.favs)?s.favs:[]).filter(k=>typeof k==='string'&&find(k)));
    UI.init(); Timeline.init(); Splash.init(); Midi.init(); hands();
    try{ engine=A.engine=new Engine(cv); }catch{ $('reelNote').textContent='This browser has no WebGL 2, which the film needs. Try a current Chrome, Edge, Firefox or Safari.'; $('bar').querySelector('nav').hidden=true; return; }
    for(let i=0;i<70;i++) Ear.tick(1/24,.5,1); engine.listen(Ear.data);
    if(!Splash.skip&&!hot.set) Splash.show(); else document.body.classList.remove('splashing');
    A.resize();
    const cur=typeof s.current==='string'?s.current:'reel:0';
    const saved=Stills.load().then(got=>{ for(const [k,url] of got) shelve(k,url); if(got.size) UI.draw(); });
    use(s.patch||REELS[0],cur).then(()=>saved).then(()=>{
      prepare();
      const all=[['fx:plain'],...REELS.map((_,i)=>['reel:'+i]),...Object.keys(EFFECTS).map(k=>['fx:'+k]),...RACKS.map((_,i)=>['rack:'+i]),...A.racks.map(r=>['rack:'+r.id]),...PICTURES().map(k=>['scene:'+k]),...A.mine.map(r=>['mine:'+r.key])]; jobs.push(...all.filter(([k])=>!Stills.got.has(k)));
      return Files.begin();
    }).then(opened=>{ if(opened) Splash.leave();
    });
    if(calm){ A.pause(true); UI.say('Paused, because this device asks for less motion'); }
    if(hot.ui) UI.state=hot.ui;
    requestAnimationFrame(tick);
  };
  return A;
})();
{
  const hot=window.claude?.hot;
  hot?.snapshot?.(()=>({set:App.set,mine:App.mine,racks:App.racks,favs:[...App.favs],current:App.current,patch:App.patch,ui:UI.state}));
  if(hot?.ready) hot.ready(d=>App.start(d||{})); else App.start(hot?.data||{});
}
