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

  const TABS=[['reels','Presets'],['add','Add'],['music','Music'],['learn','Learn']];
  const CUT_TABS=[['add','Add'],['film','Film'],['learn','Learn']];
  const cx=()=>Cut.on?Cut.ctx():{patch:App.patch,src:App.src,env:App.env,phase:i=>moverPhase(App.patch.movers[i],App.moverClock(i))};
  let tabs=TABS, liveTab='reels', cutTab='add';
  let tab='reels', ticks=[], carry=null, shelf='', aim=null, find='';     // carry: what is being dragged from the Add tab. aim: what a picture chosen there is for
  const stills={}, sceneStills={}, fxStills={}, rackStills={};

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
  function setting(s,id=`set-${s.k}`){
    const sl=slider(id,s,()=>App.set[s.k],v=>App.set[s.k]=v);
    return el('div',{class:'row plain','data-i':s.k},el('label',{for:id},s.label),el('div',{class:'sl'},sl.inp),sl.out);
  }
  const choice=(label,k,opts)=>el('div',{class:'pick'},el('span',{},label),chips(label,opts,App.set[k],v=>{ App.set[k]=v; App.commit(); App.resize(true); draw(); },'set-'+k));
  const pic=(id,name,src,on,click)=>el('button',{class:'pic',id,'aria-pressed':String(on),onclick:click},src?el('img',{src,alt:''}):el('i'),name);

  // A small menu at the pointer. items: [words, what to do, greyed out?, its key]
  let shut=null;
  function menu(x,y,items){
    shut?.(); const back=document.activeElement, m=el('div',{class:'menu',role:'menu'},items.map(it=>{ if(!it) return el('hr'); const [t,go,off,key]=it; return el('button',{role:'menuitem',disabled:!!off,onclick:()=>{ shut(); go(); }},el('span',{},t),key?el('kbd',{},key):null); }));
    const away=e=>{ if(!m.contains(e.target)) shut(); }, keys=e=>{ const b=[...m.querySelectorAll('button:enabled')], i=b.indexOf(document.activeElement); e.stopPropagation(); if(e.key==='Escape'||e.key==='Tab'){ e.preventDefault(); shut(); back?.focus?.({preventScroll:true}); } else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length]?.focus(); } };
    shut=()=>{ m.remove(); removeEventListener('pointerdown',away,true); removeEventListener('blur',shut); shut=null; };
    document.body.append(m); m.style.left=Math.max(4,Math.min(x,innerWidth-m.offsetWidth-6))+'px'; m.style.top=Math.max(4,Math.min(y,innerHeight-m.offsetHeight-6))+'px';
    m.addEventListener('keydown',keys); m.addEventListener('contextmenu',e=>e.preventDefault()); addEventListener('pointerdown',away,true); addEventListener('blur',shut); m.querySelector('button:enabled')?.focus({preventScroll:true});
  }
  const rackTiles=make=>[...(App.racks.length?[el('h2',{},'Yours'),el('div',{class:'pics small'},App.racks.map(r=>el('div',{class:'mine'},make(r.id,r,rackStills[r.id]),el('button',{class:'btn',id:'rack-del-'+r.id,'aria-label':'Delete '+r.name+' from your racks',onclick:()=>App.forgetRack(r.id)},'Delete'))))]:[]),
    ...RACK_GROUPS.flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics small'},RACKS.map((r,i)=>{ if(r.group!==g) return null; const b=make(i,r,rackStills[i]); b.title=r.note; return b; }))])];
  // Ask for one line of text where the pointer is.
  function ask(x,y,label,was,go){
    shut?.(); const back=document.activeElement, inp=el('input',{class:'field',id:'ask',type:'text',value:was,'aria-label':label}), m=el('form',{class:'menu ask',onsubmit:e=>{ e.preventDefault(); const v=inp.value; shut(); go(v); }},el('label',{for:'ask'},label),inp);
    const away=e=>{ if(!m.contains(e.target)) shut(); }; shut=()=>{ m.remove(); removeEventListener('pointerdown',away,true); shut=null; back?.focus?.({preventScroll:true}); };
    m.addEventListener('keydown',e=>{ e.stopPropagation(); if(e.key==='Escape'||e.key==='Tab'){ e.preventDefault(); shut(); } });
    document.body.append(m); m.style.left=Math.max(4,Math.min(x,innerWidth-m.offsetWidth-6))+'px'; m.style.top=Math.max(4,Math.min(y,innerHeight-m.offsetHeight-6))+'px'; addEventListener('pointerdown',away,true); inp.focus(); inp.select();
  }
  // A question in the middle of the window. choices: [answer, words]; the first is the usual one, Escape gives the last.
  const confirm=(title,note,choices)=>new Promise(y=>{ const back=document.activeElement, d=el('dialog',{class:'ask-box','aria-label':title},el('h2',{},title),el('p',{},note),el('div',{class:'acts'},choices.map(([v,t],i)=>el('button',{class:'btn'+(i?'':' main'),id:'answer-'+v,onclick:()=>end(v)},t)))), end=v=>{ d.close(); d.remove(); back?.focus?.({preventScroll:true}); y(v); };
    d.addEventListener('cancel',e=>{ e.preventDefault(); end(choices.at(-1)[0]); }); d.addEventListener('keydown',e=>e.stopPropagation()); document.body.append(d); d.showModal(); });
  // The bar along the top: what is open, whether it is saved, and which half of the app this is.
  let topWas=''; function top(){
    const cut=Cut.on, own=App.current?.startsWith?.('mine:'), name=cut?Files.called():App.patch?.name||'', note=cut?Files.status():own?'Your preset':'Preset', due=cut&&/^(Not|Changes)/.test(note), key=[cut,name,note,Cut.busy].join('|'); if(key===topWas) return; topWas=key;
    const d=$('doc'); d.querySelector('b').textContent=name; d.querySelector('span').textContent=note; d.classList.toggle('due',due); d.setAttribute('aria-label',`${name}. ${note}. Open the menu`);
    $('save-now').disabled=cut&&(note==='Saved'||note==='New film'||Cut.busy); $('save-now').title=cut?'Save the film (Ctrl S)':'Keep this look as a preset of your own (Ctrl S)'; $('t-live').setAttribute('aria-pressed',!cut); $('timeline').setAttribute('aria-pressed',cut); $('music').hidden=cut; $('t-export').hidden=!cut; $('t-live').disabled=$('doc').disabled=$('home').disabled=Cut.busy; }
  const savePreset=()=>{ const r=$('save-now').getBoundingClientRect(); ask(r.left,r.bottom+4,'Name your preset',App.patch.name,v=>App.save(v.trim())); };
  function docMenu(){ const r=$('doc').getBoundingClientRect(); if(Cut.on) return Files.menu(r.left,r.bottom+4);
    menu(r.left,r.bottom+4,[['Save as your own preset',savePreset,false,'Ctrl S'],['Your presets',()=>{ group='mine'; if($('panel').hidden) toggle(true); go('reels'); }],'',['Copy settings as text',()=>App.copy()],['Undo',()=>App.undo(),!App.canUndo(),'Ctrl Z']]); }
  let group='all'; const GROUPS=[['all','All'],['quiet','Minimal'],['shapes','Shapes'],['lab','Experiments'],['chamber','Bubble chamber'],['trail','Light trails'],['light','Lights'],['space','Space'],['film','Film-makers'],['mine','Yours']];
  const preset=(id,name,k)=>Midi.tag(pic(id,name,stills[k],App.current===k,()=>App.load(k)),'load',k), reelPics=ok=>REELS.map((r,i)=>ok(r)?preset('reel-'+i,r.name,'reel:'+i):null).filter(Boolean);
  // ---- tabs
  const views={
    reels(){
      const mine=App.mine.map((r,i)=>el('div',{class:'mine'},preset('mine-'+i,r.name,'mine:'+r.key),
        el('button',{class:'btn',id:'del-'+i,style:'min-height:44px;margin-top:4px','aria-label':'Delete '+r.name,onclick:()=>App.forget(r.key)},'Delete')));
      const name=el('input',{class:'field',id:'save-name',type:'text',maxlength:60,placeholder:'Name this preset','aria-label':'Name this preset'});
      const code=el('input',{class:'field',id:'load-code',type:'text',placeholder:'Paste settings here','aria-label':'Paste settings here',autocomplete:'off'});
      return [
        chips('Which presets',GROUPS,group,v=>{ group=v; draw(); },'reels'),
        group==='mine'?null:el('div',{class:'pics',style:'margin-top:8px'},reelPics(r=>group==='all'||(r.group||'space')===group)),
        el('h2',{},'Your presets'),
        mine.length?el('div',{class:'pics',style:'margin-bottom:12px'},mine):el('p',{class:'hint'},'Change anything, then save it here. '+(Desktop?'Saved presets stay in the app.':'Saved presets stay in this browser.')),
        el('form',{class:'acts',onsubmit:e=>{ e.preventDefault(); App.save(name.value.trim()); }},name,el('button',{class:'btn',id:'save'},'Save')),
        el('form',{class:'acts',onsubmit:e=>{ e.preventDefault(); App.paste(code.value); }},code,el('button',{class:'btn',id:'paste'},'Load')),
        el('div',{class:'acts'},el('button',{class:'btn',id:'copy',onclick:()=>App.copy()},'Copy settings'),el('button',{class:'btn',id:'undo',disabled:!App.canUndo(),onclick:()=>App.undo()},'Undo')),
        el('details',{},el('summary',{},'Picture settings'),
        choice('Frames a second','fps',[[12,'12'],[18,'18'],[24,'24'],[30,'30'],[60,'60']]),
        choice('Detail','detail',[[0,'Auto'],[540,'Low'],[810,'Medium'],[1080,'High'],[1440,'Very high']]),
        choice('Change preset by itself','cycle',[[0,'Never'],[1,'1 min'],[3,'3 min'],[10,'10 min']])),
      ];
    },
    // Everything that can be put on the picture or the timeline. One press marks it, a double-click or Enter adds it, and all of it can be dragged.
    add(){
      const live=!Cut.on, f=Cut.film, r=live?null:Cut.cur(), P=cx().patch, name=live?'the picture':r.kind==='clip'?r.clip.name:r.kind==='track'?r.track.name:'the whole film';
      const shelves=[...(live?[]:[['reels','Presets']]),['pictures','Pictures'],['effects','Effects'],['racks','Racks'],['movers','Movers'],...(live?[]:[['own','Files']])]; if(!shelves.some(q=>q[0]===shelf)) shelf=shelves[0][0];
      if(aim&&(aim.clip?live||Cut.byId(aim.clip.id).clip!==aim.clip:aim.replace?!P.layers.includes(aim.replace):!P.layers.length)) aim=null;
      const use=it=>{ if(aim?.clip){ if(!it.patch) return; const c=aim.clip, p=cleanPatch(it.patch); if(c.name===c.patch.name) c.name=p.name; c.patch=p; Cut.commit(); draw(); return say(`${p.name}. The clip keeps its place, length and fades.`); }
        if(aim&&(it.scene||it.file)){ if(aim.replace){ Devices.setPicture(aim.replace,it.scene||'own',it.file); App.commit(); return draw(); } return Devices.addPicture(it.scene||'own',it.file); }
        if(it.mover) Devices.addMover(it.mover); else if(it.rack) live?Devices.addRack(P.fx,it.rack):Cut.addRack(it.rack); else if(it.fx) live?Devices.addFx(P.fx,it.fx):Cut.addFx(it.fx); else if(live) Devices.addPicture(it.scene); else Cut.add(it); };
      const tile=(id,label,url,it,help,more='')=>{ const quick=aim?.clip?!!it.patch:aim?.replace&&(it.scene||it.file), b=pic(id,label,url,!!quick&&(aim.clip?aim.clip.patch.name===it.patch.name:it.file?aim.replace.file===it.file:aim.replace.scene===it.scene),e=>{ document.querySelectorAll('.pic.ready').forEach(x=>x.classList.remove('ready')); if(quick) return use(it); if(e.detail===1) return b.classList.add('ready'); if(e.detail<=2) use(it); });
        if(!quick) b.removeAttribute('aria-pressed'); if(help) b.dataset.i=help; if(it.fx) b.style.setProperty('--c',Help.color(it.fx)); b.dataset.find=(label+' '+more+' '+(help&&Help.get(help)?.d||'')).toLowerCase(); b.draggable=true; b.querySelector('img')?.setAttribute('draggable','false');
        b.addEventListener('dragstart',e=>{ const info=it.file&&f.files.find(q=>q.id===it.file); carry={...it,len:live?0:info?.dur?info.dur*f.bpm/60:f.bar*(info?4:8)}; e.dataTransfer.setData('text/plain',label); e.dataTransfer.effectAllowed='copy'; }); return b; };
      const sets=(make,cls,reels)=>[...(reels?[['quiet','Quiet and minimal'],['shapes','Shapes in motion'],['lab','Experiments, wired to the sound'],['chamber','Out of the bubble chamber']]:[['shapes','Shapes in motion'],['lab','Strange waters and broken glass']]),['trail','Light trails and flares'],['light','Lights and grain'],['space','Space and laboratory'],['film','After the film-makers']].flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics '+cls},make(g))]);
      const inp=el('input',{type:'file',id:'own-files',multiple:true,accept:'video/*,audio/*,image/*,.mkv',hidden:true,onchange:e=>{ Cut.addFiles([...e.target.files]); e.target.value=''; }}), hint=t=>el('p',{class:'hint'},t), own=l=>l.map(q=>tile('own-'+q.id,q.name+(q.gone?' (missing)':''),Cut.files.get(q.id)?.poster,{file:q.id}));
      const show={
        reels:()=>[aim?.clip?el('div',{class:'aim'},el('p',{},`Choose a preset to put in place of ${aim.clip.name}. The clip keeps its place, length and fades. The arrow keys go through them, Enter puts one in.`),el('button',{class:'btn',id:'aim-done',onclick:()=>{ aim=null; draw(); }},'Done')):hint('Finished looks, ready to use. Drag one onto a track, or double-click to add it at the cursor.'),el('h2',{},'Yours'),el('div',{class:'pics'},tile('add-now','Playing live: '+App.patch.name,stills[App.current],{patch:App.patch}),App.mine.map((q,i)=>tile('add-mine-'+i,q.name,stills['mine:'+q.key],{patch:q.patch}))),...sets(g=>REELS.map((q,i)=>(q.group||'space')===g?tile('add-reel-'+i,q.name,stills['reel:'+i],{patch:q},'',q.note):null),'',true)],
        pictures:()=>[aim?el('div',{class:'aim'},el('p',{},aim.replace?`Choose a picture to put in place of ${Devices.nameOf(aim.replace)}. Press as many as you like to compare them.`:`Double-click a picture to expose it over ${name}.`),el('button',{class:'btn',id:'aim-done',onclick:()=>{ aim=null; draw(); }},'Done')):hint(live?'Double-click a picture to expose it over the others, or drag it into the strip below.':'Single pictures to build your own look from. Drag one to a track or into the strip below, or double-click it for a new clip.'),
          ...(aim&&!live&&f.files.some(q=>q.kind!=='sound')?[el('h2',{},'Your files'),el('div',{class:'pics small'},own(f.files.filter(q=>q.kind!=='sound')))]:[]),...sets(g=>PICTURES().filter(k=>groupOf(k)===g).map(k=>tile('add-pic-'+k,SCENES[k].name,sceneStills[k],{scene:k},'scene.'+k)),'small')],
        effects:()=>[hint(`Drag an effect into the strip below${live?'':', or onto a clip or track'}, or double-click to add it to ${name}.`),...Object.entries(FX_KINDS).flatMap(([k,[n]])=>[el('h2',{},n),el('div',{class:'pics small fx'},Object.keys(EFFECTS).filter(id=>HELP_FX[id].kind===k).map(id=>tile('add-fx-'+id,EFFECTS[id].name,fxStills[id],{fx:id},'fx.'+id)))])],
        racks:()=>[hint(`Several effects set up to work together. Drag one into the strip below${live?'':' or onto a track'}, or double-click to add it to ${name}.`),...rackTiles((k,q,url)=>tile('add-rack-'+k,q.name,url,{rack:q},'',q.note||''))],
        movers:()=>[hint(`Movers turn dials for you. Drag one straight onto a dial in the strip below, or double-click to add it to ${name}, then drag its arrows onto a dial.`),...MOVER_GROUPS.flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics small'},MOVER_PRESETS.map((q,i)=>q.group===g?tile('add-mover-'+i,q.name,moverPics[i]??=moverPic(q.m),{mover:q.m},'='+q.name+'='+q.note,q.note):null))])],
        own:()=>[hint('Videos, photos and songs from your computer. You can also drop them anywhere on this window, or onto a track to choose the place.'),el('button',{class:'btn main',id:'own-add',onclick:()=>inp.click()},'Choose files'),f.files.length?el('div',{class:'pics',style:'margin-top:16px'},own(f.files)):null],
      }[shelf]();
      return [el('input',{class:'field find',id:'find',type:'search',placeholder:'Search','aria-label':'Search',value:find,oninput:e=>{ find=e.target.value; sift(); }}),el('div',{class:'who'},chips('Show',shelves,shelf,v=>{ shelf=v; aim=null; $('body').scrollTop=0; draw(); $('body').scrollTop=0; },'shelf')),inp,...show];
    },
  };

  views.music=()=>{
    const on=Ear.on, parts=[el('p',{class:'hint'},on?`Listening to ${Ear.label}. Nothing is recorded.`:'Play, and the film follows. It listens live; nothing is recorded. To use a song you have as a file, drop it on this window.')];
    parts.push(el('div',{class:'acts',style:'margin:0 0 6px'},
      Ear.can.input()?el('button',{class:'btn',id:'ear-input','aria-pressed':String(Ear.kind==='input'),onclick:()=>App.listen('input')},'Microphone or interface'):null,
      Ear.can.system()?el('button',{class:'btn',id:'ear-system','aria-pressed':String(Ear.kind==='system'),onclick:()=>App.listen('system')},'This computer'):null,
      on?el('button',{class:'btn',id:'ear-stop',onclick:()=>App.deaf()},'Stop'):null));
    if(!on) parts.push(el('p',{class:'hint'},Desktop?'This computer follows whatever Windows is playing. Sound sent through an ASIO driver may skip Windows, so use an interface input for that.':Ear.can.system()?'This computer: choose Entire screen, then switch on system audio in the browser\'s window. Sound sent through an ASIO driver may skip Windows, so use an interface input for that.':'To follow the sound playing inside your computer, open the copy on your own computer.'));
    if(on&&Ear.kind==='input'){ const box=el('div'); parts.push(box); Ear.inputs().then(l=>{ if(l.length>1) box.append(el('div',{class:'pick'},el('span',{},'Input'),chips('Input',l,Ear.device,v=>App.listen('input',v),'ear-dev'))); }); }
    parts.push(el('div',{class:'meters'},Object.entries(Ear.names).map(([k,n])=>{ const b=el('i'); ticks.push(()=>{ b.style.transform=`scaleX(${Ear.v[k].toFixed(3)})`; }); return el('div',{class:'meter'},el('span',{},n),el('div',{},b)); })),
      setting(S('react','Reaction',0,2,1)),setting(S('smooth','Smoothness',0,1,.45)),setting(S('sens','Sensitivity',.25,8,1,{log:1})),
      el('p',{class:'hint',style:'margin-top:14px'},'Every picture and effect already reacts on its own. To choose what follows what, press the wave beside any dial and pick Loudness, Bass, Mids, Highs or Hits.'));
    return parts;
  };

  const moverPics=[], groupOf=k=>SCENES[k].group||(SCENES[k].by?'film':'space');
  function sift(){                           // show only what matches the search, and only headings with something under them
    const q=find.trim().toLowerCase().split(/\s+/).filter(Boolean); $('body').querySelectorAll('.pic[data-find]').forEach(b=>(b.closest('.mine')||b).hidden=!q.every(w=>b.dataset.find.includes(w)));
    $('body').querySelectorAll('h2').forEach(h=>{ const n=h.nextElementSibling; h.hidden=q.length>0&&n?.classList.contains('pics')&&!n.querySelector('.pic:not([hidden])')||!!n?.classList.contains('pics')&&![...n.children].some(c=>!c.hidden); });
  }
  // Opens the Add tab for a purpose: another exposure, or a picture to put in place of one.
  function browse(to,why){ shelf=to; find=''; aim=to==='pictures'?why||{add:true}:why||null; if($('panel').hidden) toggle(true); go('add'); }
  // Q puts another preset in the chosen clip, or another picture in place of one, without moving anything.
  function swap(){
    if(aim?.replace||aim?.clip){ aim=null; return draw(); } const l=document.activeElement?.closest?.('.dev')?.move?.o, r=Cut.on?Cut.cur():null; if(l?.scene) browse('pictures',{replace:l}); else if(!r) browse('pictures',{replace:App.patch.layers[0]}); else if(r.kind==='clip') browse('reels',{clip:r.clip}); else return say('Press a clip first, then Q to swap what is in it');
    const L=tiles(), b=L.find(b=>b.getAttribute('aria-pressed')==='true')||L[0]; b?.focus({preventScroll:true}); b?.scrollIntoView({block:'center'}); }
  const tiles=()=>[...$('body').querySelectorAll('.pic[data-find]')].filter(b=>b.offsetParent);
  function ready(b){ if(!b) return; document.querySelectorAll('.pic.ready').forEach(x=>x.classList.remove('ready')); if(!b.hasAttribute('aria-pressed')) b.classList.add('ready'); b.focus({preventScroll:true}); b.scrollIntoView({block:'nearest'}); }
  // The browser by keyboard: down from the search field into the results, arrows to go about, Enter to add.
  function hands(e){
    const t=e.target, k=e.key; if(e.ctrlKey||e.metaKey||e.altKey) return; const stop=()=>{ e.preventDefault(); e.stopPropagation(); };
    if(t.id==='find'){ if(k==='ArrowDown'||k==='Enter'){ stop(); ready(tiles()[0]); } else if(k==='Escape'){ stop(); if(find){ find=t.value=''; sift(); } else t.blur(); } return; }
    if(!t.matches('.pic[data-find]')) return; if(k==='Escape'){ stop(); if(aim){ aim=null; draw(); } return document.activeElement?.blur(); } const L=tiles(), i=L.indexOf(t); let n;
    if(k==='ArrowLeft'||k==='ArrowRight') n=L[i+(k==='ArrowLeft'?-1:1)]; else if(k==='Home') n=L[0]; else if(k==='End') n=L.at(-1); else if(k==='ArrowUp'||k==='ArrowDown'){ const r=t.getBoundingClientRect(), x=r.left+r.width/2, up=k==='ArrowUp'; let best=1e9; for(const b of L){ const q=b.getBoundingClientRect(), dy=up?r.top-q.bottom:q.top-r.bottom; if(dy<-4) continue; const d=dy*3+Math.abs(q.left+q.width/2-x); if(d<best){ best=d; n=b; } } if(!n&&up){ stop(); return $('find')?.focus(); } } else return;
    stop(); ready(n); }
  // Hidden on the timeline to leave more room for the film. Anything that needs it brings it back.
  let slim=false; try{ slim=localStorage.getItem('grains.slim')==='1'; }catch{}
  function shelfOn(v){ slim=!v; try{ localStorage.setItem('grains.slim',slim?'1':'0'); }catch{} document.body.classList.toggle('slim',slim); $('shelf').setAttribute('aria-pressed',!slim); if(Cut.on) requestAnimationFrame(()=>Cut.resize()); }
  // Keys that work on both halves of the app. True if this was one of them.
  function key(e){
    const alt=e.altKey, k=alt&&/^(Digit\d|Key[A-Z])$/.test(e.code)?e.code.slice(-1).toLowerCase():e.key.toLowerCase();
    const f=alt?{b:()=>Cut.on?shelfOn(slim):toggle(),5:()=>Cut.on?shelfOn(slim):toggle(),7:()=>tab==='learn'&&!$('panel').hidden&&!(slim&&Cut.on)?Cut.on?go('add'):toggle(false):Learn.open('start')}[k]:e.shiftKey?null:{f:()=>{ if($('panel').hidden) toggle(true); if(!aim) go('add'); const f=$('find'); f?.focus(); f?.select(); },',':()=>{ if($('panel').hidden) toggle(true); if(Cut.on) return go('film'); go('reels'); const d=$('body').querySelector('details'); d.open=true; d.scrollIntoView(); }}[k];
    if(!f) return false; if(!e.repeat) f(); return true; }
  function draw(){
    Devices.draw(); if($('panel').hidden) return;
    const f=document.activeElement?.id, b=$('body'), y=b.scrollTop; ticks=[];
    b.replaceChildren(...[...views[tab]()].flat().filter(Boolean));
    if(tab==='add'&&find) sift(); b.scrollTop=y; if(f&&$(f)&&!$('chain').contains($(f))&&$(f)!==document.activeElement) $(f)?.focus({preventScroll:true});
    $('tabs').querySelectorAll('button').forEach(t=>{ const on=t.id==='tab-'+tab; t.setAttribute('aria-selected',on); t.tabIndex=on?0:-1; });
    b.setAttribute('aria-labelledby','tab-'+tab); Midi.paint(); tickNow();
  }
  function tickNow(){
    if($('panel').hidden) return;
    ticks.forEach(f=>f());
    Devices.tick(); if(tab==='learn') Learn.tick();
  }
  function toggle(on=$('panel').hidden){
    $('panel').hidden=!on; document.body.classList.toggle('panelled',on);
    $('open').setAttribute('aria-expanded',on); $('open').hidden=on; $('help').setAttribute('aria-pressed',on&&tab==='learn');
    draw(); if(!on) $('open').focus({preventScroll:true});
    App.resize();
  }
  function music(){ if($('panel').hidden){ tab='music'; toggle(true); } else go('music'); }
  let sayT; const say=t=>{ const s=$('say'); s.textContent=t; s.classList.add('on'); clearTimeout(sayT); sayT=setTimeout(()=>s.classList.remove('on'),3200); };
  function go(t){ if(!views[t]) return; if(slim&&Cut.on) shelfOn(true); $('help').setAttribute('aria-pressed',t==='learn'); if(t!=='add') aim=null; tab=t; document.body.classList.remove('devs'); $('body').scrollTop=0; draw(); $('body').scrollTop=0; }
  const drawTabs=()=>$('tabs').replaceChildren(...tabs.map(([k,n])=>el('button',{role:'tab',id:'tab-'+k,'aria-controls':'body',onclick:()=>go(k)},n)));
  function mode(cut){                       // between the live controls and the timeline's
    if(cut){ liveTab=tab; mode.open=!$('panel').hidden; tabs=CUT_TABS; tab=cutTab; } else { cutTab=tab==='export'?'film':tab; tabs=TABS; tab=liveTab; }
    aim=null; find=''; if(tab==='learn'&&cut) tab='add'; $('close').hidden=cut; $('shelf').hidden=!cut; drawTabs(); $('panel').hidden=false; toggle(cut||mode.open);
  }
  // Something else was chosen on the timeline: show its controls, unless the open tab suits it already.
  // The shelves of presets, pictures and files are the same whatever is chosen, so they are left alone.
  const scope=()=>{ const same=Cut.on&&!aim&&(tab==='add'&&/^(reels|pictures|own)$/.test(shelf)||tab==='learn'&&Learn.page!=='lesson'&&!/^(fx|scene)\./.test(Learn.page)); aim=null; if(same){ Devices.draw(); top(); } else draw(); };
  function init(){
    drawTabs(); Devices.init(); shelfOn(!slim); $('shelf').onclick=()=>shelfOn(slim); $('body').addEventListener('keydown',hands); document.addEventListener('dragend',()=>{ carry=null; });
    $('tabs').addEventListener('keydown',e=>{ const d={ArrowLeft:-1,ArrowRight:1}[e.key]; if(!d) return; e.preventDefault(); e.stopPropagation();
      const i=tabs.findIndex(t=>t[0]===tab); go(tabs[(i+d+tabs.length)%tabs.length][0]); $('tab-'+tab).focus(); });
    $('doc').onclick=docMenu; $('save-now').onclick=()=>Cut.on?Files.save():savePreset(); $('help').onclick=()=>tab==='learn'&&!$('panel').hidden?Cut.on?go('add'):toggle(false):Learn.open('start'); $('t-live').onclick=()=>Cut.close(); $('timeline').onclick=()=>Cut.open(); $('t-export').onclick=()=>go('export');
    $('close').onclick=()=>toggle(false); $('devs').onclick=()=>Devices.swap(true); $('open').onclick=()=>{ toggle(true); $('tab-'+tab).focus({preventScroll:true}); };
  }
  function title(p){ $('reelName').textContent=p.name; $('reelNote').textContent=p.note; top(); }
  return {init,draw,key,swap,top,confirm,savePreset,mode,go,scope,cx,views,choice,menu,ask,browse,groupOf,addRack:(F,r)=>Devices.addRack(F,r),fxStills,rackStills,showFx:id=>Devices.showFx(id),get carry(){return carry;},set carry(v){carry=v;},kit:{el,svg,slider,chips,pic,frac,unfrac,show},music,tickNow,toggle,say,title,stills,sceneStills,fresh(){ aim=null; },
    get tab(){return tab;},get state(){ return Cut.on?{tab:liveTab,open:mode.open}:{tab,open:!$('panel').hidden}; }, set state(s){ if(TABS.some(t=>t[0]===s?.tab)) tab=s.tab; if(s?.open) toggle(true); }};
})();
