// The strip of devices along the bottom: pictures, effects and movers as modules, in the order the picture runs through them.
// Live it shows the reel. On the timeline it shows whatever is selected: a clip, a track, a sound or the whole film.
const Devices = (() => {
  const $=id=>document.getElementById(id), {el,svg,frac,unfrac,show}=UI.kit, cx=()=>UI.cx();
  const store=(k,v)=>{ try{ if(v===undefined) return JSON.parse(localStorage.getItem('grains.'+k)); localStorage.setItem('grains.'+k,JSON.stringify(v)); }catch{} return null; };
  const folded=new Set(store('folded')||[]), kept=new WeakSet();     // folded: devices made narrow. kept: switched off for a moment, still in the chain
  const opened=new Set(), dozing=new Set(), isNarrow=k=>folded.has(k)||dozing.has(k)&&!opened.has(k);      // dozing: the usual movers while nobody uses them, which stay narrow until they are opened
  const narrowTo=(k,v)=>{ if(v){ folded.add(k); opened.delete(k); } else { folded.delete(k); opened.add(k); } };
  // Every mover has a colour of its own, which its dials wear too. The music is plain.
  const HUES=['#ff8d92','#f0b65e','#5fcbb6','#ab8fff','#7db4ff','#e583cf','#b6d36c','#ff9f6e','#70d2e6','#cfa3ff','#f2da7e','#8fe0a2'], hueOf=q=>{ const n=/^m(\d+)$/.exec(q||'')?.[1]; return n?HUES[(n-1)%HUES.length]:'#d8d0c8'; };
  const picked=new Set();                   // devices chosen together, by uid
  let strip, info, side, picks, shut=store('strip')===false, ticks=[], popped=null, pops={}, flash='', moving=null, spot=null;
  let quiet=false; const change=()=>{ if(quiet) return; App.commit(); UI.draw(); };

  // ---- a dial. The range input underneath keeps keys and screen readers working; dragging up and down turns it.
  const ARC=r=>{ const q=r*.7071; return `M${22-q} ${22+q}A${r} ${r} 0 1 1 ${22+q} ${22+q}`; }, NS='http://www.w3.org/2000/svg';
  const path=(c,d)=>{ const p=document.createElementNS(NS,'path'); p.setAttribute('class',c); p.setAttribute('d',d); p.setAttribute('pathLength',100); return p; };
  const span=(p,a,b)=>p.setAttribute('stroke-dasharray',`0 ${(a*100).toFixed(1)} ${((b-a)*100).toFixed(1)} 200`);
  const parts=[path('tr',ARC(16)),path('va',ARC(16)),path('mo',ARC(20.5)),path('ne','M22 18V9')], blankDial=document.createElementNS(NS,'svg'); blankDial.setAttribute('viewBox','0 0 44 40'); blankDial.setAttribute('aria-hidden','true'); blankDial.append(...parts);
  function dial(id,s,get,set,x={}){           // x: at (what it changes: [object, control]), help, after, press, menu, mark (what is moving it), label
    const pic=blankDial.cloneNode(true), [,va,mo,ne]=pic.children, lo=s.log?Math.log(s.min):s.min, hi=s.log?Math.log(s.max):s.max, P=v=>s.log?Math.log(v):v, words=x.help&&Help.get(x.help);
    const home=s.log||s.min<0&&s.max>0?frac(s,s.log?s.def:0):0, out=el('output',{for:id,title:'Click to type a value'});
    const inp=el('input',{type:'range',id,min:lo,max:hi,step:s.step||'any','aria-label':x.label,'aria-description':words?.d,oninput:e=>{ put(s.log?Math.exp(+e.target.value):+e.target.value); },onchange:()=>done(),ondblclick:()=>{ put(s.def); done(); },
      onkeydown:e=>{ const k=e.key, d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[k];
        if(d&&!e.ctrlKey&&!e.altKey){ e.preventDefault(); e.stopPropagation(); put(s.step?get()+d*s.step:unfrac(s,clamp(frac(s,get())+d*(e.shiftKey?.002:.01),0,1))); done(); }
        else if(/^[\d.-]$/.test(k)&&!e.ctrlKey&&!e.altKey){ e.preventDefault(); e.stopPropagation(); type(k); } }});
    const box=el('div',{class:'dial'},pic,inp), root=el('div',{class:'knob'+(x.cls||''),'data-i':x.help},el('label',{for:id},s.label),box,out);
    let shown='';
    function sync(mark){ const v=get(), f=frac(s,v), key=v+'|'+(mark?mark.map(q=>q.toFixed(3)).join():''); if(key===shown) return; shown=key; span(va,Math.min(home,f),Math.max(home,f)); ne.setAttribute('transform',`rotate(${(-135+270*f).toFixed(1)} 22 22)`);
      if(document.activeElement!==inp||!dragging) inp.value=P(v); out.textContent=show(s,v); inp.setAttribute('aria-valuetext',show(s,v));
      if(mark){ const [a,b,now]=mark; span(mo,a,b); mo.style.opacity=1; root.style.setProperty('--now',`${(-135+270*now).toFixed(1)}deg`); } else mo.style.opacity=0; }
    const tell=()=>{ sync(x.mark?.()); x.moved?.(); };
    const put=v=>{ if(s.step) v=Math.round(v/s.step)*s.step; set(clamp(v,s.min,s.max)); tell(); App.touch(); }, done=()=>{ App.commit(); x.after?.(); tell(); };
    const type=first=>{ const r=box.getBoundingClientRect(); UI.ask(r.left,r.top-84,s.label,first??String(+get().toFixed(3)),t=>{ const v=parseFloat(t.replace(',','.')); if(isFinite(v)){ put(v); done(); } }); if(first!==undefined){ const i=$('ask'); i.setSelectionRange(9,9); } };
    let dragging=false;
    box.addEventListener('pointerdown',e=>{ if(e.button) return; e.preventDefault(); inp.focus({preventScroll:true}); x.press?.(); box.setPointerCapture(e.pointerId); let X=e.clientX, Y=e.clientY, f=frac(s,get()), moved=false; dragging=true; root.classList.add('turning');
      const move=m=>{ f=clamp(f+((Y-m.clientY)+(m.clientX-X)*.6)/170*(m.shiftKey||m.ctrlKey?.12:1),0,1); X=m.clientX; Y=m.clientY; moved=true; put(unfrac(s,f)); }, up=()=>{ box.removeEventListener('pointermove',move); box.removeEventListener('pointerup',up); box.removeEventListener('pointercancel',up); dragging=false; root.classList.remove('turning'); inp.value=P(get()); if(moved) done(); };
      box.addEventListener('pointermove',move); box.addEventListener('pointerup',up); box.addEventListener('pointercancel',up); });
    box.addEventListener('dblclick',()=>{ put(s.def); done(); }); out.addEventListener('click',()=>type());
    if(x.menu) root.addEventListener('contextmenu',e=>{ e.preventDefault(); e.stopPropagation(); UI.menu(e.clientX,e.clientY,x.menu()); });
    if(x.link) box.after(x.link); sync(x.mark?.()); root.tell=tell; return x.at?Midi.tag(root,...x.at):root;
  }
  function choice(id,label,opts,cur,go,help,get){      // get: where it stands now, if that can change by itself
    const pick=el('select',{id,'aria-description':help&&Help.get(help)?.d,onchange:e=>go(+e.target.value)},opts.map(([v,t])=>el('option',{value:v,selected:v===cur},t))), root=el('div',{class:'choice','data-i':help},el('label',{for:id},label),pick);
    if(get) root.tell=()=>{ const v=String(Math.round(get())); if(pick.value!==v) pick.value=v; }; return root; }

  // Palettes are chosen by eye: a strip of the colours, and a list of them all.
  const swatch=(s,i)=>el('i',{style:`background:linear-gradient(90deg,${s.swatch[i].map((c,n)=>`${c} ${n*25}% ${n*25+25}%`).join()})`});
  function palette(id,s,go,help,get){
    let cur=-1; const b=el('button',{class:'swatch',id,'aria-haspopup':'menu',onclick:()=>{ const r=b.getBoundingClientRect(); UI.menu(r.left,r.bottom,s.opts.map((t,i)=>[el('span',{class:'swatch'},swatch(s,i),t),()=>{ go(i); $(id)?.focus({preventScroll:true}); },false,i===cur?'Now':'']).slice(s.from||0)); }}), root=el('div',{class:'choice','data-i':help},el('label',{for:id},s.label),b);
    root.tell=()=>{ const v=Math.round(get()); if(v===cur) return; cur=v; b.replaceChildren(swatch(s,v),el('span',{},s.opts[v])); b.setAttribute('aria-label',`${s.label}: ${s.opts[v]}`); }; root.tell(); return root; }

  // Which way a source pushes: a drawn mover goes one way from where the dial is set, everything else to both sides.
  const moverOf=q=>cx().patch.movers[/^m(\d+)$/.exec(q||'')?.[1]-1], oneWay=q=>moverOf(q)?.shape===DRAWN, whole=s=>s===MIX||s===RACK_PARAMS[0];
  const sources=()=>Object.entries(SOURCES).filter(([k,v])=>v.mover===undefined||cx().patch.movers[v.mover]).map(([k,v])=>[k,v.name()]);
  // Let q move this control. A drawn shape needs room above the dial, so the dial makes way: the top of the shape is where it was.
  function connect(o,s,q){
    const had=o.m[s.k]?.s===STILL?null:o.m[s.k]; if(s===SWITCH){ o.m.on={s:q,d:had?.d<0?-1:1}; o.on=true; return; } const d=had?.d??(whole(s)?1:oneWay(q)?.4:.25);
    if(!had&&moverOf(q)&&!(Cut.on&&o.a?.[s.k])){ const f=frac(s,o.p[s.k]), to=v=>{ v=unfrac(s,v); o.p[s.k]=s.step?Math.round(v):v; }; if(oneWay(q)){ if(f+d>1.001) to(1-d); } else if(whole(s)) to(.5); }
    o.m[s.k]={s:q,d}; }
  // The part of the little window that is the same for dials and switches: what is there to choose from, and new movers.
  // Some controls answer the sound without being asked. For those, Nothing has to be said out loud.
  const byItself=(o,s)=>s!==SWITCH&&!!earOf(o,s.k), letBe=(o,s)=>{ if(byItself(o,s)) o.m[s.k]={s:STILL,d:0}; else delete o.m[s.k]; };
  const chooser=(o,s,id)=>[UI.kit.chips('Moved by',[...(byItself(o,s)?[['','The sound, a little'],[STILL,'Nothing']]:[['','Nothing']]),...sources()],o.m[s.k]?.s||'',v=>{ if(v===STILL) letBe(o,s); else if(v) connect(o,s,v); else delete o.m[s.k]; change(); },id+'-src'),whyStill(o,s),
    cx().patch.movers.length<MOVER_MAX||freeMover()>=0?el('select',{id:id+'-new','aria-label':'A new mover for this',onchange:e=>{ const p=MOVER_PRESETS[e.target.value]; if(!p) return; const i=putMover(p.m); if(i<0) return; connect(o,s,'m'+(i+1)); change(); }},el('option',{value:''},'Add a new mover'),MOVER_GROUPS.map(([g,n])=>el('optgroup',{label:n},MOVER_PRESETS.map((p,i)=>p.group===g?el('option',{value:i},p.name):null)))):null];

  // Linked to the sound, but nothing moves? This says why.
  function whyStill(o,s){ const l=o.m[s.k]; if(l?isEar(l.s):byItself(o,s)){ const t=o.deaf||cx().env.deaf?'This does not follow the sound now, because that is switched off.':Cut.on?Sound.heard(Cut.film)?'':'Waiting for a song. Drop one on the Sound row.':Ear.on?'':'Waiting for sound. Open Music and choose where it comes from.'; if(t) return el('p',{class:'why'},t); } return null; }

  // A control of a picture, effect, rack, track or film: it can also be moved by a mover or the music, or drawn on the timeline.
  function control(o,s,uid,help,moved){
    const id=`${uid}-${s.k}`, drawn=()=>Cut.on?o.a?.[s.k]:null, when=()=>{ const r=Cut.cur(), c=r.kind==='clip'?r.clip:null, x=cx().env.when; return c?clamp(x,c.lead,c.lead+c.len):x; };
    const get=()=>(HELD.size?heldAt(o,s.k,when()):undefined)??(drawn()?curve(drawn(),when(),s):o.p[s.k]), set=v=>{ if(Cut.on) Cut.turn(o,s,v); else o.p[s.k]=v; }, link=()=>o.m[s.k]?.s===STILL?null:o.m[s.k];
    const items=()=>[...(Cut.on?[[drawn()?'Show its automation':'Automate this',()=>Lanes.automate(o,s.k)],...(drawn()?[['Clear its automation',()=>{ Cut.dropCurve(o,s.k); UI.draw(); }]]:[])]:[]),...(s.opts?[]:[['Let something move it',()=>open()]]),['Back to the usual setting',()=>{ if(!drawn()) o.p[s.k]=s.def; change(); },!!drawn()],...(link()||byItself(o,s)&&!o.m[s.k]?[['Stop it moving',()=>{ letBe(o,s); popped=null; change(); }]]:[]),...(o.m[s.k]&&!link()?[['Let the sound move it again',()=>{ delete o.m[s.k]; popped=null; change(); }]]:[]),...Midi.items(o,s.k)];
    if(s.opts){ const go=v=>{ set(v); change(); }, c=Midi.tag(s.swatch?palette(id,s,go,help,get):choice(id,s.label,s.opts.map((t,i)=>[i,t]).slice(s.from||0),get(),go,help,get),o,s.k); if(Cut.on) ticks.push([c,c.tell]); c.addEventListener('contextmenu',e=>{ e.preventDefault(); e.stopPropagation(); UI.menu(e.clientX,e.clientY,items()); }); if(drawn()) c.classList.add('auto'); return c; }

    const auto=()=>!link()&&cx().env.react>0&&typeof earLink==='function'&&earLink(o,s.k);
    const mark=()=>{ const l=link(), a=!l&&auto(); if(!l?.d&&!a) return null; const {src,env}=cx(), f=frac(s,get()), h=l?Math.abs(l.d)*env.move*.5:0, one=l&&oneWay(l.s), now=clamp(frac(s,live(o,s.age?{...s,age:0}:s,src,env)),0,1); return one?[clamp(l.d<0?f-2*h:f,0,1),clamp(l.d<0?f:f+2*h,0,1),now]:[clamp(f-h,0,1),clamp(f+h,0,1),now]; };
    const open=()=>{ if(!o.m[s.k]&&!Cut.on&&!whole(s)&&!auto()){ const M=cx().patch.movers; if(!M.length) M.push(cleanMover(MOVERS[0],MOVERS[0])); o.m[s.k]={s:'m1',d:.25}; App.commit(); } popped=id; UI.draw(); };
    const k=dial(id,s,get,set,{at:[o,s.k],help,mark,moved,menu:items,press:()=>{ if(Cut.on) Lanes.touched(o,s.k); },cls:(link()||auto()?' moved':'')+(drawn()?' auto':''),
      link:el('button',{class:'link'+(link()||drawn()?' on':''),id:id+'-link','aria-expanded':'false','aria-label':`Movement for ${s.label}`,'data-i':'link',onclick:()=>{ if(popped===id){ popped=null; UI.draw(); } else open(); }},svg(20,'M1 8C4 -1 7 -1 10 8S16 17 19 8'))});
    if(link()||auto()) k.style.setProperty('--m',hueOf(link()?.s)); if(Cut.on||link()||auto()) ticks.push([k,()=>k.tell()]); k.take=q=>{ connect(o,s,q); change(); };
    pops[id]=()=>{ const dep=S('d','Depth',-1,1,.25,{fmt:v=>Math.round(v*100)+'%'}), d=link()?UI.kit.slider(id+'-depth',dep,()=>link()?.d??0,v=>{ if(link()) link().d=v; k.tell(); }):null;
      return [el('h2',{},`What moves ${s.label}`),...chooser(o,s,id),
        d?el('div',{class:'row plain','data-i':'depth'},el('label',{for:id+'-depth'},'Depth'),el('div',{class:'sl'},d.inp),d.out):null,
        Cut.on?el('button',{class:'btn',id:id+'-draw',onclick:()=>{ if(drawn()) Cut.dropCurve(o,s.k); else{ popped=null; Lanes.automate(o,s.k); } UI.draw(); }},drawn()?'Clear its automation':'Automate on the timeline'):null]; };
    return k;
  }
  // Switching something on or off by hand. While recording it is written down; otherwise it is simply on or off.
  const flips=o=>()=>{ if(Cut.on&&Cut.playing&&Rec.on) Cut.turn(o,SWITCH,running(o,cx().env)?0:1); else o.on=!o.on; stay(o); change(); }, stay=o=>kept.add(o);
  // On or off as a control of its own, so that it can be drawn on the timeline or switched by a mover.
  function gate(o,uid,name,flip){
    const id=uid+'-gate', s=SWITCH, drawn=()=>Cut.on?o.a?.on:null, link=()=>o.m.on, isOn=()=>running(o,cx().env), open=()=>{ popped=id; UI.draw(); };
    const lamp=el('button',{class:'lamp',id,role:'switch','aria-label':name+' on or off',onclick:()=>{ if(drawn()&&o.on){ Cut.turn(o,s,isOn()?0:1); change(); } else flip(); }}), out=el('output',{for:id});
    const root=el('div',{class:'knob gate'+(link()?' moved':'')+(drawn()?' auto':''),'data-i':'gate'},el('label',{for:id},'On / off'),el('div',{class:'dial'},lamp),out,el('button',{class:'link'+(link()||drawn()?' on':''),id:id+'-link','aria-expanded':'false','aria-label':'What switches '+name,'data-i':'gate',onclick:()=>{ if(popped===id){ popped=null; UI.draw(); } else open(); }},svg(20,'M1 8C4 -1 7 -1 10 8S16 17 19 8')));
    if(link()) root.style.setProperty('--m',hueOf(link().s)); let shown; const go=()=>{ const v=isOn(); if(v===shown) return; shown=v; lamp.setAttribute('aria-checked',v); out.textContent=v?'On':'Off'; }; go(); if(Cut.on||link()) ticks.push([root,go]);
    root.addEventListener('contextmenu',e=>{ e.preventDefault(); e.stopPropagation(); UI.menu(e.clientX,e.clientY,[...gateItems(o,open),...Midi.items(o,'on')]); }); root.take=q=>{ connect(o,s,q); change(); }; root.tell=go; Midi.tag(root,o,'on');
    pops[id]=()=>[el('h2',{},'What switches '+name),...chooser(o,s,id),link()?el('div',{class:'row plain'},UI.kit.chips('On when it is',[[1,'On when high'],[-1,'On when low']],link().d<0?-1:1,v=>{ link().d=v; change(); },id+'-way')):null,Cut.on?el('button',{class:'btn',id:id+'-draw',onclick:()=>{ if(drawn()) Cut.dropCurve(o,'on'); else{ popped=null; Lanes.automate(o,'on'); } UI.draw(); }},drawn()?'Clear its automation':'Automate on the timeline'):null];
    return root;
  }
  const gateItems=(o,open)=>[...(Cut.on?[[o.a?.on?'Show its automation':'Automate on and off',()=>{ if(!o.on){ o.on=true; App.commit(); } Lanes.automate(o,'on'); }],...(o.a?.on?[['Clear its automation',()=>{ Cut.dropCurve(o,'on'); UI.draw(); }]]:[])]:[]),...(open?[['Let something switch it',open]]:[]),...(o.m.on?[['Stop it switching',()=>{ delete o.m.on; popped=null; change(); }]]:[])];
  const wetItems=(o,s)=>Cut.on?[[o.a?.[s.k]?'Show '+s.label.toLowerCase()+' automation':'Automate '+s.label.toLowerCase(),()=>{ if(!o.on){ o.on=true; App.commit(); } Lanes.automate(o,s.k); }]]:[];

  let pop=null;
  function placePop(){                       // the little window about movement sits over its dial
    pop?.remove(); pop=null; const at=popped&&$(popped), body=popped&&[...made.values()].find(q=>q.pops[popped])?.pops[popped]; strip.querySelectorAll('.link[aria-expanded=true]').forEach(b=>b.setAttribute('aria-expanded','false')); if(!at||!body){ popped=null; return; } $(popped+'-link').setAttribute('aria-expanded','true');
    pop=el('div',{class:'pop',role:'dialog','aria-label':'Movement'},body(),el('button',{class:'x','aria-label':'Close',onclick:()=>closePop(true)},'\u00d7')); document.body.append(pop); const r=at.getBoundingClientRect();
    pop.style.left=clamp(r.left+22-pop.offsetWidth/2,6,innerWidth-pop.offsetWidth-6)+'px'; pop.style.top=Math.max(6,r.top-pop.offsetHeight-26)+'px';
  }
  function closePop(back){ const id=popped; if(!id) return; popped=null; pop?.remove(); pop=null; const b=$(id+'-link'); b?.setAttribute('aria-expanded','false'); if(back) b?.focus({preventScroll:true}); }

  // ---- the box every device sits in
  // Following the sound, switched off or on for one picture, effect or rack.
  const MUTE='M2 6v4h2.5L8 13V3L4.5 6zM10.5 6l4 4M14.5 6l-4 4', hush=(o,v)=>{ for(const q of [o,...(o.fx||[])]) if(v) q.deaf=true; else delete q.deaf; change(); }, hushItem=o=>[o.deaf?'Follow the sound again':'Do not follow the sound',()=>hush(o,!o.deaf)];
  const DOTS='M3 8h.01M8 8h.01M13 8h.01', FOLD='M10.5 3.5L6 8l4.5 4.5';
  function device(d){                        // {uid,name,color,help,on,toggle,body,items,move:{list,o},cls}
    const key=d.uid, narrow=isNarrow(key), fold=v=>{ narrowTo(key,v??!isNarrow(key)); store('folded',[...folded]); UI.draw(); };
    const menu=(x,y)=>UI.menu(x,y,[...(d.items?.()||[]),[narrow?'Unfold':'Fold',()=>fold(),false,'Double-click'],...(d.page?[['Learn about this',()=>Learn.open(d.page)]]:[])]);
    const name=el('button',{class:'name',id:key+'-open','aria-expanded':String(!narrow),'data-i':d.help,onclick:e=>{ if(e.ctrlKey||e.metaKey||e.shiftKey) return choose(key,e.shiftKey); if(narrow) fold(false); else if(e.detail===0) fold(true); },
      onkeydown:e=>{ const k=e.key; if((k==='Delete'||k==='Backspace')&&d.remove){ e.preventDefault(); e.stopPropagation(); d.remove(); } else if(e.ctrlKey&&(k==='ArrowLeft'||k==='ArrowRight')&&d.shift){ e.preventDefault(); e.stopPropagation(); d.shift(k==='ArrowLeft'?-1:1); $(key+'-open')?.focus(); } }},d.name);
    const head=el('header',{draggable:d.move?'true':undefined,ondblclick:e=>{ if(!e.target.closest('.sw,.tool')&&!narrow&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey) fold(true); },oncontextmenu:e=>{ e.preventDefault(); menu(e.clientX,e.clientY); }},
      d.toggle?el('button',{class:'sw',id:key+'-on',role:'switch','aria-checked':String(d.on),'aria-label':d.name,'data-i':'power',onclick:e=>e.altKey&&d.gate&&!d.move?.o.scene?flipAll(!d.on):d.toggle(),oncontextmenu:e=>{ if(!d.gate) return; e.preventDefault(); e.stopPropagation(); UI.menu(e.clientX,e.clientY,[...gateItems(d.gate),...Midi.items(d.gate,'on')]); }}):null,name,
      d.hush?.deaf?el('button',{class:'tool hush',id:key+'-hush','aria-label':d.name+' does not follow the sound. Let it follow again','data-i':'hush',onclick:()=>hush(d.hush,false)},svg(16,MUTE)):null,narrow?d.extra:[d.extra,d.page?el('button',{class:'tool',id:key+'-learn','aria-label':'Learn about '+d.name,title:'Learn about this',onclick:()=>Learn.open(d.page)},'?'):null,el('button',{class:'tool',id:key+'-fold','aria-label':'Fold '+d.name,'data-i':'fold',onclick:()=>fold(true)},svg(16,FOLD)),el('button',{class:'tool',id:key+'-more','aria-label':'More for '+d.name,title:'Move, reset, remove',onclick:e=>{ const r=e.currentTarget.getBoundingClientRect(); menu(r.left,r.bottom+4); }},svg(16,DOTS))]);
    const box=el('div',{role:'group',class:'dev'+(d.on===false?' off':'')+(narrow?' narrow':'')+(d.cls?' '+d.cls:'')+(picked.has(key)?' picked':''),id:'D-'+key,'aria-label':d.name,style:`--c:${d.color||'#8c8280'}`},head,narrow?null:el('div',{class:'in'},d.body())); box.d=d;
    if(d.gate) Midi.tag(head.firstChild,d.gate,'on');
    if(d.move){ box.move=d.move; head.addEventListener('dragstart',e=>{ moving=d.move; e.dataTransfer.effectAllowed='move'; e.dataTransfer.setData('text/plain',d.name); e.stopPropagation(); }); head.addEventListener('dragend',()=>{ moving=null; drop(null); }); }
    return box;
  }
  // The little drawing on a device, redrawn only when one of its controls has changed.
  function face(o,specs,draw,extra){
    const c=el('canvas',{class:'face','aria-hidden':'true'}), W=124, H=70, d=Math.min(2,devicePixelRatio||1); c.width=W*d; c.height=H*d; let was='';
    const go=()=>{ const {src,env}=cx(), v={}; for(const s of specs) v[s.k]=live(o,s,src,env); const key=specs.map(s=>v[s.k].toFixed(Math.abs(v[s.k])>10?1:2)).join(); if(key===was) return; was=key; const x=c.getContext('2d'); x.setTransform(d,0,0,d,0,0); x.globalAlpha=1; x.globalCompositeOperation='source-over'; x.fillStyle='#090708'; x.fillRect(0,0,W,H); x.save(); draw(x,W,H,v); x.restore(); };
    if(!extra) go(); c.go=go; return c;
  }
  const grid=(...k)=>el('div',{class:'dials'},k.flat().filter(Boolean));
  const needsTick=(o,specs)=>specs.some(s=>o.m?.[s.k]||(Cut.on&&o.a?.[s.k])||cx().env.react>0&&earLink(o,s.k));

  // ---- one effect
  function effect(f,uid,list,inside){
    const E=EFFECTS[f.id], specs=E.params, flip=flips(f), pic=face(f,specs,FACES[f.id]), dials=specs.filter(s=>!s.opts), picks=specs.filter(s=>s.opts);
    const gone=()=>{ if(inside) list.splice(list.indexOf(f),1); else{ f.on=false; kept.delete(f); delete f.a; } change(); }, shift=step(list,f,inside), first=()=>chainOf(list,inside)[0]===f, last=()=>chainOf(list,inside).at(-1)===f;
    const box=device({uid,name:E.name,color:Help.color(f.id),help:'fx.'+f.id,page:'fx.'+f.id,on:f.on,toggle:flip,gate:f,hush:f,move:{list,o:f},shift,remove:gone,
      items:()=>[...gateItems(f),...wetItems(f,MIX),hushItem(f),['Move left',()=>shift(-1),first(),'Ctrl Left'],['Move right',()=>shift(1),last(),'Ctrl Right'],['Back to the usual settings',()=>{ [...specs,MIX].forEach(s=>f.p[s.k]=s.def); f.m={}; delete f.deaf; change(); }],['Remove',gone,false,'Delete']],
      body:()=>[el('div',{class:'left'},pic,picks.map(s=>control(f,s,uid,`fx.${f.id}.${s.k}`))),grid(dials.map(s=>control(f,s,uid,`fx.${f.id}.${s.k}`,pic.go))),el('div',{class:'group wet'},grid(control(f,MIX,uid,'mix'),gate(f,uid,E.name,flip)))]});
    if(needsTick(f,specs)) ticks.push([box,pic.go]); return box;
  }
  const chainOf=(list,inside)=>inside?list:list.filter(f=>f.on||f.fx||kept.has(f)), step=(list,f,inside)=>d=>{ const seen=chainOf(list,inside), to=seen[seen.indexOf(f)+d]; if(!to) return; list.splice(list.indexOf(f),1); list.splice(list.indexOf(to)+(d>0?1:0),0,f); change(); };
  // ---- a rack: its Amount, then the effects inside it
  function rack(f,F){
    const uid='F-'+f.id, flip=flips(f), left=Object.keys(EFFECTS).filter(id=>!f.fx.some(q=>q.id===id)), shift=step(F,f), gone=()=>{ F.splice(F.indexOf(f),1); change(); };
    const name=el('input',{class:'field',id:uid+'-name',type:'text',maxlength:60,'aria-label':'Name of this rack',value:f.name,onchange:e=>{ f.name=e.target.value.trim()||f.name; change(); }});
    return device({uid,name:f.name,color:'#a9c8ff',help:'rack',cls:'rack',on:f.on,toggle:flip,gate:f,hush:f,move:{list:F,o:f},shift,remove:gone,
      items:()=>[...gateItems(f),...wetItems(f,RACK_PARAMS[0]),hushItem(f),['Save this rack',()=>{ App.commit(); App.saveRack(f); }],['Take it apart',()=>ungroup(f),false,'Ctrl Shift G'],['Move left',()=>shift(-1),chainOf(F)[0]===f,'Ctrl Left'],['Move right',()=>shift(1),chainOf(F).at(-1)===f,'Ctrl Right'],['Remove',gone,false,'Delete']],
      body:()=>[el('div',{class:'left'},el('form',{class:'naming',onsubmit:e=>{ e.preventDefault(); f.name=name.value.trim()||f.name; App.commit(); App.saveRack(f); }},name,el('button',{class:'btn',id:uid+'-save'},'Save rack')),
          el('div',{class:'choice'},el('select',{id:uid+'-add','aria-label':'Add an effect to this rack',onchange:e=>{ const id=e.target.value; if(!id) return; f.fx.push(oneFx({id,on:true})); reveal(uid+'-'+id); change(); }},el('option',{value:''},'Add an effect'),left.map(id=>el('option',{value:id},EFFECTS[id].name))))),
        grid(control(f,RACK_PARAMS[0],uid,'rack.amt'),gate(f,uid,f.name,flip)),el('div',{class:'inside'},f.fx.map(q=>effect(q,uid+'-'+q.id,f.fx,true)))]});
  }

  // ---- one picture
  const nameOf=l=>SCENES[l.scene].own?Cut.film?.files.find(f=>f.id===l.file)?.name||'Your file':SCENES[l.scene].name, stillOf=l=>SCENES[l.scene].own?Cut.files.get(l.file)?.poster:UI.sceneStills[l.scene];
  function setPicture(l,k,file){ const same=l.scene===k; l.scene=k; if(file) l.file=file; else delete l.file; if(!same){ [...ABC,'pal'].forEach(c=>{ delete l.p[c]; delete l.m[c]; if(l.a) delete l.a[c]; }); sceneParams(k).forEach(s=>l.p[s.k]=s.def); } }
  function picture(l,i,P){
    const uid='L'+i, list=P.layers, sp=Object.fromEntries(layerSpecs(l).map(s=>[s.k,s])), c=(k,h)=>control(l,sp[k],uid,h||'layer.'+k), flip=flips(l), gone=()=>{ if(list.length>1){ list.splice(list.indexOf(l),1); change(); } }, mir=l.p.mir, shift=d=>{ const j=i+d; if(j<0||j>=list.length) return; list.splice(i,1); list.splice(j,0,l); change(); $(`L${j}-open`)?.focus({preventScroll:true}); };
    const swapTo=()=>{ UI.browse('pictures',{replace:l}); };
    return device({uid,name:nameOf(l),color:'#f4f0ea',help:'scene.'+l.scene,page:SCENES[l.scene].own?null:'scene.'+l.scene,on:l.on,cls:'pict',toggle:flip,gate:l,hush:l,move:{list,o:l},shift,remove:gone,
      items:()=>[...gateItems(l),hushItem(l),['Change picture',swapTo],['Move left',()=>shift(-1),i===0,'Ctrl Left'],['Move right',()=>shift(1),i===list.length-1,'Ctrl Right'],['Duplicate',()=>{ const {id,...q}=structuredClone(l); list.splice(i+1,0,cleanLayer(q)); change(); },list.length>=4],['Back to the usual settings',()=>{ layerSpecs(l).forEach(s=>l.p[s.k]=s.def); l.m={}; delete l.deaf; change(); }],['Remove',gone,list.length<2,'Delete']],
      body:()=>[el('div',{class:'left'},el('button',{class:'face shot',id:uid+'-pick','data-still':'scene:'+l.scene,'aria-label':'Change picture',title:'Change picture',onclick:swapTo},stillOf(l)?el('img',{src:stillOf(l),alt:'',draggable:'false'}):null,el('span',{},'Change')),
          i>0?Midi.tag(choice(uid+'-blend','Expose as',BLENDS.map((b,n)=>[n,b]),l.blend,v=>{ l.blend=v; change(); },'layer.blend',()=>l.blend),l,'blend'):null,sp.pal?c('pal'):null),
        el('div',{class:'group own','data-g':'This picture'},grid(ABC.map(k=>c(k,`scene.${l.scene}.${k}`)),gate(l,uid,nameOf(l),flip))),el('div',{class:'group','data-g':'Exposure'},grid(c('level'),c('speed'))),
        el('div',{class:'group','data-g':'Place'},grid(c('size'),c('turn'),c('x'),c('y'))),el('div',{class:'group','data-g':'Colour'},grid(c('hue'),c('sat'))),
        el('div',{class:'group mir','data-g':'Mirror'},c('mir'),mir>0?grid([4,5,6,7,8].includes(mir)?c('seg'):null,c('mang'),c('moff')):null)]});
  }

  // ---- effects into a rack, and out of it again
  const singles=F=>chainOf(F).filter(f=>!f.fx&&f.on);
  function group(){                          // the chosen ones, or all of them if none are chosen
    const F=cx().patch.fx, mine=chosen().map(n=>n.d.move?.o).filter(o=>o&&!o.fx&&F.includes(o)&&o.on), all=mine.length?singles(F).filter(f=>mine.includes(f)):singles(F); if(!all.length) return UI.say('Switch some effects on first, then group them'); if(!mine.length&&all.length<2) return UI.say('There is only one effect here. Choose it to put it in a rack by itself.');
    const r=cleanRack({name:'My rack',fx:all}); F.splice(F.indexOf(all[0]),0,r); all.forEach(f=>{ f.on=false; kept.delete(f); delete f.a; }); picked.clear(); reveal('F-'+r.id); change(); const n=$('F-'+r.id+'-name'); n?.focus({preventScroll:true}); n?.select(); }
  function ungroup(r){                       // an effect that is in use outside as well has nowhere to go, so it stays in the rack
    const F=cx().patch.fx, racks=F.filter(f=>f.fx), at=document.activeElement?.closest?.('.dev.rack')?.move?.o; r??=chosen().map(n=>n.d.move?.o).find(o=>o?.fx)||racks.find(f=>f===at)||(racks.length===1?racks[0]:null); if(!r) return UI.say(racks.length?'Choose one of the racks first':'There is no rack here');
    const stay_=[]; for(const q of r.fx){ const own=F.find(f=>f.id===q.id); if(own.on){ stay_.push(q); continue; } F.splice(F.indexOf(own),1); Object.assign(own,structuredClone(q)); own.p.mix=(own.p.mix??1)*r.p.amt; F.splice(F.indexOf(r),0,own); }
    if(stay_.length) r.fx=stay_; else F.splice(F.indexOf(r),1); picked.clear(); change(); UI.say(stay_.length?`${stay_.map(q=>EFFECTS[q.id].name).join(' and ')} stayed in the rack, because there is one outside it already`:`${r.name} is taken apart`); }
  function flipAll(v){ const l=boxes().filter(n=>n.d.toggle&&n.d.gate&&!n.move?.o.scene&&!!n.d.on!==v); quiet=true; try{ l.forEach(n=>n.d.toggle()); }finally{ quiet=false; } change(); UI.say(v?'Every effect here is on':'Every effect here is off'); }

  // ---- one mover
  // Its shapes, small enough to choose from at a glance.
  const ICONS=['M1 7C4 -1 6.5 -1 9 7S14 15 17 7','M1 9C3 3 5 5 7 8S10 11 12 5 15 3 17 7','M1 10H5V4H9.5V8H13.5V3H17','M1 12V2C3 8 5 11 9 12V2C11 8 13 11 17 12','M1 12L8 3V12L15 3V12H17','M1 11L4 4 7 9 11 3 14 11 17 6'];
  const shapes=(uid,m,go)=>el('div',{class:'shapes',id:uid+'-shape',role:'group','aria-label':'Shape','data-i':'mover.shape'},SHAPES.map((n,i)=>{ const s=svg(18,ICONS[i]); s.setAttribute('viewBox','0 0 18 14'); s.setAttribute('height',14); return el('button',{id:`${uid}-shape-${i}`,'aria-pressed':String(m.shape===i),'aria-label':n,title:n,onclick:()=>go(i)},s); }));
  function drivesOf(i,P){ const out=[], scan=(o,specs,n)=>{ for(const k in o.m||{}) if(o.m[k].s==='m'+(i+1)) out.push(n+(specs.find(s=>s.k===k)?.label||'On / off').toLowerCase()); }; if(Cut.on&&P.layers.length&&Cut.cur().clip) scan(Cut.cur().clip,CLIP_PARAMS,'Clip '); P.layers.forEach(l=>scan(l,layerSpecs(l),nameOf(l)+' ')); flatFx(P.fx).forEach(f=>{ if(f.on) scan(f,fxParams(f),fxName(f)+' '); });
    if(Cut.on&&!P.layers.length){ const f=Cut.film; scan(f,FILM_PARAMS,'Film '); for(const t of f.tracks){ scan(t,TRACK_PARAMS,t.name+' '); if(t.fx!==P.fx) flatFx(t.fx).forEach(q=>{ if(q.on) scan(q,fxParams(q),fxName(q)+' '); }); } if(f.fx!==P.fx) flatFx(f.fx).forEach(q=>{ if(q.on) scan(q,fxParams(q),fxName(q)+' '); }); }
    return out; }     // tracks and the whole film share their movers
  const things=()=>{ const P=cx().patch; if(!Cut.on||P.layers.length) return [...P.layers,...flatFx(P.fx),...(Cut.on&&Cut.cur().clip?[Cut.cur().clip]:[])]; const f=Cut.film; return [f,...flatFx(f.fx),...f.tracks.flatMap(t=>[t,...flatFx(t.fx)])]; };      // everything these movers can move
  const freeMover=()=>{ const P=cx().patch; return P.movers.findIndex((m,i)=>isPlain(m)&&!things().some(o=>Object.values(o.m||{}).some(l=>l.s==='m'+(i+1)))); };      // one of the usual four that nobody has touched
  function putMover(m){ const P=cx().patch, q=cleanMover(structuredClone(m),MOVERS[3]); let i=freeMover(); if(i>=0) P.movers[i]=q; else if(P.movers.length<MOVER_MAX) i=P.movers.push(q)-1; else { UI.say('Twelve movers is the limit'); return -1; } reveal('mv'+i); return i; }
  function addMover(m,onto){ const i=putMover(m); if(i<0) return; if(onto) return onto('m'+(i+1)); change(); UI.say('Drag its arrows onto any dial, or press the wave beside a dial'); }
  function mover(m,i,drives){
    const uid='mv'+i, src='m'+(i+1), P=cx().patch, hue=hueOf(src), draws=m.shape===DRAWN, once=m.run===1, bs=()=>60/(Cut.on?Cut.film.bpm:App.set.bpm), at=()=>{ const ph=cx().phase(i); return ph-Math.floor(ph); };
    const time=x=>m.sync?+(x*m.beats).toFixed(2)+' b':+(x*m.secs).toFixed(2)+' s';
    const turn=(k,after)=>dial(uid+'-'+k,moverDial(m,k,Cut.on?Cut.film.bar:4),()=>m[k]||0,v=>{ if(v) m[k]=v; else delete m[k]; },{at:[m,k],help:'mover.'+k,after});
    let pic, go, sk; if(draws){ sk=Sketch.make(m,uid+'-draw',{at,length:()=>m.sync?m.beats:m.secs,words:time,changed:done=>{ if(done) change(); else App.touch(); }}); pic=sk.svg; pic.dataset.i='mover.draw'; go=()=>sk.tick(); }
    else { const c=pic=el('canvas',{class:'face','aria-hidden':'true'}), W=124,H=70,d=Math.min(2,devicePixelRatio||1), X0=m.run?0:W*.66; c.width=W*d; c.height=H*d;
      go=()=>{ const x=c.getContext('2d'), ph=cx().phase(i), Y=v=>H/2-v*(H/2-10), val=q=>wave(m.shape,m.run?q/W*NEAR1:ph+(q-X0)/W*2.4,(m.of??i)*50), dot=m.run?ph*W:X0; x.setTransform(d,0,0,d,0,0); x.fillStyle='#090708'; x.fillRect(0,0,W,H); x.lineWidth=1.6; x.strokeStyle=hue; x.beginPath(); for(let q=0;q<=W;q+=2){ const v=Y(val(q)); q?x.lineTo(q,v):x.moveTo(q,v); } x.stroke(); x.fillStyle='#f4f0ea'; x.beginPath(); x.arc(dot,Y(val(dot)),4,0,7); x.fill(); }; }
    const shape=shapes(uid,m,v=>{ if(v===DRAWN&&!m.pts){ m.pts=asPoints(m.shape); m.grid=8; } m.shape=v; opened.add(uid); change(); }), told=el('p',{class:'drives',title:drives.join(', ')},drives.length?'Moves '+drives.join(', '):'Not used yet. Drag arrows to a dial.');
    const rid=()=>{ const at=P.movers.indexOf(m); if(at<0) return; dropMover(P.movers,at,things()); if(!Cut.on) App.phases.splice(at,1);
      for(const S of [folded,opened]) for(let j=at;j<MOVER_MAX;j++) if(S.has('mv'+(j+1))) S.add('mv'+j); else S.delete('mv'+j); store('folded',[...folded]); popped=null; change(); };      // those after it move up one place, folded or open as they were
    const box=device({uid,name:m.name?`${i+1}  ${m.name}`:'Mover '+(i+1),color:hue,help:'mover',page:'movers',cls:'mover'+(drives.length?'':' idle'),remove:rid,
      extra:el('button',{class:'tool grip',id:uid+'-grip','aria-label':`Connect mover ${i+1} to a dial`,'data-i':'grip',onpointerdown:e=>wire(e,src,m.name||'Mover '+(i+1)),onclick:e=>{ if(!e.detail) UI.say('Press the wave beside a dial to choose this mover there'); }},svg(16,'M8 1.5v13M1.5 8h13M8 1.5L6 3.7M8 1.5l2 2.2M8 14.5l-2-2.2M8 14.5l2-2.2M1.5 8l2.2-2M1.5 8l2.2 2M14.5 8l-2.2-2M14.5 8l-2.2 2')),
      items:()=>[['Rename',()=>{ const r=$(uid+'-open').getBoundingClientRect(); UI.ask(r.left,r.top-84,'Name this mover',m.name||'',t=>{ t=t.trim(); if(t) m.name=t.slice(0,40); else delete m.name; change(); }); }],['Duplicate',()=>{ if(P.movers.length>=MOVER_MAX) return UI.say('Twelve movers is the limit'); const {of,...copy}=structuredClone(m); P.movers.push(copy); reveal('mv'+(P.movers.length-1)); change(); },P.movers.length>=MOVER_MAX],['Ready-made movers',()=>UI.browse('movers')],['Remove',rid,false,'Delete']],
      body:()=>[draws?el('div',{class:'left draw'},pic,el('div',{class:'under'},shape,choice(uid+'-grid','Grid',GRIDS,m.grid??8,v=>{ m.grid=v; change(); },'mover.grid'),el('div',{class:'choice','data-i':'mover.point'},el('label',{for:sk.time.id},'Point at'),sk.time),el('div',{class:'choice','data-i':'mover.point'},el('label',{for:sk.high.id},'Height'),sk.high))):el('div',{class:'left'},pic,shape,told),
        el('div',{class:'picks'},choice(uid+'-run','Runs',RUNS.map((r,n)=>[n,r]),m.run||0,v=>{ if(v) m.run=v; else delete m.run; change(); },'mover.run'),choice(uid+'-sync','Timing',[[0,'Free'],[1,'In tempo']],m.sync,v=>{ m.sync=v; change(); },'mover.sync'),
          m.sync?choice(uid+'-beats',m.run?'Length':'Cycle',BEATS,m.beats,v=>{ m.beats=v; change(); },'mover.beats'):null,once&&!Cut.on?again():draws?told:null),
        grid(m.sync?null:turn('secs',()=>sk?.paint()),turn('smooth'),once?turn('wait'):m.run?null:turn('start'))]});
    go(); ticks.push([box,go]); return box;
    function again(){ return el('button',{class:'btn',id:uid+'-again',onclick:()=>App.again()},'Play it again'); }
  }
  // Drag a mover's arrows onto a dial or a switch to connect them.
  function wire(e,src,label){
    if(e.button) return; e.preventDefault(); const tag=el('div',{class:'wire'},label); let over=null, raf=0, x=e.clientX, y=e.clientY; document.body.append(tag); document.body.classList.add('wiring');
    const see=()=>{ tag.style.translate=`${x+12}px ${y-34}px`; const k=document.elementFromPoint(x,y)?.closest?.('#strip .knob'), t=k?.take?k:null; if(t!==over){ over?.classList.remove('hot'); over=t; over?.classList.add('hot'); tag.textContent=t?`${label} moves ${t.querySelector('label').textContent}`:label; } };
    const slide=()=>{ const r=strip.getBoundingClientRect(), d=y>r.top-10?x<r.left+60?-1:x>r.right-60?1:0:0; if(d){ strip.scrollLeft+=d*14; see(); } raf=requestAnimationFrame(slide); }; raf=requestAnimationFrame(slide);
    const move=m=>{ x=m.clientX; y=m.clientY; see(); }, end=()=>{ cancelAnimationFrame(raf); removeEventListener('pointermove',move,true); removeEventListener('pointerup',up,true); removeEventListener('pointercancel',off,true); removeEventListener('keydown',esc,true); tag.remove(); document.body.classList.remove('wiring'); over?.classList.remove('hot'); };
    const up=()=>{ const t=over; end(); if(t){ t.take(src); UI.say(`${label} moves ${t.querySelector('label').textContent}`); } }, off=()=>end(), esc=k=>{ if(k.key==='Escape'){ k.preventDefault(); k.stopImmediatePropagation(); end(); } };
    addEventListener('pointermove',move,true); addEventListener('pointerup',up,true); addEventListener('pointercancel',off,true); addEventListener('keydown',esc,true); see();
  }

  // ---- choosing several devices, to fold them, switch them or take them away together
  const boxes=()=>[...strip.children].filter(n=>n.d), chosen=()=>boxes().filter(n=>picked.has(n.d.uid)); let lastPick=null;
  function choose(key,range){ const l=boxes().map(n=>n.d.uid), a=l.indexOf(lastPick), b=l.indexOf(key); if(range&&a>=0&&b>=0) l.slice(Math.min(a,b),Math.max(a,b)+1).forEach(k=>picked.add(k)); else { picked.has(key)?picked.delete(key):picked.add(key); lastPick=key; } draw(); $(key+'-open')?.focus({preventScroll:true}); }
  function chooseAll(){ boxes().forEach(n=>picked.add(n.d.uid)); draw(); }
  function unchoose(){ if(!picked.size) return; picked.clear(); lastPick=null; draw(); }
  const foldThese=(list,v)=>{ list.forEach(n=>narrowTo(n.d.uid,v)); store('folded',[...folded]); closePop(); UI.draw(); };
  const allFolded=()=>{ const b=boxes(); return b.length>0&&b.every(n=>isNarrow(n.d.uid)); };
  function together(f){ quiet=true; try{ chosen().forEach(n=>f(n.d)); }finally{ quiet=false; } change(); }
  function pickPanel(){
    const l=chosen(), can=l.filter(n=>n.d.toggle), on=can.some(n=>n.d.on), gone=l.filter(n=>n.d.remove), b=(id,t,f,off)=>el('button',{class:'btn',id:'pk-'+id,disabled:!!off,onclick:f},t);
    picks.hidden=!l.length; info.hidden=l.length>0; if(!l.length) return picks.replaceChildren();
    picks.replaceChildren(el('h2',{},l.length===1?'1 device chosen':l.length+' devices chosen'),el('div',{class:'pk'},l.every(n=>isNarrow(n.d.uid))?b('fold','Unfold',()=>foldThese(l,false)):b('fold','Fold',()=>foldThese(l,true)),b('power',on?'Switch off':'Switch on',()=>together(d=>{ if(d.toggle&&d.on===on) d.toggle(); }),!can.length),
      b('gone','Remove',()=>{ together(d=>d.remove?.()); unchoose(); },!gone.length),b('done','Done',unchoose)));
  }
  const MASTERS=[S('pace','Pace',0,3,1),S('light','Exposure',-2,2,0),S('age','Age of film',0,2,1),S('move','Movement',0,2,1)], master=s=>dial('set-'+s.k,s,()=>App.set[s.k],v=>App.set[s.k]=v,{at:[App.set,s.k],help:s.k});

  // ---- laying it all out
  // A module is built again only when something it shows has changed; the rest stay as they are.
  let made=new Map();                        // name -> {node, refs, sig, ticks, pops}
  function keep(key,refs,sig,build){
    sig=JSON.stringify([sig,isNarrow(key),picked.has(key),Cut.on,cx().env.react>0]); const had=made.get(key); if(had&&had.sig===sig&&had.refs.length===refs.length&&had.refs.every((r,i)=>r===refs[i])) return {key,...had};
    const T=ticks, P=pops; ticks=[]; pops={}; const node=build(), q={key,node,refs,sig,ticks,pops}; ticks=T; pops=P; return q;
  }
  const flow=(key,label)=>keep('flow-'+key,[],0,()=>el('div',{class:'flow','data-i':'flow.'+key,id:'flow-'+key},el('span',{},label)));
  const add=(id,label,shelf,help,off)=>el('button',{class:'add',id,disabled:off,'data-i':help,onclick:()=>UI.browse(shelf)},el('b',{},'+'),el('span',{},label));
  const reveal=uid=>{ flash=uid; opened.add(uid); if(folded.delete(uid)) store('folded',[...folded]); };
  function build(){
    const {patch:P}=cx(), r=Cut.on?Cut.cur():null, out=[], F=P.fx, num=(o,s,id,help)=>dial(id,s,()=>o[s.k],v=>o[s.k]=v,{at:[o,s.k],help,after:()=>Timeline.draw()}), beats=(k,label,max)=>S(k,label,0,Math.max(.01,max),0,{fmt:v=>v<.02?'None':`${v.toFixed(1)} b`});
    const naming=(o,label)=>el('input',{class:'field',id:'c-name',type:'text',maxlength:60,'aria-label':label,value:o.name,onchange:e=>{ o.name=e.target.value.trim()||o.name; change(); }});
    if(r?.kind==='sound'){ const c=r.clip, t=Cut.songOf(c), same=t?.ok&&Math.abs(t.bpm/Cut.film.bpm-1)<.001, b=(id,text,f,help,off)=>el('button',{class:'btn',id,'data-i':help,disabled:!!off,onclick:f},text);
      return [keep('beat',[c,t],[t,Cut.film.bpm,Cut.film.bar],()=>device({uid:'beat',name:'Beat',color:'#ff8d92',help:'beat',body:()=>[el('div',{class:'beat'},el('output',{id:'c-bpm'},t?.ok?el('strong',{},Cut.bpmText(t.bpm)):null,!t?'Not measured yet':!t.ok?'No clear beat':same?'beats a minute, and so is the film':`beats a minute. The film is at ${Cut.bpmText(Cut.film.bpm)}`,t?.ok===1?el('small',{},'Its tempo moves about, so the grid may drift'):null),
        el('div',{class:'pair'},same?[b('b-half','Half',()=>Cut.octave(c,.5),'beat.octave',Cut.film.bpm/2<30),b('b-twice','Double',()=>Cut.octave(c,2),'beat.octave',Cut.film.bpm*2>300)]:b('b-follow',t?'Use its tempo':'Find its tempo',()=>Cut.follow(c),'beat.follow',t&&!t.ok)),
        el('div',{class:'pair'},b('b-early','Beat earlier',()=>Cut.shiftBar(c,-1),'beat.bar',!t?.ok),b('b-late','Beat later',()=>Cut.shiftBar(c,1),'beat.bar',!t?.ok)),b('b-here','Bar starts at cursor',()=>Cut.barHere(c),'beat.here'))]})),keep('snd',[c],c,()=>device({uid:'snd',name:'Sound',color:'#d9b4a8',help:'sound',body:()=>[el('div',{class:'left'},naming(c,'Name of this sound')),grid(num(c,S('gain','Volume',0,2,1),'c-gain','sound.gain'),num(c,beats('in','Fade in',c.len-c.out),'c-in','clip.in'),num(c,beats('out','Fade out',c.len-c.in),'c-out','clip.out'))]}))]; }
    if(r?.kind==='clip'){ const c=r.clip; out.push(keep('clp',[c],[c.name,c.in,c.out,c.len,c.p,c.m,c.a],()=>device({uid:'clp',name:'Clip',color:'#ff8d92',help:'clip',body:()=>[el('div',{class:'left'},naming(c,'Name of this clip')),grid(num(c,beats('in','Fade in',c.len-c.out),'c-in','clip.in'),num(c,beats('out','Fade out',c.len-c.in),'c-out','clip.out'),control(c,CLIP_PARAMS[0],'c','clip.pace'))]}))); }
    if(r?.kind==='track'){ const t=r.track; out.push(keep('trk',[t],[t.name,t.blend,t.p,t.m,t.a],()=>device({uid:'trk',name:'Track',color:'#ff8d92',help:'track',body:()=>[el('div',{class:'left'},naming(t,'Name of this track'),Midi.tag(choice('T-blend','Expose as',TRACK_BLENDS.map((b,n)=>[n,b]),t.blend,v=>{ t.blend=v; change(); },'track.blend',()=>t.blend),t,'blend')),grid(TRACK_PARAMS.map(s=>control(t,s,'T','track.'+s.k)))]}))); }
    if(r?.kind==='film') out.push(keep('flm',[Cut.film],[Cut.film.p,Cut.film.m,Cut.film.a],()=>device({uid:'flm',name:'Whole film',color:'#ff8d92',help:'film',body:()=>[grid(FILM_PARAMS.map(s=>control(Cut.film,s,'f','film.'+s.k)))]})));
    if(P.layers.length) out.push(flow('pictures','Pictures'),...P.layers.map((l,i)=>keep('L'+i,[l,P],[l,i,P.layers.length,nameOf(l),!!stillOf(l)],()=>picture(l,i,P))),keep('addL',[],P.layers.length>=4,()=>add('add-layer',P.layers.length>=4?'Four is the limit':'Add a picture','pictures','add.layer',P.layers.length>=4)));
    const used=chainOf(F), many=singles(F).length>1;
    out.push(flow('effects','Effects'),...used.map(f=>keep('F-'+f.id,[f,F],[f,f.fx?.map(q=>isNarrow('F-'+f.id+'-'+q.id))],()=>f.fx?rack(f,F):effect(f,'F-'+f.id,F))),keep('addF',[F],many,()=>el('div',{class:'adds'},add('add-fx','Add an effect','effects','add.fx'),
      many?el('button',{class:'add low',id:'make-rack','data-i':'rack.make',onclick:()=>group()},'Group into a rack'):null)));
    out.push(flow('movers','Movers'));
    if(!Cut.on) out.push(keep('tmp',[],App.set.bpm,()=>{ const bpm=el('input',{class:'field',id:'bpm',type:'number',min:30,max:300,step:'any','aria-label':'Tempo',value:+App.set.bpm.toFixed(1),onchange:e=>{ const v=+e.target.value; if(v>=30&&v<=300) App.set.bpm=v; else e.target.value=App.set.bpm; App.commit(); }}); return device({uid:'tmp',name:'Tempo',color:'#ff8d92',help:'tempo',body:()=>[el('div',{class:'picks'},bpm,el('button',{class:'btn',id:'tap',onclick:()=>App.tap()},'Tap'))]}); }));
    out.push(...P.movers.map((m,i)=>{ const d=drivesOf(i,P); !d.length&&isPlain(m)?dozing.add('mv'+i):dozing.delete('mv'+i); return keep('mv'+i,[m,P],[m,d,m.sync?Cut.on?Cut.film.bar:0:0],()=>mover(m,i,d)); }),keep('addM',[],P.movers.length>=MOVER_MAX,()=>add('add-mover',P.movers.length>=MOVER_MAX?'Twelve is the limit':'Add a mover','movers','add.mover',P.movers.length>=MOVER_MAX)));
    if(!Cut.on) out.push(keep('prj',[],['pace','light','age','move'].map(k=>App.set[k]),()=>device({uid:'prj',name:'Projector',color:'#8c8280',help:'projector',body:()=>[grid(MASTERS.map(master))]})));
    return out;
  }
  const near=new Map(), look=new IntersectionObserver(l=>{ for(const e of l) if(e.isIntersecting&&made.has(e.target.key)){ near.set(e.target,e.target.key); made.get(e.target.key).ticks.forEach(([,f])=>f()); } else near.delete(e.target); });      // the modules in view: only these are kept moving
  let drawnFor='', slid=0;             // slid: how far along the strip is, known without asking the page to measure itself
  function draw(){
    if(!strip) return; const on=!$('panel').hidden&&!!App.patch; $('chain').hidden=!on; if(!on){ closePop(); return; }
    $('chain').classList.toggle('shut',shut); $('strip-fold').setAttribute('aria-expanded',String(!shut)); heading(); if(shut){ strip.replaceChildren(); made.clear(); near.clear(); look.disconnect(); closePop(); return; }
    const who=Cut.on?JSON.stringify([Cut.cur().kind,Cut.cur().clip?.id||Cut.cur().track?.id]):'live:'+App.current, f=document.activeElement?.id, x=who===drawnFor&&slid?strip.scrollLeft:0; if(who!==drawnFor){ popped=null; picked.clear(); } drawnFor=who;
    const was=made, all=build(), now=new Set(all.map(q=>q.node)), hadFocus=strip.contains(document.activeElement)||pop?.contains(document.activeElement); made=new Map(all.map(q=>[q.key,q]));
    for(const q of was.values()) if(!now.has(q.node)){ look.unobserve(q.node); near.delete(q.node); q.node.remove(); }
    all.forEach((q,i)=>{ if(strip.children[i]!==q.node) strip.insertBefore(q.node,strip.children[i]||null); if(q.ticks.length&&q.node.key!==q.key){ q.node.key=q.key; look.observe(q.node); } });
    if((slid||x)&&strip.scrollLeft!==x) strip.scrollLeft=x;
    pickPanel(); foldLabel(); placePop(); if(hadFocus&&f&&$(f)&&$(f)!==document.activeElement) $(f).focus({preventScroll:true});
    if(flash){ const d=$('D-'+flash); flash=''; if(d){ const over=d.offsetWidth>strip.clientWidth-20; strip.scrollLeft+=d.getBoundingClientRect().left-strip.getBoundingClientRect().left-(over?8:(strip.clientWidth-d.offsetWidth)/2); d.classList.remove('new'); requestAnimationFrame(()=>d.classList.add('new')); } }
    Midi.paint();
  }
  let nextTick=0; function tick(){ if(!strip||$('chain').hidden||shut) return; const now=performance.now(); if(now<nextTick) return; nextTick=now+55; for(const key of near.values()) for(const [,f] of made.get(key)?.ticks||[]) f(); }

  function foldLabel(){ const f=$('fold-all'), p=$('pick-all'); if(f) f.textContent=allFolded()?'Unfold all':'Fold all'; if(p) p.textContent=picked.size?'Choose none':'Choose all'; }
  // Following the sound: a switch for what is shown here. Live that is the preset; on the timeline a clip, a track or the whole film.
  function earSwitch(r){
    if(r?.kind==='sound') return null; const chain=r?[[Cut.film,'the film'],...(r.track?[[r.track,'the track']]:[]),...(r.clip?[[r.clip.patch,'this clip']]:[])]:[[App.patch,'this preset']], here=chain.at(-1), all=!r&&!App.set.ears, off=all?'everything':chain.find(([o])=>o.deaf)?.[1];
    return el('button',{id:'ears',role:'switch','aria-checked':String(!off),'aria-label':'Follow the sound','data-i':'ears',onclick:()=>{ if(off){ chain.forEach(([o])=>{ delete o.deaf; }); if(!r) App.set.ears=1; } else here[0].deaf=true; change(); UI.say(off?'It follows the sound again':`Sound no longer moves ${here[1]}`); }},off?`Sound is off for ${off}`:'Follows the sound');
  }
  function heading(){
    const r=Cut.on?Cut.cur():null, jump=(k,n)=>el('button',{id:'jump-'+k,onclick:()=>{ const t=$('flow-'+k); if(t) strip.scrollTo({left:t.offsetLeft-strip.offsetLeft-4,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'}); }},n);
    side.replaceChildren(Cut.on?Timeline.who():el('strong',{class:'of'},App.patch.name),shut?'':el('div',{class:'jumps',role:'group','aria-label':'Go to'},!r||r.kind==='clip'?jump('pictures','Pictures'):null,r?.kind==='sound'?null:[jump('effects','Effects'),jump('movers','Movers')]),shut?'':el('div',{class:'jumps all'},el('button',{id:'pick-all','data-i':'pickall',onclick:()=>picked.size?unchoose():chooseAll()},'Choose all'),el('button',{id:'fold-all','data-i':'foldall',onclick:()=>foldThese(boxes(),!allFolded())},'Fold all')),shut?'':el('div',{class:'jumps ears'},earSwitch(r))); foldLabel();
  }

  // ---- the info box: says what the thing under the pointer, or the focused one, is for
  let told=null;
  const REST=()=>['Point at anything','This box says what it does. Drag a dial up or down to turn it, hold Shift for fine steps, double-click to reset it.'];
  function tell(key,title){ if(key===told||!info) return; told=key; const h=key&&(title!==undefined?{t:key.slice(1),d:title}:Help.get(key)), [t,d]=h?[h.t,h.d]:REST(); info.replaceChildren(el('h2',{},t),el('p',{},d),...(h?.page?[el('button',{class:'more',id:'info-more',onclick:()=>Learn.open(h.page)},'Learn more')]:[])); }
  let calm; const about=e=>{ const t=e.target; if(!t.closest||$('chain').hidden||shut) return; if(info.contains(t)){ clearTimeout(calm); return; } const a=t.closest('[data-i]'); clearTimeout(calm); if(a) return tell(a.dataset.i); const q=t.closest('[title]'); if(q&&!q.closest('.dev')){ const [name,...rest]=q.title.split(/(?<=\.) /); return tell('='+(q.getAttribute('aria-label')||q.textContent.trim()||name),q.title); } calm=setTimeout(()=>tell(null),1200); };

  // ---- dragging devices about, and dropping new ones in from the Add tab
  const accepts=e=>!Timeline.files(e)&&(moving||UI.carry);   // files from the computer go to the timeline
  function drop(e){
    strip.querySelectorAll('.before,.after,.hot').forEach(x=>x.classList.remove('before','after','hot')); spot=null; if(!e) return; const c=UI.carry; if(!moving&&c.mover){ const k=e.target.closest?.('.knob'); spot={take:k?.take}; if(k?.take) k.classList.add('hot'); return; } const  isPic=moving?!!moving.o.scene:!!(c.scene||c.file||c.patch); const over=e.target.closest?.('.dev'); let list;
    if(moving) list=[...strip.querySelectorAll('.dev')].filter(d=>d.move?.list===moving.list); else list=[...strip.querySelectorAll(':scope>.dev')].filter(d=>d.move&&(isPic?!!d.move.o.scene:!d.move.o.scene));
    let best=null; for(const d of list){ const r=d.getBoundingClientRect(); for(const [at,x] of [['before',r.left],['after',r.right]]){ const far=Math.abs(e.clientX-x); if(!best||far<best.far) best={far,d,at}; } } if(best){ best.d.classList.add(best.at); spot=best; } else spot={}; return over;
  }
  function land(){
    const c=UI.carry, P=cx().patch, F=P.fx, at=(list,o)=>{ if(!spot?.d) return list.push(o); const i=list.indexOf(spot.d.move.o); list.splice(i+(spot.at==='after'?1:0),0,o); };
    if(moving){ const {list,o}=moving; if(!spot?.d||spot.d.move.o===o) return; list.splice(list.indexOf(o),1); at(list,o); reveal(''); return change(); }
    if(c.mover) return addMover(c.mover,spot?.take);
    if(c.rack){ const q=cleanRack({...c.rack,id:'',on:true}); at(F,q); bringMovers(P.movers,[q,...q.fx]); reveal('F-'+q.id); return change(); }
    if(c.fx){ const f=F.find(f=>f.id===c.fx); if(spot?.d?.move.o!==f){ F.splice(F.indexOf(f),1); at(F,f); } f.on=true; reveal('F-'+c.fx); return change(); }
    if(c.scene||c.file){ if(!P.layers.length) return UI.say('Choose a clip first, then drop a picture on it'); if(P.layers.length>=4) return UI.say('Four pictures is the limit'); const l=cleanLayer({scene:c.scene||'own',file:c.file,p:{level:.6},seed:Math.random()*300}); at(P.layers,l); reveal('L'+P.layers.indexOf(l)); return change(); }
    if(c.patch&&!Cut.on) return App.load(c.key);
  }

  const swap=v=>{ document.body.classList.toggle('devs',v); UI.draw(); Cut.on?Cut.resize():App.resize(); };       // on a phone the strip and the panel take turns
  function toggle(v=!shut){ shut=v; store('strip',!shut); draw(); if(Cut.on){ Timeline.draw(); Cut.resize(); } else App.resize(); }
  function init(){
    side=el('div',{class:'heads'}); info=el('div',{id:'info'}); strip=el('div',{id:'strip',role:'group','aria-label':'Devices'});
    $('chain').append(el('div',{class:'side'},side,el('button',{class:'tool',id:'strip-fold','aria-label':'Show or hide the devices',title:'Show or hide the devices (Ctrl Alt L)',onclick:()=>toggle()},svg(16,'M3 6l5 5 5-5')),el('button',{id:'undevs',onclick:()=>swap(false)},'Controls'),info,picks=el('div',{id:'picks',role:'group','aria-label':'Chosen devices',hidden:true})),strip); tell(null); told=null; tell('');
    document.addEventListener('pointerover',about,{passive:true}); document.addEventListener('focusin',about);
    strip.addEventListener('wheel',e=>{ if(e.ctrlKey||e.deltaX||!e.deltaY) return; e.preventDefault(); strip.scrollLeft+=e.deltaY; },{passive:false}); strip.addEventListener('scroll',()=>{ slid=strip.scrollLeft; closePop(); },{passive:true});
    strip.addEventListener('dragover',e=>{ if(!accepts(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect=moving?'move':'copy'; drop(e); }); strip.addEventListener('dragleave',e=>{ if(!strip.contains(e.relatedTarget)) drop(null); });
    strip.addEventListener('drop',e=>{ if(!accepts(e)) return; e.preventDefault(); e.stopPropagation(); land(); drop(null); moving=null; UI.carry=null; });
    addEventListener('pointerdown',e=>{ if(pop&&!pop.contains(e.target)&&!e.target.closest('.link,.menu')) closePop(); },true); addEventListener('resize',()=>closePop());
    addEventListener('keydown',e=>{ const t=e.target, here=strip.contains(t)||side.contains(t)||picks.contains(t); if($('chain').hidden||shut||t.matches?.('input:not([type=range]),textarea,select')) return; const k=e.key.toLowerCase(), stop=()=>{ e.preventDefault(); e.stopImmediatePropagation(); };
      if((e.ctrlKey||e.metaKey)&&!e.altKey&&k==='g'&&!Splash.on){ stop(); return e.shiftKey?ungroup():group(); }
      if(here&&(e.ctrlKey||e.metaKey)&&!e.altKey&&k==='a'){ stop(); chooseAll(); } else if(picked.size&&k==='escape'&&!pop){ stop(); unchoose(); } else if(picked.size&&here&&(k==='delete'||k==='backspace')){ stop(); together(d=>d.remove?.()); unchoose(); } },true);
    addEventListener('keydown',e=>{ if(e.key==='Escape'&&pop){ e.preventDefault(); e.stopImmediatePropagation(); closePop(true); } },true);
    addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.altKey&&e.key.toLowerCase()==='l'&&!$('panel').hidden){ e.preventDefault(); e.stopImmediatePropagation(); toggle(); } },true);
  }
  function showFx(id){ document.body.classList.add('devs'); reveal('F-'+id); if(shut) toggle(false); else UI.draw(); }
  function addRack(F,r){ const c=cleanRack({...r,id:'',on:true}); F.push(c); bringMovers(cx().patch.movers,[c,...c.fx]); reveal('F-'+c.id); change(); return c; }
  function addFx(F,id){ const f=F.find(f=>f.id===id); f.on=true; reveal('F-'+id); change(); return f; }
  function addPicture(k,file){ const P=cx().patch; if(!P.layers.length) return UI.say('Choose a clip first'); if(P.layers.length>=4) return UI.say('Four pictures is the limit'); P.layers.push(cleanLayer({scene:k,file,p:{level:.6},seed:Math.random()*300})); reveal('L'+(P.layers.length-1)); change(); }
  return {init,draw,tick,toggle,showFx,addRack,addMover,addFx,addPicture,setPicture,reveal,nameOf,swap,stay,MASTERS,get shut(){return shut;}};
})();
