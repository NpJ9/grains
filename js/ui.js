// The control panel. Live, it changes App.patch (the reel) and App.set (settings that stay between reels).
// On the timeline it changes whatever is selected there; cx() says what that is.
const UI = (() => {
  const $ = id => document.getElementById(id);
  const el = (tag,props={},...kids) => { const e=document.createElement(tag);
    for(const k in props){ const v=props[k]; if(v===undefined||v===false) continue;
      if(k.startsWith('on')) e.addEventListener(k.slice(2),v); else if(k==='class') e.className=v; else e.setAttribute(k,v===true?'':v); }
    e.append(...kids.flat(Infinity).filter(k=>k!==null&&k!==undefined)); return e; };
  const svg = (w,d) => { const s=document.createElementNS('http://www.w3.org/2000/svg','svg'); s.setAttribute('viewBox',`0 0 ${w} 16`); s.setAttribute('width',w); s.setAttribute('height',16); s.setAttribute('aria-hidden','true');
    const p=document.createElementNS('http://www.w3.org/2000/svg','path'); p.setAttribute('d',d); p.setAttribute('fill','none'); p.setAttribute('stroke','currentColor'); p.setAttribute('stroke-width','1.6'); s.append(p); return s; };
  const waveIcon = () => svg(20,'M1 8C4 -1 7 -1 10 8S16 17 19 8');
  const chevron = () => svg(16,'M3 6l5 5 5-5');

  const TABS=[['reels','Reels'],['layers','Layers'],['effects','Effects'],['movement','Movers'],['music','Music']];
  const CUT_TABS=[['add','Add'],['picture','Picture'],['effects','Effects'],['movement','Movers'],['film','Film']];
  const cx=()=>Cut.on?Cut.ctx():{patch:App.patch,src:App.src,env:App.env,phase:i=>App.phases[i]};
  let tabs=TABS, liveTab='reels', cutTab='add';
  let tab='reels', openLayer=0, picking=false, openFx='grain', openIn=null, adding='fx', openLink=null, ticks=[], scopes=[];
  const stills={}, sceneStills={}, fxStills={}, rackStills={}, kept=new WeakSet();   // kept: switched off for a moment, still in the list

  // ---- controls
  const toPos=(s,v)=>s.log?Math.log(v):v, fromPos=(s,x)=>s.log?Math.exp(x):x;
  const frac=(s,v)=>(toPos(s,v)-toPos(s,s.min))/(toPos(s,s.max)-toPos(s,s.min));
  const unfrac=(s,f)=>fromPos(s,toPos(s,s.min)+f*(toPos(s,s.max)-toPos(s,s.min)));
  const show=(s,v)=>s.fmt?s.fmt(v):s.step?String(Math.round(v)):v.toFixed(2);
  const at=f=>`calc(7px + ${clamp(f,0,1).toFixed(4)}*(100% - 14px))`;

  function slider(id,s,get,set,after){
    const out=el('output',{for:id},show(s,get()));
    const inp=el('input',{type:'range',id,min:toPos(s,s.min),max:toPos(s,s.max),step:s.step||'any',
      oninput:e=>{ set(clamp(fromPos(s,+e.target.value),s.min,s.max)); sync(); App.touch(); },
      onchange:()=>{ App.commit(); after?.(); },
      onkeydown:e=>{ const d={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]; if(!d||s.step) return; e.preventDefault();
        const a=toPos(s,s.min),b=toPos(s,s.max); set(fromPos(s,clamp(toPos(s,get())+d*(b-a)/100,a,b))); sync(); App.commit(); },
      ondblclick:()=>{ set(s.def); sync(); App.commit(); }});
    function sync(){ inp.value=toPos(s,get()); out.textContent=show(s,get()); inp.setAttribute('aria-valuetext',show(s,get())); }
    sync(); return {inp,out,sync};
  }
  function chips(label,opts,cur,pick,idp){
    return el('div',{class:'chips',role:'group','aria-label':label},opts.map(([v,t])=>
      el('button',{id:`${idp}-${v}`,'aria-pressed':String(v===cur),onclick:()=>pick(v)},t)));
  }
  // One control of a layer or effect: slider, value, and the wave button that links a mover to it.
  function control(o,s,uid){
    const id=`${uid}-${s.k}`;
    if(s.opts) return el('div',{class:'pick'},el('span',{},s.label),
      chips(s.label,s.opts.map((t,i)=>[i,s.swatch?el('span',{class:'swatch'},el('i',{style:`background:linear-gradient(90deg,${s.swatch[i].map((c,n)=>`${c} ${n*25}% ${n*25+25}%`).join()})`}),t):t]).slice(s.from||0),o.p[s.k],v=>{ o.p[s.k]=v; App.commit(); draw(); },id));
    // With a curve on the timeline, the slider shows it, and moving the slider adds a point at the playhead.
    const drawn=()=>Cut.on?o.a?.[s.k]:null, when=()=>{ const r=Cut.cur(), c=r.kind==='clip'?r.clip:null, x=cx().env.when; return c?clamp(x,c.lead,c.lead+c.len):x; };
    const sl=slider(id,s,()=>drawn()?curve(drawn(),when(),s):o.p[s.k],v=>drawn()?Cut.point(o,s,when(),v):o.p[s.k]=v);
    const band=el('b'), tick=el('u'), wrap=el('div',{class:'sl'},band,tick,sl.inp);
    const link=()=>o.m[s.k], isOpen=openLink===id;
    ticks.push(()=>{ if(drawn()&&(Cut.playing||document.activeElement!==sl.inp)) sl.sync(); const l=link(); band.hidden=tick.hidden=!l||!l.d; if(band.hidden) return;
      const {src,env}=cx(), f=frac(s,drawn()?curve(drawn(),when(),s):o.p[s.k]), h=Math.abs(l.d)*env.move*.5; band.style.left=at(f-h); band.style.right=`calc(100% - (${at(f+h).slice(5,-1)}))`;
      const w=s.age?{...s,age:0}:s; tick.style.left=at(frac(s,live(o,w,src,env))); });
    if(Cut.on) sl.inp.addEventListener('pointerdown',()=>Lanes.touched(o,s.k));
    const row=el('div',{class:'row'+(drawn()?' auto':''),oncontextmenu:e=>{ e.preventDefault(); menu(e.clientX,e.clientY,[...(Cut.on?[[drawn()?'Show its automation':'Automate this',()=>Lanes.automate(o,s.k)],...(drawn()?[['Clear its automation',()=>{ Cut.dropCurve(o,s.k); draw(); }]]:[])]:[]),['Back to the usual setting',()=>{ if(!drawn()) o.p[s.k]=s.def; App.commit(); draw(); },!!drawn()],...(link()?[['Stop it moving',()=>{ delete o.m[s.k]; openLink=null; App.commit(); draw(); }]]:[])]); }},el('label',{for:id},s.label),wrap,sl.out,
      el('button',{class:'link'+(link()||drawn()?' on':''),id:id+'-link','aria-expanded':String(isOpen),'aria-label':`Movement for ${s.label}`,title:Cut.on?'Movement and automation':'Let a mover drive this',
        onclick:()=>{ openLink=isOpen?null:id; if(!isOpen&&!link()&&!Cut.on){ o.m[s.k]={s:'m1',d:.25}; App.commit(); } draw(); }},waveIcon()));
    if(!isOpen) return row;
    const dep=S('d','Depth',-1,1,.25,{fmt:v=>Math.round(v*100)+'%'});
    const parts=[chips('Moved by',[['','Still'],...Object.entries(SOURCES).map(([k,v])=>[k,v.name()])],link()?.s||'',v=>{
      if(v) o.m[s.k]={s:v,d:link()?.d??.25}; else { delete o.m[s.k]; openLink=null; } App.commit(); draw(); },id+'-src')];
    if(link()){ const d=slider(id+'-depth',dep,()=>link()?.d??0,v=>{ if(link()) link().d=v; });
      parts.push(el('div',{class:'row plain'},el('label',{for:id+'-depth'},'Depth'),el('div',{class:'sl'},d.inp),d.out)); }
    if(Cut.on) parts.push(el('div',{class:'acts',style:'margin:4px 0 0'},el('button',{class:'btn',id:id+'-draw',onclick:()=>{ if(drawn()) Cut.dropCurve(o,s.k); else Lanes.automate(o,s.k); draw(); }},drawn()?'Clear its automation':'Automate on the timeline')));
    return el('div',{},row,el('div',{class:'route'},parts));
  }
  function setting(s,id=`set-${s.k}`){
    const sl=slider(id,s,()=>App.set[s.k],v=>App.set[s.k]=v);
    return el('div',{class:'row plain'},el('label',{for:id},s.label),el('div',{class:'sl'},sl.inp),sl.out);
  }
  const choice=(label,k,opts)=>el('div',{class:'pick'},el('span',{},label),chips(label,opts,App.set[k],v=>{ App.set[k]=v; App.commit(); App.resize(true); draw(); },'set-'+k));
  const choosePic=(l,k,file)=>{ const same=l.scene===k; l.scene=k; if(file) l.file=file; else delete l.file; if(!same){ [...ABC,'pal'].forEach(c=>{ delete l.p[c]; delete l.m[c]; if(l.a) delete l.a[c]; }); sceneParams(k).forEach(s=>l.p[s.k]=s.def); } picking=false; App.commit(); draw(); };
  const nameOf=l=>SCENES[l.scene].own?Cut.film?.files.find(f=>f.id===l.file)?.name||'Your file':SCENES[l.scene].name, stillOf=l=>SCENES[l.scene].own?Cut.files.get(l.file)?.poster:sceneStills[l.scene];
  const pic=(id,name,src,on,click)=>el('button',{class:'pic',id,'aria-pressed':String(on),onclick:click},src?el('img',{src,alt:''}):el('i'),name);

  // A small menu at the pointer. items: [words, what to do, greyed out?, its key]
  let shut=null;
  function menu(x,y,items){
    shut?.(); const back=document.activeElement, m=el('div',{class:'menu',role:'menu'},items.map(([t,go,off,key])=>el('button',{role:'menuitem',disabled:!!off,onclick:()=>{ shut(); go(); }},el('span',{},t),key?el('kbd',{},key):null)));
    const away=e=>{ if(!m.contains(e.target)) shut(); }, keys=e=>{ const b=[...m.querySelectorAll('button:enabled')], i=b.indexOf(document.activeElement); e.stopPropagation(); if(e.key==='Escape'||e.key==='Tab'){ e.preventDefault(); shut(); back?.focus?.({preventScroll:true}); } else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length]?.focus(); } };
    shut=()=>{ m.remove(); removeEventListener('pointerdown',away,true); removeEventListener('blur',shut); shut=null; };
    document.body.append(m); m.style.left=Math.max(4,Math.min(x,innerWidth-m.offsetWidth-6))+'px'; m.style.top=Math.max(4,Math.min(y,innerHeight-m.offsetHeight-6))+'px';
    m.addEventListener('keydown',keys); m.addEventListener('contextmenu',e=>e.preventDefault()); addEventListener('pointerdown',away,true); addEventListener('blur',shut); m.querySelector('button:enabled')?.focus({preventScroll:true});
  }
  // ---- racks: a copy goes into the chain, so changing it there leaves the saved one alone
  function addRack(F,r){ const c=cleanRack({...r,id:'',on:true}); F.push(c); openFx=c.id; openIn=null; App.commit(); if(Cut.on) tab='effects'; draw(); $('F-'+c.id+'-open')?.scrollIntoView({block:'nearest'}); return c; }
  const rackTiles=make=>[...(App.racks.length?[el('h2',{},'Yours'),el('div',{class:'pics small'},App.racks.map(r=>el('div',{class:'mine'},make(r.id,r,rackStills[r.id]),el('button',{class:'btn',id:'rack-del-'+r.id,'aria-label':'Delete '+r.name+' from your racks',onclick:()=>App.forgetRack(r.id)},'Delete'))))]:[]),
    ...RACK_GROUPS.flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics small'},RACKS.map((r,i)=>{ if(r.group!==g) return null; const b=make(i,r,rackStills[i]); b.title=r.note; return b; }))])];
  // Ask for one line of text where the pointer is.
  function ask(x,y,label,was,go){
    shut?.(); const back=document.activeElement, inp=el('input',{class:'field',id:'ask',type:'text',value:was,'aria-label':label}), m=el('form',{class:'menu ask',onsubmit:e=>{ e.preventDefault(); const v=inp.value; shut(); go(v); }},el('label',{for:'ask'},label),inp);
    const away=e=>{ if(!m.contains(e.target)) shut(); }; shut=()=>{ m.remove(); removeEventListener('pointerdown',away,true); shut=null; back?.focus?.({preventScroll:true}); };
    m.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape'||e.key==='Tab'){ e.preventDefault(); shut(); } });
    document.body.append(m); m.style.left=Math.max(4,Math.min(x,innerWidth-m.offsetWidth-6))+'px'; m.style.top=Math.max(4,Math.min(y,innerHeight-m.offsetHeight-6))+'px'; addEventListener('pointerdown',away,true); inp.focus(); inp.select();
  }
  let group='all'; const GROUPS=[['all','All'],['trail','Light trails'],['light','Lights'],['space','Space'],['film','Film-makers'],['mine','Yours']];
  const reelPics=ok=>REELS.map((r,i)=>ok(r)?pic('reel-'+i,r.name,stills['reel:'+i],App.current==='reel:'+i,()=>App.load('reel:'+i)):null).filter(Boolean);
  // ---- tabs
  const views={
    reels(){
      const mine=App.mine.map((r,i)=>el('div',{class:'mine'},pic('mine-'+i,r.name,stills['mine:'+r.key],App.current==='mine:'+r.key,()=>App.load('mine:'+r.key)),
        el('button',{class:'btn',id:'del-'+i,style:'min-height:44px;margin-top:4px','aria-label':'Delete '+r.name,onclick:()=>App.forget(r.key)},'Delete')));
      const name=el('input',{class:'field',id:'save-name',type:'text',maxlength:60,placeholder:'Name this reel','aria-label':'Name this reel'});
      const code=el('input',{class:'field',id:'load-code',type:'text',placeholder:'Paste settings here','aria-label':'Paste settings here',autocomplete:'off'});
      return [
        setting(S('pace','Pace',0,3,1)),setting(S('light','Exposure',-2,2,0)),setting(S('age','Age of film',0,2,1)),setting(S('move','Movement',0,2,1)),
        el('h2',{},'Reels'),chips('Which reels',GROUPS,group,v=>{ group=v; draw(); },'reels'),
        group==='mine'?null:el('div',{class:'pics',style:'margin-top:8px'},reelPics(r=>group==='all'||(r.group||'space')===group)),
        el('h2',{},'Your reels'),
        mine.length?el('div',{class:'pics',style:'margin-bottom:12px'},mine):el('p',{class:'hint'},'Change anything, then save it here. '+(Desktop?'Saved reels stay in the app.':'Saved reels stay in this browser.')),
        el('form',{class:'acts',onsubmit:e=>{ e.preventDefault(); App.save(name.value.trim()); }},name,el('button',{class:'btn',id:'save'},'Save')),
        el('form',{class:'acts',onsubmit:e=>{ e.preventDefault(); App.paste(code.value); }},code,el('button',{class:'btn',id:'paste'},'Load')),
        el('div',{class:'acts'},el('button',{class:'btn',id:'copy',onclick:()=>App.copy()},'Copy settings'),el('button',{class:'btn',id:'undo',disabled:!App.canUndo(),onclick:()=>App.undo()},'Undo')),
        el('details',{},el('summary',{},'Projector and keys'),
        choice('Frames a second','fps',[[12,'12'],[18,'18'],[24,'24'],[30,'30'],[60,'60']]),
        choice('Detail','detail',[[0,'Auto'],[540,'Low'],[810,'Medium'],[1080,'High'],[1440,'Very high']]),
        choice('Change reel by itself','cycle',[[0,'Never'],[1,'1 min'],[3,'3 min'],[10,'10 min']]),
        el('dl',{},[['Space','Pause'],['Left, right','Change reel'],['S','Shuffle'],['F','Full screen'],['C','Open or close controls'],['M','Music'],['T','Tap tempo'],['Double-click','Reset a slider'],['Ctrl Z','Undo']].flatMap(([a,b])=>[el('dt',{},a),el('dd',{},b)]))),
      ];
    },
    layers(){
      const P=cx().patch;
      return [el('p',{class:'hint'},'Each layer is one exposure on the same strip of film.'),
        ...P.layers.map((l,i)=>{
          const open=openLayer===i, uid='L'+i;
          return el('section',{class:'unit'+(l.on?' on':'')},
            el('div',{class:'head'},
              el('button',{class:'sw',id:uid+'-on',role:'switch','aria-checked':String(l.on),'aria-label':`${nameOf(l)}, layer ${i+1}`,onclick:()=>{ l.on=!l.on; App.commit(); draw(); }}),
              el('button',{class:'name',id:uid+'-open','aria-expanded':String(open),onclick:()=>{ openLayer=open?-1:i; picking=false; draw(); }},
                stillOf(l)?el('img',{src:stillOf(l),alt:''}):null,el('span',{},nameOf(l)),chevron())),
            open?el('div',{class:'in'},
              el('div',{class:'acts',style:'margin:0 0 8px'},
                el('button',{class:'btn',id:uid+'-pick','aria-expanded':String(picking),onclick:()=>{ picking=!picking; draw(); }},picking?'Keep this picture':'Change picture'),
                i>0?el('button',{class:'btn',id:uid+'-up',onclick:()=>{ P.layers.splice(i-1,0,P.layers.splice(i,1)[0]); openLayer=i-1; App.commit(); draw(); }},'Move up'):null,
                P.layers.length>1?el('button',{class:'btn',id:uid+'-del',onclick:()=>{ P.layers.splice(i,1); openLayer=Math.max(0,i-1); App.commit(); draw(); }},'Remove'):null),
              picking?el('div',{class:'pics small',style:'margin:12px 0'},[...(Cut.on?Cut.film.files.filter(f=>f.kind!=='sound').map(f=>pic(`${uid}-f-${f.id}`,f.name,Cut.files.get(f.id)?.poster,l.file===f.id,()=>choosePic(l,'own',f.id))):[]),...PICTURES().map(k=>pic(`${uid}-s-${k}`,SCENES[k].name,sceneStills[k],l.scene===k,()=>choosePic(l,k)))]):null,
              i>0?el('div',{class:'pick'},el('span',{},'Expose as'),chips('Expose as',BLENDS.map((b,n)=>[n,b]),l.blend,v=>{ l.blend=v; App.commit(); draw(); },uid+'-blend')):null,
              layerSpecs(l).filter(s=>!MIRROR_PARAMS.includes(s)||s.k==='mir'||(l.p.mir>0&&(s.k!=='seg'||[4,5,6,7,8].includes(l.p.mir)))).map(s=>control(l,s,uid))):null);
        }),
        el('div',{class:'acts'},el('button',{class:'btn',id:'add-layer',disabled:P.layers.length>=4,onclick:()=>{
          const used=P.layers.map(l=>l.scene), left=PICTURES().filter(k=>!used.includes(k));
          P.layers.push(cleanLayer({scene:left[Math.random()*left.length|0],p:{level:.6},seed:Math.random()*300})); openLayer=P.layers.length-1; picking=true; App.commit(); draw(); }},P.layers.length>=4?'Four layers is the limit':'Add a layer'))];
    },
    effects(){                               // the ones in use, in order, then pictures of the rest to add
      const F=cx().patch.fx, used=F.filter(f=>f.on||f.fx||kept.has(f)), rest=Object.keys(EFFECTS).filter(id=>!used.some(f=>f.id===id)), singles=used.filter(f=>!f.fx&&f.on);
      const mv=(list,seen,f,d)=>()=>{ const to=seen[seen.indexOf(f)+d]; list.splice(list.indexOf(f),1); list.splice(list.indexOf(to)+(d>0?1:0),0,f); App.commit(); draw(); };
      const acts=(list,seen,f,uid,...more)=>el('div',{class:'acts'},el('button',{class:'btn',id:uid+'-up',disabled:f===seen[0],onclick:mv(list,seen,f,-1)},'Move up'),el('button',{class:'btn',id:uid+'-down',disabled:f===seen.at(-1),onclick:mv(list,seen,f,1)},'Move down'),more);
      const unit=(f,uid,isOpen,press,kids)=>el('section',{class:'unit'+(f.on?' on':'')+(f.fx?' rack':'')},
        el('div',{class:'head'},
          el('button',{class:'sw',id:uid+'-on',role:'switch','aria-checked':String(f.on),'aria-label':fxName(f),title:f.on?'Switch off for a moment':'Switch on',onclick:()=>{ f.on=!f.on; kept.add(f); App.commit(); draw(); }}),
          el('button',{class:'name',id:uid+'-open','aria-expanded':String(isOpen),onclick:press},el('span',{},fxName(f)),f.fx?el('i',{},f.fx.length===1?'1 effect':`${f.fx.length} effects`):null,chevron())),
        isOpen?el('div',{class:'in'},kids()):null);
      const inside=r=>r.fx.map(f=>{ const key=r.id+'/'+f.id, uid='F-'+r.id+'-'+f.id; return unit(f,uid,openIn===key,()=>{ openIn=openIn===key?null:key; draw(); },()=>[fxParams(f).map(s=>control(f,s,uid)),
        acts(r.fx,r.fx,f,uid,el('button',{class:'btn',id:uid+'-del',onclick:()=>{ r.fx.splice(r.fx.indexOf(f),1); App.commit(); draw(); }},'Remove'))]); });
      const one=f=>{ const uid='F-'+f.id, press=()=>{ openFx=openFx===f.id?null:f.id; draw(); };
        if(!f.fx) return unit(f,uid,openFx===f.id,press,()=>[fxParams(f).map(s=>control(f,s,uid)),acts(F,used,f,uid,el('button',{class:'btn',id:uid+'-del',onclick:()=>{ f.on=false; kept.delete(f); delete f.a; App.commit(); draw(); }},'Remove'))]);
        const name=el('input',{class:'field',id:uid+'-name',type:'text',maxlength:60,'aria-label':'Name of this rack',value:f.name,onchange:e=>{ f.name=e.target.value.trim()||f.name; App.commit(); draw(); }}), left=Object.keys(EFFECTS).filter(id=>!f.fx.some(q=>q.id===id));
        return unit(f,uid,openFx===f.id,press,()=>[control(f,RACK_PARAMS[0],uid),inside(f),
          el('select',{id:uid+'-add',class:'more','aria-label':'Add an effect to this rack',onchange:e=>{ const id=e.target.value; if(!id) return; f.fx.push(oneFx({id,on:true})); openIn=f.id+'/'+id; App.commit(); draw(); }},el('option',{value:''},'Add an effect to this rack'),left.map(id=>el('option',{value:id},EFFECTS[id].name))),
          el('form',{class:'acts',onsubmit:e=>{ e.preventDefault(); f.name=name.value.trim()||f.name; App.commit(); App.saveRack(f); }},name,el('button',{class:'btn',id:uid+'-save'},'Save rack')),
          acts(F,used,f,uid,el('button',{class:'btn',id:uid+'-del',onclick:()=>{ F.splice(F.indexOf(f),1); App.commit(); draw(); }},'Remove'))]); };
      return [used.length>1?el('p',{class:'hint'},'The picture runs through these from top to bottom.'):null,
        ...used.map(one),
        singles.length>1?el('div',{class:'acts'},el('button',{class:'btn',id:'make-rack',onclick:()=>{      // the single effects in use become one rack, automation and all
          const r=cleanRack({name:'My rack',fx:singles}); F.splice(F.indexOf(singles[0]),0,r); singles.forEach(f=>{ f.on=false; kept.delete(f); delete f.a; }); openFx=r.id; openIn=null; App.commit(); draw(); const n=$('F-'+r.id+'-name'); n?.scrollIntoView({block:'nearest'}); n?.focus({preventScroll:true}); n?.select(); }},'Group these into a rack')):null,
        el('h2',{},'Add'),chips('Add',[['fx','Effects'],['racks','Racks']],adding,v=>{ adding=v; draw(); },'adding'),
        ...(adding==='fx'?[el('div',{class:'pics small',style:'margin-top:8px'},rest.map(id=>{ const b=pic('F-add-'+id,EFFECTS[id].name,fxStills[id],false,()=>{ const f=F.find(f=>f.id===id); f.on=true; openFx=id; App.commit(); draw(); $('F-'+id+'-open')?.scrollIntoView({block:'nearest'}); }); b.removeAttribute('aria-pressed'); return b; }))]
          :rackTiles((k,r,still)=>{ const b=pic('F-rack-'+k,r.name,still,false,()=>addRack(F,r)); b.removeAttribute('aria-pressed'); return b; }))];
    },
    movement(){
      const bpm=el('input',{class:'field',id:'bpm',type:'number',min:30,max:300,step:'any',value:+App.set.bpm.toFixed(1),onchange:e=>{ const v=+e.target.value; if(v>=30&&v<=300) App.set.bpm=v; else e.target.value=App.set.bpm; App.commit(); }});
      return [el('p',{class:'hint'},'Four movers run all the time. Press the wave beside any slider to let one of them drive it.'),
        Cut.on?null:el('div',{class:'tempo'},el('label',{for:'bpm'},'Tempo'),bpm,el('button',{class:'btn',id:'tap',onclick:()=>App.tap()},'Tap')),
        ...cx().patch.movers.map((m,i)=>{
          const c=el('canvas',{class:'scope','aria-hidden':'true'}); scopes.push([c,m,i]);
          const secs=S('secs','Cycle',.5,240,30,{log:1,fmt:v=>v<10?v.toFixed(1)+' s':Math.round(v)+' s'});
          const sl=slider(`mv${i}-secs`,secs,()=>m.secs,v=>m.secs=v);
          return el('section',{},el('h2',{},'Mover '+(i+1)),c,
            chips('Shape',SHAPES.map((s,n)=>[n,s]),m.shape,v=>{ m.shape=v; App.commit(); draw(); },`mv${i}-shape`),
            chips('Timing',[[0,'Free'],[1,'In tempo']],m.sync,v=>{ m.sync=v; App.commit(); draw(); },`mv${i}-sync`),
            m.sync?chips('Cycle length',BEATS,m.beats,v=>{ m.beats=v; App.commit(); draw(); },`mv${i}-beats`)
              :el('div',{class:'row plain'},el('label',{for:`mv${i}-secs`},'Cycle'),el('div',{class:'sl'},sl.inp),sl.out)); })];
    },
  };

  views.music=()=>{
    const on=Ear.on, parts=[el('p',{class:'hint'},on?`Listening to ${Ear.label}. Nothing is recorded.`:'Play, and the film follows. It listens live; nothing is recorded.')];
    parts.push(el('div',{class:'acts',style:'margin:0 0 6px'},
      Ear.can.input()?el('button',{class:'btn',id:'ear-input','aria-pressed':String(Ear.kind==='input'),onclick:()=>App.listen('input')},'Microphone or interface'):null,
      Ear.can.system()?el('button',{class:'btn',id:'ear-system','aria-pressed':String(Ear.kind==='system'),onclick:()=>App.listen('system')},'This computer'):null,
      on?el('button',{class:'btn',id:'ear-stop',onclick:()=>App.deaf()},'Stop'):null));
    if(!on) parts.push(el('p',{class:'hint'},Desktop?'This computer follows whatever Windows is playing. Sound sent through an ASIO driver may skip Windows, so use an interface input for that.':Ear.can.system()?'This computer: choose Entire screen, then switch on system audio in the browser\'s window. Sound sent through an ASIO driver may skip Windows, so use an interface input for that.':'To follow the sound playing inside your computer, open the copy in your Grains folder.'));
    if(on&&Ear.kind==='input'){ const box=el('div'); parts.push(box); Ear.inputs().then(l=>{ if(l.length>1) box.append(el('div',{class:'pick'},el('span',{},'Input'),chips('Input',l,Ear.device,v=>App.listen('input',v),'ear-dev'))); }); }
    parts.push(el('div',{class:'meters'},Object.entries(Ear.names).map(([k,n])=>{ const b=el('i'); ticks.push(()=>{ b.style.transform=`scaleX(${Ear.v[k].toFixed(3)})`; }); return el('div',{class:'meter'},el('span',{},n),el('div',{},b)); })),
      setting(S('react','Reaction',0,2,1)),setting(S('smooth','Smoothness',0,1,.45)),setting(S('sens','Sensitivity',.25,8,1,{log:1})),
      el('p',{class:'hint',style:'margin-top:14px'},'Every picture and effect already reacts on its own. To choose what follows what, press the wave beside any slider and pick Loudness, Bass, Mids, Highs or Hits.'));
    return parts;
  };

  function draw(){
    if($('panel').hidden) return;
    const f=document.activeElement?.id, b=$('body'), y=b.scrollTop; ticks=[]; scopes=[];
    b.replaceChildren(...[Cut.on&&(tab==='effects'||tab==='movement')?Timeline.who():null,...views[tab]()].flat().filter(Boolean));
    b.scrollTop=y; if(f&&$(f)!==document.activeElement) $(f)?.focus({preventScroll:true});
    $('tabs').querySelectorAll('button').forEach(t=>{ const on=t.id==='tab-'+tab; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1; });
    b.setAttribute('aria-labelledby','tab-'+tab); tickNow();
  }
  function tickNow(){
    if($('panel').hidden) return;
    ticks.forEach(f=>f());
    for(const [c,m,i] of scopes){
      const w=c.clientWidth, h=c.clientHeight, d=Math.min(2,devicePixelRatio||1), x=c.getContext('2d');
      if(c.width!==Math.round(w*d)){ c.width=Math.round(w*d); c.height=Math.round(h*d); }
      x.setTransform(d,0,0,d,0,0); x.clearRect(0,0,w,h);
      const ph=cx().phase(i), Y=v=>h/2-v*(h/2-5), mid=w*.66;
      x.lineWidth=1.5; x.strokeStyle='#8c8280'; x.beginPath();
      for(let q=0;q<=w;q+=1.5){ const v=Y(wave(m.shape,ph+(q-mid)/w*2.4,i*50)); q?x.lineTo(q,v):x.moveTo(q,v); } x.stroke();
      x.fillStyle='#ff8d92'; x.beginPath(); x.arc(mid,Y(wave(m.shape,ph,i*50)),4.5,0,7); x.fill();
    }
  }
  function toggle(on=$('panel').hidden){
    $('panel').hidden=!on; document.body.classList.toggle('panelled',on);
    $('open').setAttribute('aria-expanded',on); $('open').hidden=on;
    if(on){ draw(); } else $('open').focus({preventScroll:true});
    App.resize();
  }
  function music(){ if($('panel').hidden){ tab='music'; toggle(true); } else go('music'); }
  let sayT; const say=t=>{ const s=$('say'); s.textContent=t; s.classList.add('on'); clearTimeout(sayT); sayT=setTimeout(()=>s.classList.remove('on'),3200); };
  function go(t){ tab=t; openLink=null; $('body').scrollTop=0; draw(); $('body').scrollTop=0; }
  const drawTabs=()=>$('tabs').replaceChildren(...tabs.map(([k,n])=>el('button',{role:'tab',id:'tab-'+k,'aria-controls':'body',onclick:()=>go(k)},n)));
  function mode(cut){                       // between the live controls and the timeline's
    if(cut){ liveTab=tab; mode.open=!$('panel').hidden; tabs=CUT_TABS; tab=cutTab; } else { cutTab=tab==='export'?'film':tab; tabs=TABS; tab=liveTab; }
    openLink=null; openLayer=0; picking=false; $('close').hidden=cut; drawTabs(); $('panel').hidden=false; toggle(cut||mode.open);
  }
  // Something else was chosen on the timeline: show its controls, unless the open tab suits it already.
  const scope=()=>{ openLink=null; openLayer=0; picking=false; if(tab==='add'||tab==='film'||tab==='export'){ if(Cut.cur().kind!=='film') tab='picture'; } else if(tab==='picture'&&Cut.cur().kind==='film') tab='effects'; draw(); };
  function init(){
    drawTabs();
    $('tabs').addEventListener('keydown',e=>{ const d={ArrowLeft:-1,ArrowRight:1}[e.key]; if(!d) return; e.preventDefault(); e.stopPropagation();
      const i=tabs.findIndex(t=>t[0]===tab); go(tabs[(i+d+tabs.length)%tabs.length][0]); $('tab-'+tab).focus(); });
    $('close').onclick=()=>toggle(false); $('open').onclick=()=>{ toggle(true); $('tab-'+tab).focus({preventScroll:true}); };
  }
  function title(p){ $('reelName').textContent=p.name; $('reelNote').textContent=p.note; }
  return {init,draw,mode,go,scope,views,choice,control,menu,ask,addRack,rackTiles,fxStills,rackStills,showFx(id){ openFx=id; openLink=null; tab='effects'; draw(); $('F-'+id+'-open')?.scrollIntoView({block:'nearest'}); },kit:{el,svg,slider,chips,pic,frac,unfrac,show},music,tickNow,toggle,say,title,stills,sceneStills,fresh(){ openLayer=0; picking=false; openLink=null; },
    get state(){ return Cut.on?{tab:liveTab,open:mode.open}:{tab,open:!$('panel').hidden}; }, set state(s){ if(TABS.some(t=>t[0]===s?.tab)) tab=s.tab; if(s?.open) toggle(true); }};
})();
