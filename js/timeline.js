// The timeline on screen: tracks, clips, curves, sound, the playhead, and the panel's timeline views.
const Timeline = (() => {
  const $=id=>document.getElementById(id), {el,slider,chips,svg,pic}=UI.kit;
  // Sizes are remembered between changes of the window. Asking the browser for them while drawing makes it lay the page out again each time.
  let headW=0, seenW=0; const HEAD=()=>headW||=innerWidth<760?128:188, seen=()=>seenW||=scroller.clientWidth;
  let ppb=20, snap=true, dens=0, fixed=null, trip=false, drag=null, scroller, inner, timeEl, buttons={}, lastDown={t:0}, waves=new Map();
  let follow=true, loose=false, braced=false;      // follow: the view goes with the playhead. loose: moved by hand since, so it stays put. braced: the loop brace is chosen, and keys move it
  const F=()=>Cut.film, sec=b=>b*60/F().bpm;
  const clock=b=>{ const s=sec(b), m=Math.floor(s/60); return `${m}:${(s-m*60).toFixed(1).padStart(4,'0')}`; };
  const long=b=>{ const bars=b/F().bar; return bars>=1&&Math.abs(bars-Math.round(bars))<.01?`${Math.round(bars)} ${Math.round(bars)===1?'bar':'bars'}`:`${(+bars.toFixed(2))} bars`; };
  // The grid follows the zoom, made finer or coarser with Ctrl 1 and Ctrl 2, or stays put with Ctrl 5.
  const STEPS=()=>{ const b=F().bar; return [.0625,.125,.25,.5,1,b,b*2,b*4,b*8,b*16,b*32]; };
  function grid(){ const S=STEPS(), i=fixed??clamp((S.findIndex(g=>g*ppb>=13)+S.length)%S.length+dens,0,S.length-1), g=S[i]; return trip&&g<F().bar?g*2/3:g; }
  const gridName=()=>{ const g=trip&&grid()<F().bar?grid()*1.5:grid(), b=F().bar; return g>=b?`${g/b} ${g/b===1?'bar':'bars'}`:`1/${Math.round(4/g)}${trip?' T':''}`; };
  function regrid(d){ if(d===0) fixed=fixed===null?STEPS().indexOf(trip&&grid()<F().bar?grid()*1.5:grid()):null; else if(fixed!==null) fixed=clamp(fixed+d,0,STEPS().length-1); else dens=clamp(dens+d,-4,4); draw(); UI.say(`Grid: ${gridName()}${d===0?fixed===null?', follows the zoom':', stays put':''}`); }
  const width=()=>Math.max(Math.max(filmEnd(F()),Marks.list.at(-1)?.at||0)+F().bar*8,(seen()-HEAD())/ppb);
  const toGrid=(b,e)=>snap&&!e?.altKey?Math.round(b/grid())*grid():b;
  function toEdges(b,skip,e){               // nearest of the grid, other clips' ends, markers, and the playhead
    if(!snap||e?.altKey) return b; let best=toGrid(b), d=Math.abs(best-b); const near=8/ppb;
    for(const c of allClips(F())) if(c!==skip) for(const x of [c.start,c.start+c.len]) if(Math.abs(x-b)<near&&Math.abs(x-b)<d+near*.4){ best=x; d=Math.abs(x-b)-near*.4; }
    for(const m of Marks.list) if(m!==skip&&Math.abs(m.at-b)<near&&Math.abs(m.at-b)<d+near*.4){ best=m.at; d=Math.abs(m.at-b)-near*.4; }
    for(const x of [Cut.T,Cut.mark]) if(!Cut.playing&&Math.abs(x-b)<near/2&&Math.abs(x-b)<d){ best=x; d=Math.abs(x-b); } return best;
  }

  // ---- drawing
  const ICON={play:'M4.5 2.5v11l9-5.5z',pause:'M5 3v10M11 3v10',rec:'M12.5 8a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z',home:'M3.5 3v10M13 3L6.5 8l6.5 5z',loop:'M12 5.5H5a3 3 0 000 6h7M9.8 3.2l2.4 2.3-2.4 2.3',undo:'M6 2.5L3 5.5l3 3M3 5.5h6.5a3.6 3.6 0 010 7.2H6',redo:'M10 2.5l3 3-3 3M13 5.5H6.5a3.6 3.6 0 000 7.2H10',
    split:'M8 1.5v13M5 5L2 8l3 3M11 5l3 3-3 3',dup:'M2.5 5.5h7v8h-7zM6 5.5v-3h7.5v8h-4',del:'M3 4.5h10M6.2 4.5v-2h3.6v2M4.5 4.5l.7 9h5.6l.7-9',auto:'M1.5 12.5L6 5l4 5.5 4.5-8',pencil:'M3 13l.8-3.4L11 2.4l2.6 2.6-7.2 7.2z',flag:'M4 14V2.5M4 3h8.5l-2.4 3 2.4 3H4',folds:'M4 6l4-3.5L12 6M4 10l4 3.5 4-3.5',fit:'M2 3v10M14 3v10M4.5 8h7M6.4 6l-2 2 2 2M9.6 6l2 2-2 2',full:'M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4',snap:'M3 2.5V8a5 5 0 0010 0V2.5M3 5h3M10 5h3M6 2.5V8a2 2 0 004 0V2.5',more:'M1.5 12.5L6 5l4 5.5 4.5-8'};
  // A toolbar button: a picture, a word where the picture is not enough, and a tip that names the key.
  const btn=(id,icon,tip,go,word,x={})=>buttons[id]=el('button',{id:'t-'+id,onclick:go,title:tip,'aria-label':word||tip.replace(/ \(.*/,''),...x},icon?svg(16,ICON[icon]):null,word?el('span',{},word):null);
  function init(){
    timeEl=el('output',{id:'t-time','aria-label':'Playhead',title:'Bar and beat, then minutes and seconds'});
    const bpm=el('input',{class:'field',id:'t-bpm',type:'number',min:30,max:300,step:'any','aria-label':'Tempo in beats a minute',onchange:e=>{ Cut.tempo(+e.target.value); e.target.value=+F().bpm.toFixed(2); }});
    $('dock').append(el('div',{id:'grip','aria-hidden':'true',title:'Drag to resize'}),
      el('div',{id:'tbar',role:'toolbar','aria-label':'Timeline'},
        el('div',{},btn('home','home','Back to the start (Home)',()=>goTo(0)),btn('play','play','Play from the cursor, or stop (Space). Shift Space carries on',()=>Cut.play()),btn('rec','rec','Record what you turn (R). Press it while playing to begin and end there',()=>Rec.toggle()),btn('loop','loop','Loop (Ctrl L)',()=>loop()),timeEl,el('label',{for:'t-bpm',class:'tempo'},'Tempo',bpm)),
        el('div',{},btn('split','split','Split (Ctrl E)',()=>Area.split(),'Split'),btn('dup','dup','Duplicate (Ctrl D)',()=>Area.duplicate(),'Duplicate'),btn('del','del','Delete (Delete)',()=>erase(),'Delete'),el('i',{class:'gap'}),
          btn('auto','auto','Show or hide automation (A)',()=>Lanes.toggleAll(),'Automation'),btn('pencil','pencil','Draw mode (B)',()=>pencil(!Lanes.pencil),'Draw'),btn('snap','snap','Stick to the grid (Ctrl 4). Hold Alt to ignore it',()=>{ snap=!snap; state(); },'Snap'),btn('grid',null,'Size of the grid',e=>{ const r=e.currentTarget.getBoundingClientRect(); UI.menu(r.left,r.bottom+4,[['Finer',()=>regrid(-1),false,'Ctrl 1'],['Coarser',()=>regrid(1),false,'Ctrl 2'],[trip?'Straight':'Triplets',()=>{ trip=!trip; draw(); },false,'Ctrl 3'],[fixed===null?'Keep this size':'Follow the zoom',()=>regrid(0),false,'Ctrl 5']]); },'1/4')),
        el('div',{},btn('undo','undo','Undo (Ctrl Z)',Cut.undo),btn('redo','redo','Redo (Ctrl Y)',Cut.redo),btn('out',null,'Zoom out (-)',()=>zoom(1/1.4),'\u2212'),btn('fit','fit','See the whole film, and back (W)',()=>fitWide()),btn('in',null,'Zoom in (+)',()=>zoom(1.4),'+'))),
      scroller=el('div',{id:'tl'},inner=el('div',{id:'tin'})));
    inner.addEventListener('pointerdown',down); inner.addEventListener('pointermove',e=>{ if(drag) return; Lanes.over(e); const r=e.target.closest('#rlane'); if(r) r.style.cursor=onMark(beatAt(e))?'ew-resize':'zoom-in'; }); inner.addEventListener('mousedown',e=>{ if(e.button===1) e.preventDefault(); }); inner.addEventListener('pointerleave',()=>Lanes.leave()); inner.addEventListener('contextmenu',rightClick); scroller.addEventListener('scroll',ruler,{passive:true});
    scroller.addEventListener('pointerdown',e=>{ if(e.target===scroller) loose=true; });
    let turned=0, over_=null; scroller.addEventListener('wheel',e=>{ if(e.ctrlKey||e.metaKey){ e.preventDefault(); return zoom(Math.exp(-e.deltaY*.004),e.clientX); } if(!e.altKey){ if(e.shiftKey||e.deltaX) loose=true; return; }
      e.preventDefault(); const id=e.target.closest('.rowt[id^=row-]')?.id.slice(4); if(!id||id==='film'||Lanes.isThin(id)) return; if(!turned) requestAnimationFrame(()=>{ const k=Math.exp(-turned*.0025); turned=0; heighten([over_],h=>h*k); }); over_=id; turned+=e.deltaY||e.deltaX||1e-6; },{passive:false});
    $('grip').addEventListener('pointerdown',e=>{ e.preventDefault(); const y=e.clientY, h=$('dock').offsetHeight; hold(m=>{ document.body.style.setProperty('--dock',clamp(h+y-m.clientY,150,innerHeight-210-$('chain').offsetHeight)+'px'); Cut.resize(); }); });
    addEventListener('resize',()=>{ headW=0; }); new ResizeObserver(()=>{ const w=scroller.clientWidth; if(w!==seenW){ seenW=w; if(Cut.on) curves(); } }).observe(scroller);
    dropping(); new ResizeObserver(()=>{ if(Cut.on){ Cut.resize(); draw(); } }).observe($('dock')); new ResizeObserver(()=>Cut.resize()).observe($('stage'));
  }
  const full=()=>{ if(document.fullscreenElement) document.exitFullscreen(); else ($('stage').requestFullscreen?.()??Promise.reject()).catch(()=>UI.say('Full screen is not available here')); };
  function zoom(k,x){ const box=scroller.getBoundingClientRect(), px=(x??box.left+HEAD()+Math.max(0,Cut.T*ppb-scroller.scrollLeft))-box.left-HEAD(), at=(scroller.scrollLeft+px)/ppb; ppb=clamp(ppb*k,.5,400); draw(); scroller.scrollLeft=at*ppb-px; ruler(); }
  function fit(){ ppb=clamp((scroller.clientWidth-HEAD()-24)/Math.max(F().bar*4,filmEnd(F())),.5,220); draw(); scroller.scrollLeft=0; }
  let wide=null; function fitWide(){ if(wide&&Math.abs(ppb-wide.at)<1e-6){ const z=wide; wide=null; return scale(z.ppb,z.x); } const was={ppb,x:scroller.scrollLeft}; fit(); wide={...was,at:ppb}; }          // the same key again goes back
  function goTo(b){ loose=false; Cut.seek(b); show(b); }

  // ---- how tall rows are. Kept with the film like folded rows, and nothing to undo.
  const TALL=60, rowIds=()=>{ const ids=(Area.area?.rows||[]).filter(id=>id==='sound'||F().tracks.some(t=>t.id===id)); if(ids.length) return ids; const r=Cut.cur(); return [r.track?.id||(r.kind==='sound'||Area.here==='sound'?'sound':F().tracks[0].id)]; };
  function heighten(ids,f){ Cut.view(()=>{ const H={...F().heights}; for(const id of ids){ const h=Math.round(clamp(f(H[id]||TALL,id),40,240)); if(Math.abs(h-TALL)<2) delete H[id]; else H[id]=h; } if(Object.keys(H).length) F().heights=H; else delete F().heights; }); }
  let tallWas=null; function fitTall(){                // every open row as tall as it takes to fill the timeline, and back
    const ids=[...F().tracks.map(t=>t.id),'sound'].filter(id=>!Lanes.isThin(id)), now=JSON.stringify(F().heights||{}); if(!ids.length) return; if(tallWas?.after===now){ const b=JSON.parse(tallWas.before); tallWas=null; return heighten(ids,(h,id)=>b[id]||TALL); }
    const all=[...inner.querySelectorAll('.rowt')].reduce((n,e)=>n+e.offsetHeight,0), mine=ids.reduce((n,id)=>n+$('row-'+id).offsetHeight,0), h=Math.floor((scroller.clientHeight-(all-mine)-2)/ids.length); heighten(ids,()=>h); tallWas={before:now,after:JSON.stringify(F().heights||{})}; }
  function stretch(e,id,twice){              // the lower edge of a row's name; Alt does every track
    e.preventDefault(); const ids=e.altKey?F().tracks.map(t=>t.id):[id], h0=$('row-'+id).offsetHeight; if(twice) return heighten(ids,()=>TALL); let h=h0;
    hold(m=>{ h=clamp(h0+m.clientY-e.clientY,40,240); ids.forEach(i=>{ if(!Lanes.isThin(i)) $('row-'+i).style.setProperty('--h',h+'px'); }); },()=>{ if(h!==h0) heighten(ids,()=>h); }); }
  function loop(){ if(Area.loop()) return; const L=F().loop, r=Cut.cur(); if(!L.on){ if(r.clip&&!(L.b>L.a)||L.b<=L.a){ L.a=r.clip?r.clip.start:toGrid(Cut.mark); L.b=L.a+(r.clip?r.clip.len:F().bar*4); } L.on=true; } else L.on=false; Cut.commit(); }

  function state(){
    const b=buttons, r=Cut.cur(); b.play.replaceChildren(svg(16,ICON[Cut.playing?'pause':'play'])); b.play.classList.toggle('solid',!Cut.playing); b.rec.setAttribute('aria-pressed',Rec.on); $('dock').classList.toggle('recording',Rec.on); b.auto.setAttribute('aria-pressed',Lanes.open.size>0); b.pencil.setAttribute('aria-pressed',Lanes.pencil); b.loop.setAttribute('aria-pressed',F().loop.on); b.snap.setAttribute('aria-pressed',snap);
    const some=Area.has(), whole=r.kind==='track'&&!Area.here; b.split.disabled=!some&&!Area.here; b.dup.disabled=!some&&!whole; b.del.disabled=!some&&!whole&&!Lanes.point&&!Marks.has; b.grid.querySelector('span').textContent=gridName(); b.undo.disabled=!Cut.canUndo; b.redo.disabled=!Cut.canRedo;
    if(document.activeElement!==$('t-bpm')) $('t-bpm').value=+F().bpm.toFixed(2); playhead(Cut.T,true);
  }
  const X=b=>(b*ppb).toFixed(1)+'px';
  // Clips are kept from one drawing to the next, and only what changed about them is touched: a film can hold hundreds.
  const made=new Map();
  function clipEl(c,kind){
    const r=Cut.cur(), on=r.clip===c, id=c.id, info=kind==='sound'?F().files.find(f=>f.id===c.file):F().files.find(f=>c.patch.layers.some(l=>l.file===f.id)&&f.gone), gone=info?.gone;
    let m=made.get(id); if(m?.kind!==kind) m=null; const words=gone?`${c.name} (file missing)`:c.name, look='clip '+kind+(on?' on':'')+(gone?' gone':'')+(c.off?' mute':''), size=[c.start,c.len,c.in,c.out,ppb].join(), q=kind==='clip'?Cut.pics.get(id):null, url=q?q.strip||q.url||(q.more?m?.url||'':''):'';
    if(!m){ const e=el('div',{id:'k-'+id,'data-id':id,tabindex:0,role:'button',onfocus:()=>{ if(!drag&&Cut.cur().clip?.id!==id&&$('k-'+id)?.matches(':focus-visible')) choose(kind,id); }},
      el(kind==='sound'?'canvas':'div',{class:'strip'}),el('div',{class:'fades'}),el('span'),
      el('b',{class:'trimL'}),el('b',{class:'trimR'}),el('b',{class:'fadeL'}),el('b',{class:'fadeR'})); made.set(id,m={e,kind}); }
    const e=m.e; if(e.className!==look){ e.className=look; e.setAttribute('aria-pressed',on); } if(m.words!==words) e.querySelector('span').textContent=m.words=words;
    if(m.url!==url){ m.url=url; e.querySelector('.strip').style.backgroundImage=url?`url(${url})`:''; } if(q?.tint&&m.tint!==q.tint) e.style.setProperty('--t',m.tint=q.tint);
    if(kind==='sound'){ const w=waveOf(c), had=e.querySelector('canvas'); if(w!==had) had.replaceWith(w); }
    if(m.size!==size||m.bar!==F().bar||m.name!==c.name||m.moved){ Object.assign(m,{size,bar:F().bar,name:c.name,moved:false}); place(e,c); e.setAttribute('aria-label',`${c.name}, starts at bar ${(c.start/F().bar+1).toFixed(2).replace(/\.?0+$/,'')}, ${long(c.len)}`); }
    return e;
  }
  function place(e,c){ const strip=e.querySelector('div.strip'); if(strip) strip.style.backgroundPositionX=(-c.lead*ppb).toFixed(1)+'px'; e.style.left=X(c.start); e.style.width=Math.max(4,c.len*ppb).toFixed(1)+'px';
    const i=c.in*ppb, o=c.out*ppb, w=c.len*ppb, sh=e.querySelector('.fades'); sh.style.background=`linear-gradient(to bottom right,rgb(0 0 0/.8) 49.6%,#0000 50%) 0 0/${i}px 100% no-repeat,linear-gradient(to bottom left,rgb(0 0 0/.8) 49.6%,#0000 50%) 100% 0/${o}px 100% no-repeat`;
    e.querySelector('.fadeL').style.left=clamp(i,0,w)+'px'; e.querySelector('.fadeR').style.right=clamp(o,0,w)+'px'; }
  const peaksOf=an=>an.peaks??=(()=>{ const d=an.buf.getChannelData(0), n=Math.ceil(an.buf.duration*100), s=an.buf.sampleRate/100, p=new Float32Array(n); let top=.02; for(let i=0;i<n;i++){ let m=0; for(let j=Math.floor(i*s),e=Math.min(d.length,j+s);j<e;j+=3) m=Math.max(m,Math.abs(d[j])); p[i]=m; top=Math.max(top,m); } return p.map(x=>x/top); })();
  function wavePic(id){ const p=peaksOf(Sound.get(id)), cv=el('canvas'), x=cv.getContext('2d'); cv.width=160; cv.height=90; x.fillStyle='#33292b'; x.fillRect(0,0,160,90); x.fillStyle='#d9b4a8'; for(let i=0;i<160;i+=2){ let m=0; for(let j=Math.floor(i/160*p.length),e=Math.max(j+1,(i+2)/160*p.length);j<e;j++) m=Math.max(m,p[j]||0); const h=Math.max(1,m*70); x.fillRect(i,45-h/2,1.4,h); } return cv.toDataURL(); }
  function waveOf(c){                        // the shape of the sound, redrawn only when it changes size
    const an=Sound.get(c.file); if(!an) return el('canvas'); const w=Math.min(6000,Math.max(2,Math.round(c.len*ppb))), H=(F().heights?.sound||TALL)-4, key=[c.id,w,H,c.lead.toFixed(3),c.len.toFixed(3),F().bpm].join(), had=waves.get(c.id); if(had?.key===key) return had.cv;
    const peaks=peaksOf(an);
    const cv=el('canvas'), x=cv.getContext('2d'); cv.width=w; cv.height=H; x.fillStyle='#d9b4a8';
    for(let i=0;i<w;i++){ const a=Math.floor((c.lead+sec(c.len)*i/w)*100), b=Math.max(a+1,Math.floor((c.lead+sec(c.len)*(i+1)/w)*100)); let m=0; for(let j=a;j<b;j++) m=Math.max(m,peaks[j]||0); const h=Math.max(1,m*(H-22)); x.fillRect(i,18+(H-20-h)/2,1,h); }
    waves.set(c.id,{key,cv}); return cv;
  }
  const lines=()=>{ let g=grid()*ppb; while(g<6) g*=2; return g; };
  const laneStyle=()=>`width:${X(width())};--beat:${lines()}px;--bar:${ppb*Math.max(F().bar,grid())}px`, lane=(attrs,...kids)=>el('div',{class:'lane',style:laneStyle(),...attrs},kids.flat());
  const head=(on,...kids)=>el('div',{class:'head'+(on?' on':'')},kids.flat());
  // While something is being dragged only the lanes change, so only they are drawn again.
  function curves(drawing){ if(!Cut.on||$('dock').hidden) return; Lanes.refresh(drawing===true); size(); }
  // The arrow that makes a row thin or opens it again. Alt-click does it to all of them.
  const arrow=(id,on,name,go,all)=>el('button',{class:'arrow',id,'aria-expanded':String(on),'aria-label':(on?'Fold ':'Unfold ')+name,'data-i':all?'row.fold':'lane.thin',onclick:e=>all&&e.altKey?Lanes.thinAll():go()},svg(12,on?'M2.5 6.5L6 10l3.5-3.5':'M4 4.5L7.5 8 4 11.5'));
  const rowArrow=(id,name)=>arrow('fr-'+id,!Lanes.isThin(id),name,()=>Lanes.thin([id],!Lanes.isThin(id)),true), slim=id=>Lanes.isThin(id)?' thin':'', edge=id=>Lanes.isThin(id)?null:el('i',{class:'rsz','data-h':id,'data-i':'row.height'});
  const autoBtn=t=>{ const id=t?.id||'film', on=Lanes.isOpen(t)&&!Lanes.isThin(id); return el('button',{class:'au'+(Lanes.marked(t)?' has':''),id:'au-'+id,'aria-expanded':String(on),'aria-label':`Automation for ${t?t.name:'the whole film'}`,title:'Automation',onclick:()=>Lanes.toggle(t)},svg(16,ICON.auto)); };
  // Puts these inside the box in this order, and leaves alone whatever is there already.
  function settle(box,want){ const kids=want.filter(Boolean), stay=new Set(kids); for(const e of [...box.childNodes]) if(!stay.has(e)) e.remove(); let at=box.firstChild; for(const k of kids){ if(k===at) at=at.nextSibling; else box.insertBefore(k,at); } }
  // Rows are kept the same way as clips, and only made again when something written on them changes.
  const kept=new Map();
  function row(id,says,make,on,kids){
    const t=id==='film'?null:says[0], now=[...says,Lanes.isThin(id),id!=='sound'&&Lanes.isOpen(t),id!=='sound'&&Lanes.marked(t)]; let had=kept.get(id); if(!had||had.now.some((x,i)=>x!==now[i])) kept.set(id,had={e:make(),now});
    const e=had.e, h=F().heights?.[id], lane=e.lastChild; h?e.style.setProperty('--h',h+'px'):e.style.removeProperty('--h'); e.firstChild.classList.toggle('on',on); e.querySelector('button.tname')?.setAttribute('aria-pressed',on);
    lane.className='lane'; lane.style.cssText=laneStyle(); settle(lane,kids); return e;
  }
  // Tab goes to one clip on each row, the chosen one or the first. Alt and the arrow keys go on from there.
  function stops(){ const now=Cut.cur().clip; for(const t of [...F().tracks,F().sound]){ const first=t.clips.includes(now)?now:t.clips.reduce((a,c)=>!a||c.start<a.start?c:a,null); for(const c of t.clips){ const m=made.get(c.id), v=c===first?0:-1; if(m&&m.e.tabIndex!==v) m.e.tabIndex=v; } } }
  function draw(){
    if(!Cut.on) return; const f=F(), r=Cut.cur(), focus=document.activeElement?.id, x=scroller.scrollLeft, y=scroller.scrollTop;
    const live=new Set(allClips(f).map(c=>c.id)); for(const k of made.keys()) if(!live.has(k)){ made.delete(k); waves.delete(k); }
    const on=new Set(lit(f)), none=!f.tracks.some(t=>t.clips.length), rows=f.tracks.map((t,i)=>row(t.id,[t,t.name,t.on,t.solo,on.has(t),i<8&&i],()=>el('div',{class:'rowt'+(on.has(t)?'':' off')+slim(t.id),id:'row-'+t.id},
      head(false,rowArrow(t.id,t.name),Midi.tag(el('button',{class:'sw',id:'sw-'+t.id,role:'switch','aria-checked':String(t.on),'aria-label':`Show ${t.name}`,'data-n':i<8?i+1:'','data-i':i<8?'row.on':undefined,onclick:()=>{ t.on=!t.on; Cut.commit(); }}),t,'on'),
        el('button',{class:'tname',id:'tn-'+t.id,'aria-pressed':'false',onclick:e=>e.detail===2?nameIt('track',t.id):choose('track',t.id)},t.name),t.solo?el('button',{class:'solo',id:'so-'+t.id,title:'Solo off (S)','aria-label':`Stop soloing ${t.name}`,onclick:()=>{ delete t.solo; Cut.commit(); }},'Solo'):null,autoBtn(t),edge(t.id)),
      el('div',{'data-track':t.id})),r.track===t&&r.kind==='track',[...t.clips.slice().sort((a,b)=>a.start-b.start).map(c=>clipEl(c,'clip')),none&&el('em',{},'Drag a preset, picture or file here')]));
    const s=row('sound',[f.sound,f.sound.on],()=>el('div',{class:'rowt sound'+(f.sound.on?'':' off')+slim('sound'),id:'row-sound'},head(false,rowArrow('sound','the sound'),el('button',{class:'sw',id:'sw-sound',role:'switch','aria-checked':String(f.sound.on),'aria-label':'Play the sound',onclick:()=>{ f.sound.on=!f.sound.on; Cut.commit(); }}),el('span',{class:'tname'},'Sound'),edge('sound')),
      el('div',{'data-sound':1})),false,[...f.sound.clips.slice().sort((a,b)=>a.start-b.start).map(c=>clipEl(c,'sound')),!f.sound.clips.length&&el('em',{},'Drop a song here and the film follows it')]);
    const m=row('film',[f],()=>el('div',{class:'rowt whole'+slim('film'),id:'row-film'},head(false,rowArrow('film','the whole film'),el('button',{class:'tname',id:'tn-film','aria-pressed':'false',onclick:()=>choose('film')},'Whole film'),autoBtn(null)),el('div',{'data-film':1})),r.kind==='film',[el('em',{},'Effects here cover everything')]);
    for(const k of kept.keys()) if(k!=='sound'&&k!=='film'&&!f.tracks.some(t=>t.id===k)) kept.delete(k); stops();
    const L=f.loop, brace=L.b>L.a?el('div',{id:'brace','data-i':'brace',class:(L.on?'on':'')+(braced?' chosen':''),style:`left:${X(L.a)};width:${X(L.b-L.a)}`},el('b',{class:'braceL'}),el('b',{class:'braceR'})):null;
    settle(inner,[el('div',{class:'rowt'+(Marks.list.length?' flagged':''),id:'ruler'},head(false,el('button',{class:'tname',id:'add-track',disabled:f.tracks.length>=16,onclick:()=>{ const t=Cut.newTrack(); Cut.select('track',t.id); Cut.commit(); UI.draw(); }},'Add a track'),
      Midi.tag(el('button',{class:'tool2',id:'add-mark','aria-label':'Add a marker','data-i':'marker.add',onclick:()=>Marks.add()},svg(16,ICON.flag)),'do','mark'),el('button',{class:'tool2',id:'tl-fold','aria-label':Lanes.allThin()?'Unfold every row':'Fold every row','data-i':'row.foldall',onclick:()=>Lanes.thinAll()},svg(16,ICON.folds))),el('div',{class:'lane',id:'rlane',style:`width:${X(width())}`},el('canvas',{id:'rcv'}),brace,Marks.flags(),el('div',{id:'mark'}))),...rows,s,m,...[Marks.lines()].flat(),$('phead')||el('div',{id:'phead'})]);
    curves(true); scroller.scrollLeft=x; scroller.scrollTop=y; if(focus&&$(focus)!==document.activeElement&&inner.contains($(focus))) $(focus).focus({preventScroll:true}); ruler(); state(); Midi.paint();
  }
  function size(){ inner.style.width=HEAD()+width()*ppb+'px'; inner.style.setProperty('--head',HEAD()+'px'); }
  function ruler(){                          // bar numbers, only for the part in view
    const cv=$('rcv'); if(!cv) return; const w=Math.max(50,seen()-HEAD()), h=32, d=Math.min(2,devicePixelRatio||1), left=scroller.scrollLeft, x=cv.getContext('2d'); cv.width=w*d; cv.height=h*d; cv.style.width=w+'px'; cv.style.left=left+'px';
    x.scale(d,d); x.font='13px Jost,sans-serif'; const bar=F().bar*ppb; let step=1; while(bar*step<54) step*=2;
    for(let n=Math.floor(left/bar/step)*step;n*bar<left+w;n+=step){ const X_=n*bar-left; x.fillStyle='#6b6162'; x.fillRect(X_,14,1,18); x.fillStyle='#b3aba6'; x.fillText(n+1,X_+5,29); }
  }
  function playhead(b,quiet){ const p=$('phead'); if(!p) return; const m=Cut.mark*ppb+'px', M=$('mark'); if(M.style.left!==m) M.style.left=m; p.style.transform=`translateX(${HEAD()+b*ppb}px)`; const n=Math.floor(b+1e-6), t=`${Math.floor(n/F().bar)+1}.${n%F().bar+1}  ${clock(b)}`; if(timeEl.textContent!==t) timeEl.textContent=t;
    if(Cut.playing&&!quiet&&!drag&&follow&&!loose){ const x=b*ppb-scroller.scrollLeft, w=seen()-HEAD(); if(x>w-20||x<0) scroller.scrollLeft=b*ppb-20; } }
  function pic_(id,q){ const m=made.get(id), url=q.strip||q.url; if(m?.kind!=='clip') return; if(url&&m.url!==url){ m.url=url; m.e.querySelector('.strip').style.backgroundImage=`url(${url})`; } if(q.tint&&m.tint!==q.tint) m.e.style.setProperty('--t',m.tint=q.tint); }

  // ---- hands
  function choose(kind,id){ Cut.select(kind,id); Area.clear(); if(!mark()) draw(); UI.scope(); }
  // Choosing something moves the highlight and nothing else, so the rows stay as they are. False if they have to be drawn again.
  function mark(){
    if(!Cut.on||Lanes.open.size) return false; const f=F(), r=Cut.cur(), rows=[...f.tracks.map(t=>[$('row-'+t.id),$('tn-'+t.id),r.kind==='track'&&r.track===t]),[$('row-film'),$('tn-film'),r.kind==='film']];
    if(rows.some(q=>!q[0])||inner.querySelectorAll('.rowt[id^=row-]').length!==f.tracks.length+2||allClips(f).some(c=>!made.get(c.id)?.e.isConnected)) return false;
    for(const [row,name,on] of rows){ row.firstChild.classList.toggle('on',on); name.setAttribute('aria-pressed',on); }
    for(const [id,m] of made){ const on=r.clip?.id===id; if(m.e.classList.contains('on')!==on){ m.e.classList.toggle('on',on); m.e.setAttribute('aria-pressed',on); } }
    stops(); state(); return true;
  }
  // Follows the pointer until it is let go. With roll, holding it at an edge of the timeline moves the view along.
  function hold(move,up,roll){ let last=null, first=null, raf=0; const near=(x,a,b)=>x<a+26?(x-a-26)/26:x>b-26?(x-b+26)/26:0;
    const along=()=>{ raf=requestAnimationFrame(along); if(!last) return; const q=scroller.getBoundingClientRect(), dx=near(last.clientX,q.left+HEAD(),q.right-8), dy=near(last.clientY,q.top+34,q.bottom-8), X=scroller.scrollLeft, Y=scroller.scrollTop;
      if(dx*(last.clientX-first.clientX)>0) scroller.scrollLeft+=clamp(dx,-1.5,1.5)*13; if(dy*(last.clientY-first.clientY)>0) scroller.scrollTop+=clamp(dy,-1.5,1.5)*7; if(scroller.scrollLeft!==X||scroller.scrollTop!==Y) move(last); }; if(roll) raf=requestAnimationFrame(along);
    const m=e=>{ if(!e.buttons&&e.pointerType!=='touch') return u(e); e.preventDefault(); first??=e; last=e; move(e); }, u=e=>{ cancelAnimationFrame(raf); removeEventListener('pointermove',m); removeEventListener('pointerup',u); removeEventListener('pointercancel',u); drag=null; up?.(e); }; addEventListener('pointermove',m,{passive:false}); addEventListener('pointerup',u); addEventListener('pointercancel',u); drag=true; }
  const beatAt=e=>Math.max(0,(e.clientX-scroller.getBoundingClientRect().left-HEAD()+scroller.scrollLeft)/ppb);
  const under=e=>document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('[data-track],[data-sound]')).find(Boolean);
  const onMark=b=>[Cut.mark,Cut.T].some(x=>Math.abs(b-x)*ppb<8), spot=b=>Lanes.place(b), tip=(e,t)=>Lanes.tip(e,t);
  function pan(e){                           // the hand: middle button, or Ctrl and Alt together
    e.preventDefault(); const x=scroller.scrollLeft+e.clientX, y=scroller.scrollTop+e.clientY; loose=true; document.body.classList.add('panning'); hold(m=>{ scroller.scrollLeft=x-m.clientX; scroller.scrollTop=y-m.clientY; },()=>document.body.classList.remove('panning')); }
  function rule(e,twice){                    // the ruler: a click goes there, a drag sideways moves along and up or down zooms, the playhead can be pulled
    e.preventDefault(); const at=beatAt(e), p0=ppb, left=scroller.getBoundingClientRect().left+HEAD(); if(twice) return Area.area?Area.zoom():fitWide();
    if(onMark(at)){ let went=false; return hold(m=>{ went=true; Cut.seek(beatAt(m)); tip(m,spot(Cut.mark)); },()=>{ tip(null,''); if(!went) Cut.seek(toEdges(at,null,e)); },true); }
    let last=null, raf=0, moved=false; const go=()=>{ raf=0; const dy=last.clientY-e.clientY, k=clamp(p0*Math.exp((dy-clamp(dy,-8,8))*.012),.5,400); if(k!==ppb){ ppb=k; draw(); } scroller.scrollLeft=at*ppb-(last.clientX-left); ruler(); };
    hold(m=>{ if(!moved&&Math.hypot(m.clientX-e.clientX,m.clientY-e.clientY)<4) return; if(!moved) document.body.classList.add('panning'); moved=loose=true; last=m; raf||=requestAnimationFrame(go); },()=>{ document.body.classList.remove('panning'); if(raf){ cancelAnimationFrame(raf); go(); } if(!moved){ loose=false; Cut.seek(toEdges(at,null,e)); } }); }
  function slip(e,r){                        // Shift and Alt: what is in the clip moves, the clip stays
    e.preventDefault(); const c=r.clip, sound=r.kind==='sound', k=sound?sec(1):1, was=c.lead, at=beatAt(e), max=sound?Math.max(was,(Sound.get(c.file)?.buf.duration||1e6)-sec(c.len)):1e5; if(Cut.cur().clip!==c||Area.area) choose(r.kind,c.id); let moved=false;
    hold(m=>{ let d=beatAt(m)-at; if(!moved&&Math.abs(d)*ppb<3) return; moved=true; if(snap) d=Math.round(d/grid())*grid(); c.lead=clamp(was-d*k,0,max); const n=$('k-'+c.id); place(n,c); made.get(c.id).moved=true; if(sound) n.querySelector('canvas').replaceWith(waveOf(c)); Cut.touch(); tip(m,`Starts ${(c.lead/k/F().bar).toFixed(2).replace(/\.?0+$/,'')} bars in`); },()=>{ tip(null,''); if(moved){ Cut.commit(); UI.draw(); } }); }
  // A name is typed where it stands. Tab keeps it and goes on to the next one.
  function nameIt(kind,id){
    const r=Cut.byId(id), o=kind==='track'?r.track:r.clip, at=kind==='track'?$('tn-'+id):$('k-'+id); if(!o||!at) return; at.closest('.rowt').scrollIntoView({block:'nearest'}); if(kind!=='track') show(o.start); choose(kind,id); $('rename')?.blur();
    const b=(kind==='track'?$('tn-'+id):$('k-'+id).querySelector('span')).getBoundingClientRect(), edge_=scroller.getBoundingClientRect().left+HEAD(), x=kind==='track'?b.left:Math.max(b.left,edge_); let over=false;
    const list=kind==='track'?F().tracks:(r.track?.clips||F().sound.clips).slice().sort((a,b)=>a.start-b.start), end=(ok,d)=>{ if(over) return; over=true; const v=inp.value.trim(), next=d&&list[list.indexOf(o)+d]; inp.remove(); scroller.removeEventListener('scroll',gone); if(ok&&v&&v!==o.name){ o.name=v; Cut.commit(); UI.draw(); } if(next) nameIt(kind,next.id); }, gone=()=>end(true);
    const inp=el('input',{class:'field',id:'rename',type:'text',maxlength:60,value:o.name,'aria-label':'Name',spellcheck:'false',style:`left:${x}px;top:${b.top+b.height/2-15}px;width:${Math.max(120,b.width-(x-b.left))}px`,onblur:()=>end(true),onkeydown:e=>{ e.stopPropagation(); if(e.key==='Enter') end(true); else if(e.key==='Escape') end(false); else if(e.key==='Tab'){ e.preventDefault(); end(true,e.shiftKey?-1:1); } }});
    document.body.append(inp); inp.focus({preventScroll:true}); inp.select(); requestAnimationFrame(()=>requestAnimationFrame(()=>{ if(!over) scroller.addEventListener('scroll',gone); })); }
  function unbrace(){ if(!braced) return false; braced=false; $('brace')?.classList.remove('chosen'); return true; }
  // With the loop brace chosen, the arrows move it, and with Ctrl change how long it is.
  function braceKey(k,cmd){ const L=F().loop, len=L.b-L.a, g=grid(), at=(a,b)=>{ L.a=Math.max(0,a); L.b=L.a+Math.max(.25,b); L.on=true; Cut.commit(); show(L.a); UI.say(`Loop ${spot(L.a)}, ${long(L.b-L.a)}`); };
    const f={arrowleft:()=>cmd?at(L.a,len-g>.2?len-g:len):at(L.a-g,len),arrowright:()=>cmd?at(L.a,len+g):at(L.a+g,len),arrowup:()=>cmd?at(L.a,len*2):at(L.a+len,len),arrowdown:()=>cmd?at(L.a,len/2):at(L.a-len,len),...(cmd?{}:{escape:unbrace,delete:()=>{ unbrace(); L.on=false; Cut.commit(); }})}[k==='backspace'?'delete':k]; f?.(); return !!f; }
  const loopEnd=(k,b)=>{ const L=F().loop, a={...L,[k]:b}; if(a.b<=a.a) a[k==='a'?'b':'a']=k==='a'?b+F().bar*4:Math.max(0,b-F().bar*4); if(a.b-a.a<.1) return; Object.assign(L,a,{on:true}); Cut.commit(); UI.say(`Loop ${spot(L.a)}, ${long(L.b-L.a)}`); };
  function down(e){
    if(Cut.busy) return; if(e.button===1||!e.button&&e.ctrlKey&&e.altKey) return pan(e); if(e.button) return; const t=e.target; if(!t.closest('#brace')) unbrace(); const rz=t.closest('.rsz'); if(t.closest('.head')&&!rz) return;
    const twice=lastDown.x!==undefined&&e.timeStamp-lastDown.t<380&&Math.hypot(e.clientX-lastDown.x,e.clientY-lastDown.y)<6; lastDown={t:e.timeStamp,x:e.clientX,y:e.clientY}; if(rz) return stretch(e,rz.dataset.h,twice);
    const flag=t.closest('.flag'); if(flag) return Marks.down(e,flag,twice); if(Marks.drop()){ inner.querySelector('.flag.on')?.classList.remove('on'); }
    const row=t.closest('.curve'); if(row) return Lanes.down(e,row,twice);
    const c=t.closest('.clip');
    if(c){                                   // the title bar and the ends belong to the clip; the rest of it is for time, as in Live
      const id=c.dataset.id, r=Cut.byId(id), row=r.kind==='sound'?'sound':r.track.id, title=t.closest('.clip>span'), edge=/trim|fade/.test(t.className); if(e.shiftKey&&e.altKey) return slip(e,r);
      if(title&&e.shiftKey){ e.preventDefault(); return Area.reach(r.clip,row); }
      if(title&&Area.covers(row,beatAt(e))){ e.preventDefault(); document.activeElement?.blur?.(); return Area.carry(e); }
      if(title||edge||e.pointerType==='touch') return grab(e,c,t);
      e.preventDefault(); document.activeElement?.blur?.(); if(Cut.cur().clip!==r.clip&&!e.shiftKey){ choose(r.kind,id); } return Area.sweep(e,row);
    }
    const b=t.closest('#brace'), L=F().loop;
    if(b){ e.preventDefault(); document.activeElement?.blur?.(); braced=true; b.classList.add('chosen'); const at=beatAt(e), a0=L.a, b0=L.b, side=t.className; return hold(m=>{ const d=beatAt(m)-at; if(side==='braceL') L.a=clamp(toEdges(a0+d,null,m),0,L.b-.25); else if(side==='braceR') L.b=Math.max(L.a+.25,toEdges(b0+d,null,m)); else { L.a=Math.max(0,toEdges(a0+d,null,m)); L.b=L.a+b0-a0; } b.style.left=X(L.a); b.style.width=X(L.b-L.a); tip(m,`${spot(L.a)}, ${long(L.b-L.a)}`); },()=>{ tip(null,''); Cut.commit(); },true); }
    if(!t.closest('.lane')) return; e.preventDefault();
    if(t.closest('.more')) return; const l=t.closest('[data-track],[data-sound]'); document.activeElement?.blur?.();
    if(t.closest('#rlane')) return rule(e,twice); if(t.closest('[data-film]')){ choose('film'); return Cut.place(toEdges(beatAt(e),null,e)); }
    if(!l) return; const id=l.dataset.track||'sound'; if(!e.shiftKey&&l.dataset.track&&(Cut.cur().kind!=='track'||Cut.cur().track.id!==id)){ Cut.select('track',id); if(!mark()) draw(); UI.scope(); } Area.sweep(e,id);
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
      const k=$('k-'+id); place(k,c); made.get(id).moved=true; if(isSound&&how!=='move') k.querySelector('canvas').replaceWith(waveOf(c)); Cut.touch();
      tip(m,how==='move'?`${spot(c.start)}, ${long(c.len)}`:how==='trimL'?`Starts ${spot(c.start)}, ${long(c.len)}`:how==='trimR'?`Ends ${spot(c.start+c.len)}, ${long(c.len)}`:how==='fadeL'?`Fade in ${c.in.toFixed(1)} beats`:`Fade out ${c.out.toFixed(1)} beats`);
    },m=>{ tip(null,''); if(moved){ if(how==='move'&&(m.ctrlKey||m.metaKey)) (isSound?F().sound.clips:r.track.clips).push({...structuredClone(was),id:uid()}); Cut.commit(); UI.draw(); }    // Ctrl leaves a copy where it was
      else if(how==='move'){ Area.at(isSound?'sound':r.track.id); if(Cut.mark<c.start||Cut.mark>=c.start+c.len) Cut.place(c.start); } },true);
  }
  const clipAt=e=>{ const b=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('.clip')).find(Boolean); return b&&Cut.byId(b.dataset.id); };
  function rightClick(e){                    // the same actions as the toolbar, where you are pointing
    if(Cut.busy) return; const t=e.target, box=t.closest('.clip'), lane_=t.closest('.curve'), row=t.closest('.rowt[id^=row-]'), inLane=t.closest('.lane'); let items=[];
    const flag=t.closest('.flag'); if(flag) items=Marks.menu(flag.dataset.m); else if(t.closest('#rlane')) items=[...Marks.rulerMenu(toEdges(beatAt(e),null,e)),'',['Loop starts here',()=>loopEnd('a',toEdges(beatAt(e),null,e))],['Loop ends here',()=>loopEnd('b',toEdges(beatAt(e),null,e))],[follow&&!loose?'Stop following the playhead':'Follow the playhead',followOn,false,'Ctrl Shift F'],['See the whole film',fitWide,false,'W']];
    else if(lane_) items=Lanes.menu(e,lane_);
    else if(inLane&&row&&Area.covers(row.id.slice(4),beatAt(e))) items=[...Area.menu(),...Area.timeMenu(),['Join',Area.join,false,'Ctrl J'],['Crop to this',Area.crop,false,'Ctrl Shift J'],['Zoom to this',Area.zoom,false,'Z']];
    else if(box){ const r=Cut.byId(box.dataset.id), c=r.clip, bar=F().bar, sound=r.kind==='sound'; choose(r.kind,c.id); Area.at(sound?'sound':r.track.id); const b=toEdges(beatAt(e),null,e); if(!t.closest('.clip>span')) Cut.place(b);
      items=[['Split here',Area.split,Cut.mark<=c.start||Cut.mark>=c.start+c.len,'Ctrl E'],...Area.menu(),[c.in||c.out?'Remove the fades':'Fade in and out',()=>Area.fades(c.in||c.out?0:bar),false,c.in||c.out?'Ctrl Alt Backspace':'Ctrl Alt F'],[c.off?'Turn back on':'Turn off',Area.mute,false,'0'],['Rename',()=>nameIt(r.kind,c.id),false,'Ctrl R'],...(sound?[]:[['Swap its preset',()=>UI.swap(),false,'Q']]),
        ...(sound?[['Bar starts at cursor',()=>Cut.barHere(c)],['Give the film its tempo',()=>Cut.follow(c)]]:[['Automate this track',()=>Lanes.toggle(r.track,true),false,'Shift A']])]; }
    else if(row){ const id=row.id.slice(4), tr=F().tracks.find(q=>q.id===id); if(tr){ choose('track',id); if(inLane){ Area.at(id); Cut.place(toEdges(beatAt(e),null,e)); } const i=F().tracks.indexOf(tr), mv=d=>()=>{ F().tracks.splice(i+d,0,F().tracks.splice(i,1)[0]); Cut.commit(); UI.draw(); };
        items=[...(inLane?[['Paste',Area.paste,!Area.full,'Ctrl V'],['Add empty time here',Area.addTime,false,'Ctrl I']]:[]),[Lanes.isOpen(tr)&&!Lanes.isThin(id)?'Hide automation':'Show automation',()=>Lanes.toggle(tr),false,'Shift A'],[Lanes.isThin(id)?'Unfold':'Fold',()=>Lanes.thin([id],!Lanes.isThin(id)),false,'U'],[Lanes.allThin()?'Unfold every row':'Fold every row',Lanes.thinAll,false,'Alt U'],['Rename',()=>nameIt('track',id),false,'Ctrl R'],[tr.solo?'Solo off':'Solo',Area.solo,false,'S'],['Duplicate track',Cut.copyTrack,F().tracks.length>=16],['Add a track',()=>$('add-track').click(),F().tracks.length>=16],['Move up',mv(-1),!i],['Move down',mv(1),i===F().tracks.length-1],['Remove track',Cut.remove,F().tracks.length<2]]; }
      else items=[...(id==='film'?[[Lanes.isOpen(null)&&!Lanes.isThin(id)?'Hide automation':'Show automation',()=>Lanes.toggle(null)]]:[]),[Lanes.isThin(id)?'Unfold':'Fold',()=>Lanes.thin([id],!Lanes.isThin(id)),false,'U'],[Lanes.allThin()?'Unfold every row':'Fold every row',Lanes.thinAll,false,'Alt U']]; }
    const ctl=t.closest('[data-map]'); if(ctl&&!lane_) items=[...Midi.items(...ctl.at),'',...items]; if(items.length){ e.preventDefault(); UI.menu(e.clientX,e.clientY,items); }
  }
  const files=e=>[...e.dataTransfer?.types||[]].includes('Files');
  function dropping(){                       // from the Add tab, or files from the computer
    const dock=$('dock'); let ghost=null; const clear=()=>{ ghost?.remove(); ghost=null; dock.querySelectorAll('.onto').forEach(x=>x.classList.remove('onto')); };
    const where=e=>{ const l=under(e); return {l,sound:!!l?.dataset.sound,track:l?.dataset.track&&F().tracks.find(t=>t.id===l.dataset.track),start:Math.max(0,toEdges(beatAt(e),null,e))}; };
    // An effect lands on the clip under it, or on the track or whole film if there is no clip there.
    const onto=e=>{ const at=document.elementsFromPoint(e.clientX,e.clientY), box=at.map(x=>x.closest?.('.clip.clip')).find(x=>x&&!x.classList.contains('sound')), row=at.map(x=>x.closest?.('.rowt[id^=row-]')).find(Boolean), id=row?.id.slice(4);
      return box?[box,Cut.byId(box.dataset.id)]:id==='film'?[row,{kind:'film'}]:row&&id!=='sound'?[row,Cut.byId(id)]:null; };
    const channel=e=>{ const row=document.elementsFromPoint(e.clientX,e.clientY).map(x=>x.closest?.('.rowt')).find(Boolean); let r=row; while(r&&!r.id) r=r.previousElementSibling; const id=r?.id.slice(4); return id==='film'?[r,{kind:'film'}]:r&&F().tracks.some(t=>t.id===id)?[r,Cut.byId(id)]:null; };   // a rack always goes on the track
    dock.addEventListener('dragover',e=>{ if(!Cut.on||Cut.busy||!UI.carry&&!files(e)||UI.carry?.mover) return; e.preventDefault(); e.dataTransfer.dropEffect='copy'; if(UI.carry?.fx||UI.carry?.rack){ const q=UI.carry.rack?channel(e):onto(e); if(!q?.[0].classList.contains('onto')) clear(); q?.[0].classList.add('onto'); return; } const w=where(e); if(!w.l){ return clear(); } ghost??=el('div',{class:'ghost'}); if(ghost.parentNode!==w.l) w.l.append(ghost); ghost.style.left=X(w.start); ghost.style.width=X(UI.carry?.len||F().bar*4); });
    dock.addEventListener('dragleave',e=>{ if(!dock.contains(e.relatedTarget)) clear(); });
    dock.addEventListener('drop',e=>{ if(!UI.carry&&!files(e)||Cut.busy||UI.carry?.mover){ clear(); return; } e.preventDefault(); if(UI.carry?.rack){ const q=channel(e), r=UI.carry.rack; UI.carry=null; clear(); if(q) Cut.addRack(r,q[1]); return; } if(UI.carry?.fx){ const q=onto(e), id=UI.carry.fx; clear(); if(q) Cut.addFx(id,q[1]); return; } const w=where(e); clear();
      const track=()=>w.track||(w.sound?undefined:Cut.newTrack());
      if(UI.carry){ const it=UI.carry; setTimeout(()=>{ UI.carry=null; }); const info=it.file&&F().files.find(f=>f.id===it.file); if(info&&w.sound&&!Sound.has(info.id)) return Cut.addFiles([new File([Cut.files.get(info.id).blob],info.name)],{sound:true,start:w.start}); Cut.add(it,w.sound&&info?{sound:true,start:w.start}:{track:info?.kind==='sound'?undefined:track(),start:w.start}); }
      else { const list=[...e.dataTransfer.files]; if(list.length===1&&/\.grains$|\.json$/i.test(list[0].name)) return openFilm(list[0]); Cut.addFiles(list,{sound:w.sound,track:w.track,start:w.start}); } });
    // A file dropped anywhere else in the window, also over the live visuals. Nothing dragged earlier may get in its way.
    addEventListener('dragenter',e=>{ if(files(e)) UI.carry=null; },true); addEventListener('dragover',e=>{ if(files(e)) e.preventDefault(); });
    addEventListener('drop',e=>{ if(!files(e)||e.defaultPrevented) return; e.preventDefault(); bring([...e.dataTransfer.files]); });
    addEventListener('dragend',()=>{ UI.carry=null; clear(); });
  }
  const openFilm=q=>Files.drop(q).then(ok=>{ if(ok) Splash.leave(); });
  async function bring(list){ if(!list.length) return; if(Splash.on&&!/\.grains$/i.test(list[0].name)) await new Promise(r=>Splash.leave(r));               // songs and videos live on the timeline, so from the live visuals it opens first
    if(!list.length) return; if(Cut.busy) return UI.say('Wait for the export to finish'); if(list.length===1&&/\.grains$/i.test(list[0].name)) return openFilm(list[0]);
    const live=!Cut.on; if(live){ await Cut.open(); if(!Cut.on) return; while(Cut.loading) await new Promise(r=>setTimeout(r,50)); }
    const had=Cut.film.sound.clips.length; await Cut.addFiles(list); if(live&&Cut.film.sound.clips.length>had) { const c=Cut.film.sound.clips.at(-1), t=Cut.songOf(c); UI.say(`${c.name} is on the timeline${t?.ok?` at ${Cut.bpmText(Cut.film.bpm)} beats a minute`:''}. Press Space to play it.`); };
  }
  let byHand=false;                         // after a mouse click, Space still means play
  addEventListener('pointerdown',()=>{ byHand=true; },true);
  const rename=()=>{ const r=Cut.cur(); if(r.kind!=='film') return nameIt(r.kind,(r.clip||r.track).id); UI.go('film'); $('f-name')?.focus(); $('f-name')?.select(); };
  const erase=()=>Marks.has?Marks.remove():Lanes.removePoint()||Area.remove();
  // G folds the row you last clicked in: a lane, a track, the sound or the whole film.
  function foldHere(){ const here=Area.here, lane=Area.inLane()&&!$('dock').querySelector(`.auto[data-key="${here}"].offer`), r=Cut.cur(), id=lane?here:r.track?.id||(r.kind==='sound'||here==='sound'?'sound':'film'); Lanes.thin([id],!Lanes.isThin(id)); }
  const pencil=v=>{ if(!Lanes.open.size) Lanes.toggleAll(); Lanes.pencil=v; state(); };
  // Some keys switch something on or off. Held down for longer than a tap, they do it only for that long.
  let held=null; const latch=(k,f,back=f)=>{ f(); held={k,back,t:performance.now()}; };      // from the end of the work to when the key really came up, so a tap on a busy computer is still a tap
  addEventListener('keyup',e=>{ if(e.key.toLowerCase()!==held?.k) return; const h=held; held=null; if(e.timeStamp-h.t>450) h.back(); });
  // From a clip to its track and back, as between Live's two views.
  function flip(to){ const r=Cut.cur(), t=r.track||F().tracks.find(t=>t.clips.some(c=>c.id===who.clip))||F().tracks.at(-1); if(Devices.shut) Devices.toggle(false); if((to||(r.kind==='clip'?'track':'clip'))==='track') return choose('track',t.id);
    const c=t.clips.find(c=>c.id===who.clip)||t.clips.find(c=>Cut.mark>=c.start&&Cut.mark<c.start+c.len)||t.clips[0]; c?choose('clip',c.id):UI.say('There is no clip on this track yet'); }
  // Alt and the arrow keys go from clip to clip: along a track, or to the nearest one on the next.
  function hop(d,up){ const r=Cut.cur(), rows=[...F().tracks,F().sound].filter(t=>t.clips.length), from=r.kind==='sound'||Area.here==='sound'?F().sound:r.track||F().tracks[0], sorted=t=>t.clips.slice().sort((a,b)=>a.start-b.start), at=r.clip?.start??Cut.mark; let c;
    if(up){ const all=[...F().tracks,F().sound]; let i=all.indexOf(from)+d; while(all[i]&&!all[i].clips.length) i+=d; c=all[i]&&sorted(all[i]).reduce((a,b)=>Math.abs(b.start-at)<Math.abs(a.start-at)?b:a); }
    else { const L=sorted(from), i=L.indexOf(r.clip); c=i>=0?L[i+d]:d>0?L.find(c=>c.start>=at-.01):L.findLast(c=>c.start<=at+.01); }
    if(!rows.length) return UI.say('There are no clips yet'); if(!c) return; choose(F().sound.clips.includes(c)?'sound':'clip',c.id); show(c.start); $('k-'+c.id)?.focus({preventScroll:true}); $('k-'+c.id)?.scrollIntoView({block:'nearest',inline:'nearest'}); }
  function followOn(){ follow=!follow||loose; loose=false; UI.say(follow?'The view follows the playhead':'The view stays where it is'); }
  const toEnd=()=>{ if(Cut.playing) return Cut.play(false); const w=Area.bounds; if(!w) return Cut.play(); Cut.place(w.a); Cut.play(true,false,w.b); };
  const flick=n=>()=>{ const t=F().tracks[n]; if(!t) return UI.say(`There is no track ${n+1}`); t.on=!t.on; Cut.commit(); UI.say(`${t.name} ${t.on?'on':'off'}`); };
  // Left and right fold the track whose name was pressed; anywhere else they nudge or move the cursor.
  const side=d=>{ const r=Cut.cur(); if(r.kind==='track'&&!Area.here&&!Area.area) return Lanes.thin([r.track.id],d<0); Area.nudge(d*grid()); };
  addEventListener('keydown',e=>{ if(e.key==='Alt'&&Cut.on) e.preventDefault(); });      // Alt is for bending and ignoring the grid, not the browser's menu
  // Keys follow Ableton Live. Names: c Ctrl, s Shift, a Alt, then the key.
  const KEYS={
    'c z':Cut.undo,'cs z':Cut.redo,'c y':Cut.redo,'c x':Area.cut,'c c':Area.copy,'c v':Area.paste,'c d':Area.duplicate,'c a':Area.all,'c e':Area.split,'c r':rename,'c j':Area.join,'cs j':Area.crop,
    'cs x':Area.cutTime,'cs c':Area.copyTime,'cs v':Area.pasteTime,'cs d':Area.doubleTime,'cs delete':Area.deleteTime,'cs backspace':Area.deleteTime,'c i':Area.addTime,
    'c l':()=>loop(),'cs l':Area.takeLoop,'c t':()=>$('add-track').click(),'ca f':()=>Area.fades(F().bar),'ca backspace':()=>Area.fades(0),'ca delete':()=>Area.fades(0),'c f10':()=>loopEnd('a',Cut.playing?toGrid(Cut.now()):Cut.mark),'c f11':()=>loopEnd('b',Cut.playing?toGrid(Cut.now()):Cut.mark),
    'c delete':()=>wipeLane(),'c backspace':()=>wipeLane(),' ?':()=>Learn.open('start'),'s ?':()=>Learn.open('start'),'c 1':()=>regrid(-1),'c 2':()=>regrid(1),'c 3':()=>{ trip=!trip; draw(); },'c 4':()=>{ snap=!snap; state(); UI.say(snap?'Snap on':'Snap off'); },'c 5':()=>regrid(0),
    ' delete':()=>erase(),' backspace':()=>erase(),' r':()=>Rec.toggle(),' f9':()=>Rec.toggle(),' f10':()=>{ if(!HELD.size) return UI.say('Nothing has been turned by hand'); HELD.clear(); Cut.touch(); UI.draw(); UI.say('Everything follows its automation again'); },
    ' a':()=>latch('a',()=>Lanes.toggleAll()),'s a':()=>Lanes.toggle(Cut.cur().track||null),'a a':()=>Lanes.toggleAll(true),' b':()=>latch('b',()=>pencil(!Lanes.pencil)),
    ' u':()=>foldHere(),' g':()=>foldHere(),'a u':()=>Lanes.thinAll(),'a g':()=>Lanes.thinAll(),'a +':()=>heighten(rowIds(),h=>h*1.3),'a =':()=>heighten(rowIds(),h=>h*1.3),'a -':()=>heighten(rowIds(),h=>h/1.3),' h':()=>fitTall(),' w':()=>fitWide(),
    ' m':()=>Marks.add(),'c arrowleft':()=>Marks.step(-1),'c arrowright':()=>Marks.step(1),' z':()=>latch('z',Area.zoom,Area.unzoom),' x':Area.unzoom,' s':()=>latch('s',Area.solo),' 0':Area.mute,' l':()=>loop(),' f':()=>full(),' q':()=>UI.swap(),
    ' home':()=>goTo(0),' end':()=>goTo(filmEnd(F())),'cs f':followOn,'as f':followOn,' +':()=>zoom(1.4),' =':()=>zoom(1.4),' -':()=>zoom(1/1.4),
    ' escape':()=>{ if(Marks.drop()) draw(); else if(Lanes.point) Lanes.unpick(); else if(Area.area){ Area.at(Area.here); } else choose('film'); },
    ' arrowleft':()=>side(-1),' arrowright':()=>side(1),'s arrowleft':()=>Area.nudge(-grid(),true),'s arrowright':()=>Area.nudge(grid(),true),'a arrowleft':()=>hop(-1),'a arrowright':()=>hop(1),'a arrowup':()=>hop(-1,true),'a arrowdown':()=>hop(1,true),' arrowup':()=>Area.step(-1),' arrowdown':()=>Area.step(1),
    'cs  ':()=>Cut.place(Cut.T),'c  ':toEnd,' f12':()=>flip(),'ca 3':()=>flip('clip'),'ca 4':()=>flip('track'),
  };
  for(let n=1;n<9;n++) if(window.grainsDesktop||n!==5) KEYS[' f'+n]=()=>latch('f'+n,flick(n-1));        // in a browser F5 loads the page again
  const wipeLane=()=>{ const L=Area.lanes()[0]||$('dock').querySelector(`.auto[data-key="${Area.here}"] .curve`)?.lane; if(L) Lanes.clear(L.t,L.key); };
  function key(e,typing){
    if(Cut.busy||typing) return; const t=e.target, cmd=e.ctrlKey||e.metaKey, k=e.key==='+'?'+':cmd&&e.altKey&&/^(Digit\d|Key[A-Z])$/.test(e.code)?e.code.slice(-1).toLowerCase():e.key.toLowerCase(), sh=e.shiftKey&&k!=='+';      // with Ctrl and Alt some keyboards type another character
    if(k===' '&&!cmd&&!e.altKey){ if(t.tagName==='BUTTON'&&!byHand||t.tagName==='SELECT'&&!byHand) return; e.preventDefault(); if(!e.repeat) Cut.play(undefined,sh); return; }
    if(!cmd&&(t.type==='range'&&/^arrow|^home|^end|^page/.test(k)||t.closest?.('[role=tablist]')&&/^arrow/.test(k)||t.tagName==='SELECT')) return;
    if(!cmd&&t.type==='range'&&(k==='delete'||k==='backspace')){ e.preventDefault(); t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true})); return; }     // back to the usual setting
    if(braced&&!sh&&!e.altKey&&braceKey(k,cmd)) return e.preventDefault(); if(k==='f12'&&!Desktop) return;                    // the browser's own
    const f=KEYS[(cmd?'c':'')+(e.altKey?'a':'')+(sh?'s':'')+' '+k]; if(!f) return; e.preventDefault(); if(e.repeat&&!(/arrow|^[ydv+=-]$/.test(k)||k==='z'&&cmd)) return; f();
  }

  // ---- panel views
  const V=UI.views, hint=t=>el('p',{class:'hint'},t), plainSet=(s,o,id,after)=>{ const sl=slider(id,s,()=>o[s.k],v=>o[s.k]=v,after); return el('div',{class:'row plain'},el('label',{for:id},s.label),el('div',{class:'sl'},sl.inp),sl.out); };
  const naming=(o,id,label)=>el('input',{class:'field',id,type:'text',maxlength:60,'aria-label':label,value:o.name,onchange:e=>{ o.name=e.target.value.trim()||o.name; Cut.commit(); }});
  const beats=(k,label,max)=>S(k,label,0,Math.max(.01,max),0,{fmt:v=>v<.02?'None':`${v.toFixed(1)} b`});
  function who(){                            // which part of the film the panel is changing
    const r=Cut.cur(), opts=[]; if(r.kind==='clip') opts.push(['clip',r.clip.name]); if(r.track) opts.push(['track',r.track.name]); opts.push(['film','Whole film']);
    const home=r.kind==='clip'?r.clip.id:who.clip; if(r.kind==='clip') who.clip=r.clip.id; else if(r.kind==='track'&&home&&r.track.clips.some(c=>c.id===home)) opts.unshift(['clip',Cut.byId(home).clip.name]);
    return el('div',{class:'who'},chips('Change',r.kind==='sound'?[['sound',r.clip.name],...opts]:opts,r.kind,v=>{ if(v!=='sound') choose(v,v==='clip'?home:r.track?.id); },'who'));
  }
  const KEYLIST=()=>[
    ['Find your way'],['Tab','Between Live and the timeline'],...(Desktop?[['Shift Tab, F12','Between a clip and its track']]:[['Shift Tab','Between a clip and its track']]),['Ctrl F','Search the browser. Arrows choose, Enter adds'],['Ctrl Alt B','Show or hide the browser'],['Ctrl Alt L','Show or hide the devices'],['Q','Swap the preset in a clip'],['Ctrl ,','Settings'],['F11','Full window'],['F','The picture alone, full screen'],
    ['Play'],['Space','Play from the cursor, or stop'],['Shift Space','Carry on from where it stopped'],['Ctrl Space','Play what is highlighted'],['Home, End','The start and the end'],['F9 or R','Record what you turn'],['F10','Back to the automation'],['Ctrl Shift F','Follow the playhead'],['Ctrl L','Loop what is highlighted'],['Ctrl F10, F11','Loop starts or ends at the cursor'],['Ctrl M','Link knobs and pads'],
    ['Look around'],['Drag the ruler','Down or up zooms, sideways moves along'],['Ctrl Alt drag','Move the view about'],['Ctrl wheel, + and -','Zoom'],['Z, X','Zoom to what is highlighted, and back'],['W, H','Fit the width or the height, and back'],['Alt + and -, Alt wheel','Taller or lower tracks'],['Ctrl 1, 2','Finer or coarser grid'],['Ctrl 3, 4, 5','Triplets, snap, fixed grid'],
    ['Clips'],['Ctrl X, C, V','Cut, copy, paste'],['Ctrl D','Duplicate'],['Delete','Delete what is highlighted'],['Ctrl E','Split'],['Ctrl J','Join pieces of one clip'],['Ctrl Shift J','Crop to what is highlighted'],['Ctrl R','Rename. Tab goes on to the next'],['0','Turn a clip off'],['Ctrl Alt F','Fade in and out'],['Ctrl A','Highlight everything'],['Left, right','Nudge, with Shift to highlight more'],['Alt and arrows','Go from clip to clip, and track to track'],['Ctrl drag','Copy a clip'],['Shift Alt drag','Move what is inside a clip'],['Alt while dragging','Ignore the grid'],
    ['Tracks'],['Ctrl T','Add a track'],['F1 to F8','Tracks on or off'],['S','Solo a track'],['U','Fold or unfold a track'],['Alt U','Fold or unfold every track'],['Ctrl G','Group effects into a rack'],['Ctrl Shift G','Take a rack apart'],
    ['Automation'],['A','Show automation'],['Shift A','Automation for one track'],['B','Draw mode'],['Click a line','Add a point. Drag to place it'],['Double-click a point','Take it away, or choose it and press Delete'],['Alt drag a line','Bend it. Alt double-click straightens it'],['Ctrl drag a line','Move the stretch between two points'],['Shift while dragging','One direction only, and finer'],['Ctrl Delete','Clear a lane'],
    ['Time and markers'],['Ctrl Shift D','Duplicate time on every track'],['Ctrl Shift Delete','Delete time on every track'],['Ctrl I','Add empty time'],['M','Add a marker at the cursor, or as it plays'],['Ctrl left, right','Go to the last or next marker'],
    ['The film'],['Ctrl S','Save, with Shift to save as'],['Ctrl O','Open a film'],...Desktop?[['Ctrl N','Start a new film'],['Ctrl Shift R','Export a video'],['Ctrl + and -','Make everything larger or smaller']]:[],['Ctrl Z, Y','Undo, redo'],
    ['Hold A, B, S, Z or F1 to F8','Only for as long as you hold it']];
  V.film=()=>{
    const f=F(), after=()=>UI.draw(), pickOne=(label,k,opts)=>el('div',{class:'pick'},el('span',{},label),chips(label,opts,f[k],v=>{ f[k]=v; Cut.commit(); Cut.resize(); UI.draw(); },'f-'+k));
    return [naming(f,'f-name','Name of the film'),
      el('div',{class:'acts',style:'margin:8px 0 4px'},[['save-film',Files.real?'Save':'Save a copy',()=>Files.save()],...(Files.real?[['save-as','Save as',()=>Files.save(true)]]:[]),['load-film','Open',()=>Files.open()],['new-film','New film',()=>Files.fresh()]].map(([id,t,go])=>el('button',{class:'btn',id,onclick:go},t))),
      hint(!Files.real?'Kept in this browser as you work. Save a copy to be safe, or to move it.':Files.file?`Saved as ${Files.file.name}, with your videos and songs inside it.`:'Kept as you work. Save it as a file to be safe, or to move it to another computer.'),
      pickOne('Shape','ratio',Object.keys(RATIOS).map(k=>[k,k])),pickOne('Frames a second','fps',RATES.map(v=>[v,String(v)])),pickOne('Beats in a bar','bar',[3,4,5,6,7].map(v=>[v,String(v)])),
      el('h2',{},'Following the song'),el('div',{class:'pick'},el('span',{},'Follow the song'),chips('Follow the song',[[1,'On'],[0,'Off']],f.deaf?0:1,v=>{ if(v) delete f.deaf; else f.deaf=true; Cut.commit(); UI.draw(); },'f-ears')),plainSet(S('react','Reaction',0,2,1),f,'f-react'),plainSet(S('smooth','Smoothness',0,1,.45),f,'f-smooth'),
      hint(Sound.heard(f)?'To choose what follows what, press the wave beside any dial and pick Loudness, Bass, Mids, Highs or Hits, or Nothing to keep it still. A clip or track can be switched off by itself: choose it and press Follows the sound at the left of the strip.':'Drop a song on the Sound row and every clip starts to follow it.'),
      el('h2',{},'While editing'),UI.choice('Detail','detail',[[0,'Auto'],[540,'Low'],[810,'Medium'],[1080,'High']]),hint('This changes only what you see here. Exports are always full size.'),
      el('button',{class:'btn',id:'film-keys',style:'margin-top:20px',onclick:()=>Learn.open('keys')},'See all the keys')];
  };
  // Show a stretch of the film across the whole window.
  function frame(a,b){ ppb=clamp((scroller.clientWidth-HEAD()-30)/Math.max(.25,b-a),.5,400); draw(); scroller.scrollLeft=a*ppb-15; ruler(); }
  function show(b){ const x=b*ppb-scroller.scrollLeft, w=seen()-HEAD(); if(x<0||x>w-60){ scroller.scrollLeft=Math.max(0,b*ppb-w*.2); ruler(); } }
  const scale=(p,x)=>{ ppb=p; draw(); scroller.scrollLeft=x; ruler(); };
  return {init,draw,curves,wavePic,lane,head,HEAD,width,beatAt,toGrid,toEdges,grid,under,clipAt,frame,show,scale,arrow,hold,step:e=>snap&&!e?.altKey?grid():0,playhead,state,key,who,choose,fit,full,loop,KEYLIST,pic:pic_,clock,files,flip,tip:(e,t)=>Lanes.tip(e,t),spot:b=>Lanes.place(b),long,nameIt,latch,get byHand(){return byHand;},set byHand(v){ byHand=v; },get ppb(){return ppb;},get box(){return scroller;}};
})();
