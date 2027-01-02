// The cutting room: holds the film being edited, works out every frame of it, plays it, and keeps it safe.
// A frame depends only on its place in the film, so playing, scrubbing and exporting all show the same picture.
const Cut = (() => {
  const $=id=>document.getElementById(id), STEP=1/24, SPEED=LAYER_PARAMS.find(s=>s.k==='speed'), [PACE]=CLIP_PARAMS, [LEVEL,T_SPEED]=TRACK_PARAMS, [LIGHT,F_SPEED]=FILM_PARAMS, OFFS=[0,.3,.6,0];
  let film=null, sel={kind:'film'}, T=0, mark=0, playing=false, on=false, busy=false, dirty=true, shown=null, engine=null, cv=null; const detail=new Detail();
  const eardata=new Uint8Array(Ear.W*Ear.H);
  const bs=()=>60/film.bpm;                 // seconds in a beat

  // ---- finding things
  const byId=id=>{ for(const t of film.tracks){ if(t.id===id) return {kind:'track',track:t}; const clip=t.clips.find(c=>c.id===id); if(clip) return {kind:'clip',track:t,clip}; } const clip=film.sound.clips.find(c=>c.id===id); return clip?{kind:'sound',clip}:{kind:'film'}; };
  const cur=()=>{ if(sel.kind==='film') return sel; const r=byId(sel.id); if(r.kind==='film') sel={kind:'film'}; return r; };
  function select(kind,id){ sel=kind==='film'||kind==='sounds'?{kind:'film'}:{kind,id}; now_=null; }
  const clipWith=o=>{ for(const t of film.tracks) for(const c of t.clips) if(c===o||c.patch.layers.includes(o)||flatFx(c.patch.fx).includes(o)) return [c,t]; return [null,film.tracks.find(t=>t===o||flatFx(t.fx).includes(o))]; };
  const target=()=>{ const r=cur(); return r.kind==='clip'?r.clip.patch:r.kind==='track'?{layers:[],fx:r.track.fx,movers:film.movers}:{layers:[],fx:film.fx,movers:film.movers}; };

  // ---- the state of everything at a moment
  // deaf: whether following the sound is switched off here, for the whole film, the track or the clip. The grid then stands in for the drums.
  const deafAt=(clip,track)=>!!(film.deaf||track?.deaf||clip?.patch.deaf);
  const clockOf=(m,i,sec,local,deaf)=>({loop:m.sync?sec/bs()/m.beats:(OFFS[m.of??i]||0)+local/m.secs,local,bs:bs(),trig:k=>deaf?gridTrig(k,sec/bs(),bs()):Sound.trig(film,sec,k)});
  function srcAt(movers,sec,local,out,deaf){
    moversInto(out,movers,(i,m)=>clockOf(m,i,sec,local,deaf)); if(deaf){ for(const k in Ear.v) out[k]=0; return out; } return Sound.at(film,sec,out);
  }
  let soundSig='', reacting=0, rev=0, stale=true;      // rev: goes up with every change to the film. stale: some small pictures may be out of date
  // What a clip's own speed, its track's and the film's come to: k, the steady part, and those that change over time.
  const NONE={k:1,moving:[]}, handed=(o,s)=>HELD.size>0&&HELD.get(o)?.[s.k]!==undefined;
  function gears(clip,track){ let k=1; const moving=[]; for(const [o,s] of [[clip,PACE],[track,T_SPEED],[film,F_SPEED]]) if(o){ if(o.m[s.k]||o.a?.[s.k]||handed(o,s)) moving.push([o,s]); else k*=o.p[s.k]; } return {k,moving,linked:moving.some(([o,s])=>o!==clip&&o.m[s.k])}; }
  // How far a clock moves in a second, at local second u of what starts at second base.
  const tmp={}, tmp2={}, own_={move:1,age:1,react:0,when:0}, wide_={move:1,age:1,react:0,when:0};
  function rateAt(o,s,g,push,u,base,movers,deaf){
    own_.when=u/bs(); own_.react=deaf?0:reacting; let v=live(o,s,srcAt(movers,base+u,u,tmp,deaf),own_)*g.k*(push?1+own_.react*(.9*tmp.level+.5*tmp.hit):1); if(!g.moving.length) return v;
    own_.react=0; wide_.when=own_.when+base/bs(); for(const [q,s] of g.moving) v*=s===PACE?live(q,s,tmp,own_):live(q,s,g.linked?srcAt(film.movers,base+u,base+u,tmp2,!!(film.deaf||q.deaf)):null,wide_); return v; }
  // How far a clock has run by local second ls. Exact when the speed is steady; otherwise added up in small
  // steps from the start of the clip and remembered, so the answer is the same however you got there.
  const runs=new WeakMap();
  function run(o,s,x0,g,push,ls,base,movers,deaf){
    const link=o.m[s.k], drawn=o.a?.[s.k]; push=push&&reacting>0&&!deaf&&!o.deaf;
    const hand=HELD.size>0&&(!!HELD.get(o)?.[s.k]||g.moving.some(([q,s])=>handed(q,s))); if(!link&&!drawn&&!push&&!hand&&!g.moving.length) return x0+ls*o.p[s.k]*g.k;
    let r=runs.get(o); if(!r||r.rev!==rev||r.k!==g.k||r.base!==base||r.movers!==movers){     // something was changed since: is it something this clock depends on?
      const sig=JSON.stringify([o.p[s.k],link,drawn,movers,g.k,g.moving.map(([q,s])=>[s.k,q.p[s.k],q.m[s.k],q.a?.[s.k],q.deaf]),g.linked&&film.movers,base,film.bpm,reacting,film.smooth,deaf,o.deaf,film.deaf,push||link||g.moving.some(([q,s])=>q.m[s.k])?soundSig:0]); if(!r||r.sig!==sig&&!hand) runs.set(o,r={sig,n:0,x:0}); Object.assign(r,{rev,k:g.k,base,movers}); if(hand) r.sig=''; }      // turned by hand it runs on from where it is, and is added up afresh afterwards
    if(r.n*STEP>ls+1e-9) r.n=r.x=0;
    const N=Math.floor(ls/STEP+1e-6); while(r.n<N){ r.x+=rateAt(o,s,g,push,(r.n+.5)*STEP,base,movers,deaf)*STEP; r.n++; }
    const rest=ls-N*STEP; return x0+r.x+(rest>1e-6?rateAt(o,s,g,push,N*STEP+rest/2,base,movers,deaf)*rest:0);
  }
  function envFor(clip,track,beat){
    const lb=clip?beat-clip.start+clip.lead:beat, ls=lb*bs(), sec=beat*bs(), base=sec-ls, movers=clip?clip.patch.movers:film.movers, gear=clip?gears(clip,track):NONE, deaf=deafAt(clip,track);
    const env={t:20+ls,frame:Math.round(sec*film.fps),sec,deaf,src:srcAt(movers,sec,ls,{},deaf),move:1,age:1,react:deaf?0:reacting,when:lb,hk:(clip||track)?.id+':',
      clock:f=>{ const s=EFFECTS[f.id].params.find(s=>s.k==='speed'); return s?run(f,s,0,NONE,false,ls,base,movers,deaf):env.t; },
      phase:l=>run(l,SPEED,l.seed,gear,!SCENES[l.scene].own,ls,base,movers,deaf),
      media:clip?l=>slotFor(clip,l)?.tex?slotFor(clip,l):null:null};
    env.phases=i=>moverPhase(movers[i],clockOf(movers[i],i,sec,ls,deaf));
    return env;
  }

  // ---- your own films and photographs
  const files=new Map(), slots=new Map();   // file id -> {blob,url,poster}; clip+layer -> {el,tex,w,h}
  const slotKey=(c,l)=>c.id+'.'+c.patch.layers.indexOf(l)+'.'+l.file, slotFor=(c,l)=>slots.get(slotKey(c,l));
  function slot(c,l){
    const k=slotKey(c,l); let s=slots.get(k); if(s){ s.seen=performance.now(); return s; }
    const f=files.get(l.file), info=film.files.find(q=>q.id===l.file); if(!f||!info||info.kind==='sound') return null;
    s={kind:info.kind,seen:performance.now(),at:-1,tex:null}; slots.set(k,s);
    if(info.kind==='image') s.wait=createImageBitmap(f.blob).then(b=>{ const m=Math.min(1,3840/Math.max(b.width,b.height)); if(m<1) return createImageBitmap(b,{resizeWidth:Math.round(b.width*m),resizeHeight:Math.round(b.height*m),resizeQuality:'high'}); return b; }).then(b=>{ if(slots.get(k)!==s) return; engine.upload(s,b,b.width,b.height); b.close(); dirty=true; }).catch(()=>{});
    else { const e=s.el=document.createElement('video'); e.muted=true; e.playsInline=true; e.preload='auto'; e.loop=true; e.src=f.url;
      s.wait=new Promise(r=>{ e.onloadeddata=()=>r(true); e.onerror=()=>r(false); }); e.onseeked=()=>{ if(!playing) dirty=true; }; s.wait.then(()=>dirty=true); }
    return s;
  }
  function freeSlot(k){ const s=slots.get(k); if(!s) return; slots.delete(k); s.exact?.close(); if(s.el){ s.el.onseeked=null; s.el.pause(); s.el.removeAttribute('src'); s.el.load(); } if(s.tex) engine.gl.deleteTexture(s.tex); }
  const owns=c=>c.patch.layers.filter(l=>l.on&&SCENES[l.scene].own);
  const active=beat=>lit(film).flatMap(t=>t.clips.filter(c=>!c.off&&beat>=c.start&&beat<c.start+c.len));
  const trackOf=c=>film.tracks.find(t=>t.clips.includes(c));
  const want=(s,c,l,beat)=>{ const d=s.el.duration||1, t=envFor(c,trackOf(c),beat).phase(l); return clamp(((t%d)+d)%d,0,Math.max(0,d-.02)); };
  const take=s=>{ if(s.el&&s.el.readyState>=2&&!s.el.seeking&&(s.at!==s.el.currentTime||!s.tex)){ engine.upload(s,s.el,s.el.videoWidth,s.el.videoHeight); s.at=s.el.currentTime; } };
  function rollMedia(beat){                  // while watching: let videos play, and correct them when they drift
    const soon=playing?2/bs():0, here=active(beat);
    for(const t of lit(film)) for(const c of t.clips){ if(c.off||beat<c.start-soon||beat>=c.start+c.len) continue;
      for(const l of owns(c)){ const s=slot(c,l); if(!s?.el||s.el.readyState<1) continue;
        const inside=here.includes(c), w=want(s,c,l,Math.max(beat,c.start)), e=s.el;
        if(playing&&inside){ const u=(beat-c.start+c.lead)*bs(), v=rateAt(l,SPEED,gears(c,t),false,u,beat*bs()-u,c.patch.movers,deafAt(c,t));
          if(v<.06){ e.pause(); if(!e.seeking&&Math.abs(e.currentTime-w)>.03) e.currentTime=w; }
          else { const off=w-e.currentTime, far=Math.abs(off)>.3&&Math.abs(off)<(e.duration||1)-.3;   // small gaps are closed by running a little fast or slow
            e.playbackRate=clamp(v*(1+(Math.abs(off)<.3?clamp(off*1.5,-.3,.3):0)),.0625,8); if(e.paused) e.play().catch(()=>{}); if(far&&!e.seeking) e.currentTime=w+.04; } }
        else { if(!e.paused) e.pause(); if(!e.seeking&&Math.abs(e.currentTime-w)>.02) e.currentTime=w; }
        take(s); } }
    for(const [k,s] of slots) if(performance.now()-s.seen>12000) freeSlot(k); else if(s.el&&!playing&&!s.el.paused) s.el.pause();
  }
  // While exporting, videos are decoded here one picture at a time. A <video> can say it has moved before the new picture is there, more so on a busy computer.
  async function reader(s,blob){
    const M=window.Mediabunny; let input; try{ input=new M.Input({formats:M.ALL_FORMATS,source:new M.BlobSource(blob)}); const v=await input.getPrimaryVideoTrack(); if(!v||!await v.canDecode()) throw 0; const sink=new M.VideoSampleSink(v); let it=null, cur=null, next=null, c=null;
      const shut=async()=>{ cur?.close(); next?.close(); cur=next=null; const i=it; it=null; await i?.return(); };
      const step=async()=>{ cur?.close(); cur=next; next=(await it.next()).value||null; };
      s.exact={close:()=>{ shut().finally(()=>input.dispose?.()); }, async at(t){
        if(!cur||t<cur.timestamp-1e-6||t>cur.timestamp+2){ await shut(); it=sink.samples(Math.max(t,await v.getFirstTimestamp())); await step(); await step(); }     // a jump, a loop, or the start
        let moved=s.at!==cur?.timestamp||!s.tex; while(next&&next.timestamp<=t){ await step(); moved=true; }
        if(!cur||!moved) return; const w=cur.displayWidth, h=cur.displayHeight; s.at=cur.timestamp;
        if(cur.rotation){ c??=document.createElement('canvas'); c.width=w; c.height=h; cur.draw(c.getContext('2d'),0,0,w,h); engine.upload(s,c,w,h); } else { const p=cur.toVideoFrame(); engine.upload(s,p,w,h); p.close(); } }};
    }catch{ s.exact=null; input?.dispose?.(); }
  }
  async function exactMedia(beat){           // while exporting: wait for precisely the right frame of each video
    const jobs=[];
    for(const c of active(beat)) for(const l of owns(c)){ const s=slot(c,l); if(!s) continue;
      jobs.push((async()=>{ if(s.wait) await s.wait; if(!s.el||s.el.readyState<1) return; const e=s.el; e.pause(); const w=want(s,c,l,beat)+.001;
        if(s.exact===undefined) await reader(s,files.get(l.file).blob); if(s.exact) return s.exact.at(w);
        if(Math.abs(e.currentTime-w)>.0005||e.seeking) await new Promise(r=>{ const t=setTimeout(done,5000); function done(){ clearTimeout(t); e.removeEventListener('seeked',done); r(); } e.addEventListener('seeked',done); e.currentTime=w; });
        take(s); })()); }
    await Promise.all(jobs);
    for(const [k,s] of slots) if(performance.now()-s.seen>20000) freeSlot(k);
  }

  // ---- drawing one frame
  // A clip that starts before the one ahead of it has finished dissolves in over the overlap.
  function weight(c,before,beat){ let w=fadeAt(c,beat); for(const p of before){ const e=p.start+p.len; if(e>c.start&&e<c.start+c.len) w*=ease(clamp((beat-c.start)/(e-c.start),0,1)); } return w; }
  function paint(beat){
    if(!['p:mix','p:copy','p:blend','p:out'].every(k=>engine.ready(k))) return false;
    Sound.picture(film,beat*bs(),eardata); engine.listen(eardata);
    const rig=engine.begin(), shown_=lit(film), fe=envFor(null,null,beat); let acc=rig.f1, alt=rig.f2, under=false, flash=false;      // flash: hits brighten the film a little, unless nothing in it follows the sound
    for(let i=film.tracks.length-1;i>=0;i--){ const t=film.tracks[i]; if(!shown_.includes(t)) continue;
      const here=t.clips.filter(c=>!c.off&&beat>=c.start&&beat<c.start+c.len).sort((a,b)=>a.start-b.start); if(!here.length) continue;
      let pic=null, cover=0, a=rig.t1, b=rig.t2;
      here.forEach((c,n)=>{ const w=weight(c,here.slice(0,n),beat), e=envFor(c,t,beat), p=engine.chain(c.patch.fx,engine.compose(c.patch,rig,e),rig,e), all=w+cover*(1-w); if(!e.deaf) flash=true;
        if(here.length===1) pic=p; else { if(!n) engine.wipe(a); engine.draw('p:mix',b,[a,p],{uP:[0,all>0?w/all:0]}); [a,b]=[b,a]; pic=a; } cover=all; });
      const te=t.deaf?envFor(null,t,beat):{...fe,hk:t.id+':'}; pic=engine.chain(t.fx,pic,rig,te);
      engine.draw('p:mix',alt,[acc,pic],{uP:[under?t.blend:0,cover*live(t,LEVEL,te.src,{...te,react:0})]}); [acc,alt]=[alt,acc]; under=true;
    }
    const out=engine.chain(film.fx,acc,rig,{...fe,hk:'film:'});
    engine.end(out,fe.frame,2**(live(film,LIGHT,fe.src,{...fe,react:0})+(flash?.15*reacting*fe.src.hit:0))*1.1); return true;
  }
  let keys_=null, keysAt=-1; const keysOf=()=>keysAt===rev&&keys_?keys_:(keysAt=rev,keys_=keysNow()), keysNow=()=>{ const k=new Set(['p:mix']); film.tracks.forEach(t=>{ t.clips.forEach(c=>engine.keysFor(c.patch).forEach(q=>k.add(q))); engine.keysFor({layers:[],fx:t.fx}).forEach(q=>k.add(q)); }); engine.keysFor({layers:[],fx:film.fx}).forEach(q=>k.add(q)); return [...k]; };
  const echoing=beat=>[film.fx,...lit(film).map(t=>t.fx),...active(beat).map(c=>c.patch.fx)].reduce((s,l)=>flatFx(l).reduce((s,f)=>f.on&&EFFECTS[f.id]?.history?Math.max(s,EFFECTS[f.id].lead(f.p)):s,s),0);      // seconds of film that what remembers needs to get going, 0 without any
  const beatOf=f=>f/film.fps/bs(), frameOf=beat=>Math.floor(beat*bs()*film.fps+1e-4);

  // ---- picture size: the film's own shape, fitted into the window
  function resize(){
    if(!on||!engine||busy||Splash.on) return; const st=$('stage'), R=RATIOS[film.ratio], W=st.clientWidth, H=st.clientHeight; if(!W||!H) return;
    const h=Math.min(H,W/R), w=h*R, d=Math.min(2,devicePixelRatio||1);
    Object.assign(cv.style,{inset:'auto',left:(W-w)/2+'px',top:(H-h)/2+'px',width:w+'px',height:h+'px'});
    const long=Math.max(1,R), auto=clamp(h*d,260,810/Math.max(1,1/R)**.5)*detail.scale, y=Math.round(App.set.detail?Math.min(h*d,App.set.detail):auto), x=Math.round(y*R);
    if(engine.size(x,y)||cv.width!==x){ cv.width=x; cv.height=y; } dirty=true;
  }

  // ---- clock
  let prev=0, now_=null, until=null;            // until: where playing stops by itself, for playing just what is highlighted
  function sound(){ if(playing) Sound.play(film,T*bs()); }
  const now=()=>{ if(!playing) return T; const L=film.loop; return Math.min(Math.max(T,Sound.now()/bs()),L.on&&L.b-L.a>.1?L.b:filmEnd(film)); };       // the playhead between two frames
  // Playing starts from the cursor, or carries on from where it stopped if cont is set.
  function play(v=!playing,cont,upto=null){ if(busy||v===playing) return; if(v){ const from=cont?T:mark; if(from!==T){ T=from; now_=null; engine?.forget(); } if(T>=filmEnd(film)-1e-6) T=0; } if(!v){ Rec.stop(); HELD.clear(); } playing=v; until=v?upto:null; if(v){ sound(); detail.fresh(); } else { Sound.stop(); sense(); } Timeline.state(); }
  // place moves the cursor; the picture follows unless it is playing or told to stay
  function place(beat,stay){ mark=Math.max(0,beat); if(playing||stay) Timeline.playhead(T,true); else seek(mark); }
  function seek(beat){ if(Rec.on) Rec.wrap(now()); T=mark=Math.max(0,beat); now_=null; until=null; dirty=true; engine?.forget(); if(playing) sound(); Timeline.playhead(T); }
  function tick(now){
    if(busy) return;
    if(playing){
      T=Sound.now()/bs(); const L=film.loop, end=filmEnd(film);
      if(until!==null&&T>=until){ T=until; play(false); } else if(L.on&&L.b-L.a>.1&&T>=L.b){ Rec.wrap(L.b); T=L.a; engine.forget(); sound(); } else if(T>=end){ T=end; play(false); }
      if(Rec.on) Rec.tick(); if(frameOf(T)!==shown) Timeline.playhead(T);          // it moves with the film: any more often only costs time
    }
    const f=frameOf(T); if(playing?f===shown&&!dirty:!dirty){ if(!playing) thumbs(now); return; }
    const gap=now-prev; prev=now;
    if(playing&&!App.set.detail&&detail.late(gap,1000/film.fps)) resize();
    const ok=engine.all(keysOf()), b=beatOf(f); dirty=!ok; shown=f; now_=null;
    rollMedia(b);
    if(!playing){ engine.forget(); if(echoing(b)) for(let k=8;k>0;k--) if(f-k>=0) paint(beatOf(f-k)); }
    if(!paint(b)) dirty=true;
    UI.tickNow();
  }
  // What the panel needs to show moving values for whatever is selected
  function ctx(){ const r=cur(); now_??=envFor(r.kind==='clip'?r.clip:null,r.track,T); return {patch:target(),src:now_.src,env:now_,phase:now_.phases}; }

  // ---- small pictures for clips: first one of each, for its main colour too, then three more moments of it, side by side like a strip of film.
  // Clips that look the same share theirs.
  const pics=new Map(), shots=new Map(), FRAMES=4; let thumbAt=0, taking=null;       // clip id, or how it looks -> {sig,url,tint,strip,more}
  const forgetPics=()=>{ pics.clear(); shots.clear(); };
  const loaded=async url=>{ const i=new Image(); i.src=url; await i.decode(); return i; };
  const show=q=>{ for(const [id,p] of pics) if(p===q) Timeline.pic(id,q); };
  async function tint(q){                    // the colour there is most of, counting strong colours more than grey
    if(!q.url) return; const c=document.createElement('canvas'), x=c.getContext('2d',{willReadFrequently:true}); c.width=24; c.height=14; try{ x.drawImage(await loaded(q.url),0,0,24,14); }catch{ return; }
    const d=x.getImageData(0,0,24,14).data, s=[0,0,0]; for(let i=0;i<d.length;i+=4){ const m=Math.max(d[i],d[i+1],d[i+2]), w=(m-Math.min(d[i],d[i+1],d[i+2])+4)*(m+8); for(let k=0;k<3;k++) s[k]+=d[i+k]*w; }
    const top=Math.max(...s,1); q.tint=`rgb(${s.map(v=>Math.round(v/top*255)).join(' ')})`; show(q); }
  async function join(q){ try{ const c=document.createElement('canvas'), x=c.getContext('2d'), all=await Promise.all([q.url,...q.more].map(loaded)); c.width=160*all.length; c.height=90; all.forEach((im,i)=>x.drawImage(im,i*160,0,160,90)); q.strip=c.toDataURL('image/jpeg',.82); show(q); }catch{} }
  const moment=(patch,n)=>engine.still(patch,{t:7.3+n*2.6,frame:11+n*60,src:{},move:0,age:.8,react:0,phase:l=>l.seed+8+n*2.6*(l.p.speed??1)},160,90,0,true);
  function thumbs(now){
    if(taking){ if(!taking.shot.ready()) return; const {q,shot}=taking; taking=null; const url=shot.url(); if(!q.url){ q.url=url; tint(q); show(q); } else { q.more.push(url); if(q.more.length===FRAMES-1) join(q); } return; }
    if(!stale||now<thumbAt) return; thumbAt=now+30; let wait=false; const all=film.tracks.flatMap(t=>t.clips);
    for(const c of all){ const l=c.patch.layers[0], sig=JSON.stringify([c.patch.layers,c.patch.fx.filter(f=>f.on)]); if(pics.get(c.id)?.sig===sig) continue;
      const old=shots.get(sig); if(old){ pics.set(c.id,old); Timeline.pic(c.id,old); continue; }
      const q={sig,url:'',tint:'',strip:'',more:[]}, own=SCENES[l.scene].own; if(own){ q.url=files.get(l.file)?.poster||''; q.more=null; tint(q); }
      else { if(!engine.all(engine.keysFor(c.patch))){ wait=true; continue; } const shot=moment(c.patch,0); if(!shot) return; taking={q,shot}; }
      shots.set(sig,q); pics.set(c.id,q); Timeline.pic(c.id,q); return; }
    for(const c of all){ const q=pics.get(c.id); if(!q?.more||q.more.length>=FRAMES-1) continue; if(!engine.all(engine.keysFor(c.patch))) continue; const shot=moment(c.patch,q.more.length+1); if(shot) taking={q,shot}; return; }
    for(const [k,q] of shots) if(![...pics.values()].includes(q)) shots.delete(k);
    stale=wait;
  }

  // ---- changes, undo and keeping
  // The film is written down in pages, one for each clip, and a clip is only written again when it has changed. Steps of undo share the pages they have in common.
  const past=[], ahead=[], written=new WeakMap(); let last=null, lastText=['',''], saveT;
  const near5=(k,v)=>typeof v==='number'?Math.round(v*1e5)/1e5:v, page=c=>{ const raw=JSON.stringify(c), had=written.get(c); if(had?.raw===raw) return had.text; const text=JSON.stringify(c,near5); written.set(c,{raw,text}); return text; };
  const pack=()=>({head:JSON.stringify({...film,tracks:film.tracks.map(t=>({...t,clips:[]}))},near5),rows:film.tracks.map(t=>t.clips.map(page))}), textOf=p=>bindPages(p.head,p.rows);
  const alike=(a,b)=>a===b||!!a&&!!b&&a.head===b.head&&a.rows.length===b.rows.length&&a.rows.every((r,i)=>r.length===b.rows[i].length&&r.every((s,j)=>s===b.rows[i][j]));
  const stamp=()=>{ if(!last) return ''; if(lastText[0]!==last) lastText=[last,textOf(last)]; return lastText[1]; };
  function sense(){ reacting=film.sound.on&&Sound.heard(film)?film.react:0; soundSig=JSON.stringify([film.sound,film.sound.clips.map(c=>Sound.has(c.file))]); now_=null; dirty=stale=true; rev++; }
  const keep=()=>{ clearTimeout(saveT); saveT=setTimeout(()=>{ Vault.put('film','now',stamp()); Vault.put('film','about',{when:Date.now(),poster:poster()}); if(Date.now()-shelvedAt>6e5) shelve(); },400); };
  // Earlier versions: the film as it was every ten minutes while it changes, and whenever another takes its place.
  let shelvedAt=Date.now(), shelved=''; const poster=()=>film.tracks.toReversed().flatMap(t=>t.clips).map(c=>pics.get(c.id)?.url).find(Boolean)||'';
  const versions=async()=>{ const v=await Vault.get('film','versions'); return Array.isArray(v)?v:[]; };
  async function shelve(){ shelvedAt=Date.now(); const was=stamp(); if(!film||was===shelved||!filmEnd(film)) return; shelved=was; const v={when:Date.now(),name:film.name,film:was}; await Vault.put('film','versions',[v,...(await versions()).filter(q=>q.film!==v.film)].slice(0,6)); }
  // What was being worked on last time, before the timeline has been opened: {name, when, poster}, or nothing.
  async function peek(){ try{ const f=film||JSON.parse(await Vault.get('film','now')), a=await Vault.get('film','about'); return f&&filmEnd(film||cleanFilm(f))>0?{name:Files.called()||f.name,when:a?.when,poster:film&&poster()||a?.poster}:null; }catch{ return null; } }
  function commit(){ if(Rec.on){ sense(); return Timeline.draw(); } const s=pack(), was=soundSig; sense(); if(!alike(s,last)){ if(last) past.push(last); if(past.length>120) past.shift(); ahead.length=0; last=s; keep(); if(playing&&was!==soundSig) sound(); } Timeline.draw(); }
  const touch=()=>{ sense(); Timeline.curves(); };
  let stirred=0; const stir=()=>{ if(!playing) return touch(); sense(); const t=performance.now(); if(t-stirred>150){ stirred=t; Timeline.curves(); } };       // the same while playing, when drawing the lanes at every turn of a dial would hold up the film
  function view(f){ if(Rec.on){ f(); return Timeline.draw(); } if(!alike(pack(),last)) commit(); f(); last=pack(); keep(); Timeline.draw(); }        // changes how the film is laid out on the screen: kept with it, but nothing to undo
  function back(s,to){ if(!s) return false; to.push(last); const f=film; film=cleanFilm(JSON.parse(textOf(s))); for(const k of ['folded','heights']) if(f[k]) film[k]=f[k]; else delete film[k]; last=pack(); if(f.bpm!==film.bpm){ T*=film.bpm/f.bpm; mark*=film.bpm/f.bpm; } HELD.clear(); sense(); keep(); if(playing) sound(); resize(); Timeline.draw(); UI.draw(); return true; }
  const undo=()=>{ Rec.stop(); return back(past.pop(),ahead)||UI.say('Nothing to undo'); }, redo=()=>{ Rec.stop(); return back(ahead.pop(),past)||UI.say('Nothing to redo'); };

  // ---- curves drawn on the timeline
  function dropCurve(o,k){ delete o.a[k]; if(!Object.keys(o.a).length) delete o.a; commit(); }
  function point(o,s,x,v){ const q=o.a[s.k], near=q.find(p=>Math.abs(p[0]-x)<.06); if(near) near[1]=v; else { q.push([x,v]); q.sort((a,b)=>a[0]-b[0]); } }
  function value(o,s){ const [c]=clipWith(o), x=c?clamp(T-c.start+c.lead,c.lead,c.lead+c.len):T, h=heldAt(o,s.k,x), P=o.a?.[s.k]; return s===SWITCH&&!o.on?0:h??(P?curve(P,x,s):s===SWITCH?1:o.p[s.k]); }      // where a control stands now
  // A control was turned to v, on the screen or on a MIDI device. Playing: it is recorded, or overrides its curve until you stop. Standing still: the curve is changed at the playhead.
  function turn(o,s,v){
    const [c,t]=clipWith(o), b=now(), x=c?b-c.start+c.lead:b, here=!c||b>=c.start&&b<c.start+c.len, drawn=o.a?.[s.k]&&(s!==SWITCH||o.on); if(stepped(s)) v=Math.round(v);
    if(playing&&here&&Rec.on) return Rec.write(o,s,v,x,c,t);
    if(playing&&!here&&drawn) return;          // its clip is not playing, so there is nothing to turn
    if(playing&&drawn){ if(!HELD.size) UI.say('Its automation comes back when you stop. Press Record to write over it.'); return Rec.hold(o,s.k,v,x); }
    if(s===SWITCH) Devices.stay(o); if(drawn) point(o,s,c?clamp(x,c.lead,c.lead+c.len):x,v); else if(s===SWITCH) o.on=!!v; else o.p[s.k]=v; }
  // ---- adding and changing clips
  const newTrack=(top=true)=>{ const n=Math.max(0,...film.tracks.map(t=>+/^Track (\d+)$/.exec(t.name)?.[1]||0))+1; const t={id:uid(),name:'Track '+n,on:true,blend:1,...cleanParams({},TRACK_PARAMS),fx:cleanFx([]),clips:[]}; top?film.tracks.unshift(t):film.tracks.push(t); return t; };
  const free=(clips,start,len)=>{ const hit=clips.some(c=>start<c.start+c.len-.01&&start+len>c.start+.01); return hit?Math.max(...clips.map(c=>c.start+c.len)):start; };
  const plain=id=>({name:SCENES[id].name,layers:[{scene:id,seed:Math.random()*300}],fx:Object.entries(BASE).map(([id,p])=>({id,on:id!=='stock',p}))});
  function add(item,where={}){               // item: {patch} or {scene} or {file}; where: {track,start}, or nothing for the playhead
    const info=item.file&&film.files.find(f=>f.id===item.file), dropped=where.start!==undefined;
    if(info&&(info.kind==='sound'||where.sound)){ const an=Sound.get(info.id); if(!an) return null;
      const c={id:uid(),file:info.id,name:info.name.replace(/\.[^.]+$/,'').slice(0,60),start:0,len:an.buf.duration/bs(),lead:0,gain:1,in:0,out:0}; const first=!film.sound.clips.length; c.start=dropped?where.start:free(film.sound.clips,first?0:mark,c.len); if(info.beat?.ok){ if(first) film.bpm=nearest(info.beat.bpm); lay(c,dropped); } film.sound.clips.push(c); select('sound',c.id); commit(); UI.draw(); return c; }
    const r=cur(), track=where.track||r.track||film.tracks.at(-1);
    const patch=cleanPatch(info?{name:info.name.replace(/\.[^.]+$/,''),layers:[{scene:'own',file:info.id}]}:item.scene?plain(item.scene):item.patch);
    const len=info?.kind==='video'&&info.dur?info.dur/bs():film.bar*(info?4:8);
    const c={id:uid(),name:patch.name,start:0,len,lead:0,in:0,out:0,...cleanParams({},CLIP_PARAMS),patch}; c.start=dropped?where.start:free(track.clips,mark,len);
    track.clips.push(c); select('clip',c.id); commit(); if(!playing) seek(dropped?Math.max(c.start,Math.min(T,c.start+c.len-.01)):c.start); UI.draw(); return c;
  }
  function remove(){ const r=cur(); if(r.kind==='film') return; if(r.kind==='clip') r.track.clips.splice(r.track.clips.indexOf(r.clip),1); else if(r.kind==='sound') film.sound.clips.splice(film.sound.clips.indexOf(r.clip),1); else { if(film.tracks.length<2) return UI.say('A film needs one track'); film.tracks.splice(film.tracks.indexOf(r.track),1); }
    const what=r.kind==='track'?r.track.name:r.clip.name; select(r.kind==='clip'?'track':'film',r.track?.id); if(r.kind==='track') Area.clear(); commit(); UI.draw(); UI.say(`Removed ${what}`); }
  // With several clips highlighted, what is added goes to all of them, unless it was dropped somewhere else.
  const group=where=>{ const l=Area.area?Area.clips():[]; return l.length>1&&(!where||where.clip&&l.includes(where.clip))?l:null; };
  function addFx(id,where){                  // switch an effect on for a clip, a track or the whole film
    const G=group(where); if(G){ G.forEach(c=>c.patch.fx.find(f=>f.id===id).on=true); select('clip',G[0].id); commit(); UI.showFx(id); return UI.say(`${EFFECTS[id].name} added to ${G.length} clips`); }
    const r=where||cur(), list=r.kind==='clip'?r.clip.patch.fx:r.kind==='track'?r.track.fx:film.fx, f=list.find(f=>f.id===id); f.on=true;
    if(where) select(r.kind,r.clip?.id||r.track?.id); commit(); UI.showFx(id); UI.say(`${EFFECTS[id].name} added to ${r.kind==='clip'?r.clip.name:r.kind==='track'?r.track.name:'the whole film'}`); }
  function addRack(r,where){                 // a copy of a rack goes on the end of a clip's, a track's or the film's effects
    const G=group(where); if(G){ G.slice(1).forEach(c=>{ const q=cleanRack({...r,id:'',on:true}); c.patch.fx.push(q); bringMovers(c.patch.movers,[q,...q.fx]); }); select('clip',G[0].id); UI.addRack(target().fx,r); return UI.say(`${r.name} added to ${G.length} clips`); }
    const q=where||cur(); if(where){ Area.clear(); select(q.kind,q.clip?.id||q.track?.id); } UI.addRack(target().fx,r); UI.say(`${r.name} added to ${q.kind==='clip'?q.clip.name:q.kind==='track'?q.track.name:'the whole film'}`); }
  const copyOf=c=>({...structuredClone(c),id:uid()});
  // Cut a clip in two at beat x. The first part stays as it is, the rest is a new clip, added to list if there is one.
  function halve(c,x,list,sound){ const at=x-c.start, d=copyOf(c); d.start=x; d.len=c.len-at; d.in=0; d.out=Math.min(c.out,d.len); d.lead=c.lead+(sound?at*bs():at); c.len=at; c.out=0; c.in=Math.min(c.in,at); list?.push(d); return d; }
  function copyTrack(){ const t=cur().track; if(!t) return; if(film.tracks.length>=16) return UI.say('Sixteen tracks is the limit'); const d=structuredClone(t); d.id=uid(); delete d.solo; d.name=(t.name+' copy').slice(0,60); d.clips.forEach(c=>c.id=uid()); film.tracks.splice(film.tracks.indexOf(t)+1,0,d); select('track',d.id); commit(); UI.draw(); }
  function tempo(v){ v=clamp(v,30,300); if(!isFinite(v)||v===film.bpm) return; if(Rec.on) Rec.wrap(now()); const k=v/film.bpm; film.sound.clips.forEach(c=>{ c.len*=k; c.in*=k; c.out*=k; }); film.bpm=v; T*=k; mark*=k; commit(); if(playing) sound(); }

  // ---- a song and the grid. Its first beat goes on a bar line, and the first song on the timeline sets the tempo.
  const songOf=c=>film.files.find(f=>f.id===c.file)?.beat;
  const nearest=v=>[v,v*2,v/2].find(x=>Math.abs(x/film.bpm-1)<.01)||clamp(v,30,300);      // a tempo already set to twice or half as much is meant
  async function gauge(info){ if(info.beat) return info.beat; const r=await Tempo.find(Sound.get(info.id).buf,film.bar), t=v=>+v.toFixed(4); return info.beat={bpm:t(r.bpm)||120,first:t(r.first),open:t(r.open||0),ok:r.sure<Tempo.ENOUGH?0:r.same<Tempo.STEADY?1:2}; }
  function lay(c,near){                      // a new song: any silence before the first beat is trimmed off, but never a note
    const t=songOf(c), B=film.bar, b=bs(), one=t.first; let bar=(near?Math.round(c.start/B):Math.ceil(c.start/B-1e-6))*B; c.len=Sound.get(c.file).buf.duration/b; c.lead=0;
    if(one<.06||t.open>one-.06){ c.lead=Math.max(0,one-.004); c.len-=c.lead/b; } const lag=(one-c.lead)/b; while(bar-lag<-.02) bar+=B; c.start=Math.max(0,bar-lag); }
  function align(c){                         // moves a song, and other pieces of it, as little as it takes for its bars to meet the grid
    const t=songOf(c); if(!t) return; const B=film.bar; let d=-(((c.start+(t.first-c.lead)/bs())%B+B)%B); if(d<-B/2) d+=B; const all=film.sound.clips.filter(q=>q.file===c.file); if(all.some(q=>q.start+d<-.02)) d+=B; all.forEach(q=>q.start=Math.max(0,q.start+d)); }
  async function follow(c){                  // give the film the tempo of this song
    const info=film.files.find(f=>f.id===c.file); if(!info||!Sound.has(info.id)) return; if(!info.beat) UI.say('Finding the beat'); const t=await gauge(info); if(!film.sound.clips.includes(c)) return;
    if(!t.ok){ commit(); UI.draw(); return UI.say('No clear beat in this one. Type the tempo by hand, click the first beat of a bar and press Bar starts at cursor.'); } tempo(clamp(t.bpm,30,300)); align(c); commit(); UI.draw(); UI.say(`The film is at ${bpmText(t.bpm)} beats a minute`); }
  function octave(c,k){ const t=songOf(c), v=film.bpm*k; if(!t||v<30||v>300) return; const mine=Math.abs(t.bpm/film.bpm-1)<.01; tempo(v); if(mine) t.bpm=v; align(c); commit(); UI.draw(); }     // count it twice as fast, or half
  function shiftBar(c,k){ const t=songOf(c); if(!t) return; const bar=film.bar*60/t.bpm; t.first=+((t.first+k*60/t.bpm+bar)%bar).toFixed(4); align(c); commit(); UI.draw(); }                          // the bar starts a beat later or earlier
  async function barHere(c){                 // the cursor is on the first beat of a bar
    const info=film.files.find(f=>f.id===c.file), x=mark; if(x<c.start-1e-6||x>c.start+c.len) return UI.say('Click the first beat of a bar in the song first. Hold Alt to place the cursor exactly.'); const at=c.lead+(x-c.start)*bs(); const t=await gauge(info), was=c.start;
    if(!t.ok) Object.assign(t,{bpm:film.bpm,ok:1}); const bar=film.bar*60/t.bpm; t.first=+(at%bar).toFixed(4); align(c); commit(); place(Math.max(0,x+c.start-was)); UI.draw(); UI.say('That is now the start of a bar'); }
  const bpmText=v=>String(+v.toFixed(2));

  // ---- files
  const kindOf=f=>/^video\//.test(f.type)||/\.(mp4|m4v|mov|webm|mkv)$/i.test(f.name)?'video':/^audio\//.test(f.type)||/\.(wav|mp3|m4a|aac|flac|ogg|opus|aiff?)$/i.test(f.name)?'sound':/^image\//.test(f.type)?'image':null;
  async function look(id,info,blob){         // opens a file and keeps a small picture of it
    const url=URL.createObjectURL(blob), f={blob,url,poster:''}, c=document.createElement('canvas'), x=c.getContext('2d');
    const shot=(e,w,h)=>{ c.height=90; c.width=Math.max(20,Math.min(320,Math.round(90*w/h))); x.drawImage(e,0,0,c.width,90); f.poster=c.toDataURL('image/jpeg',.8); info.w=w; info.h=h; };
    try{
      if(info.kind==='image'){ const b=await createImageBitmap(blob); shot(b,b.width,b.height); b.close(); }
      if(info.kind==='video'){ const e=document.createElement('video'); e.muted=true; e.preload='auto'; e.src=url;
        await new Promise((y,n)=>{ e.onloadeddata=y; e.onerror=n; setTimeout(n,15000); }); if(!e.videoWidth) throw 0;
        if(!isFinite(e.duration)){ e.currentTime=1e9; await new Promise(r=>{ e.ondurationchange=r; setTimeout(r,3000); }); } info.dur=isFinite(e.duration)?e.duration:0;
        e.currentTime=Math.min(info.dur*.1,3); await new Promise(r=>{ e.onseeked=r; setTimeout(r,3000); }); shot(e,e.videoWidth,e.videoHeight); e.removeAttribute('src'); e.load(); }
    }catch{ URL.revokeObjectURL(url); return false; }
    files.set(id,f); return true;
  }
  const hear=async(info,blob)=>{ try{ const an=await Sound.load(info.id,blob,p=>UI.say(`Listening to ${info.name}, ${Math.round(p*100)}%`)); if(info.kind==='sound') info.dur=an.buf.duration; return true; }catch{ return false; } };
  let loading=0;                             // how many times over files are being brought in; a film saved now would lack them
  const load=f=>async(...a)=>{ loading++; try{ return await f(...a); }finally{ loading--; } };
  const addFiles=load(async(list,where)=>{
    let start=where?.start;
    for(const file of list){ const kind=kindOf(file); if(!kind){ UI.say(`${file.name} is not a film, picture or sound that can be opened here`); continue; }
      UI.say(`Opening ${file.name}`);
      const old=film.files.find(f=>f.name===file.name&&f.kind===kind&&(f.gone||files.get(f.id)?.blob.size===file.size)), info=old||{id:uid(),name:file.name.slice(0,120),kind,dur:0,w:0,h:0};
      if(kind==='sound'||where?.sound){ if(!Sound.has(info.id)&&!await hear(info,file)){ UI.say(`The sound in ${file.name} could not be opened`); continue; } if(kind==='sound') files.set(info.id,{blob:file,poster:Timeline.wavePic(info.id)}); if(!info.beat){ UI.say(`Finding the beat in ${file.name}`); await gauge(info); } }
      if(kind!=='sound'&&!files.has(info.id)&&!await look(info.id,info,file)){ UI.say(`${file.name} could not be opened. Try an MP4 made with H.264.`); continue; }
      const back_=info.gone; delete info.gone; if(!old) film.files.push(info);
      const kept=await Vault.put('files',info.id,file);
      if(back_){ [...slots.keys()].forEach(freeSlot); forgetPics(); commit(); UI.draw(); UI.say(`Found ${file.name} again`); continue; }
      const c=add({file:info.id},where?{...where,start}:{}); if(c&&start!==undefined) start=c.start+c.len;
      const t=(kind==='sound'||where?.sound)&&info.beat, tell=!t?'':!t.ok?'. It has no clear beat, so the tempo is as it was.':Math.abs(nearest(t.bpm)/film.bpm-1)>.001?`. It runs at ${bpmText(t.bpm)} beats a minute, the film at ${bpmText(film.bpm)}.`:` at ${bpmText(film.bpm)} beats a minute${t.ok<2?', though its tempo moves about':''}`; UI.say(kept?`Added ${file.name}${tell}`:`Added ${file.name}, but only until you close this page. There is no room to keep a copy.`); }
    UI.draw();
  });
  const fetchFiles=load(async()=>{           // after opening a film: bring its files back
    const used=new Set(film.sound.clips.map(c=>c.file)); let gone=0;
    for(const info of film.files){ if(files.has(info.id)&&(!used.has(info.id)||Sound.has(info.id))) continue;
      const blob=files.get(info.id)?.blob||await Vault.get('files',info.id);
      const ok=blob&&(info.kind==='sound'?(files.set(info.id,{blob,poster:''}),true):files.has(info.id)||await look(info.id,info,blob))&&(!used.has(info.id)&&info.kind!=='sound'||await hear(info,blob));
      if(!ok){ info.gone=true; gone++; } }
    for(const info of film.files) if(info.kind==='sound'&&Sound.has(info.id)&&files.has(info.id)) files.get(info.id).poster=Timeline.wavePic(info.id);
    forgetPics(); sense(); Timeline.draw(); UI.draw(); if(gone) UI.say(`${gone===1?'One file is':gone+' files are'} missing. Drop ${gone===1?'it':'them'} in again to bring ${gone===1?'it':'them'} back.`);
  });

  // ---- a film as one file: a line of text, then the length of the description, the description, and the files
  const MAGIC='GRAINSFILM1\n';
  function bundle(){ Rec.stop(); const inside=film.files.filter(f=>files.has(f.id)).map(f=>({id:f.id,size:files.get(f.id).blob.size,type:files.get(f.id).blob.type})); const head=new TextEncoder().encode(JSON.stringify({film:JSON.parse(textOf(pack())),inside}));
    return new Blob([MAGIC,new Uint32Array([head.length]),head,...inside.map(f=>files.get(f.id).blob)],{type:'application/octet-stream'}); }
  async function unbundle(blob){
    let film_, inside, at; try{
      if(await blob.slice(0,1).text()==='{'){ film_=JSON.parse(await blob.text()); if(!Array.isArray(film_.tracks)) throw 0; return await swap(film_); }   // settings only, saved by the online copy
      if(await blob.slice(0,MAGIC.length).text()!==MAGIC) throw 0; at=MAGIC.length; const n=new Uint32Array(await blob.slice(at,at+4).arrayBuffer())[0]; at+=4; ({film:film_,inside}=JSON.parse(await blob.slice(at,at+n).text())); at+=n; }catch{ return UI.say('That is not a film made here'),''; }
    for(const f of Array.isArray(inside)?inside:[]){ if(!isId(f.id)) continue; const b=blob.slice(at,at+f.size,f.type); at+=f.size; if(!files.has(f.id)) await Vault.put('files',f.id,b); }
    const s=await swap(film_); UI.say(`Opened ${film.name}`); return s;
  }
  // Replaces the film. Resolves to the film as it was opened, once its files are in.
  async function swap(x){ await shelve(); play(false); [...slots.keys()].forEach(freeSlot); film=cleanFilm(x); sel={kind:'film'}; T=mark=0; Area.clear(); sense(); commit(); resize(); UI.draw(); const s=stamp(); await fetchFiles(); return s; }
  const blank=()=>({bpm:App.set.bpm,tracks:[{name:'Track 2',blend:1},{name:'Track 1',blend:0}]});

  // ---- coming and going
  async function open(){
    if(on||!App.engine) return; engine=App.engine; cv=$('screen');
    if(!film){ let saved=null, broken=false; try{ const s=await Vault.get('film','now'); saved=s?JSON.parse(s):null; }catch{ broken=true; } film=cleanFilm(saved||blank());
      if(!saved){ const p=structuredClone(App.patch); film.tracks[1].clips.push({id:uid(),name:p.name,start:0,len:film.bar*8,lead:0,in:0,out:0,...cleanParams({},CLIP_PARAMS),patch:cleanPatch(p)}); }
      last=pack(); if(!saved&&!broken) Files.untouched(stamp()); fetchFiles();
      if(saved) versions().then(v=>Vault.sweep(new Set([film,...v.map(q=>JSON.parse(q.film))].flatMap(q=>q.files.map(f=>f.id))))).catch(()=>{}); }      // throw away files nothing uses, but never on a guess
    if(Ear.on) App.deaf(); if(document.fullscreenElement) document.exitFullscreen();
    on=true; document.body.classList.add('cutting'); document.body.classList.remove('idle'); $('dock').hidden=false; UI.mode(true); UI.top(); sense(); Timeline.draw(); resize(); engine.forget(); if(!film.tracks.some(t=>t.clips.length)&&!film.sound.clips.length) UI.go('add');
  }
  function close(){ if(!on||busy) return; play(false); on=false; document.body.classList.remove('cutting'); $('dock').hidden=true; cv.removeAttribute('style'); UI.mode(false); UI.top(); engine.forget(); App.resize(); App.touch(); if(!Splash.on) $('timeline').focus({preventScroll:true}); }
  const away=async()=>{ if(film) Rec.stop(); if(film&&last) await Vault.put('film','now',stamp()); }; addEventListener('pagehide',away);

  const forget=()=>{ past.length=ahead.length=0; Sound.only(new Set(film.files.map(f=>f.id))); Timeline.draw(); };      // no undoing back into the film that was open before

  return {open,close,away,forget,peek,versions,recall:v=>swap(JSON.parse(v.film)),tick,resize,play,seek,select,cur,byId,ctx,target,commit,view,touch,stir,turn,value,now,undo,redo,dropCurve,addFx,addRack,add,addFiles,remove,halve,copyTrack,place,tempo,follow,octave,shiftBar,barHere,songOf,bpmText,newTrack,bundle,unbundle,
    clear:()=>swap(blank()),pics,files,paint,exactMedia,keysOf,beatOf,echoing,resetSlots:()=>[...slots.keys()].forEach(freeSlot),
    get stamp(){return stamp();},get pages(){return last;},get loading(){return loading>0;},get on(){return on;},get film(){return film;},get T(){return T;},get mark(){return mark;},get playing(){return playing;},get busy(){return busy;},set busy(v){ busy=v; if(!v){ resize(); dirty=true; engine.forget(); } },
    get canUndo(){return past.length>0;},get canRedo(){return ahead.length>0;},lost(){ slots.forEach(s=>s.tex=null); [...slots.keys()].forEach(freeSlot); }};
})();
