// What is highlighted on the timeline, the cursor, and everything you can do with them: copy, paste, duplicate, split and so on.
// It works the way Ableton Live's Arrangement does. A highlighted area is a stretch of time across some rows; a chosen clip counts as one too.
const Area = (() => {
  const {el}=UI.kit, eps=1e-6, F=()=>Cut.film, say=t=>UI.say(t), draw=()=>{ Cut.commit(); UI.draw(); };
  let area=null, here=null, board=null, back=[];                       // area {a,b,rows:[ids]}; here: the row last clicked in; board: what was copied
  // Every row on screen that can be highlighted, top to bottom.
  const rows=()=>[...Timeline.box.querySelectorAll('.rowt')].flatMap(e=>{ const lane=e.querySelector('.lane'), id=e.id.slice(4); if(lane?.lane) return [{id:lane.lane.id,kind:'lane',lane,L:lane.lane}];
    if(id==='sound') return [{id,kind:'sound',lane,clips:F().sound.clips}]; const t=F().tracks.find(t=>t.id===id); return t?[{id,kind:'track',lane,t,clips:t.clips}]:[]; });
  const now=()=>{ if(!area) return null; const rs=rows().filter(r=>area.rows.includes(r.id)); return rs.length?{a:area.a,b:area.b,rs}:null; };
  const inLane=()=>!!here&&!!Timeline.box.querySelector(`.rowt.auto[data-key="${here}"]`);
  function bounds(){ const w=now(); if(w) return w; const r=Cut.cur(); if(!r.clip||inLane()) return null; const id=r.kind==='sound'?'sound':r.track.id; return {a:r.clip.start,b:r.clip.start+r.clip.len,one:r.clip,rs:rows().filter(q=>q.id===id)}; }
  const set=(a,b)=>{ area.a=a; area.b=b; paint(); }, clear=()=>{ area=null; here=null; paint(); };
  const at=(id,keep)=>{ here=id; if(!keep) area=null; paint(); Timeline.state(); };
  const pick=(id,a,b)=>{ here=id; area=b-a>eps?{a,b,rows:[id]}:null; Cut.place(a); paint(); Timeline.state(); };
  const on=id=>{ const w=area?.rows.includes(id)&&now(); return w?{a:w.a,b:w.b}:null; };

  // ---- showing it
  function paint(){
    if(!Cut.on) return; const box=Timeline.box, w=now(), x=b=>(b*Timeline.ppb).toFixed(1)+'px'; box.querySelectorAll('.sel,.caret').forEach(e=>e.remove());
    box.querySelectorAll('.dot.in').forEach(d=>d.classList.remove('in')); box.querySelectorAll('.clip.lit').forEach(d=>d.classList.remove('lit')); box.classList.toggle('lighting',!!w); document.getElementById('band')?.remove();
    if(w) document.getElementById('rlane')?.append(el('div',{id:'band',style:`left:${x(w.a)};width:${x(w.b-w.a)}`},el('span',{},Timeline.long(w.b-w.a))));
    if(w) for(const r of w.rs){ r.clips?.forEach(c=>{ if(c.start<w.b-.01&&c.start+c.len>w.a+.01) document.getElementById('k-'+c.id)?.classList.add('lit'); }); const alone=w.rs.length===1&&r.kind==='lane'&&(w.b-w.a)*Timeline.ppb>44&&r.L.list.some(q=>q.o.a?.[r.L.s.k]&&q.to>w.a&&q.from<w.b);
      r.lane.append(el('div',{class:'sel',style:`left:${x(w.a)};width:${x(w.b-w.a)}`},alone?['l','r','t','b','tl','tr','bl','br'].map(h=>el('b',{class:'hnd '+h,'data-h':h})):null));
      if(r.kind==='lane') r.lane.querySelectorAll('.dot').forEach(d=>{ if(+d.dataset.x>=w.a-eps&&+d.dataset.x<=w.b+eps) d.classList.add('in'); }); }
    else if(here){ const r=rows().find(r=>r.id===here); r?.lane.append(el('div',{class:'caret',style:'left:'+x(Cut.mark)})); }
  }

  // ---- hands
  function sweep(e,id){                      // press sets the cursor; drag highlights, across as many rows as you like
    const old=e.shiftKey&&(area?{a:area.a,b:area.b,rows:area.rows}:here?{a:Cut.mark,b:Cut.mark,rows:[here]}:null), a0=old?(Timeline.beatAt(e)>(old.a+old.b)/2?old.a:old.b):Timeline.toEdges(Timeline.beatAt(e),null,e); let moved=false;
    const go=m=>{ const b=Timeline.toEdges(Timeline.beatAt(m),null,m), rs=rows(), ids=rs.map(r=>r.id), mine=(old?old.rows:[id]).map(i=>ids.indexOf(i)).filter(i=>i>=0); let j=rs.findIndex(r=>m.clientY<r.lane.getBoundingClientRect().bottom); if(j<0) j=rs.length-1;
      area=Math.abs(b-a0)>eps?{a:Math.min(a0,b),b:Math.max(a0,b),rows:ids.slice(Math.min(j,...mine),Math.max(j,...mine)+1)}:null; paint(); if(m!==e) Timeline.tip(m,area?`${Timeline.spot(area.a)}, ${Timeline.long(area.b-area.a)}`:''); };
    if(old) go(e);
    Timeline.hold(m=>{ if(!moved&&Math.abs(m.clientX-e.clientX)<4&&Math.abs(m.clientY-e.clientY)<8) return; moved=true; go(m); },()=>{ Timeline.tip(null,''); here=id; if(!moved&&!old) area=null; Cut.place(area?area.a:a0); paint(); Timeline.state(); },true);
  }
  function reach(clip,id){                   // Shift-click a clip: highlight from what was chosen to here
    const r=bounds(), rs=rows().map(q=>q.id), a=Math.min(r?r.a:clip.start,clip.start), b=Math.max(r?r.b:0,clip.start+clip.len), n=[id,...(r?r.rs.map(q=>q.id):[])].map(i=>rs.indexOf(i)); area={a,b,rows:rs.slice(Math.min(...n),Math.max(...n)+1)}; here=id; Cut.place(a); paint(); Timeline.state();
  }
  function carry(e){                         // drag a highlighted area by a clip's title bar; Ctrl leaves a copy behind
    const w=now(), was={a:area.a,b:area.b,rows:[...area.rows]}, from=Timeline.beatAt(e), all=rows(), kinds=w.rs.every(r=>r.kind==='track'), order=all.filter(r=>r.kind==='track').map(r=>r.id), first=order.indexOf(was.rows[0]), row0=order.indexOf(Timeline.under(e)?.dataset.track); let moved=false, up=0, dx=0;
    Timeline.hold(m=>{ if(!moved&&Math.abs(m.clientX-e.clientX)<4&&Math.abs(m.clientY-e.clientY)<6) return; moved=true; const d=Timeline.beatAt(m)-from; dx=Math.max(-was.a,Timeline.toEdges(was.a+d,null,m)-was.a);
      if(kinds){ const j=order.indexOf(Timeline.under(m)?.dataset.track); if(j>=0) up=clamp(j-row0,-first,order.length-first-was.rows.length); area={a:was.a+dx,b:was.b+dx,rows:order.slice(first+up,first+up+was.rows.length)}; } else area={...was,a:was.a+dx,b:was.b+dx}; paint(); Timeline.tip(m,`${Timeline.spot(area.a)}, ${Timeline.long(area.b-area.a)}`); },
      m=>{ Timeline.tip(null,''); if(!moved){ const c=Timeline.clipAt(e); if(c) Timeline.choose(c.kind,c.clip.id); return; } const to=area; area=was; const bits=grab(now()); if(!(m.ctrlKey||m.metaKey)) empty(now()); area=to; lay(bits,targets(bits,to.rows[0]),to.a); Cut.place(to.a); draw(); },true);
  }

  // ---- taking and putting
  function pieces(list,a,b,sound){ return list.filter(c=>c.start<b-.01&&c.start+c.len>a+.01).map(c=>{ let d=structuredClone(c); if(d.start<a-.01) d=Cut.halve(d,a,null,sound); if(d.start+d.len>b+.01) Cut.halve(d,b,null,sound); d.start-=a; return d; }); }
  function carve(list,a,b,sound){ for(let c of [...list]){ if(c.start>=b-.01||c.start+c.len<=a+.01) continue; if(c.start<a-.01) c=Cut.halve(c,a,list,sound); if(c.start+c.len>b+.01) Cut.halve(c,b,list,sound); list.splice(list.indexOf(c),1); } }
  const grab=w=>({len:w.b-w.a,one:!!w.one,rows:w.one?[{kind:w.rs[0].kind,clips:[{...structuredClone(w.one),start:0}]}]:w.rs.map(r=>r.kind==='lane'?{kind:'lane',...Lanes.take(r.L,w.a,w.b)}:{kind:r.kind,clips:pieces(r.clips,w.a,w.b,r.kind==='sound')})});
  const empty=w=>{ for(const r of w.rs) if(r.kind==='lane') Lanes.wipe(r.L,w.a,w.b); else if(w.one) r.clips.splice(r.clips.indexOf(w.one),1); else carve(r.clips,w.a,w.b,r.kind==='sound'); };
  function targets(bits,id){                 // which rows it lands on, starting from one and keeping the order
    const rs=rows(); let i=Math.max(0,rs.findIndex(r=>r.id===id)); return bits.rows.map(q=>{ if(q.kind==='sound') return rs.find(r=>r.kind==='sound'); const j=rs.findIndex((r,n)=>n>=i&&r.kind===q.kind); if(j<0) return null; i=j+1; return rs[j]; }); }
  function lay(bits,to,x){                   // like Live, what was there before makes way
    let clip=null, ok=0; bits.rows.forEach((q,n)=>{ const r=to[n]; if(!r) return; if(q.kind==='lane'){ if(Lanes.give(r.L,x,bits.len,q)) ok++; return; }
      carve(r.clips,x,x+bits.len,q.kind==='sound'); for(const c of q.clips){ const d={...structuredClone(c),id:uid(),start:x+c.start}; if(q.kind==='sound'&&!F().files.some(f=>f.id===d.file)) continue; r.clips.push(d); clip=[q.kind==='sound'?'sound':'clip',d.id]; } ok++; });
    return {ok,clip};
  }

  // ---- the commands
  function copy(quiet){ const w=bounds(); if(!w) return say('Drag over something first, or press a clip'); board=grab(w); if(quiet!==true) say(w.one?`Copied ${w.one.name}`:'Copied'); return true; }
  function cut(){ if(copy(true)){ remove(); say('Cut'); } }
  function remove(){ const w=now(); if(w){ empty(w); here=w.rs[0].id; area=null; return draw(); } const r=Cut.cur(); if(inLane()) return; if(r.clip||r.kind==='track'&&!here) Cut.remove(); }
  function paste(){
    if(!board) return say('Nothing has been copied yet'); if(board.time) return pasteTime(); const w=now(), x=w?w.a:Cut.mark, r=Cut.cur(), row=w?w.rs[0].id:here||r.track?.id||F().tracks.at(-1).id;
    if(board.rows.every(q=>q.kind==='lane')&&!(w?w.rs[0].kind==='lane':inLane())) return say('Click in an automation lane first'); const to=targets(board,row), done=lay(board,to,x); if(!done.ok) return say('There is no clip there to hold it');
    area=null; here=to.find(Boolean).id; if(board.one&&done.clip) Cut.select(...done.clip); Cut.place(x+board.len,true); draw(); }
  function duplicate(){
    const w=bounds(), r=Cut.cur(); if(!w){ if(r.kind==='track'&&!here) return Cut.copyTrack(); return say('Drag over something first, or press a clip'); }
    const bits=grab(w), done=lay(bits,w.one?w.rs:targets(bits,w.rs[0].id),w.b); if(!done.ok) return say('There is no clip there to hold it');
    if(w.one) Cut.select(...done.clip); else { area={a:w.b,b:w.b+bits.len,rows:w.rs.map(q=>q.id)}; } Cut.place(w.b); draw(); }
  function split(){
    const w=now(), cutAt=(list,x,sound)=>{ const c=list.find(c=>x>c.start+.05&&x<c.start+c.len-.05); return c&&Cut.halve(c,x,list,sound); };
    if(w){ let n=0; for(const r of w.rs) if(r.kind!=='lane') for(const x of [w.a,w.b]) if(cutAt(r.clips,x,r.kind==='sound')) n++; return n?draw():say('There is no clip there to split'); }
    const r=Cut.cur(), row=rows().find(q=>q.id===here&&q.clips), list=r.kind==='sound'?F().sound.clips:r.kind==='clip'?r.track.clips:row?.clips; if(!list) return say('Click inside a clip first'); const inOne=r.clip&&Cut.mark>r.clip.start&&Cut.mark<r.clip.start+r.clip.len?[r.clip]:list;
    const c=inOne.find(c=>Cut.mark>c.start+.05&&Cut.mark<c.start+c.len-.05); if(!c) return say('Click inside a clip first'); const sound=list===F().sound.clips, d=Cut.halve(c,Cut.mark,list,sound); Cut.select(sound?'sound':'clip',d.id); draw(); }
  function nudge(d,grow){
    const w=bounds(); if(grow){ const id=here||w?.rs[0].id; if(!id) return; const a=w?w.a:Cut.mark, b=Math.max(a,(w?w.b:a)+d); here=id; area=b-a>eps?{a,b,rows:w?w.rs.map(r=>r.id):[id]}:null; paint(); return Timeline.state(); }
    if(!w) return Cut.place(Math.max(0,Timeline.toGrid(Cut.mark+d))); d=Math.max(d,-w.a); if(!d) return;
    if(w.one){ w.one.start+=d; return draw(); } const clips={...w,rs:w.rs.filter(r=>r.kind!=='lane')}; w.rs.forEach(r=>{ if(r.kind==='lane') Lanes.slide(r.L,w,d); });
    if(clips.rs.length){ const bits=grab(clips); empty(clips); lay(bits,clips.rs,w.a+d); } area={...area,a:w.a+d,b:w.b+d}; Cut.place(w.a+d); draw(); }
  function step(d){ const rs=rows(), i=rs.findIndex(r=>r.id===(here||Cut.cur().track?.id)), r=rs[clamp(i<0?0:i+d,0,rs.length-1)]; if(!r) return; area=null; here=r.id; if(r.kind==='track') Cut.select('track',r.id); Timeline.draw(); UI.scope(); r.lane.closest('.rowt').scrollIntoView?.({block:'nearest'}); }
  function all(){ const end=filmEnd(F()); if(!end) return; area={a:0,b:end,rows:rows().map(r=>r.id)}; paint(); Timeline.state(); }
  function loop(){ const w=bounds(), L=F().loop; if(!w||L.on&&Math.abs(L.a-w.a)<eps&&Math.abs(L.b-w.b)<eps) return false; Object.assign(L,{on:true,a:w.a,b:w.b}); Cut.commit(); return true; }
  function takeLoop(){ const L=F().loop; if(L.b<=L.a) return say('There is no loop yet'); area={a:L.a,b:L.b,rows:rows().map(r=>r.id)}; Cut.place(L.a); paint(); Timeline.state(); }
  const picked=()=>{ const w=bounds(); return w?w.one?[w.one]:w.rs.flatMap(r=>r.clips?r.clips.filter(c=>c.start<w.b-.01&&c.start+c.len>w.a+.01):[]):[]; };
  function mute(){ const cs=picked(); if(cs.length){ const off=cs.some(c=>!c.off); cs.forEach(c=>off?c.off=true:delete c.off); return draw(); } const t=Cut.cur().track; if(t){ t.on=!t.on; draw(); } }
  function solo(){ const t=Cut.cur().track; if(!t) return say('Press a track first'); const was=t.solo; F().tracks.forEach(q=>delete q.solo); if(!was) t.solo=true; draw(); say(was?'Solo off':`Only ${t.name} is showing`); }
  function fades(v){ const cs=picked(); if(!cs.length) return say('Press a clip first'); cs.forEach(c=>{ c.in=c.out=Math.min(v,c.len/2); }); draw(); }

  // Pieces cut from one clip, side by side, become one again.
  function join(){ const w=bounds(); if(!w) return say('Drag over some clips first'); let n=0; const like=(c,s)=>JSON.stringify([s?c.file:c.patch,c.gain,c.p,c.m,c.a,!!c.off]);
    for(const r of w.rs) if(r.clips){ const s=r.kind==='sound', k=s?60/F().bpm:1; let was=null; for(const c of r.clips.filter(c=>c.start<w.b-.01&&c.start+c.len>w.a+.01).sort((a,b)=>a.start-b.start)){
      if(was&&Math.abs(was.start+was.len-c.start)<.02&&Math.abs(was.lead+was.len*k-c.lead)<.02&&like(was,s)===like(c,s)){ was.len=c.start+c.len-was.start; was.out=c.out; r.clips.splice(r.clips.indexOf(c),1); n++; } else was=c; } }
    if(!n) return say('Only pieces cut from one clip, side by side, can be joined'); draw(); say('Joined'); }
  function crop(){ const w=now(); if(!w) return say('Drag over some time first'); let n=0; for(const r of w.rs) if(r.clips) for(let c of r.clips.filter(c=>c.start<w.b-.01&&c.start+c.len>w.a+.01)){ const s=r.kind==='sound'; if(c.start<w.a-.01){ const d=Cut.halve(c,w.a,r.clips,s); r.clips.splice(r.clips.indexOf(c),1); c=d; n++; } if(c.start+c.len>w.b+.01){ Cut.halve(c,w.b,null,s); n++; } }
    n?draw():say('There is nothing to crop there'); }

  // ---- time itself: these move everything that comes after, on every track
  function moveAuto(from,by){                // open a gap at from, or close by beats after it
    for(const {q} of Lanes.wide()){ const P=q.o.a[q.s.k]; if(by>0){ if(from>P.at(-1)[0]) continue; const i=knot(P,from,q.s), v=P[i][1], later=P.splice(i); P.push([from,v],...later.map(p=>[p[0]+by,...p.slice(1)])); }
      else { const v0=curve(P,from,q.s); knot(P,from,q.s); knot(P,from-by,q.s); const left=P.filter(p=>p[0]<from-eps), right=P.filter(p=>p[0]>from-by-eps).map(p=>[p[0]+by,...p.slice(1)]); P.splice(0,P.length,...left,[from,v0],...right); } tidy(P); } }
  const lists=()=>[...F().tracks.map(t=>[t.clips,false]),[F().sound.clips,true]];
  function openTime(x,len){ for(const [l,s] of lists()){ for(const c of [...l]) if(c.start<x-.01&&c.start+c.len>x+.01) Cut.halve(c,x,l,s); for(const c of l) if(c.start>=x-.01) c.start+=len; } moveAuto(x,len); Marks.open(x,len); }
  function closeTime(a,b){ for(const [l,s] of lists()){ carve(l,a,b,s); for(const c of l) if(c.start>=b-.01) c.start-=b-a; } moveAuto(a,a-b); Marks.close(a,b); }
  const grabTime=(a,b)=>({time:true,len:b-a,tracks:F().tracks.map(t=>[t.id,pieces(t.clips,a,b,false)]),sound:pieces(F().sound.clips,a,b,true),marks:Marks.grab(a,b),auto:Lanes.wide().map(({t,key,q})=>({id:t?.id,key,pts:slicePts(q.o.a[q.s.k],a,b,q.s)}))});
  function layTime(x,z){ Marks.lay(x,z.marks); const drop=(l,cs)=>l.push(...cs.map(c=>({...structuredClone(c),id:uid(),start:x+c.start}))); z.tracks.forEach(([id,cs])=>drop((F().tracks.find(t=>t.id===id)||F().tracks[0]).clips,cs)); drop(F().sound.clips,z.sound.filter(c=>F().files.some(f=>f.id===c.file)));
    for(const k of z.auto){ const t=k.id?F().tracks.find(t=>t.id===k.id):null; if(k.id&&!t) continue; const q=Lanes.spans(k.key,t)[0]; if(q?.o){ const from=k.pts[0][0]; Lanes.put(q,x,x+z.len,k.pts.map(p=>[p[0]-from+x,...p.slice(1)])); } } }
  const span=()=>{ const w=bounds(); if(!w) say('Drag over some time first'); return w; };
  const copyTime=()=>{ const w=span(); if(w){ board=grabTime(w.a,w.b); say('Copied that stretch of the whole film'); } return w; };
  const cutTime=()=>{ if(copyTime()) deleteTime(); };
  function pasteTime(){ if(!board?.time) return paste(); const x=now()?.a??Cut.mark; openTime(x,board.len); layTime(x,board); area=null; Cut.place(x+board.len,true); draw(); }
  function doubleTime(){ const w=span(); if(!w) return; const z=grabTime(w.a,w.b); openTime(w.b,z.len); layTime(w.b,z); if(area) area={...area,a:w.b,b:w.b+z.len}; Cut.place(w.b); draw(); }
  function deleteTime(){ const w=span(); if(!w) return; closeTime(w.a,w.b); area=null; Cut.place(w.a); draw(); }
  function addTime(){ const w=now(); openTime(w?w.a:Cut.mark,w?w.b-w.a:F().bar); draw(); }

  // ---- looking closer
  function zoom(){ const w=bounds(); if(!w) return; back.push([Timeline.ppb,Timeline.box.scrollLeft]); Timeline.frame(w.a,w.b); }
  function unzoom(){ const z=back.pop(); if(z) Timeline.scale(...z); }
  const menu=()=>[['Cut',cut,false,'Ctrl X'],['Copy',copy,false,'Ctrl C'],['Paste',paste,!board,'Ctrl V'],['Duplicate',duplicate,false,'Ctrl D'],['Delete',remove,false,'Delete'],['Loop this',loop,false,'Ctrl L']];
  const timeMenu=()=>[['Split',split,false,'Ctrl E'],['Duplicate time',doubleTime,false,'Ctrl Shift D'],['Delete time',deleteTime,false,'Ctrl Shift Delete']];
  return {paint,join,crop,clips:()=>{ const w=now(); return w?w.rs.filter(r=>r.kind==='track').flatMap(r=>r.clips.filter(c=>c.start<w.b-.01&&c.start+c.len>w.a+.01)):[]; },get bounds(){return bounds();},sweep,reach,carry,at,pick,set,on,clear,copy,cut,paste,duplicate,remove,split,nudge,step,all,loop,takeLoop,mute,solo,fades,copyTime,cutTime,pasteTime,doubleTime,deleteTime,addTime,zoom,unzoom,menu,timeMenu,inLane,
    lanes:()=>(now()?.rs||[]).filter(r=>r.kind==='lane').map(r=>r.L),has:()=>!!bounds(),covers:(id,b)=>{ const w=on(id); return !!w&&b>=w.a&&b<=w.b; },get full(){return !!board;},get here(){return here;},get area(){return area;}};
})();
