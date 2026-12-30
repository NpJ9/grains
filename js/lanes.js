// Automation: lanes under a track where any control can be drawn over time.
// The mouse: near the line a faint point shows where a click will add one, and it can be dragged straight on. Click a point to choose it, Delete or a
// double-click takes it away. Away from the line a click sets the cursor, a drag highlights and a double-click adds a point. Alt-drag bends the line, Ctrl-drag moves a stretch.
// A lane is one control. For a control inside clips, the lane shows it for every clip on the track that has it.
//   key: {in:'track'|'fx'|'clip'|'clipfx'|'scene', id, k}   in what, which effect or picture, which control. Inside a rack the id is rack/effect.
const Lanes = (() => {
  const $=id=>document.getElementById(id), {el,frac,unfrac,show,svg}=UI.kit, NS='http://www.w3.org/2000/svg', H=78, PAD=9, eps=1e-6;
  const THIN=24, open=new Set(), chosen=new Map();    // track ids (or 'film') showing lanes; the control each one is offering
  let pencil=false, tip=null, hover=null, spot=null, point=null;      // hover: the last movement over a lane. spot: the faint point. point: the chosen one, {id, o, s, b, v}
  const same=(a,b)=>a&&b&&a.in===b.in&&a.id===b.id&&a.k===b.k, idOf=t=>t?.id||'film', find=id=>id==='film'?null:Cut.film.tracks.find(t=>t.id===id);

  // ---- which controls there are
  const fxSpecs=id=>{ const E=EFFECTS[id.split('/').pop()]; return E?[SWITCH,MIX,...E.params]:[SWITCH,...RACK_PARAMS]; }, picSpecs=id=>[SWITCH,...layerSpecs({scene:id})];
  const fxAt=(list,id)=>{ const [a,b]=id.split('/'), f=list.find(f=>f.id===a); return b?f?.fx?.find(q=>q.id===b):f; };
  const controls=key=>key.in==='track'?(key.id==='film'?FILM_PARAMS:TRACK_PARAMS):key.in==='clip'?CLIP_PARAMS:key.in==='scene'?picSpecs(key.id):fxSpecs(key.id), specOf=key=>controls(key).find(s=>s.k===key.k);
  const chains=(key,t)=>key.in==='fx'?[t?t.fx:Cut.film.fx]:(t?.clips||[]).map(c=>c.patch.fx);
  function partOf(key,t){ if(key.in==='track') return t?t.name:'Whole film'; if(key.in==='clip') return 'Its clips'; if(key.in==='scene') return SCENES[key.id].name; const [a,b]=key.id.split('/'); if(EFFECTS[a]) return EFFECTS[a].name;
    const r=chains(key,t).map(l=>fxAt(l,a)).find(Boolean); return (r?.name||'Rack')+(b?': '+EFFECTS[b].name:''); }
  const entries=(f,where)=>f.fx?[[{in:where,id:f.id},f.name],...f.fx.map(q=>[{in:where,id:f.id+'/'+q.id},f.name+': '+EFFECTS[q.id].name])]:[[{in:where,id:f.id},EFFECTS[f.id].name+(f.on?'':' (off)')]];
  function parts(t){                         // the first menu: [group, [[key without control, name]]]
    const inClips=new Map(), scenes=new Map();
    if(t) for(const c of t.clips){ c.patch.fx.forEach(f=>{ if(f.on||f.a||f.fx) entries(f,'clipfx').forEach(q=>inClips.set(q[0].id,q)); }); c.patch.layers.forEach(l=>scenes.set(l.scene,1)); }
    const list=t?t.fx:Cut.film.fx, up=f=>f.on||f.fx;
    return [[t?'This track':'Whole film',[[{in:'track',id:t?'track':'film'},t?'Track':'Film'],...list.filter(up).flatMap(f=>entries(f,'fx')),...list.filter(f=>!up(f)).flatMap(f=>entries(f,'fx'))]],
      ...(t?.clips.length?[['Its clips',[[{in:'clip',id:'clip'},'Clip']]]]:[]),
      ...(scenes.size?[['Pictures in its clips',[...scenes.keys()].map(id=>[{in:'scene',id},SCENES[id].name])]]:[]),
      ...(inClips.size?[['Effects in its clips',[...inClips.values()].map(([k,n])=>[k,n.replace(' (off)','')])]]:[])];
  }
  function spans(key,t){                     // the stretches of time a lane covers, and what each one changes
    const s=specOf(key), end=Timeline.width();
    if(key.in==='track') return [{o:t||Cut.film,s,from:0,to:end,off:0}];
    if(key.in==='fx') return [{o:fxAt(t?t.fx:Cut.film.fx,key.id),s,from:0,to:end,off:0}];
    return (t?.clips||[]).map(c=>({c,o:key.in==='clip'?c:key.in==='scene'?c.patch.layers.find(l=>l.scene===key.id):fxAt(c.patch.fx,key.id)})).filter(q=>q.o&&(key.in!=='clipfx'||q.o.on||q.o.a))
      .map(({c,o})=>({o,s,clip:c,from:c.start,to:c.start+c.len,off:c.start-c.lead})).sort((a,b)=>a.from-b.from);
  }
  function drawn(t){                         // controls on this track that already have automation
    const out=[], add=(key,o)=>{ if(!o.a) return; for(const s of controls(key)) if(o.a[s.k]&&!out.some(q=>same(q,{...key,k:s.k}))) out.push({...key,k:s.k}); };
    const list=(l,where)=>l.forEach(f=>{ add({in:where,id:f.id},f); f.fx?.forEach(q=>add({in:where,id:f.id+'/'+q.id},q)); });
    add({in:'track',id:t?'track':'film'},t||Cut.film); list(t?t.fx:Cut.film.fx,'fx');
    if(t) for(const c of t.clips){ add({in:'clip',id:'clip'},c); c.patch.layers.forEach(l=>add({in:'scene',id:l.scene},l)); list(c.patch.fx,'clipfx'); }
    return out;
  }
  function keyFor(o){                        // which lane a control in the panel belongs to
    const f=Cut.film, inList=l=>{ for(const q of l){ if(q===o) return q.id; const i=q.fx?.find(x=>x===o); if(i) return q.id+'/'+i.id; } };
    if(o===f) return [null,{in:'track',id:'film'}]; let id=inList(f.fx); if(id) return [null,{in:'fx',id}];
    for(const t of f.tracks){ if(o===t) return [t,{in:'track',id:'track'}]; if(id=inList(t.fx)) return [t,{in:'fx',id}];
      for(const c of t.clips){ if(c===o) return [t,{in:'clip',id:'clip'}]; if(c.patch.layers.includes(o)) return [t,{in:'scene',id:o.scene}]; if(id=inList(c.patch.fx)) return [t,{in:'clipfx',id}]; } }
    return null;
  }

  // ---- showing and hiding
  const marked=t=>drawn(t).length>0, isOpen=t=>open.has(idOf(t));
  // Rows made thin: tracks by their id, 'sound', 'film', and lanes by their name. A thin track hides its lanes, and brings them back when it opens.
  const isThin=id=>!!Cut.film.folded?.includes(id);
  function thin(ids,on){ Cut.view(()=>{ const s=new Set(Cut.film.folded||[]); ids.forEach(id=>on?s.add(id):s.delete(id)); if(s.size) Cut.film.folded=[...s]; else delete Cut.film.folded; }); }
  const tops=()=>[...Cut.film.tracks.map(t=>t.id),'sound','film'], allThin=()=>tops().every(isThin), thinAll=()=>thin(tops(),!allThin());
  const unfold=t=>{ if(isThin(idOf(t))) thin([idOf(t)],false); };
  function toggle(t,on=!isOpen(t)||isThin(idOf(t))){ on?open.add(idOf(t)):open.delete(idOf(t)); if(on) unfold(t); Timeline.draw(); if(on) reveal(t); }
  function toggleAll(every){                 // with nothing chosen, start on the track that has clips
    let show=null; if(every===true){ const f=Cut.film.tracks, on=f.every(isOpen); open.clear(); if(!on){ f.forEach(t=>open.add(t.id)); thin(f.map(t=>t.id),false); } return Timeline.draw(); }
    if(open.size) open.clear(); else { const f=Cut.film, r=Cut.cur(); show=r.track||f.tracks.findLast(t=>t.clips.length)||(r.kind==='film'?null:f.tracks.at(-1));
      [...f.tracks,null].filter(marked).forEach(t=>open.add(idOf(t))); open.add(idOf(show)); unfold(show); if(r.kind==='film'&&f.fx.some(q=>q.on)) open.add('film'); }
    Timeline.draw(); if(open.size) reveal(show); }
  // Bring a lane into view, moving up and down only.
  function into(e){ const b=Timeline.box; if(!e||!b) return; const r=e.getBoundingClientRect(), q=b.getBoundingClientRect(), top=q.top+34; if(r.bottom>q.bottom) b.scrollTop+=Math.min(r.bottom-q.bottom,r.top-top); else if(r.top<top) b.scrollTop-=top-r.top; }
  const reveal=t=>into($('row-'+idOf(t))?.nextElementSibling);
  // From the panel: put this control on a lane, ready to draw.
  function automate(o,k){ const q=keyFor(o); if(!q) return; const [t,part]=q, key={...part,k}; open.add(idOf(t)); unfold(t); if(isThin(name(t,key))) thin([name(t,key)],false); if(!drawn(t).some(d=>same(d,key))) chosen.set(idOf(t),key); Timeline.draw(); const row=$('dock').querySelector(`.auto[data-key="${name(t,key)}"]`); into(row); row?.classList.add('flash'); }
  // Touching a control while its lanes are open brings it up, so it can be drawn straight away.
  function touched(o,k){ const q=keyFor(o); if(!q||!open.has(idOf(q[0]))||isThin(idOf(q[0]))) return; const key={...q[1],k}; if(drawn(q[0]).some(d=>same(d,key))||same(chosen.get(idOf(q[0])),key)) return; chosen.set(idOf(q[0]),key); refresh(); }
  function clear(t,key){ for(const q of spans(key,t)) drop(q); Cut.commit(); UI.draw(); }
  const name=(t,key)=>[idOf(t),key.in,key.id,key.k].join('-');

  // ---- drawing the lanes
  const Yf=f=>PAD+(1-f)*(H-PAD*2), V=(s,y)=>{ const v=unfrac(s,clamp(1-(y-PAD)/(H-PAD*2),0,1)); return stepped(s)?Math.round(v):v; };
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
    const id=name(t,key), slim=fixed&&isThin(id), s=specOf(key), wrap=Timeline.lane({class:'lane curve'}), list=spans(key,t), w=Timeline.width(), X=b=>(b*Timeline.ppb).toFixed(1), g=node('svg',{width:(w*Timeline.ppb).toFixed(),height:slim?THIN-1:H,...(slim?{viewBox:`0 0 ${(w*Timeline.ppb).toFixed()} ${H}`,preserveAspectRatio:'none'}:{})}); wrap.append(g);
    let last=0;
    list.forEach((q,n)=>{
      if(q.from>last+.01) wrap.append(el('i',{class:'outside',style:`left:${X(last)}px;width:${X(q.from-last)}px`})); last=Math.max(last,q.to);
      const pts=get(q), d=trace(q).flatMap(z=>z.p).map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      if(pts) g.append(node('path',{class:'fill',d:`${d}V${H}H${X(q.from)}Z`})); g.append(node('path',{class:pts?'line':'line idle',d}));
      if(!slim) pts?.forEach((p,i)=>{ const x=p[0]+q.off; if(x<q.from-.01||x>q.to+.01) return; const c=node('g',{class:'dot'+(isPoint(q,p)?' chosen':''),'data-n':n,'data-i':i,'data-x':x,transform:`translate(${X(x)} ${Yf(frac(s,p[1])).toFixed(1)})`}); c.append(node('circle',{r:4})); g.append(c); });
    });
    if(last<w) wrap.append(el('i',{class:'outside',style:`left:${X(last)}px;right:0`}));
    if(!slim) wrap.append(el('span',{class:'ends'},el('span',{},words(s,s.max)),el('span',{},words(s,s.min))));
    if(!fixed&&!list.some(q=>q.o.a?.[s.k])) wrap.append(el('em',{},list.length?'Click the line to add a point':'No clip on this track has this'));
    wrap.lane={t,key,s,list,id,slim}; wrap.dataset.i=slim?'lane.thin':'lane';
    return el('div',{class:'rowt auto'+(fixed?'':' offer')+(slim?' thin':''),'data-key':id},Timeline.head(false,fixed?[Timeline.arrow('fl-'+id,!slim,`${partOf(key,t)}: ${s.label}`,()=>thin([id],!slim)),el('div',{class:'what'},el('span',{},partOf(key,t)),el('b',{},s.label)),
      el('button',{class:'x','aria-label':`Clear automation for ${s.label}`,title:'Clear this automation (Ctrl Delete)',onclick:()=>clear(t,key)},svg(16,'M4 4l8 8M12 4l-8 8'))]:el('div',{class:'menus'},menus(t,key))),wrap);
  }
  function rows(t){                          // everything under one track
    if(!isOpen(t)||isThin(idOf(t))) return []; const id=idOf(t), done=drawn(t); let key=chosen.get(id);
    const good=k=>k&&parts(t).some(g=>g[1].some(q=>q[0].in===k.in&&q[0].id===k.id))&&specOf(k);
    if(good(key)&&done.some(d=>same(d,key))){ chosen.set(id,key=null); }
    if(!good(key)&&!done.length) key={in:'track',id:t?'track':'film',k:(t?TRACK_PARAMS:FILM_PARAMS)[0].k};
    const out=done.map(k=>row(t,k,true)); if(good(key)) out.push(row(t,key,false)); else out.push(more(t));
    return out;
  }
  const more=t=>el('div',{class:'rowt more'},Timeline.head(false,el('button',{class:'tname',id:'au-more-'+idOf(t),onclick:()=>{ const free=parts(t).flatMap(g=>g[1]).flatMap(q=>controls(q[0]).filter(s=>s.k!=='on').map(s=>({...q[0],k:s.k}))).find(k=>!drawn(t).some(d=>same(d,k))); chosen.set(idOf(t),free); refresh(); }},'Automate more')),el('div',{class:'lane'}));
  function refresh(drawing){ if(!Cut.on) return; document.body.classList.toggle('drawing',open.size>0); const f=document.activeElement?.id, dock=$('dock'), box=Timeline.box, still=drawing===true, x=still?0:box.scrollLeft, y=still?0:box.scrollTop; dock.querySelectorAll('.auto,.more').forEach(e=>e.remove()); for(const t of [...Cut.film.tracks,null]) $('row-'+idOf(t))?.after(...rows(t)); if(!still){ box.scrollLeft=x; box.scrollTop=y; } if(f&&$(f)&&document.activeElement?.id!==f&&dock.contains($(f))) $(f).focus({preventScroll:true}); Area.paint(); }

  // ---- hands
  function say(e,text){ if(!tip){ tip=el('div',{id:'tip'}); document.body.append(tip); } tip.hidden=!text; if(!text) return; tip.textContent=text; tip.style.left=clamp(e.clientX+14,4,innerWidth-190)+'px'; tip.style.top=e.clientY-34+'px'; }
  const place=b=>{ const f=Cut.film, n=Math.floor(b/f.bar+1e-6); return `${n+1}.${+(b-n*f.bar+1).toFixed(2)}`; };
  const read=(s,x,v)=>`${s.label} ${words(s,v)} at ${place(x)}`;
  const spanAt=(L,b)=>L.list.find(q=>b>=q.from-eps&&b<=q.to+eps);

  // ---- the points themselves. q is one span of a lane; its points are kept in the beats of whatever it belongs to.
  const get=q=>q.o.a?.[q.s.k], base=q=>q.s===SWITCH?(q.o.on?1:0):q.o.p[q.s.k], value=(q,b)=>get(q)?curve(get(q),b-q.off,q.s):base(q);
  const own=q=>(q.o.a??={})[q.s.k]??=[[q.from-q.off,base(q)]];          // if there are none, start from the steady value
  function drop(q){ if(!get(q)) return; delete q.o.a[q.s.k]; if(!Object.keys(q.o.a).length) delete q.o.a; }
  function wake(L,q){ if(L.key.in!=='track'&&'on' in q.o&&!q.o.on){ q.o.on=true; UI.say(`${partOf(L.key,L.t)} is now on`); } }   // drawing on something that is off switches it on
  function trace(q){                         // the line as it looks, in pixels: [{i, p}], where i is the point each stretch runs to
    const P=get(q)||[[q.from-q.off,base(q)]], s=q.s, lo=q.from-q.off, hi=q.to-q.off, X=b=>(b+q.off)*Timeline.ppb, F=P.map(p=>frac(s,stepped(s)?Math.round(p[1]):p[1])), out=[], n=P.length;
    if(P[0][0]>lo) out.push({i:0,p:[[X(lo),Yf(F[0])],[X(Math.min(hi,P[0][0])),Yf(F[0])]]});
    for(let i=1;i<n;i++){ const [a,,c]=P[i-1], b=P[i][0]; if(b<lo||a>hi) continue; const x0=Math.max(a,lo), x1=Math.min(b,hi), p=[];
      if(stepped(s)){ p.push([X(x0),Yf(F[i-1])],[X(x1),Yf(F[i-1])]); if(b<=hi) p.push([X(b),Yf(F[i])]); }
      else if(b-a<eps) p.push([X(a),Yf(F[i-1])],[X(b),Yf(F[i])]);
      else { const m=c?clamp(Math.round((x1-x0)*Timeline.ppb/4),4,60):1; for(let k=0;k<=m;k++){ const x=x0+(x1-x0)*k/m; p.push([X(x),Yf(F[i-1]+bend((x-a)/(b-a),c)*(F[i]-F[i-1]))]); } }
      out.push({i,p}); }
    if(P[n-1][0]<hi){ const x=Math.max(lo,P[n-1][0]); out.push({i:n,p:[[X(x),Yf(F[n-1])],[X(hi),Yf(F[n-1])]]}); }
    return out;
  }
  function nearest(L,x,y){                   // how far the pointer is from the line, and from which stretch of it
    let best={d:1e9}; for(const q of L.list){ if(x<q.from*Timeline.ppb-14||x>q.to*Timeline.ppb+14) continue;
      for(const {i,p} of trace(q)) for(let k=1;k<p.length;k++){ const [ax,ay]=p[k-1],[bx,by]=p[k]; if(x<ax-14||x>bx+14) continue; const dx=bx-ax, dy=by-ay, f=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1), d=Math.hypot(x-ax-f*dx,y-ay-f*dy); if(d<best.d) best={d,q,i}; } }
    return best;
  }
  function put(q,a,b,pts){                   // swap what is between a and b for these points; everything outside keeps its shape
    const P=own(q), s=q.s, lo=q.from-q.off, hi=q.to-q.off; a-=q.off; b-=q.off; knot(P,a,s); knot(P,b,s);
    const i=P.findIndex(p=>p[0]>a-eps), j=P.findLastIndex(p=>p[0]<b+eps), before=P.slice(0,i), after=P.slice(j+1);
    const next=[...before,...(before.length||a>lo+eps?[[P[i][0],P[i][1]]]:[]),...pts.map(p=>[p[0]-q.off,...p.slice(1)]),...(after.length||b<hi-eps?[[...P[j]]]:[]),...after]; P.splice(0,P.length,...tidy(next));
  }
  function wipe(L,a,b){ for(const q of L.list){ const P=get(q); if(!P) continue; const left=P.filter(p=>p[0]+q.off<a-eps||p[0]+q.off>b+eps); if(!left.length) drop(q); else P.splice(0,P.length,...left); } }
  const over_=(L,a,b)=>L.list.map(q=>[q,Math.max(a,q.from),Math.min(b,q.to)]).filter(([,x,y])=>y-x>eps);
  // Copying keeps heights as 0..1, so a shape can be pasted onto any other control.
  function take(L,a,b){ const s=L.s; return {step:stepped(s),pts:over_(L,a,b).flatMap(([q,x,y])=>slicePts(get(q)||[[0,base(q)]],x-q.off,y-q.off,s).map(p=>[p[0]+q.off-a,frac(s,p[1]),p[2]||0]))}; }
  const fit=(s,f)=>{ const v=unfrac(s,clamp(f,0,1)); return stepped(s)?Math.round(v):v; };
  function give(L,at,len,{pts,step}){        // returns false if there is nothing there to hold it
    if(!pts.length) return false; const s=L.s, all=pts.flatMap(([x,f,c],i)=>[...(step&&!stepped(s)&&i?[[x+at,fit(s,pts[i-1][1])]]:[]),c&&!stepped(s)?[x+at,fit(s,f),c]:[x+at,fit(s,f)]]), to=over_(L,at,at+len);
    for(const [q,x,y] of to){ own(q); put(q,x,y,slicePts(all,x,y,s)); wake(L,q); } return to.length>0;
  }
  function isolate(q,a,b){                   // points at both edges, doubled, so the middle can move on its own; returns which ones are the middle
    const P=own(q), s=q.s, lo=q.from-q.off, hi=q.to-q.off, x=Math.max(a-q.off,lo), y=Math.min(b-q.off,hi), twin=i=>P[i+1]&&Math.abs(P[i+1][0]-P[i][0])<eps;
    let i=knot(P,x,s); if(twin(i)) i++; else if(i||x>lo+eps){ P.splice(i,0,[x,P[i][1]]); i++; }
    let j=knot(P,y,s); if(j<i) j=i; else if(!twin(j)&&(j<P.length-1||y<hi-eps)){ P.splice(j+1,0,[...P[j]]); P[j]=[P[j][0],P[j][1]]; }
    return {q,move:new Set([...P.keys()].slice(i,j+1))};
  }
  const inside=(L,A)=>L.list.map(q=>({q,move:new Set((get(q)||[]).flatMap((p,i)=>p[0]+q.off>=A.a-eps&&p[0]+q.off<=A.b+eps&&p[0]+q.off>=q.from-eps&&p[0]+q.off<=q.to+eps?[i]:[]))})).filter(g=>g.move.size);
  const cutOut=(L,A)=>over_(L,A.a,A.b).filter(([q])=>get(q)).map(([q])=>isolate(q,A.a,A.b));
  // Move some points sideways and up. Points they pass over are removed, as in Live; it is worked out afresh each time, so moving back brings them back.
  function shift(g,dx,df){
    const s=g.q.s, M=[...g.move].map(i=>g.was[i][0]), lo=Math.min(...M), hi=Math.max(...M), L=Math.min(lo,lo+dx), R=Math.max(hi,hi+dx);
    g.q.o.a[s.k]=g.was.map((p,i)=>g.move.has(i)?[p[0]+dx,df?fit(s,frac(s,p[1])+df):p[1],...p.slice(2)]:p[0]>L+eps&&p[0]<R-eps?null:[...p]).map((p,i)=>[p,i]).filter(z=>z[0]).sort((a,b)=>Math.abs(a[0][0]-b[0][0])>eps?a[0][0]-b[0][0]:a[1]-b[1]).map(z=>z[0]);
  }
  const room=(gs,dx)=>{ for(const g of gs){ const M=[...g.move].map(i=>g.was[i][0]); dx=Math.max(dx,g.q.from-g.q.off-Math.min(...M)); dx=Math.min(dx,Math.max(0,g.q.to-g.q.off-Math.max(...M))); } return dx; };
  const freeze=gs=>gs.forEach(g=>g.was=get(g.q).map(p=>[...p]));
  const settle=gs=>gs.forEach(g=>{ const P=get(g.q); if(P) tidy(P); });
  function slide(L,A,dx){ const gs=inside(L,A); if(!gs.length) return; freeze(gs); const d=room(gs,dx); gs.forEach(g=>shift(g,d,0)); settle(gs); }
  function snapTo(x,q,m,skip){               // to the grid or a neighbour, when close
    if(m.altKey) return x; const near=8/Timeline.ppb; let best=x, d=near; const go=c=>{ const e=Math.abs(c-x); if(e<d){ d=e; best=c; } };
    if(Timeline.step(m)) go(Timeline.toGrid(x)); go(q.from); if(q.clip) go(q.to); (skip?.was||get(q)||[]).forEach((p,i)=>{ if(!skip?.move.has(i)) go(p[0]+q.off); }); return best;
  }

  function add(L,q,x,v){ const s=q.s; x=clamp(x,q.from,q.to)-q.off; if(stepped(s)) v=Math.round(v); let i=0; if(!get(q)) (q.o.a??={})[s.k]=[[x,v]]; else { const P=get(q); i=knot(P,x,s); P[i][1]=v; } wake(L,q); return i; }
  function unpoint(q,i){ const P=get(q); P.splice(i,1); point=null; say(null,''); if(!P.length) drop(q); Cut.commit(); UI.draw(); }
  // The chosen point. It is remembered by where it is, because the list it sits in is made afresh by every change.
  const isPoint=(q,p)=>!!point&&point.o===q.o&&point.s===q.s&&Math.abs(point.b-p[0])<eps&&Math.abs(point.v-p[1])<1e-9*Math.max(1,Math.abs(p[1])), hasPoint=()=>!!point&&Area.here===point.id&&!Area.area&&!!point.o.a?.[point.s.k]?.some(p=>isPoint(point,p));
  const setPoint=(L,q,b,v)=>{ point=q?{id:L.id,o:q.o,s:q.s,b,v}:null; };
  const unpick=()=>{ point=null; refresh(); Timeline.state(); };
  function removePoint(){ if(!hasPoint()) return false; unpoint(point,point.o.a[point.s.k].findIndex(p=>isPoint(point,p))); return true; }
  const done=()=>{ say(null,''); Cut.commit(); UI.draw(); };

  // Dragging points. gs: groups of points that move together; ref: the one under the pointer. click runs if the pointer never moved.
  function haul(e,L,gs,ref,{click,area}={}){
    const at=Timeline.beatAt(e), s=ref.q.s; freeze(gs); const g=gs.find(g=>g.q===ref.q), p0=g.was[ref.i], x0=p0[0]+ref.q.off, A=area&&{a:area.a,b:area.b}; let moved=false, wide=false, axis=null, up=0, ly=e.clientY, end=[p0[0],p0[1]];
    say(e,read(s,x0,p0[1]));
    Timeline.hold(m=>{ const px=m.clientX-e.clientX, py=m.clientY-e.clientY; if(!moved&&Math.abs(px)<4&&Math.abs(py)<4) return; moved=true;
      if(!m.shiftKey) axis=null; else if(!axis&&Math.max(Math.abs(px),Math.abs(py))>4) axis=Math.abs(px)>Math.abs(py)?'x':'y';
      up+=(ly-m.clientY)/(H-PAD*2)*(m.shiftKey?.25:1); ly=m.clientY; if(Math.abs(px)>4) wide=true;
      const dx=room(gs,axis==='y'||!wide?0:snapTo(x0+Timeline.beatAt(m)-at,ref.q,m,g)-x0), df=axis==='x'?0:up; gs.forEach(g=>shift(g,dx,df));
      end=[p0[0]+dx,df?fit(s,frac(s,p0[1])+df):p0[1]]; if(A) Area.set(A.a+dx,A.b+dx); say(m,read(s,x0+dx,end[1])); Cut.touch(); },
      ()=>{ settle(gs); if(gs.length===1&&g.move.size===1) setPoint(L,ref.q,...end); if(moved||!click) done(); else click(); });
  }
  // What is under the pointer. Moving over a lane and pressing on it both ask here, so what is shown is what a press will do.
  //   kind: dot (a point), line (add one here), lift (the same, inside a highlight that can be dragged), bend, stretch, draw, time (cursor and highlighting) or none
  const REACH=12;
  function hit(L,box,e,plain){
    const at=Timeline.beatAt(e), y=e.clientY-box.top, x=at*Timeline.ppb, q=spanAt(L,at), s=L.s, A=Area.on(L.id), within=!!A&&at>=A.a-eps&&at<=A.b+eps, z={at,q,A,within,kind:q?'time':'none'};
    if(L.slim) return z; if(pencil&&!plain) return {...z,kind:q?'draw':'none'};
    let d=e.pointerType==='touch'?20:11, dot=null; for(const q of L.list) (get(q)||[]).forEach((p,i)=>{ const b=p[0]+q.off; if(b<q.from-.01||b>q.to+.01) return; const f=Math.hypot(b*Timeline.ppb-x,Yf(frac(s,p[1]))-y); if(f<d){ d=f; dot={q,i}; } });
    if(dot) return {...z,...dot,kind:'dot'};
    const h=nearest(L,x,y), P=h.q&&get(h.q); if(h.d>14) return z;
    if(e.altKey&&P&&!stepped(s)&&h.i>0&&h.i<P.length) return {...z,q:h.q,i:h.i,kind:'bend'};
    if((e.ctrlKey||e.metaKey)&&P) return {...z,q:h.q,i:h.i,kind:'stretch'};
    if(e.shiftKey||h.d>REACH) return z;
    // On the grid if that is close by. Not on top of a point that is there already, and not far up or down a steep line.
    const own_=clamp(at,h.q.from,h.q.to), snap=Timeline.step(e)?clamp(Timeline.toGrid(at),h.q.from,h.q.to):own_, px=b=>b*Timeline.ppb, taken=(P||[]).some(p=>Math.abs(px(p[0]+h.q.off-snap))<3), b=taken||Math.abs(px(snap)-x)>8||Math.abs(Yf(frac(s,value(h.q,snap)))-y)>REACH+4?own_:snap;
    return {...z,q:h.q,i:h.i,b,v:value(h.q,b),kind:within&&P?'lift':'line'};
  }
  let fresh=-1e9;                            // when a point was last added, so that the second click of a double-click does not take it away
  function down(e,lane,twice){
    e.preventDefault(); document.activeElement?.blur?.(); showSpot(null); const L=lane.lane, s=L.s, box=lane.getBoundingClientRect(), val=m=>V(s,m.clientY-box.top), hnd=e.target.closest('.hnd'); if(hnd) return warp(e,L,Area.on(L.id),hnd.dataset.h);
    if(L.slim&&twice) return thin([L.id],false); const {kind,at,q,i,A,within,b,v}=hit(L,box,e), P=q&&get(q); if(kind!=='dot') point=null;
    if(kind==='draw'){ Area.at(L.id); own(q); wake(L,q); let was=null, wv=0; const go=m=>{ const b=clamp(Timeline.beatAt(m),q.from,q.to), v=val(m); stroke(q,was??b,was===null?v:wv,b,v,m); was=b; wv=v; say(m,read(s,b,v)); Cut.touch(); }; go(e); return Timeline.hold(go,done); }
    if(kind==='dot'){ const x=P[i][0]+q.off, many=A&&x>=A.a-eps&&x<=A.b+eps; Area.at(L.id,many);
      return haul(e,L,many?Area.lanes().flatMap(l=>inside(l,A)):[{q,move:new Set([i])}],{q,i},{area:many&&A,click:()=>{ if(twice&&e.timeStamp-fresh>700) return unpoint(q,i); say(null,''); Area.at(L.id); setPoint(L,q,P[i][0],P[i][1]); if(e.timeStamp-fresh<=700) return done(); refresh(); Timeline.state(); }}); }
    if(kind==='bend'){ const p=P[i-1], z=P[i], c0=p[2]||0, way=z[1]>=p[1]?1:-1, set=c=>{ if(Math.abs(c)<.02) p.length=2; else p[2]=c; }; if(twice){ set(0); return done(); }
      let moved=false; return Timeline.hold(m=>{ const dy=e.clientY-m.clientY; if(!moved&&Math.abs(dy)<3) return; moved=true; set(clamp(c0+way*dy/(H-PAD*2)*(m.shiftKey?.4:1.2),-1,1)); say(m,z[1]===p[1]?'This stretch is level, so it cannot bend':p[2]?`Curve ${Math.round((p[2])*100)}%`:'Straight'); Cut.touch(); },()=>{ if(moved) done(); else say(null,''); }); }
    if(kind==='stretch'){ const ends=[i-1,i].filter(i=>i>=0&&i<P.length); Area.at(L.id); return haul(e,L,[{q,move:new Set(ends)}],{q,i:ends[0]},{click:()=>say(null,'')}); }
    if(kind==='lift'&&!twice){               // the line inside a highlighted area moves all of it
      Area.at(L.id,true); const was=Area.lanes().flatMap(l=>l.list).filter(get).map(q=>[q,get(q).map(p=>[...p])]), gs=Area.lanes().flatMap(l=>cutOut(l,A)), g=gs.find(g=>g.q===q)||gs[0];
      return haul(e,L,gs,{q:g.q,i:[...g.move][0]},{area:A,click:()=>{ was.forEach(([q,p])=>q.o.a[q.s.k]=p); add(L,q,b,v); fresh=e.timeStamp; done(); }}); }
    const line=kind==='line'||kind==='lift'; if(line||twice&&kind==='time'){ Area.at(L.id); const i=add(L,q,line?b:clamp(snapTo(at,q,e),q.from,q.to),line?v:val(e)); fresh=e.timeStamp; Cut.touch(); return haul(e,L,[{q,move:new Set([i])}],{q,i}); }
    Area.sweep(e,L.id);
  }
  function stroke(q,a,va,b,vb,m){            // Draw mode: one step per grid square, or freehand with the grid off
    const g=Timeline.step(m); let lo=Math.min(a,b), hi=Math.max(a,b), p;
    if(g){ lo=Math.max(q.from,Math.floor(lo/g+eps)*g); hi=Math.min(q.to,Math.floor(hi/g+eps)*g+g); p=[[lo,vb],[hi,vb]]; } else p=a<=b?[[a,va],[b,vb]]:[[b,vb],[a,va]]; if(hi-lo>eps) put(q,lo,hi,p); }
  function warp(e,L,A,h){                    // the handles round a highlighted area: sides stretch time, top and bottom stretch height, corners tilt
    const gs=cutOut(L,A); if(!gs.length) return; freeze(gs); const s=L.s, len=A.b-A.a, side=h==='l'||h==='r'; let up=0, ly=e.clientY;
    Timeline.hold(m=>{ let a=A.a, b=A.b; up=clamp(up+(ly-m.clientY)/(H-PAD*2)*(m.shiftKey?.25:1),-1,1); ly=m.clientY;
      if(side){ const x=Timeline.toEdges(Timeline.beatAt(m),null,m); if(h==='r') b=Math.max(a+.05,x); else a=clamp(x,0,b-.05); }
      for(const g of gs){ const q=g.q, lo=q.from-q.off, hi=q.to-q.off, k=q.s.k, M=[...g.move];
        if(side){ const X=x=>clamp(a+(x+q.off-A.a)*(b-a)/len-q.off,lo,hi), x0=X(g.was[M[0]][0]), x1=X(g.was[M.at(-1)][0]); q.o.a[k]=g.was.map((p,i)=>g.move.has(i)?[X(p[0]),...p.slice(1)]:p[0]>x0+eps&&p[0]<x1-eps?null:[...p]).filter(Boolean); }
        else q.o.a[k]=g.was.map((p,i)=>{ if(!g.move.has(i)) return [...p]; const f=frac(s,p[1]), u=(p[0]+q.off-A.a)/len, d=h.length===1?up:up*(h[1]==='r'?u:1-u); return [p[0],fit(s,h[0]==='t'?f*(1+d):1-(1-f)*(1-d)),...p.slice(2)]; }); }
      Area.set(a,b); say(m,side?`${+(b-a).toFixed(2)} beats`:`${up>0?'+':''}${Math.round(up*100)}%`); Cut.touch(); },()=>{ settle(gs); done(); });
  }

  // ---- ready-made shapes, and tidying
  const SHAPE=[['Sine',[[0,.5,.176],[.25,1,-.176],[.5,.5,.176],[.75,0,-.176],[1,.5]]],['Triangle',[[0,0],[.5,1],[1,0]]],['Ramp up',[[0,0],[1,1]]],['Ramp down',[[0,1],[1,0]]],['Square',[[0,1],[.5,1],[.5,0],[1,0]]],['Swell',[[0,0,-.3],[1,1]]],['Strike and fade',[[0,1,.4],[1,0]]]];
  const shape=(L,a,b,p)=>{ if(!give(L,a,b-a,{pts:p.map(q=>[q[0]*(b-a),q[1],q[2]]),step:false})) return UI.say('There is no clip there'); done(); };
  function simplify(L,A){                    // drops points the line would pass through anyway
    for(const q of L.list){ const P=get(q); if(!P) continue; const F=p=>frac(q.s,p[1]), ok=p=>p[0]+q.off>=A.a-eps&&p[0]+q.off<=A.b+eps; let i=0;
      while(i<P.length-2){ let j=i+1; if(ok(P[i])&&!P[i][2]) for(let k=i+2;k<P.length&&ok(P[k])&&!P[k-1][2]&&P[k][0]-P[i][0]>eps;k++){ let fine=true; for(let n=i+1;n<k&&fine;n++) fine=Math.abs(P[k][0]-P[k-1][0])>eps&&Math.abs(P[n][0]-P[n-1][0])>eps&&(stepped(q.s)?P[n][1]===P[i][1]:Math.abs(F(P[i])+(F(P[k])-F(P[i]))*(P[n][0]-P[i][0])/(P[k][0]-P[i][0])-F(P[n]))<.012); if(!fine) break; j=k; } P.splice(i+1,j-i-1); i++; } }
    done(); }

  // The faint point that shows where a click will add one.
  function showSpot(lane,x,y){ if(!lane){ if(spot) spot.hidden=true; return; } spot??=el('i',{class:'spot'}); spot.hidden=false; spot.style.left=x+'px'; spot.style.top=y+'px'; if(spot.parentNode!==lane) lane.append(spot); }
  const CURSOR={none:'default',draw:'cell',dot:'grab',line:'pointer',lift:'pointer',bend:'ns-resize',stretch:'move',time:'text'};
  function leave(){ hover=null; showSpot(null); say(null,''); $('dock').querySelector('.dot.near')?.classList.remove('near'); }
  function over(e){
    const lane=e.target.closest?.('.curve'); if(e.buttons) return; if(!lane?.lane||e.target.closest('.hnd')) return hover&&leave(); const L=lane.lane, box=lane.getBoundingClientRect(), z=hit(L,box,e), {kind,q}=z; hover=e;
    lane.style.cursor=CURSOR[kind]; lane.classList.toggle('bending',kind==='bend'||kind==='stretch'); lane.querySelector('.dot.near')?.classList.remove('near'); const add_=kind==='line'||kind==='lift'; showSpot(add_?lane:null,z.b*Timeline.ppb,add_?Yf(frac(L.s,z.v)):0);
    if(kind==='dot'){ const p=get(q)[z.i]; lane.querySelector(`.dot[data-n="${L.list.indexOf(q)}"][data-i="${z.i}"]`)?.classList.add('near'); say(e,read(L.s,p[0]+q.off,p[1])); }
    else say(e,add_?read(L.s,z.b,z.v):kind==='draw'?read(L.s,z.at,value(q,z.at)):kind==='bend'?'Drag to bend':kind==='stretch'?'Drag to move this stretch':''); }
  // Alt, Ctrl and Shift change what a press does, so pressing one of them looks again.
  for(const n of ['keydown','keyup']) addEventListener(n,e=>{ if(!hover||e.repeat||!/^(Alt|Control|Shift|Meta)$/.test(e.key)) return; const {clientX,clientY,pointerType}=hover, target=document.elementFromPoint(clientX,clientY); if(target) over({target,clientX,clientY,pointerType,buttons:0,altKey:e.altKey,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey}); });
  function menu(e,lane){                     // right-click
    const L=lane.lane, on=hit(L,lane.getBoundingClientRect(),e,true), dot=on.kind==='dot', b=on.at, q=dot?on.q:spanAt(L,b), s=L.s, items=[], X=e.clientX, Y=e.clientY; let A=Area.on(L.id);
    if(dot){ const i=on.i, p=get(q)[i], set=v=>{ get(q)[i][1]=stepped(s)?Math.round(v):v; done(); };
      if(s.opts) items.push(...(s.opts.length<=9?s.opts.map((n,k)=>[n,()=>set(k),k===p[1]]).slice(s.from||0):[]));
      else items.push(['Edit value',()=>UI.ask(X,Y,s.label,show(s,p[1]),t=>{ const v=parseFloat(t.replace(',','.')); if(isFinite(v)) set(clamp(v,s.min,s.max)); })],['Back to the usual setting',()=>set(s.def)]);
      items.push(['Delete this point',()=>unpoint(q,i),false,'Double-click']); return items; }
    if(L.slim) items.push(['Unfold',()=>thin([L.id],false),false,'Double-click']); if(A&&b>=A.a&&b<=A.b) items.push(...Area.menu(),['Simplify',()=>simplify(L,A)]); else { if(!q) return []; Area.at(L.id); Cut.place(Timeline.toEdges(b,null,e)); A=null; items.push(['Add a point here',()=>{ add(L,q,b,value(q,b)); done(); },false,'Double-click'],['Paste',Area.paste,!Area.full,'Ctrl V']); }
    const g=Math.max(Timeline.grid(),.25), a=A?A.a:Math.floor(b/g+eps)*g, z=A?A.b:a+g; if(!stepped(s)&&!L.slim) items.push(...SHAPE.map(([n,p])=>['Draw: '+n.toLowerCase(),()=>shape(L,a,z,p)]));
    if(L.list.some(get)) items.push(['Clear all of this automation',()=>clear(L.t,L.key),false,'Ctrl Delete'],...(L.slim?[]:[['Fold this lane',()=>thin([L.id],true)]])); if(q) items.push(...Midi.items(q.o,s.k)); return items; }
  // Automation that belongs to tracks and the whole film, for commands that open or close gaps in time.
  const wide=()=>[...Cut.film.tracks,null].flatMap(t=>drawn(t).filter(k=>k.in==='track'||k.in==='fx').map(k=>({t,key:k,q:spans(k,t)[0]})));
  return {refresh,keyFor,fxAt,specOf,partOf,down,over,menu,take,give,wipe,slide,wide,put,clear,spans,toggle,toggleAll,automate,touched,tip:(e,t)=>say(e,t),place,isOpen,marked,isThin,thin,thinAll,allThin,open,leave,removePoint,unpick,get point(){return hasPoint();},
    get pencil(){return pencil;},set pencil(v){ pencil=v; $('dock').classList.toggle('pencil',v); }};
})();
