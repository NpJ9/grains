// The timeline on screen: tracks, clips, curves, sound, the playhead, and the panel's timeline views.
const Timeline = (() => {
  const $=id=>document.getElementById(id), {el,slider,chips,svg,pic}=UI.kit, HEAD=()=>innerWidth<760?128:188;
  let ppb=20, snap=true, dens=0, fixed=null, trip=false, drag=null, item=null, scroller, inner, timeEl, buttons={}, lastDown={t:0}, waves=new Map();
  const F=()=>Cut.film, sec=b=>b*60/F().bpm;
  const clock=b=>{ const s=sec(b), m=Math.floor(s/60); return `${m}:${(s-m*60).toFixed(1).padStart(4,'0')}`; };
  const long=b=>{ const bars=b/F().bar; return bars>=1&&Math.abs(bars-Math.round(bars))<.01?`${Math.round(bars)} ${Math.round(bars)===1?'bar':'bars'}`:`${(+bars.toFixed(2))} bars`; };
  // The grid follows the zoom, made finer or coarser with Ctrl 1 and Ctrl 2, or stays put with Ctrl 5.
  const STEPS=()=>{ const b=F().bar; return [.0625,.125,.25,.5,1,b,b*2,b*4,b*8,b*16,b*32]; };
  function grid(){ const S=STEPS(), i=fixed??clamp((S.findIndex(g=>g*ppb>=13)+S.length)%S.length+dens,0,S.length-1), g=S[i]; return trip&&g<F().bar?g*2/3:g; }
  const gridName=()=>{ const g=trip&&grid()<F().bar?grid()*1.5:grid(), b=F().bar; return g>=b?`${g/b} ${g/b===1?'bar':'bars'}`:`1/${Math.round(4/g)}${trip?' T':''}`; };
  function regrid(d){ if(d===0) fixed=fixed===null?STEPS().indexOf(trip&&grid()<F().bar?grid()*1.5:grid()):null; else if(fixed!==null) fixed=clamp(fixed+d,0,STEPS().length-1); else dens=clamp(dens+d,-4,4); draw(); UI.say(`Grid: ${gridName()}${d===0?fixed===null?', follows the zoom':', stays put':''}`); }
  const width=()=>Math.max(filmEnd(F())+F().bar*8,(scroller.clientWidth-HEAD())/ppb);
  const toGrid=(b,e)=>snap&&!e?.altKey?Math.round(b/grid())*grid():b;
  function toEdges(b,skip,e){               // nearest of the grid, other clips' ends, and the playhead
    if(!snap||e?.altKey) return b; let best=toGrid(b), d=Math.abs(best-b); const near=8/ppb;
    for(const c of allClips(F())) if(c!==skip) for(const x of [c.start,c.start+c.len]) if(Math.abs(x-b)<near&&Math.abs(x-b)<d+near*.4){ best=x; d=Math.abs(x-b)-near*.4; }
    for(const x of [Cut.T,Cut.mark]) if(!Cut.playing&&Math.abs(x-b)<near/2&&Math.abs(x-b)<d){ best=x; d=Math.abs(x-b); } return best;
  }

  // ---- drawing
  const ICON={play:'M4.5 2.5v11l9-5.5z',pause:'M5 3v10M11 3v10',home:'M3.5 3v10M13 3L6.5 8l6.5 5z',loop:'M12 5.5H5a3 3 0 000 6h7M9.8 3.2l2.4 2.3-2.4 2.3',undo:'M6 2.5L3 5.5l3 3M3 5.5h6.5a3.6 3.6 0 010 7.2H6',redo:'M10 2.5l3 3-3 3M13 5.5H6.5a3.6 3.6 0 000 7.2H10',
    split:'M8 1.5v13M5 5L2 8l3 3M11 5l3 3-3 3',dup:'M2.5 5.5h7v8h-7zM6 5.5v-3h7.5v8h-4',del:'M3 4.5h10M6.2 4.5v-2h3.6v2M4.5 4.5l.7 9h5.6l.7-9',auto:'M1.5 12.5L6 5l4 5.5 4.5-8',pencil:'M3 13l.8-3.4L11 2.4l2.6 2.6-7.2 7.2z',fit:'M2 3v10M14 3v10M4.5 8h7M6.4 6l-2 2 2 2M9.6 6l2 2-2 2',full:'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4',snap:'M3 2.5V8a5 5 0 0010 0V2.5M3 5h3M10 5h3M6 2.5V8a2 2 0 004 0V2.5',more:'M1.5 12.5L6 5l4 5.5 4.5-8'};
  // A toolbar button: a picture, a word where the picture is not enough, and a tip that names the key.
  const btn=(id,icon,tip,go,word,x={})=>buttons[id]=el('button',{id:'t-'+id,onclick:go,title:tip,'aria-label':word||tip.replace(/ \(.*/,''),...x},icon?svg(16,ICON[icon]):null,word?el('span',{},word):null);
  function init(){
    timeEl=el('output',{id:'t-time','aria-label':'Playhead',title:'Bar and beat, then minutes and seconds'});
    const bpm=el('input',{class:'field',id:'t-bpm',type:'number',min:30,max:300,step:'any','aria-label':'Tempo in beats a minute',onchange:e=>{ Cut.tempo(+e.target.value); e.target.value=+F().bpm.toFixed(2); }});
    $('dock').append(el('div',{id:'grip','aria-hidden':'true',title:'Drag to resize'}),
      el('div',{id:'tbar',role:'toolbar','aria-label':'Timeline'},
        el('div',{},btn('home','home','Back to the start (Home)',()=>{ Cut.seek(0); scroller.scrollLeft=0; }),btn('play','play','Play from the marker, or stop (Space). Shift Space carries on',()=>Cut.play()),btn('loop','loop','Loop (Ctrl L)',()=>loop()),timeEl,el('label',{for:'t-bpm',class:'tempo'},'Tempo',bpm)),
        el('div',{},btn('split','split','Split (Ctrl E)',Area.split,'Split'),btn('dup','dup','Duplicate (Ctrl D)',Area.duplicate,'Duplicate'),btn('del','del','Delete (Delete)',Area.remove,'Delete'),el('i',{class:'gap'}),
          btn('auto','auto','Show or hide automation (A)',()=>Lanes.toggleAll(),'Automation'),btn('pencil','pencil','Draw mode (B)',()=>{ Lanes.pencil=!Lanes.pencil; state(); },'Draw'),btn('snap','snap','Stick to the grid (Ctrl 4). Hold Alt to ignore it',()=>{ snap=!snap; state(); },'Snap'),btn('grid',null,'Size of the grid',e=>{ const r=e.currentTarget.getBoundingClientRect(); UI.menu(r.left,r.bottom+4,[['Finer',()=>regrid(-1),false,'Ctrl 1'],['Coarser',()=>regrid(1),false,'Ctrl 2'],[trip?'Straight':'Triplets',()=>{ trip=!trip; draw(); },false,'Ctrl 3'],[fixed===null?'Keep this size':'Follow the zoom',()=>regrid(0),false,'Ctrl 5']]); },'1/4')),
        el('div',{},btn('undo','undo','Undo (Ctrl Z)',Cut.undo),btn('redo','redo','Redo (Ctrl Y)',Cut.redo),btn('out',null,'Zoom out (-)',()=>zoom(1/1.4),'\u2212'),btn('fit','fit','Fit the film in the window',fit),btn('in',null,'Zoom in (+)',()=>zoom(1.4),'+'),btn('full','full','Full screen (F)',full),btn('live',null,'Back to the live visuals',()=>Cut.close(),'Live'),btn('export',null,'Make a video file',()=>UI.go('export'),'Export',{class:'go'}))),
      scroller=el('div',{id:'tl'},inner=el('div',{id:'tin'})));
    inner.addEventListener('pointerdown',down); inner.addEventListener('pointermove',e=>{ if(!drag) Lanes.over(e); }); inner.addEventListener('pointerleave',()=>Lanes.leave()); inner.addEventListener('contextmenu',rightClick); scroller.addEventListener('scroll',ruler,{passive:true});
    scroller.addEventListener('wheel',e=>{ if(!e.ctrlKey&&!e.metaKey) return; e.preventDefault(); zoom(Math.exp(-e.deltaY*.004),e.clientX); },{passive:false});
    $('grip').addEventListener('pointerdown',e=>{ e.preventDefault(); const y=e.clientY, h=$('dock').offsetHeight; hold(m=>{ document.body.style.setProperty('--dock',clamp(h+y-m.clientY,170,innerHeight-190)+'px'); Cut.resize(); }); });
    dropping(); new ResizeObserver(()=>{ if(Cut.on){ Cut.resize(); draw(); } }).observe($('dock')); new ResizeObserver(()=>Cut.resize()).observe($('stage'));
  }
  const full=()=>{ if(document.fullscreenElement) document.exitFullscreen(); else ($('stage').requestFullscreen?.()??Promise.reject()).catch(()=>UI.say('Full screen is not available here')); };
  function zoom(k,x){ const box=scroller.getBoundingClientRect(), px=(x??box.left+HEAD()+Math.max(0,Cut.T*ppb-scroller.scrollLeft))-box.left-HEAD(), at=(scroller.scrollLeft+px)/ppb; ppb=clamp(ppb*k,.5,400); draw(); scroller.scrollLeft=at*ppb-px; ruler(); }
  function fit(){ ppb=clamp((scroller.clientWidth-HEAD()-24)/Math.max(F().bar*4,filmEnd(F())),.5,220); draw(); scroller.scrollLeft=0; }
  function loop(){ if(Area.loop()) return; const L=F().loop, r=Cut.cur(); if(!L.on){ if(r.clip&&!(L.b>L.a)||L.b<=L.a){ L.a=r.clip?r.clip.start:toGrid(Cut.mark); L.b=L.a+(r.clip?r.clip.len:F().bar*4); } L.on=true; } else L.on=false; Cut.commit(); }

  function state(){
    const b=buttons, r=Cut.cur(); b.play.replaceChildren(svg(16,ICON[Cut.playing?'pause':'play'])); b.play.classList.toggle('solid',!Cut.playing); b.auto.setAttribute('aria-pressed',Lanes.open.size>0); b.pencil.setAttribute('aria-pressed',Lanes.pencil); b.pencil.hidden=!Lanes.open.size; b.loop.setAttribute('aria-pressed',F().loop.on); b.snap.setAttribute('aria-pressed',snap);
    const some=Area.has(), whole=r.kind==='track'&&!Area.here; b.split.disabled=!some&&!Area.here; b.dup.disabled=!some&&!whole; b.del.disabled=!some&&!whole; b.grid.querySelector('span').textContent=gridName(); b.undo.disabled=!Cut.canUndo; b.redo.disabled=!Cut.canRedo;
    if(document.activeElement!==$('t-bpm')) $('t-bpm').value=+F().bpm.toFixed(2); playhead(Cut.T,true);
  }
  const X=b=>(b*ppb).toFixed(1)+'px';
  function clipEl(c,kind){
    const r=Cut.cur(), on=r.clip===c, info=kind==='sound'?F().files.find(f=>f.id===c.file):F().files.find(f=>c.patch.layers.some(l=>l.file===f.id)&&f.gone), gone=info?.gone;
    const e=el('div',{class:'clip '+kind+(on?' on':'')+(gone?' gone':'')+(c.off?' mute':''),id:'k-'+c.id,'data-id':c.id,tabindex:0,role:'button','aria-pressed':String(on),'aria-label':`${c.name}, starts at bar ${(c.start/F().bar+1).toFixed(2).replace(/\.?0+$/,'')}, ${long(c.len)}`,onfocus:()=>{ if(!drag&&Cut.cur().clip!==c&&$('k-'+c.id)?.matches(':focus-visible')) choose(kind,c.id); }},
      kind==='sound'?waveOf(c):el('div',{class:'strip'}),el('div',{class:'fades'}),el('span',{},gone?`${c.name} (file missing)`:c.name),
      el('b',{class:'trimL'}),el('b',{class:'trimR'}),el('b',{class:'fadeL'}),el('b',{class:'fadeR'}));
    if(kind==='clip'){ const p=Cut.pics.get(c.id); if(p?.url) e.querySelector('.strip').style.backgroundImage=`url(${p.url})`; }
    place(e,c); return e;
  }
  function place(e,c){ e.style.left=X(c.start); e.style.width=Math.max(4,c.len*ppb).toFixed(1)+'px';
    const i=c.in*ppb, o=c.out*ppb, w=c.len*ppb, sh=e.querySelector('.fades'); sh.style.background=`linear-gradient(to bottom right,rgb(0 0 0/.8) 49.6%,#0000 50%) 0 0/${i}px 100% no-repeat,linear-gradient(to bottom left,rgb(0 0 0/.8) 49.6%,#0000 50%) 100% 0/${o}px 100% no-repeat`;
    e.querySelector('.fadeL').style.left=clamp(i,0,w)+'px'; e.querySelector('.fadeR').style.right=clamp(o,0,w)+'px'; }
  const peaksOf=an=>an.peaks??=(()=>{ const d=an.buf.getChannelData(0), n=Math.ceil(an.buf.duration*100), s=an.buf.sampleRate/100, p=new Float32Array(n); let top=.02; for(let i=0;i<n;i++){ let m=0; for(let j=Math.floor(i*s),e=Math.min(d.length,j+s);j<e;j+=3) m=Math.max(m,Math.abs(d[j])); p[i]=m; top=Math.max(top,m); } return p.map(x=>x/top); })();
  function wavePic(id){ const p=peaksOf(Sound.get(id)), cv=el('canvas'), x=cv.getContext('2d'); cv.width=160; cv.height=90; x.fillStyle='#33292b'; x.fillRect(0,0,160,90); x.fillStyle='#d9b4a8'; for(let i=0;i<160;i+=2){ let m=0; for(let j=Math.floor(i/160*p.length),e=Math.max(j+1,(i+2)/160*p.length);j<e;j++) m=Math.max(m,p[j]||0); const h=Math.max(1,m*70); x.fillRect(i,45-h/2,1.4,h); } return cv.toDataURL(); }
  function waveOf(c){                        // the shape of the sound, redrawn only when it changes size
    const an=Sound.get(c.file); if(!an) return el('canvas'); const w=Math.min(6000,Math.max(2,Math.round(c.len*ppb))), key=[c.id,w,c.lead.toFixed(3),c.len.toFixed(3),F().bpm].join(), had=waves.get(c.id); if(had?.key===key) return had.cv;
    const peaks=peaksOf(an);
    const cv=el('canvas'), H=56, x=cv.getContext('2d'); cv.width=w; cv.height=H; x.fillStyle='#d9b4a8';
    for(let i=0;i<w;i++){ const a=Math.floor((c.lead+sec(c.len)*i/w)*100), b=Math.max(a+1,Math.floor((c.lead+sec(c.len)*(i+1)/w)*100)); let m=0; for(let j=a;j<b;j++) m=Math.max(m,peaks[j]||0); const h=Math.max(1,m*(H-22)); x.fillRect(i,18+(H-20-h)/2,1,h); }
    waves.set(c.id,{key,cv}); return cv;
  }
  const lines=()=>{ let g=grid()*ppb; while(g<6) g*=2; return g; };
  const lane=(attrs,...kids)=>el('div',{class:'lane',style:`width:${X(width())};--beat:${lines()}px;--bar:${ppb*Math.max(F().bar,grid())}px`,...attrs},kids.flat());
  const head=(on,...kids)=>el('div',{class:'head'+(on?' on':'')},kids.flat());
  // While something is being dragged only the lanes change, so only they are drawn again.
  function curves(){ if(!Cut.on||$('dock').hidden) return; Lanes.refresh(); size(); }
  const autoBtn=t=>{ const on=Lanes.isOpen(t), id=t?.id||'film'; return el('button',{class:'au'+(Lanes.marked(t)?' has':''),id:'au-'+id,'aria-expanded':String(on),'aria-label':`Automation for ${t?t.name:'the whole film'}`,title:'Automation',onclick:()=>Lanes.toggle(t)},svg(16,ICON.auto)); };
  function draw(){
    if(!Cut.on) return; const f=F(), r=Cut.cur(), focus=document.activeElement?.id, x=scroller.scrollLeft, y=scroller.scrollTop;
    const rows=f.tracks.map(t=>el('div',{class:'rowt'+(lit(f).includes(t)?'':' off'),id:'row-'+t.id},
      head(r.track===t&&r.kind==='track',el('button',{class:'sw',id:'sw-'+t.id,role:'switch','aria-checked':String(t.on),'aria-label':`Show ${t.name}`,onclick:()=>{ t.on=!t.on; Cut.commit(); }}),
        el('button',{class:'tname',id:'tn-'+t.id,'aria-pressed':String(r.track===t&&r.kind==='track'),onclick:()=>choose('track',t.id)},t.name),t.solo?el('button',{class:'solo',id:'so-'+t.id,title:'Solo off (S)','aria-label':`Stop soloing ${t.name}`,onclick:()=>{ delete t.solo; Cut.commit(); }},'Solo'):null,autoBtn(t)),
      lane({'data-track':t.id},t.clips.slice().sort((a,b)=>a.start-b.start).map(c=>clipEl(c,'clip')),t.clips.length||f.tracks.some(t=>t.clips.length)?null:el('em',{},'Drag a reel, picture or file here'))));
    const s=el('div',{class:'rowt sound'+(f.sound.on?'':' off'),id:'row-sound'},head(false,el('button',{class:'sw',id:'sw-sound',role:'switch','aria-checked':String(f.sound.on),'aria-label':'Play the sound',onclick:()=>{ f.sound.on=!f.sound.on; Cut.commit(); }}),el('span',{class:'tname'},'Sound')),
      lane({'data-sound':1},f.sound.clips.map(c=>clipEl(c,'sound')),f.sound.clips.length?null:el('em',{},'Drop a song here and the film follows it')));
    const m=el('div',{class:'rowt whole',id:'row-film'},head(r.kind==='film',el('button',{class:'tname',id:'tn-film','aria-pressed':String(r.kind==='film'),onclick:()=>choose('film')},'Whole film'),autoBtn(null)),lane({'data-film':1},el('em',{},'Effects here cover everything')));
    const L=f.loop, brace=L.b>L.a?el('div',{id:'brace',class:L.on?'on':'',style:`left:${X(L.a)};width:${X(L.b-L.a)}`},el('b',{class:'braceL'}),el('b',{class:'braceR'})):null;
    inner.replaceChildren(el('div',{class:'rowt',id:'ruler'},head(false,el('button',{class:'tname',id:'add-track',disabled:f.tracks.length>=16,onclick:()=>{ const t=Cut.newTrack(); Cut.select('track',t.id); Cut.commit(); UI.draw(); }},'Add a track')),el('div',{class:'lane',id:'rlane',style:`width:${X(width())}`},el('canvas',{id:'rcv'}),brace,el('div',{id:'mark'}))),...rows,s,m,el('div',{id:'phead'}));
    curves(); scroller.scrollLeft=x; scroller.scrollTop=y; if(focus&&$(focus)!==document.activeElement&&inner.contains($(focus))) $(focus).focus({preventScroll:true}); ruler(); state();
  }
  function size(){ inner.style.width=HEAD()+width()*ppb+'px'; inner.style.setProperty('--head',HEAD()+'px'); }
  function ruler(){                          // bar numbers, only for the part in view
    const cv=$('rcv'); if(!cv) return; const w=Math.max(50,scroller.clientWidth-HEAD()), h=32, d=Math.min(2,devicePixelRatio||1), left=scroller.scrollLeft, x=cv.getContext('2d'); cv.width=w*d; cv.height=h*d; cv.style.width=w+'px'; cv.style.left=left+'px';
    x.scale(d,d); x.font='13px Jost,sans-serif'; const bar=F().bar*ppb; let step=1; while(bar*step<54) step*=2;
    for(let n=Math.floor(left/bar/step)*step;n*bar<left+w;n+=step){ const X_=n*bar-left; x.fillStyle='#6b6162'; x.fillRect(X_,14,1,18); x.fillStyle='#b3aba6'; x.fillText(n+1,X_+5,29); }
  }
  function playhead(b,quiet){ const p=$('phead'); if(!p) return; $('mark').style.left=Cut.mark*ppb+'px'; p.style.left=HEAD()+b*ppb+'px'; const n=Math.floor(b+1e-6); timeEl.textContent=`${Math.floor(n/F().bar)+1}.${n%F().bar+1}  ${clock(b)}`;
    if(Cut.playing&&!quiet&&!drag){ const x=b*ppb-scroller.scrollLeft, w=scroller.clientWidth-HEAD(); if(x>w-20||x<0) scroller.scrollLeft=b*ppb-20; } }
  function pic_(id,url){ const s=$('k-'+id)?.querySelector('.strip'); if(s&&url) s.style.backgroundImage=`url(${url})`; }

  // ---- hands
  function choose(kind,id){ Cut.select(kind,id); Area.clear(); draw(); UI.scope(); }
  function hold(move,up){ const m=e=>{ e.preventDefault(); move(e); }, u=e=>{ removeEventListener('pointermove',m); removeEventListener('pointerup',u); removeEventListener('pointercancel',u); drag=null; up?.(e); }; addEventListener('pointermove',m,{passive:false}); addEventListener('pointerup',u); addEventListener('pointercancel',u); drag=true; }
  const beatAt=e=>Math.max(0,(e.clientX-scroller.getBoundingClientRect().left-HEAD()+scroller.scrollLeft)/ppb);
  const under=e=>document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('[data-track],[data-sound]')).find(Boolean);
  function down(e){
    if(e.button||Cut.busy) return; const t=e.target; if(t.closest('.head')) return;
    const twice=lastDown.x!==undefined&&e.timeStamp-lastDown.t<380&&Math.hypot(e.clientX-lastDown.x,e.clientY-lastDown.y)<6; lastDown={t:e.timeStamp,x:e.clientX,y:e.clientY};
    const row=t.closest('.curve'); if(row) return Lanes.down(e,row,twice);
    const c=t.closest('.clip');
    if(c){                                   // the title bar and the ends belong to the clip; the rest of it is for time, as in Live
      const id=c.dataset.id, r=Cut.byId(id), row=r.kind==='sound'?'sound':r.track.id, title=t.closest('.clip>span'), edge=/trim|fade/.test(t.className);
      if(title&&e.shiftKey){ e.preventDefault(); return Area.reach(r.clip,row); }
      if(title&&Area.covers(row,beatAt(e))){ e.preventDefault(); document.activeElement?.blur?.(); return Area.carry(e); }
      if(title||edge||e.pointerType==='touch') return grab(e,c,t);
      e.preventDefault(); document.activeElement?.blur?.(); if(Cut.cur().clip!==r.clip&&!e.shiftKey){ choose(r.kind,id); } return Area.sweep(e,row);
    }
    const b=t.closest('#brace'), L=F().loop;
    if(b){ e.preventDefault(); const at=beatAt(e), a0=L.a, b0=L.b, side=t.className; return hold(m=>{ const d=beatAt(m)-at; if(side==='braceL') L.a=clamp(toEdges(a0+d,null,m),0,L.b-.25); else if(side==='braceR') L.b=Math.max(L.a+.25,toEdges(b0+d,null,m)); else { L.a=Math.max(0,toEdges(a0+d,null,m)); L.b=L.a+b0-a0; } b.style.left=X(L.a); b.style.width=X(L.b-L.a); },()=>Cut.commit()); }
    if(!t.closest('.lane')) return; e.preventDefault();
    if(t.closest('.more')) return; const l=t.closest('[data-track],[data-sound]'); document.activeElement?.blur?.();
    if(t.closest('#rlane')||t.closest('[data-film]')){ const go=m=>Cut.seek(beatAt(m)); if(!t.closest('#rlane')){ choose('film'); return Cut.place(toEdges(beatAt(e),null,e)); } go(e); return hold(go); }
    if(!l) return; const id=l.dataset.track||'sound'; if(!e.shiftKey&&l.dataset.track&&(Cut.cur().kind!=='track'||Cut.cur().track.id!==id)){ Cut.select('track',id); draw(); UI.scope(); } Area.sweep(e,id);
  }
  function grab(e,box,t){
    const id=box.dataset.id, r=Cut.byId(id), c=r.clip, isSound=r.kind==='sound', was={...c}, at=beatAt(e), how=['trimL','trimR','fadeL','fadeR'].find(k=>t.classList.contains(k))||'move', max=isSound?(Sound.get(c.file)?.buf.duration||1e6):Infinity; let moved=false, home=r.track, old=null;
    if(e.pointerType!=='touch') e.preventDefault(); if(Cut.cur().clip!==c||Area.area||Area.inLane()) choose(r.kind,id); $('k-'+id)?.focus({preventScroll:true});
    hold(m=>{
      const d=beatAt(m)-at; if(!moved&&Math.abs(d)*ppb<3&&Math.abs(m.clientY-e.clientY)<6) return; moved=true;
      if(how==='move'){ let s=Math.max(0,was.start+d); const a=toEdges(s,c,m), z=toEdges(s+c.len,c,m)-c.len; s=Math.abs(a-s)<=Math.abs(z-s)?a:z; c.start=Math.max(0,s);
        if(!isSound){ const l=under(m), to=l?.dataset.track&&F().tracks.find(q=>q.id===l.dataset.track); if(to&&to!==home){ home.clips.splice(home.clips.indexOf(c),1); to.clips.push(c); home=to; const k=$('k-'+id); l.append(k); } }
        const twin=m.ctrlKey||m.metaKey; if(twin&&!old){ old=$('k-'+id).cloneNode(true); old.removeAttribute('id'); old.classList.remove('on'); old.style.left=X(was.start); document.querySelector(`[data-${isSound?'sound':`track="${r.track.id}"`}]`)?.append(old); } if(old) old.hidden=!twin; }
      else if(how==='trimL'){ const lead0=isSound?was.lead/sec(1):was.lead; const s=clamp(toEdges(was.start+d,c,m),Math.max(0,isSound?was.start-lead0:0),was.start+was.len-.1); c.start=s; c.len=was.start+was.len-s; c.lead=Math.max(0,lead0+s-was.start)*(isSound?sec(1):1); c.in=Math.min(was.in,c.len); c.out=Math.min(was.out,c.len-c.in); }
      else if(how==='trimR'){ c.len=Math.min(Math.max(.1,toEdges(was.start+was.len+d,c,m)-c.start),isSound?(max-c.lead)/sec(1):Infinity); c.out=Math.min(was.out,c.len); c.in=Math.min(was.in,c.len-c.out); }
      else if(how==='fadeL') c.in=clamp(was.in+d,0,c.len-c.out); else c.out=clamp(was.out-d,0,c.len-c.in);
      const k=$('k-'+id); place(k,c); if(isSound&&how!=='move') k.querySelector('canvas').replaceWith(waveOf(c)); Cut.touch();
    },m=>{ if(moved){ if(how==='move'&&(m.ctrlKey||m.metaKey)) (isSound?F().sound.clips:r.track.clips).push({...structuredClone(was),id:uid()}); Cut.commit(); UI.draw(); }    // Ctrl leaves a copy where it was
      else if(how==='move'){ Area.at(isSound?'sound':r.track.id); if(Cut.mark<c.start||Cut.mark>=c.start+c.len) Cut.place(c.start); } });
  }
  const clipAt=e=>{ const b=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('.clip')).find(Boolean); return b&&Cut.byId(b.dataset.id); };
  function rightClick(e){                    // the same actions as the toolbar, where you are pointing
    if(Cut.busy) return; const t=e.target, box=t.closest('.clip'), lane_=t.closest('.curve'), row=t.closest('.rowt[id^=row-]'), inLane=t.closest('.lane'); let items=[];
    if(lane_) items=Lanes.menu(e,lane_);
    else if(inLane&&row&&Area.covers(row.id.slice(4),beatAt(e))) items=[...Area.menu(),...Area.timeMenu(),['Zoom to this',Area.zoom,false,'Z']];
    else if(box){ const r=Cut.byId(box.dataset.id), c=r.clip, bar=F().bar, sound=r.kind==='sound'; choose(r.kind,c.id); Area.at(sound?'sound':r.track.id); const b=toEdges(beatAt(e),null,e); if(!t.closest('.clip>span')) Cut.place(b);
      items=[['Split here',Area.split,Cut.mark<=c.start||Cut.mark>=c.start+c.len,'Ctrl E'],...Area.menu(),[c.in||c.out?'Remove the fades':'Fade in and out',()=>Area.fades(c.in||c.out?0:bar),false,c.in||c.out?'Ctrl Alt Backspace':'Ctrl Alt F'],[c.off?'Turn back on':'Turn off',Area.mute,false,'0'],
        ...(sound?[]:[['Automate this track',()=>Lanes.toggle(r.track,true),false,'U']])]; }
    else if(row){ const id=row.id.slice(4), tr=F().tracks.find(q=>q.id===id); if(tr){ choose('track',id); if(inLane){ Area.at(id); Cut.place(toEdges(beatAt(e),null,e)); } const i=F().tracks.indexOf(tr), mv=d=>()=>{ F().tracks.splice(i+d,0,F().tracks.splice(i,1)[0]); Cut.commit(); UI.draw(); };
        items=[...(inLane?[['Paste',Area.paste,!Area.full,'Ctrl V'],['Add empty time here',Area.addTime,false,'Ctrl I']]:[]),[Lanes.isOpen(tr)?'Hide automation':'Show automation',()=>Lanes.toggle(tr),false,'U'],[tr.solo?'Solo off':'Solo',Area.solo,false,'S'],['Duplicate track',Cut.copyTrack,F().tracks.length>=16],['Add a track',()=>$('add-track').click(),F().tracks.length>=16],['Move up',mv(-1),!i],['Move down',mv(1),i===F().tracks.length-1],['Remove track',Cut.remove,F().tracks.length<2]]; }
      else if(id==='film') items=[[Lanes.isOpen(null)?'Hide automation':'Show automation',()=>Lanes.toggle(null)]]; }
    if(items.length){ e.preventDefault(); UI.menu(e.clientX,e.clientY,items); }
  }
  function dropping(){                       // from the Add tab, or files from the computer
    const dock=$('dock'); let ghost=null; const clear=()=>{ ghost?.remove(); ghost=null; dock.querySelectorAll('.onto').forEach(x=>x.classList.remove('onto')); }, files=e=>[...e.dataTransfer?.types||[]].includes('Files');
    const where=e=>{ const l=under(e); return {l,sound:!!l?.dataset.sound,track:l?.dataset.track&&F().tracks.find(t=>t.id===l.dataset.track),start:Math.max(0,toEdges(beatAt(e),null,e))}; };
    // An effect lands on the clip under it, or on the track or whole film if there is no clip there.
    const onto=e=>{ const at=document.elementsFromPoint(e.clientX,e.clientY), box=at.map(x=>x.closest?.('.clip.clip')).find(x=>x&&!x.classList.contains('sound')), row=at.map(x=>x.closest?.('.rowt[id^=row-]')).find(Boolean), id=row?.id.slice(4);
      return box?[box,Cut.byId(box.dataset.id)]:id==='film'?[row,{kind:'film'}]:row&&id!=='sound'?[row,Cut.byId(id)]:null; };
    const channel=e=>{ const row=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('.rowt')).find(Boolean); let r=row; while(r&&!r.id) r=r.previousElementSibling; const id=r?.id.slice(4); return id==='film'?[r,{kind:'film'}]:r&&F().tracks.some(t=>t.id===id)?[r,Cut.byId(id)]:null; };   // a rack always goes on the track
    dock.addEventListener('dragover',e=>{ if(!Cut.on||Cut.busy||!item&&!files(e)) return; e.preventDefault(); e.dataTransfer.dropEffect='copy'; if(item?.fx||item?.rack){ const q=item.rack?channel(e):onto(e); if(!q?.[0].classList.contains('onto')) clear(); q?.[0].classList.add('onto'); return; } const w=where(e); if(!w.l){ return clear(); } ghost??=el('div',{class:'ghost'}); if(ghost.parentNode!==w.l) w.l.append(ghost); ghost.style.left=X(w.start); ghost.style.width=X(item?.len||F().bar*4); });
    dock.addEventListener('dragleave',e=>{ if(!dock.contains(e.relatedTarget)) clear(); });
    dock.addEventListener('drop',e=>{ if(!item&&!files(e)||Cut.busy) return; e.preventDefault(); if(item?.rack){ const q=channel(e), r=item.rack; item=null; clear(); if(q) Cut.addRack(r,q[1]); return; } if(item?.fx){ const q=onto(e), id=item.fx; clear(); if(q) Cut.addFx(id,q[1]); return; } const w=where(e); clear();
      const track=()=>w.track||(w.sound?undefined:Cut.newTrack());
      if(item){ const it=item; setTimeout(()=>{ item=null; }); const info=it.file&&F().files.find(f=>f.id===it.file); if(info&&w.sound&&!Sound.has(info.id)) return Cut.addFiles([new File([Cut.files.get(info.id).blob],info.name)],{sound:true,start:w.start}); Cut.add(it,w.sound&&info?{sound:true,start:w.start}:{track:info?.kind==='sound'?undefined:track(),start:w.start}); }
      else { const list=[...e.dataTransfer.files]; if(list.length===1&&/\.grains$|\.json$/i.test(list[0].name)) return openFilm(list[0]); Cut.addFiles(list,{sound:w.sound,track:w.track,start:w.start}); } });
    addEventListener('dragover',e=>{ if(Cut.on&&files(e)) e.preventDefault(); }); addEventListener('drop',e=>{ if(Cut.on&&files(e)&&!item&&!e.defaultPrevented){ e.preventDefault(); const q=[...e.dataTransfer.files]; if(!Cut.busy) q.length===1&&/\.grains$/i.test(q[0].name)?openFilm(q[0]):Cut.addFiles(q); } });
    addEventListener('dragend',()=>{ item=null; clear(); });
  }
  const openFilm=q=>Desktop?Desktop.drop(q):Cut.unbundle(q);
  let byHand=false;                         // after a mouse click, Space still means play
  addEventListener('pointerdown',()=>{ byHand=true; },true);
  const rename=()=>{ const film=Cut.cur().kind==='film'; UI.go(film?'film':'picture'); const f=$(film?'f-name':'c-name'); f?.focus(); f?.select(); };
  const pencil=v=>{ if(!Lanes.open.size) Lanes.toggleAll(); Lanes.pencil=v; state(); };
  let bAt=0; addEventListener('keyup',e=>{ if(Cut.on&&e.key.toLowerCase()==='b'&&bAt&&performance.now()-bAt>400) pencil(!Lanes.pencil); if(e.key.toLowerCase()==='b') bAt=0; });   // held down, B draws only for that long
  addEventListener('keydown',e=>{ if(e.key==='Alt'&&Cut.on) e.preventDefault(); });      // Alt is for bending and ignoring the grid, not the browser's menu
  // Keys follow Ableton Live. Names: c Ctrl, s Shift, a Alt, then the key.
  const KEYS={
    'c z':Cut.undo,'cs z':Cut.redo,'c y':Cut.redo,'c x':Area.cut,'c c':Area.copy,'c v':Area.paste,'c d':Area.duplicate,'c a':Area.all,'c e':Area.split,'c r':rename,
    'cs x':Area.cutTime,'cs c':Area.copyTime,'cs v':Area.pasteTime,'cs d':Area.doubleTime,'cs delete':Area.deleteTime,'cs backspace':Area.deleteTime,'c i':Area.addTime,
    'c l':()=>loop(),'cs l':Area.takeLoop,'c t':()=>$('add-track').click(),'ca f':()=>Area.fades(F().bar),'ca backspace':()=>Area.fades(0),'ca delete':()=>Area.fades(0),
    'c delete':()=>wipeLane(),'c backspace':()=>wipeLane(),'c 1':()=>regrid(-1),'c 2':()=>regrid(1),'c 3':()=>{ trip=!trip; draw(); },'c 4':()=>{ snap=!snap; state(); UI.say(snap?'Snap on':'Snap off'); },'c 5':()=>regrid(0),
    ' delete':Area.remove,' backspace':Area.remove,' a':()=>Lanes.toggleAll(),' b':()=>{ bAt=performance.now(); pencil(!Lanes.pencil); },' u':()=>Lanes.toggle(Cut.cur().track||null),'a u':()=>Lanes.toggleAll(true),
    ' z':Area.zoom,' x':Area.unzoom,' w':()=>fit(),' s':Area.solo,' 0':Area.mute,' l':()=>loop(),' f':()=>full(),' home':()=>{ Cut.seek(0); scroller.scrollLeft=0; },
    ' +':()=>zoom(1.4),' =':()=>zoom(1.4),' -':()=>zoom(1/1.4),' escape':()=>{ if(Area.area){ Area.at(Area.here); } else choose('film'); },
    ' arrowleft':()=>Area.nudge(-grid()),' arrowright':()=>Area.nudge(grid()),'s arrowleft':()=>Area.nudge(-grid(),true),'s arrowright':()=>Area.nudge(grid(),true),' arrowup':()=>Area.step(-1),' arrowdown':()=>Area.step(1),
    'cs  ':()=>Cut.place(Cut.T),
  };
  const wipeLane=()=>{ const L=Area.lanes()[0]||$('dock').querySelector(`.auto[data-key="${Area.here}"] .curve`)?.lane; if(L) Lanes.clear(L.t,L.key); };
  function key(e,typing){
    if(Cut.busy||typing) return; const t=e.target, k=e.key==='+'?'+':e.key.toLowerCase(), cmd=e.ctrlKey||e.metaKey, sh=e.shiftKey&&k!=='+'; if(k==='tab') byHand=false;
    if(k===' '&&!cmd&&!e.altKey){ if(t.tagName==='BUTTON'&&!byHand||t.tagName==='SELECT'&&!byHand) return; e.preventDefault(); if(!e.repeat) Cut.play(undefined,sh); return; }
    if(!cmd&&(t.type==='range'&&/^arrow|^home|^end|^page/.test(k)||t.closest?.('[role=tablist]')&&/^arrow/.test(k)||t.tagName==='SELECT')) return;
    if(!cmd&&t.type==='range'&&(k==='delete'||k==='backspace')){ e.preventDefault(); t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); return; }     // back to the usual setting
    const f=KEYS[(cmd?'c':'')+(sh?'s':'')+(e.altKey?'a':'')+' '+k]; if(!f) return; e.preventDefault(); if(e.repeat&&!/arrow|^[zydv+=-]$/.test(k)) return; f();
  }

  // ---- panel views
  const V=UI.views, hint=t=>el('p',{class:'hint'},t), plainSet=(s,o,id,after)=>{ const sl=slider(id,s,()=>o[s.k],v=>o[s.k]=v,after); return el('div',{class:'row plain'},el('label',{for:id},s.label),el('div',{class:'sl'},sl.inp),sl.out); };
  const naming=(o,id,label)=>el('input',{class:'field',id,type:'text',maxlength:60,'aria-label':label,value:o.name,onchange:e=>{ o.name=e.target.value.trim()||o.name; Cut.commit(); }});
  const beats=(k,label,max)=>S(k,label,0,Math.max(.01,max),0,{fmt:v=>v<.02?'None':`${v.toFixed(1)} b`});
  function who(){                            // which part of the film the panel is changing
    const r=Cut.cur(), opts=[]; if(r.kind==='clip') opts.push(['clip',r.clip.name]); if(r.track) opts.push(['track',r.track.name]); opts.push(['film','Whole film']);
    const home=r.kind==='clip'?r.clip.id:who.clip; if(r.kind==='clip') who.clip=r.clip.id; else if(r.kind==='track'&&home&&r.track.clips.some(c=>c.id===home)) opts.unshift(['clip',Cut.byId(home).clip.name]);
    return el('div',{class:'who'},chips('Change',opts,r.kind==='sound'?'film':r.kind,v=>{ choose(v,v==='clip'?home:r.track?.id); },'who'));
  }
  // Like Live's browser: one press only marks it, a double-click or Enter adds it.
  const pick=(id,name,url,it)=>{ const b=pic(id,name,url,false,e=>{ document.querySelectorAll('.pic.ready').forEach(x=>x.classList.remove('ready')); if(e.detail===1) return b.classList.add('ready'); if(e.detail>2) return; it.rack?Cut.addRack(it.rack):it.fx?Cut.addFx(it.fx):Cut.add(it); }); b.removeAttribute('aria-pressed'); b.draggable=true; b.querySelector('img')?.setAttribute('draggable','false'); b.addEventListener('dragstart',e=>{ const info=it.file&&F().files.find(f=>f.id===it.file); item={...it,len:info?.dur?info.dur*F().bpm/60:F().bar*(info?4:8)}; e.dataTransfer.setData('text/plain',name); e.dataTransfer.effectAllowed='copy'; }); return b; };
  let shelf='reels';
  V.add=()=>{
    const f=F(), S_=UI.stills, inp=el('input',{type:'file',id:'own-files',multiple:true,accept:'video/*,audio/*,image/*,.mkv',hidden:true,onchange:e=>{ Cut.addFiles([...e.target.files]); e.target.value=''; }});
    const r=Cut.cur(), onto=r.kind==='clip'?r.clip.name:r.kind==='track'?r.track.name:'the whole film', reels=g=>REELS.map((q,i)=>q.group===g?pick('add-reel-'+i,q.name,S_['reel:'+i],{patch:q}):null), pictures=g=>PICTURES().filter(k=>SCENES[k].group===g||!SCENES[k].group&&(g==='film')===!!SCENES[k].by).map(k=>pick('add-pic-'+k,SCENES[k].name,UI.sceneStills[k],{scene:k}));
    const sets=(make,cls)=>[['trail','Light trails and flares'],['light','Lights and grain'],['space','Space and laboratory'],['film','After the film-makers']].flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics '+cls},make(g))]);
    const show={
      reels:()=>[hint('Finished looks, ready to use. Drag one onto a track, or double-click to add it at the marker.'),el('h2',{},'Yours'),el('div',{class:'pics'},pick('add-now','Playing live: '+App.patch.name,S_[App.current],{patch:App.patch}),App.mine.map((q,i)=>pick('add-mine-'+i,q.name,S_['mine:'+q.key],{patch:q.patch}))),...sets(g=>reels(g==='space'?undefined:g),'')],
      pictures:()=>[hint('Single pictures to build your own look from. Drag one, or double-click it.'),...sets(pictures,'small')],
      effects:()=>[hint(`Drag an effect onto a clip, a track or Whole film, or double-click to add it to ${onto}.`),el('div',{class:'pics'},Object.keys(EFFECTS).map(k=>pick('add-fx-'+k,EFFECTS[k].name,UI.fxStills[k],{fx:k})))],
      racks:()=>[hint(`Several effects set up to work together. Drag one onto a track, or double-click to add it to ${onto}. Open it under Effects to change it and save your own.`),...UI.rackTiles((k,q,url)=>pick('add-rack-'+k,q.name,url,{rack:q}))],
      own:()=>[hint('Videos, photos and songs from your computer. You can also drop them straight onto the timeline.'),el('button',{class:'btn main',id:'own-add',onclick:()=>inp.click()},'Choose files'),
        f.files.length?el('div',{class:'pics',style:'margin-top:16px'},f.files.map(q=>pick('own-'+q.id,q.name+(q.gone?' (missing)':''),Cut.files.get(q.id)?.poster,{file:q.id}))):null],
    }[shelf]();
    return [el('div',{class:'who'},chips('Show',[['reels','Reels'],['pictures','Pictures'],['effects','Effects'],['racks','Racks'],['own','Your files']],shelf,v=>{ shelf=v; $('body').scrollTop=0; UI.draw(); $('body').scrollTop=0; },'shelf')),inp,...show];
  };
  V.picture=()=>{
    const r=Cut.cur(), f=F();
    if(r.kind==='sound'){ const c=r.clip; return [naming(c,'c-name','Name of this sound'),plainSet(S('gain','Volume',0,2,1),c,'c-gain'),plainSet(beats('in','Fade in',c.len-c.out),c,'c-in',()=>draw()),plainSet(beats('out','Fade out',c.len-c.in),c,'c-out',()=>draw()),hint('How strongly the film follows the music is under Film.')]; }
    if(r.kind==='clip'){ const c=r.clip; return [who(),naming(c,'c-name','Name of this clip'),plainSet(beats('in','Fade in',c.len-c.out),c,'c-in',()=>draw()),plainSet(beats('out','Fade out',c.len-c.in),c,'c-out',()=>draw()),plainSet(S('pace','Speed',0,3,1),c,'c-pace'),el('h2',{},'Layers'),...V.layers().slice(1)]; }
    if(r.kind==='track'){ const t=r.track, i=f.tracks.indexOf(t), mv=d=>()=>{ f.tracks.splice(i+d,0,f.tracks.splice(i,1)[0]); Cut.commit(); UI.draw(); };
      return [who(),naming(t,'c-name','Name of this track'),UI.control(t,TRACK_PARAMS[0],'T'),el('div',{class:'pick'},el('span',{},'Expose over the tracks below as'),chips('Expose as',TRACK_BLENDS.map((b,n)=>[n,b]),t.blend,v=>{ t.blend=v; Cut.commit(); UI.draw(); },'T-blend')),
        hint('Cover hides what is underneath. The others are double exposures.'),el('div',{class:'acts'},el('button',{class:'btn',id:'T-up',disabled:!i,onclick:mv(-1)},'Move up'),el('button',{class:'btn',id:'T-down',disabled:i===f.tracks.length-1,onclick:mv(1)},'Move down'),el('button',{class:'btn',id:'T-del',disabled:f.tracks.length<2,onclick:Cut.remove},'Remove track'))]; }
    return [hint('Press a clip or a track on the timeline to change its picture.')];
  };
  let sure=false;
  V.film=()=>{
    const f=F(), after=()=>UI.draw(), pickOne=(label,k,opts)=>el('div',{class:'pick'},el('span',{},label),chips(label,opts,f[k],v=>{ f[k]=v; Cut.commit(); Cut.resize(); UI.draw(); },'f-'+k));
    const open=el('input',{type:'file',id:'open-film',accept:'.grains,.json',hidden:true,onchange:e=>{ const q=e.target.files[0]; e.target.value=''; if(q) Cut.unbundle(q); }});
    return [naming(f,'f-name','Name of the film'),
      pickOne('Shape','ratio',Object.keys(RATIOS).map(k=>[k,k])),pickOne('Frames a second','fps',RATES.map(v=>[v,String(v)])),pickOne('Beats in a bar','bar',[3,4,5,6,7].map(v=>[v,String(v)])),UI.control(f,FILM_PARAMS[0],'f'),
      el('h2',{},'Following the song'),plainSet(S('react','Reaction',0,2,1),f,'f-react'),plainSet(S('smooth','Smoothness',0,1,.45),f,'f-smooth'),
      hint(Sound.heard(f)?'To choose what follows what, press the wave beside any slider and pick Loudness, Bass, Mids, Highs or Hits.':'Drop a song on the Sound row and every clip starts to follow it.'),
      el('h2',{},'Keep it'),...Desktop?[hint(Desktop.file?`Saved as ${Desktop.file.name}, with your videos and songs inside it.`:'Not saved as a file yet. The app remembers it between visits, but only until you open another.'),
        el('div',{class:'acts'},[['save-film','Save',()=>Desktop.save()],['save-as','Save as',()=>Desktop.save(true)],['load-film','Open',()=>Desktop.open()],['new-film','New film',Desktop.fresh]].map(([id,t,f])=>el('button',{class:'btn',id,onclick:f},t)))]:[hint(Vault.kept?'The film is kept in this browser as you work. Save a copy to be safe, or to move it.':'This browser is not keeping the film. Save a copy before you close the page.'),
      el('div',{class:'acts'},el('button',{class:'btn',id:'save-film',onclick:()=>Export.keep()},'Save a copy'),open,el('button',{class:'btn',id:'load-film',onclick:()=>open.click()},'Open a film'),el('button',{class:'btn',id:'new-film',onclick:()=>{ if(!sure){ sure=true; UI.draw(); setTimeout(()=>{ sure=false; if($('new-film')) UI.draw(); },5000); } else { sure=false; Cut.clear(); } }},sure?'Clear this film?':'New film'))],
      el('h2',{},'While editing'),UI.choice('Detail','detail',[[0,'Auto'],[540,'Low'],[810,'Medium'],[1080,'High']]),hint('This changes only what you see here. Exports are always full size.'),
      el('h2',{},'Keys'),el('dl',{},[...Desktop?[['Ctrl S','Save, with Shift to save as'],['Ctrl O, N','Open, or start a new film'],['Ctrl Shift R','Export a video'],['Ctrl T','Add a track'],['F11','Whole screen']]:[],['Space','Play from the marker, or stop'],['Shift Space','Carry on from where it stopped'],['Ctrl X, C, V','Cut, copy, paste'],['Ctrl D','Duplicate'],['Delete','Delete what is highlighted'],['Ctrl E','Split'],['Ctrl A','Highlight everything'],['Ctrl L','Loop what is highlighted'],['Ctrl R','Rename'],['Left, right','Nudge, with Shift to highlight more'],['Ctrl drag','Copy a clip'],
        ['Ctrl Shift D','Duplicate time on every track'],['Ctrl Shift Delete','Delete time on every track'],['Ctrl I','Add empty time'],['A','Show automation'],['U','Automation for one track'],['B','Draw mode, or hold it for a moment'],['Alt drag a line','Bend it. Alt double-click straightens it'],['Alt while dragging','Ignore the grid'],['Shift while dragging','One direction only, and finer'],['Ctrl Delete','Clear a lane'],
        ['Ctrl 1, 2','Finer or coarser grid'],['Ctrl 3, 4, 5','Triplets, snap, fixed grid'],['Z, X','Zoom to what is highlighted, and back'],['W','See the whole film'],['Ctrl wheel, + and -','Zoom'],['0','Turn a clip or track off'],['S','Solo a track'],['Ctrl Alt F','Fade in and out'],['F','Full screen'],['Ctrl Z, Y','Undo, redo']].flatMap(([a,b])=>[el('dt',{},a),el('dd',{},b)]))];
  };
  // Show a stretch of the film across the whole window.
  function frame(a,b){ ppb=clamp((scroller.clientWidth-HEAD()-30)/Math.max(.25,b-a),.5,400); draw(); scroller.scrollLeft=a*ppb-15; ruler(); }
  const scale=(p,x)=>{ ppb=p; draw(); scroller.scrollLeft=x; ruler(); };
  return {init,draw,curves,wavePic,lane,head,HEAD,width,beatAt,toGrid,toEdges,grid,under,clipAt,frame,scale,hold,step:e=>snap&&!e?.altKey?grid():0,playhead,state,key,who,choose,fit,pic:pic_,clock,get ppb(){return ppb;},get box(){return scroller;}};
})();
