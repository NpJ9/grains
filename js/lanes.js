// Automation: lanes under a track where any control can be drawn over time.
// A lane is one control. For a control inside clips, the lane shows it for every clip on the track that has it.
//   key: {in:'track'|'fx'|'clipfx'|'scene', id, k}   in what, which effect or picture, which control
const Lanes = (() => {
  const $=id=>document.getElementById(id), {el,frac,unfrac,show,svg}=UI.kit, NS='http://www.w3.org/2000/svg', H=78, PAD=9;
  const open=new Set(), chosen=new Map();    // track ids (or 'film') showing lanes; the control each one is offering
  let pencil=false, tip=null;
  const same=(a,b)=>a&&b&&a.in===b.in&&a.id===b.id&&a.k===b.k, idOf=t=>t?.id||'film', find=id=>id==='film'?null:Cut.film.tracks.find(t=>t.id===id);

  // ---- which controls there are
  const fxSpecs=id=>[SWITCH,...EFFECTS[id].params];
  const specOf=key=>key.in==='track'?(key.id==='film'?FILM_PARAMS:TRACK_PARAMS)[0]:key.in==='scene'?layerSpecs({scene:key.id}).find(s=>s.k===key.k):fxSpecs(key.id).find(s=>s.k===key.k);
  const partOf=(key,t)=>key.in==='track'?(t?t.name:'Whole film'):key.in==='scene'?SCENES[key.id].name:EFFECTS[key.id].name;
  function parts(t){                         // the first menu: [group, [[key without control, name]]]
    const inClips=new Map(), scenes=new Map();
    if(t) for(const c of t.clips){ c.patch.fx.forEach(f=>{ if(f.on||f.a) inClips.set(f.id,1); }); c.patch.layers.forEach(l=>scenes.set(l.scene,1)); }
    const list=t?t.fx:Cut.film.fx, eff=list.map(f=>[{in:'fx',id:f.id},EFFECTS[f.id].name+(f.on?'':' (off)')]);
    return [[t?'This track':'Whole film',[[{in:'track',id:t?'track':'film'},t?'Track':'Film'],...eff.filter((_,i)=>list[i].on),...eff.filter((_,i)=>!list[i].on)]],
      ...(scenes.size?[['Pictures in its clips',[...scenes.keys()].map(id=>[{in:'scene',id},SCENES[id].name])]]:[]),
      ...(inClips.size?[['Effects in its clips',[...inClips.keys()].map(id=>[{in:'clipfx',id},EFFECTS[id].name])]]:[])];
  }
  const controls=(key)=>key.in==='track'?(key.id==='film'?FILM_PARAMS:TRACK_PARAMS):key.in==='scene'?layerSpecs({scene:key.id}):fxSpecs(key.id);
  function spans(key,t){                     // the stretches of time a lane covers, and what each one changes
    const s=specOf(key), end=Timeline.width();
    if(key.in==='track') return [{o:t||Cut.film,s,from:0,to:end,off:0}];
    if(key.in==='fx') return [{o:(t?t.fx:Cut.film.fx).find(f=>f.id===key.id),s,from:0,to:end,off:0}];
    return (t?.clips||[]).map(c=>({c,o:key.in==='scene'?c.patch.layers.find(l=>l.scene===key.id):c.patch.fx.find(f=>f.id===key.id)})).filter(q=>q.o&&(key.in==='scene'||q.o.on||q.o.a))
      .map(({c,o})=>({o,s,clip:c,from:c.start,to:c.start+c.len,off:c.start-c.lead}));
  }
  function drawn(t){                         // controls on this track that already have automation
    const out=[], add=(key,o)=>{ for(const s of controls(key)) if(o.a?.[s.k]&&!out.some(q=>same(q,{...key,k:s.k}))) out.push({...key,k:s.k}); };
    add({in:'track',id:t?'track':'film'},t||Cut.film); (t?t.fx:Cut.film.fx).forEach(f=>add({in:'fx',id:f.id},f));
    if(t) for(const c of t.clips){ c.patch.layers.forEach(l=>add({in:'scene',id:l.scene},l)); c.patch.fx.forEach(f=>add({in:'clipfx',id:f.id},f)); }
    return out;
  }
  function keyFor(o){                        // which lane a control in the panel belongs to
    const f=Cut.film; if(o===f) return [null,{in:'track',id:'film'}]; if(f.fx.includes(o)) return [null,{in:'fx',id:o.id}];
    for(const t of f.tracks){ if(o===t) return [t,{in:'track',id:'track'}]; if(t.fx.includes(o)) return [t,{in:'fx',id:o.id}];
      for(const c of t.clips){ if(c.patch.layers.includes(o)) return [t,{in:'scene',id:o.scene}]; if(c.patch.fx.includes(o)) return [t,{in:'clipfx',id:o.id}]; } }
    return null;
  }

  // ---- showing and hiding
  const marked=t=>drawn(t).length>0, isOpen=t=>open.has(idOf(t));
  function toggle(t,on=!isOpen(t)){ on?open.add(idOf(t)):open.delete(idOf(t)); Timeline.draw(); if(on) reveal(t); }
  function toggleAll(){                      // with nothing chosen, start on the track that has clips
    let show=null; if(open.size) open.clear(); else { const f=Cut.film, r=Cut.cur(); show=r.track||f.tracks.findLast(t=>t.clips.length)||(r.kind==='film'?null:f.tracks.at(-1));
      [...f.tracks,null].filter(marked).forEach(t=>open.add(idOf(t))); open.add(idOf(show)); if(r.kind==='film'&&f.fx.some(q=>q.on)) open.add('film'); }
    Timeline.draw(); if(open.size) reveal(show); }
  // Bring a lane into view, moving up and down only.
  function into(e){ const b=Timeline.box; if(!e||!b) return; const r=e.getBoundingClientRect(), q=b.getBoundingClientRect(), top=q.top+34; if(r.bottom>q.bottom) b.scrollTop+=Math.min(r.bottom-q.bottom,r.top-top); else if(r.top<top) b.scrollTop-=top-r.top; }
  const reveal=t=>into($('row-'+idOf(t))?.nextElementSibling);
  // From the panel: put this control on a lane, ready to draw.
  function automate(o,k){ const q=keyFor(o); if(!q) return; const [t,part]=q, key={...part,k}; open.add(idOf(t)); if(!drawn(t).some(d=>same(d,key))) chosen.set(idOf(t),key); Timeline.draw(); const row=$('dock').querySelector(`.auto[data-key="${name(t,key)}"]`); into(row); row?.classList.add('flash'); }
  // Touching a control while its lanes are open brings it up, so it can be drawn straight away.
  function touched(o,k){ const q=keyFor(o); if(!q||!open.has(idOf(q[0]))) return; const key={...q[1],k}; if(drawn(q[0]).some(d=>same(d,key))||same(chosen.get(idOf(q[0])),key)) return; chosen.set(idOf(q[0]),key); refresh(); }
  function clear(t,key){ for(const q of spans(key,t)) if(q.o.a?.[key.k]){ delete q.o.a[key.k]; if(!Object.keys(q.o.a).length) delete q.o.a; } Cut.commit(); UI.draw(); }
  const name=(t,key)=>[idOf(t),key.in,key.id,key.k].join('-');

  // ---- drawing the lanes
  const Y=(s,v)=>PAD+(1-frac(s,v))*(H-PAD*2), V=(s,y)=>{ const v=unfrac(s,clamp(1-(y-PAD)/(H-PAD*2),0,1)); return stepped(s)?Math.round(v):v; };
  const node=(tag,a)=>{ const e=document.createElementNS(NS,tag); for(const k in a) e.setAttribute(k,a[k]); return e; };
  const words=(s,v)=>s.opts?s.opts[Math.round(v)]:show(s,v);
  function menus(t,key){                     // choose an effect, then one of its controls
    const id=idOf(t), P=parts(t), part=P.flatMap(g=>g[1]).findIndex(q=>q[0].in===key.in&&q[0].id===key.id), flat=P.flatMap(g=>g[1]); let n=0;
    const set=k=>{ chosen.set(id,k); refresh(); };
    return [el('select',{id:'au-part-'+id,'aria-label':'What to automate',onchange:e=>{ const q=flat[+e.target.value][0]; const list=controls(q); set({...q,k:(list.find(s=>s.k!=='on')||list[0]).k}); }},
        P.map(([g,list])=>el('optgroup',{label:g},list.map(([,name])=>{ const i=n++; return el('option',{value:i,selected:i===part},name); })))),
      el('select',{id:'au-ctl-'+id,'aria-label':'Which control',onchange:e=>set({...key,k:e.target.value})},controls(key).map(s=>el('option',{value:s.k,selected:s.k===key.k},s.label)))];
  }
  function row(t,key,fixed){
    const s=specOf(key), wrap=Timeline.lane({class:'lane curve'}), list=spans(key,t), w=Timeline.width(), X=b=>(b*Timeline.ppb).toFixed(1), g=node('svg',{width:(w*Timeline.ppb).toFixed(),height:H}); wrap.append(g);
    let last=0;
    list.slice().sort((a,b)=>a.from-b.from).forEach((q,n)=>{
      if(q.from>last+.01) wrap.append(el('i',{class:'outside',style:`left:${X(last)}px;width:${X(q.from-last)}px`})); last=Math.max(last,q.to);
      const pts=q.o.a?.[s.k], base=s===SWITCH?(q.o.on?1:0):q.o.p[s.k], P=pts?[[q.from,curve(pts,q.from-q.off,s)],...pts.filter(p=>p[0]+q.off>q.from&&p[0]+q.off<q.to).map(p=>[p[0]+q.off,p[1]]),[q.to,curve(pts,q.to-q.off,s)]]:[[q.from,base],[q.to,base]];
      let d=''; P.forEach(([x,v],i)=>{ d+=i?(stepped(s)?`H${X(x)}V${Y(s,v).toFixed(1)}`:`L${X(x)} ${Y(s,v).toFixed(1)}`):`M${X(x)} ${Y(s,v).toFixed(1)}`; });
      if(pts) g.append(node('path',{class:'fill',d:`${d}V${H}H${X(q.from)}Z`})); g.append(node('path',{class:pts?'line':'line idle',d}));
      pts?.forEach((p,i)=>{ const x=p[0]+q.off; if(x<q.from-.01||x>q.to+.01) return; const c=node('g',{class:'dot','data-n':list.indexOf(q),'data-i':i,transform:`translate(${X(x)} ${Y(s,p[1]).toFixed(1)})`}); c.append(node('circle',{r:12,class:'grab'}),node('circle',{r:4.5})); g.append(c); });
    });
    if(last<w) wrap.append(el('i',{class:'outside',style:`left:${X(last)}px;right:0`}));
    wrap.append(el('span',{class:'ends'},el('span',{},words(s,s.max)),el('span',{},words(s,s.min))));
    if(!fixed&&!list.some(q=>q.o.a?.[s.k])) wrap.append(el('em',{},list.length?'Click here to add the first point':'No clip on this track has this'));
    wrap.lane={t,key,s,list};
    return el('div',{class:'rowt auto'+(fixed?'':' offer'),'data-key':name(t,key)},Timeline.head(false,fixed?[el('div',{class:'what'},el('span',{},partOf(key,t)),el('b',{},s.label)),
      el('button',{class:'x','aria-label':`Clear automation for ${s.label}`,title:'Clear this automation',onclick:()=>clear(t,key)},svg(16,'M4 4l8 8M12 4l-8 8'))]:el('div',{class:'menus'},menus(t,key))),wrap);
  }
  function rows(t){                          // everything under one track
    if(!isOpen(t)) return []; const id=idOf(t), done=drawn(t); let key=chosen.get(id);
    const good=k=>k&&parts(t).some(g=>g[1].some(q=>q[0].in===k.in&&q[0].id===k.id))&&specOf(k);
    if(good(key)&&done.some(d=>same(d,key))){ chosen.set(id,key=null); }
    if(!good(key)&&!done.length) key={in:'track',id:t?'track':'film',k:(t?TRACK_PARAMS:FILM_PARAMS)[0].k};
    const out=done.map(k=>row(t,k,true)); if(good(key)) out.push(row(t,key,false)); else out.push(more(t));
    return out;
  }
  const more=t=>el('div',{class:'rowt more'},Timeline.head(false,el('button',{class:'tname',id:'au-more-'+idOf(t),onclick:()=>{ const free=parts(t).flatMap(g=>g[1]).flatMap(q=>controls(q[0]).filter(s=>s.k!=='on').map(s=>({...q[0],k:s.k}))).find(k=>!drawn(t).some(d=>same(d,k))&&(k.in!=='fx'||(t?t.fx:Cut.film.fx).find(f=>f.id===k.id).on||true)); chosen.set(idOf(t),free); refresh(); }},'Automate more')),el('div',{class:'lane'}));
  function refresh(){ if(!Cut.on) return; document.body.classList.toggle('drawing',open.size>0); const f=document.activeElement?.id, dock=$('dock'), box=Timeline.box, x=box.scrollLeft, y=box.scrollTop; dock.querySelectorAll('.auto,.more').forEach(e=>e.remove()); for(const t of [...Cut.film.tracks,null]) $('row-'+idOf(t))?.after(...rows(t)); box.scrollLeft=x; box.scrollTop=y; if(f&&$(f)&&document.activeElement?.id!==f&&dock.contains($(f))) $(f).focus({preventScroll:true}); }

  // ---- hands
  function say(e,text){ if(!tip){ tip=el('div',{id:'tip'}); document.body.append(tip); } tip.hidden=!text; if(!text) return; tip.textContent=text; tip.style.left=clamp(e.clientX+14,4,innerWidth-190)+'px'; tip.style.top=e.clientY-34+'px'; }
  const place=b=>{ const f=Cut.film, n=Math.floor(b/f.bar+1e-6); return `${n+1}.${+(b-n*f.bar+1).toFixed(2)}`; };
  const read=(s,x,v)=>`${s.label} ${words(s,v)} at ${place(x)}`;
  const spanAt=(L,b)=>L.list.find(q=>b>=q.from-1e-6&&b<=q.to+1e-6);
  const value=(q,b)=>q.o.a?.[q.s.k]?curve(q.o.a[q.s.k],b-q.off,q.s):q.s===SWITCH?(q.o.on?1:0):q.o.p[q.s.k];
  function wake(L,q){                        // drawing on something that is off switches it on
    if(L.key.in!=='track'&&'on' in q.o&&!q.o.on){ q.o.on=true; UI.say(`${partOf(L.key,L.t)} is now on`); } }
  function start(q,b){                       // the first point keeps the old value up to where you clicked
    const a=q.o.a??={}, k=q.s.k; if(a[k]) return; const v=q.s===SWITCH?1:q.o.p[k]; a[k]=b>q.from+.06?[[q.from-q.off,v]]:[]; }
  function down(e,lane,twice){
    e.preventDefault(); document.activeElement?.blur?.(); const L=lane.lane, s=L.s, box=lane.getBoundingClientRect(), val=m=>V(s,m.clientY-box.top), at=Timeline.beatAt(e), dot=e.target.closest('.dot'), G=(b,m)=>Timeline.toGrid(b,m);
    const done=()=>{ say(e,''); Cut.commit(); UI.draw(); };
    if(dot){ const q=L.list[+dot.dataset.n], pts=q.o.a[s.k], p=pts[+dot.dataset.i]; if(twice) return unpoint(L,q,p); return drag(q,pts,p); }
    const q=spanAt(L,at); if(!q) return; wake(L,q);
    if(pencil){ let was=null; const go=m=>{ const b=clamp(Timeline.beatAt(m),q.from,q.to-1e-4), v=val(m); paint(q,was??b,b,v,m); was=b; say(m,read(s,b,v)); Cut.touch(); }; start(q,at); go(e); return Timeline.hold(go,done); }
    const pts0=q.o.a?.[s.k], near=pts0&&!stepped(s)&&Math.abs(Y(s,value(q,at))-(e.clientY-box.top))<8;
    const add=m=>{ start(q,at); return Cut.point(q.o,s,clamp(G(at,m),q.from,q.to)-q.off,val(m)); };
    if(!near){ const p=add(e); Cut.touch(); return drag(q,q.o.a[s.k],p); }
    // on the line: a click adds a point there, a drag lifts the stretch between two points
    const x=at-q.off, i=pts0.findIndex(p=>p[0]>x), ends=[...new Set([pts0[i<0?pts0.length-1:Math.max(0,i-1)],pts0[i<0?pts0.length-1:i]])], from=ends.map(p=>frac(s,p[1])); let moved=false;
    Timeline.hold(m=>{ const d=(e.clientY-m.clientY)/(H-PAD*2); if(!moved&&Math.abs(m.clientY-e.clientY)<3) return; moved=true; ends.forEach((p,n)=>p[1]=unfrac(s,clamp(from[n]+d,0,1))); say(m,read(s,at,value(q,at))); Cut.touch(); },()=>{ if(!moved) add(e); done(); });
    function drag(q,pts,p){ say(e,read(s,p[0]+q.off,p[1])); Timeline.hold(m=>{ const i=pts.indexOf(p), lo=Math.max(q.from-q.off,i?pts[i-1][0]+.02:-1e9), hi=Math.min(q.to-q.off,i<pts.length-1?pts[i+1][0]-.02:1e9);
      if(Math.abs(m.clientX-e.clientX)>3||p.free){ p.free=1; p[0]=clamp(G(Timeline.beatAt(m),m)-q.off,lo,Math.max(lo,hi)); } p[1]=val(m); say(m,read(s,p[0]+q.off,p[1])); Cut.touch(); },()=>{ delete p.free; done(); }); }
  }
  function paint(q,a,b,v,m){                 // the pencil: one step per grid square, or freehand with the grid off
    const pts=q.o.a[q.s.k], g=Timeline.step(m); let lo=Math.min(a,b), hi=Math.max(a,b); if(g){ lo=Math.floor(lo/g+1e-6)*g; hi=Math.floor(hi/g+1e-6)*g+g; } lo=Math.max(lo,q.from)-q.off; hi=Math.min(hi,q.to)-q.off;
    const after=curve(pts.length?pts:[[0,v]],hi,q.s), keep=pts.filter(p=>p[0]<lo-1e-6||p[0]>hi+1e-6); pts.length=0;
    pts.push(...keep,[lo,v]); if(g&&!stepped(q.s)) pts.push([hi-.004,v]); if(g&&hi<q.to-q.off-.01) pts.push([hi,after]); pts.sort((x,y)=>x[0]-y[0]); }
  function unpoint(L,q,p){ const pts=q.o.a[q.s.k]; pts.splice(pts.indexOf(p),1); say(null,''); if(!pts.length) Cut.dropCurve(q.o,q.s.k); else Cut.commit(); UI.draw(); }
  function over(e){ const lane=e.target.closest?.('.curve'); if(!lane?.lane||e.buttons) return lane||e.buttons?0:tip&&say(e,''); const L=lane.lane, b=Timeline.beatAt(e), q=spanAt(L,b), dot=e.target.closest('.dot'); if(!q){ lane.style.cursor='default'; return say(e,''); }
    const v=value(q,b), near=Math.abs(Y(L.s,v)-(e.clientY-lane.getBoundingClientRect().top))<8&&q.o.a?.[L.s.k]&&!stepped(L.s); lane.style.cursor=dot?'move':pencil?'cell':near?'ns-resize':'crosshair'; say(e,read(L.s,b,v)); }
  function menu(e,lane){                     // right-click
    const L=lane.lane, dot=e.target.closest('.dot'), b=Timeline.beatAt(e), q=dot?L.list[+dot.dataset.n]:spanAt(L,b), items=[];
    if(dot){ const p=q.o.a[L.s.k][+dot.dataset.i]; items.push(['Delete this point',()=>unpoint(L,q,p)],['Set to where the slider started',()=>{ p[1]=L.s.def; Cut.commit(); UI.draw(); }]); }
    else if(q) items.push(['Add a point here',()=>{ wake(L,q); start(q,b); Cut.point(q.o,L.s,clamp(Timeline.toGrid(b),q.from,q.to)-q.off,value(q,b)); Cut.commit(); UI.draw(); }]);
    if(L.list.some(q=>q.o.a?.[L.s.k])) items.push(['Clear this automation',()=>clear(L.t,L.key)]); return items; }
  return {rows,refresh,down,over,menu,toggle,toggleAll,automate,touched,isOpen,marked,open,
    has:(o,k)=>!!o.a?.[k],leave:()=>tip&&say(null,''),get pencil(){return pencil;},set pencil(v){ pencil=v; $('dock').classList.toggle('pencil',v); }};
})();
