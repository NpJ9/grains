// MIDI: knobs, faders, keys and pads on a device you plug in, each linked to a control on the screen.
// Press the MIDI button, click a control, move a knob. Links to the live visuals and to buttons stay in the app; links to a film are kept in the film.
//   a link: {to, kind:'cc'|'note'|'bend', ch, num, dev, mode, lo, hi}
//   to    what it moves, as words between bars. Live: live|fx|hal|glow, live|layer|0|size, set|pace, load|reel:3, do|play.
//         On the timeline: a track (or film, or sound), then the same address an automation lane has, such as c1x|clipfx|hal|glow.
//         A control inside clips is whichever clip on that track is under the playhead, so cutting a clip in two breaks nothing.
//   mode  follow: goes where the knob goes. press: each press switches. hold: only while held down. rel: a knob without ends
//   lo,hi how far it moves the control, as parts of the whole way (0..1), when it is not all of it. lo above hi turns it round
const LINK_KINDS=['cc','note','bend'], LINK_MODES=['follow','press','hold','rel'];
function cleanLinks(list){                   // accepts anything, returns links that are safe to keep
  const seen=new Set(), part=(v,d)=>typeof v==='number'&&isFinite(v)?clamp(v,0,1):d;
  return (Array.isArray(list)?list:[]).filter(m=>m&&typeof m.to==='string'&&/^[\w|:/-]{4,100}$/.test(m.to)&&LINK_KINDS.includes(m.kind)&&!seen.has(m.to)&&seen.add(m.to)).slice(0,300).map(m=>{ const lo=part(m.lo,0), hi=part(m.hi,1);
    return {to:m.to,kind:m.kind,ch:clamp(Math.round(+m.ch||0),0,15),num:clamp(Math.round(+m.num||0),0,127),dev:String(m.dev||'').slice(0,60),mode:LINK_MODES.includes(m.mode)?m.mode:m.kind==='note'?'press':'follow',...(lo!==0?{lo}:{}),...(hi!==1?{hi}:{})}; });
}

const Midi = (() => {
  const $=id=>document.getElementById(id), {el,chips,slider,frac,unfrac,show}=UI.kit, can=!!navigator.requestMIDIAccess, NOTES=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
  let own=[], grab=false, access=null, state='', names=[], last='';        // own: links kept in the app. grab: a knob has to reach the dial before it takes hold. state: '', asking, on, no
  let on=false, pick=null, waiting=false, once=false, probe=null, back='';            // linking: on or not, the control chosen, whether it is waiting for a knob, whether to stop after one
  const keep=()=>{ try{ localStorage.setItem('grains.midi',JSON.stringify({links:own,grab,used:state==='on'})); }catch{} };

  // ---- buttons that can be linked: words, what it does live, what it does on the timeline
  const DO={play:['Play and stop',()=>App.pause(),()=>Cut.play()],rec:['Record',null,()=>Rec.toggle()],home:['Back to the start',null,()=>Cut.seek(0)],mark:['Add a marker',null,()=>Marks.add()],loop:['Loop',null,()=>Timeline.loop()],next:['Next preset',()=>App.step(1)],prev:['Last preset',()=>App.step(-1)],shuffle:['Shuffle',()=>App.shuffle()],tap:['Tap tempo',()=>App.tap()]};
  const CLIP={gain:()=>S('gain','Volume',0,2,1),in:c=>S('in','Fade in',0,Math.max(.01,c.len-c.out),0),out:c=>S('out','Fade out',0,Math.max(.01,c.len-c.in),0)};
  const BLEND=S('blend','Expose as',0,BLENDS.length-1,0,{opts:BLENDS}), TBLEND=S('blend','Expose as',0,TRACK_BLENDS.length-1,0,{opts:TRACK_BLENDS}), SHOWN=S('on','Show',0,1,1,{opts:['Off','On']});

  // ---- which link belongs to a control. o is what holds the value: a picture, an effect, a clip, the settings
  function toOf(o,k){
    if(o==='do'||o==='load') return o+'|'+k; if(o===App.set) return 'set|'+k;
    if(!Cut.on){ const P=App.patch, i=P.layers.indexOf(o); if(i>=0) return `live|layer|${i}|${k}`; const j=P.movers.indexOf(o); if(j>=0) return `live|mv|${j}|${k}`;
      for(const f of P.fx){ if(f===o) return `live|fx|${f.id}|${k}`; if(f.fx?.includes(o)) return `live|fx|${f.id}/${o.id}|${k}`; } return null; }
    const f=Cut.film, m=f.movers.indexOf(o); if(m>=0) return `film|mv|${m}|${k}`; if(f.sound.clips.includes(o)) return 'sound|clip|x|'+k;
    for(const t of f.tracks){ if(t===o&&(k==='on'||k==='blend')) return `${t.id}|row|x|${k}`; for(const c of t.clips){ if(c===o) return `${t.id}|clip|x|${k}`; const i=c.patch.movers.indexOf(o); if(i>=0) return `${t.id}|clipmv|${i}|${k}`; if(k==='blend'&&c.patch.layers.includes(o)) return `${t.id}|expose|${o.scene}|x`; } }
    const q=Lanes.keyFor(o); return q&&[q[0]?.id||'film',q[1].in,q[1].id,k].join('|');
  }
  // The other way: what an address means now. {name, part, s, list:[{o,k,get,put}]} or {name, act}, or null if there is no such thing any more.
  const plain=(o,k,x={})=>({o,k,get:()=>o[k]??0,put:v=>{ o[k]=v; },...x}), moverThing=(o,k)=>plain(o,k,{put:v=>{ if(v||k==='secs') o[k]=v; else delete o[k]; }});
  function find(to){ try{ return look(to); }catch{ return null; } }
  function look(to){
    const [a,b,c,k]=to.split('|');
    if(a==='do'){ const d=DO[b]; return d&&{name:d[0],part:'Button',act:d[Cut.on?2:1]||null}; }
    if(a==='load'){ const r=/^reel:/.test(b)?REELS[+b.slice(5)]:App.mine.find(r=>'mine:'+r.key===b); return r&&{name:r.name,part:'Preset',act:Cut.on?null:()=>App.load(b)}; }
    if(a==='set'){ const s=Devices.MASTERS.find(s=>s.k===b); return s&&{name:s.label,part:'Projector',s,list:Cut.on?[]:[plain(App.set,b)]}; }
    if(a==='live'){ const P=App.patch, off=Cut.on, thing=(o,s,part)=>({name:s.label,part,s,list:off?[]:[k==='on'?plain(o,k,{get:()=>+o.on,put:v=>{ o.on=!!v; Devices.stay(o); }}):k==='blend'?plain(o,k):{o,k,get:()=>o.p[k],put:v=>{ o.p[k]=v; }}]});
      if(b==='mv'){ const m=P.movers[+c]; return m&&{name:moverDial(m,k).label,part:m.name||'Mover '+(+c+1),s:moverDial(m,k),list:off?[]:[moverThing(m,k)]}; }
      if(b==='layer'){ const l=P.layers[+c], s=k==='blend'?BLEND:k==='on'?SWITCH:layerSpecs(l||{scene:'nebula'}).find(s=>s.k===k); return s&&{...thing(l,s,'Picture '+(+c+1)),...(l?{}:{list:[]})}; }
      const f=Lanes.fxAt(P.fx,c); return f&&thing(f,Lanes.specOf({in:'fx',id:c,k}),c.includes('/')?Lanes.fxAt(P.fx,c.split('/')[0]).name+': '+fxName(f):fxName(f)); }
    if(!Cut.film) return null; const F=Cut.film, r=Cut.cur(), t=a==='film'||a==='sound'?null:F.tracks.find(t=>t.id===a); if(!t&&a!=='film'&&a!=='sound') return null;
    // the clips it means: the one chosen while standing still, otherwise what is under the playhead
    const clips=()=>{ const l=a==='sound'?F.sound.clips:t.clips, T=Cut.T; if(!Cut.playing&&l.includes(r.clip)) return [r.clip]; return l.filter(q=>T>=q.start&&T<q.start+q.len); }, on_=t?.name||(a==='sound'?'Sound':'Whole film');
    if(b==='clip'&&k!=='pace'){ const l=clips(), s=CLIP[k](l[0]||{len:16,in:0,out:0}); return {name:s.label,part:a==='sound'?'Sound':'Clips on '+on_,s,list:l.map(q=>plain(q,k))}; }
    if(b==='row') return k==='blend'?{name:'Expose as',part:on_,s:TBLEND,list:[plain(t,k)]}:{name:'Show',part:on_,s:SHOWN,list:[plain(t,'on',{get:()=>+t.on,put:v=>{ t.on=!!v; }})]};
    if(b==='expose') return {name:'Expose as',part:`${SCENES[c].name}, ${on_}`,s:BLEND,list:clips().flatMap(q=>q.patch.layers.filter(l=>l.scene===c)).map(l=>plain(l,'blend'))};
    if(b==='mv'||b==='clipmv'){ const l=(b==='mv'?[F]:clips().map(q=>q.patch)).map(q=>q.movers[+c]).filter(Boolean), s=moverDial(l[0]||MOVERS[0],k,F.bar); return {name:s.label,part:`${l[0]?.name||'Mover '+(+c+1)}, ${on_}`,s,list:l.map(m=>moverThing(m,k))}; }
    const key={in:b,id:c,k}, s=Lanes.specOf(key); if(!s) return null; const all=b==='track'?[t||F]:b==='clip'?clips():b==='fx'?[Lanes.fxAt(t?t.fx:F.fx,c)]:clips().map(q=>b==='scene'?q.patch.layers.find(l=>l.scene===c):Lanes.fxAt(q.patch.fx,c));
    if(b==='fx'&&!all[0]) return null; const part=Lanes.partOf(key,t);
    return {name:s.label,part:b==='track'?on_:`${part}, ${on_}`,s,list:all.filter(Boolean).map(o=>({o,k,get:()=>Cut.value(o,s),put:v=>Cut.turn(o,s,v)}))};
  }
  const inFilm=to=>!/^(do|set|live|load)\|/.test(to), listOf=to=>inFilm(to)?Cut.film?.midi||[]:own, linkOf=to=>to&&listOf(to).find(m=>m.to===to);
  const wordsOf=m=>(m.kind==='cc'?'CC '+m.num:m.kind==='bend'?'Pitch bend':'Note '+NOTES[m.num%12]+(Math.floor(m.num/12)-2))+(m.ch?`, ch ${m.ch+1}`:'');
  const here=()=>[...own.filter(m=>/^do\|/.test(m.to)||!Cut.on),...(Cut.on?Cut.film.midi||[]:[])];        // links that count where you are now

  // ---- linking
  function put(to,m){                        // m: the new link, or nothing to take it away
    const l=listOf(to).filter(q=>q.to!==to); if(m) l.push(m); if(!inFilm(to)){ own=l; keep(); } else { if(l.length) Cut.film.midi=l; else delete Cut.film.midi; Cut.commit(); } }
  function link(ev,dev){ const to=pick, kind=ev.kind, m=cleanLinks([{to,kind,ch:ev.ch,num:ev.num,dev}])[0]; waiting=false; if(!m) return; put(to,m); probe=kind==='cc'&&ev.x===1?{m,t:performance.now()}:null;
    if(!once) return draw(); const t=find(to); UI.say(`${wordsOf(m)} now ${t?.act!==undefined?'presses':'moves'} ${t?.name||'it'}`); end(); }
  function unlink(to){ put(to); if(pick===to) waiting=false; draw(); }
  function choose(to,listen=true){ if(!to) return; pick=to; waiting=listen; once=false; draw(); }
  async function begin(to){                  // to: straight to one control, and finished once it is linked
    if(Splash.on||Cut.busy) return; if(!on){ on=true; back=UI.tab; } if(to){ pick=to; waiting=true; } once=!!to; if(!to||!access) UI.go('midi'); if($('panel').hidden) UI.toggle(true); draw(); if(!access) await connect(); draw(); }
  function end(){ if(!on) return; on=waiting=once=false; pick=probe=null; if(UI.tab==='midi') UI.go(back&&back!=='midi'?back:'add'); draw(); }

  // ---- the devices
  async function connect(){
    if(access||!can||state==='asking') return; state='asking'; draw();
    try{ access=await navigator.requestMIDIAccess({sysex:false}); state='on'; access.onstatechange=bind; bind(true); keep(); }catch{ state='no'; } draw(); }
  function bind(first){
    const now=[]; for(const i of access.inputs.values()){ if(i.state==='disconnected') continue; now.push(i.name||'MIDI device'); if(!i.ours){ i.ours=true; i.onmidimessage=e=>hear(e.data,i.name||'MIDI device'); } }
    const came=now.filter(n=>!names.includes(n)), left=names.filter(n=>!now.includes(n)); names=now; if(first!==true&&came.length) UI.say(`${came[0]} is connected`); else if(left.length) UI.say(`${left[0]} was unplugged. Its links come back when you plug it in again.`); if(came.length||left.length) draw(); }
  // Connect without asking, if it was used before and is allowed already.
  function wake(){ if(access||!can||state) return; if(Desktop) return void connect(); navigator.permissions?.query({name:'midi'}).then(p=>{ if(p.state==='granted') connect(); }).catch(()=>{}); }

  // ---- what comes in
  function hear(d,dev){
    const type=d[0]>>4, ch=d[0]&15; let ev; if(type===9&&d[2]) ev={kind:'note',num:d[1],x:d[2]/127}; else if(type===8||type===9) ev={kind:'note',num:d[1],x:0}; else if(type===11&&d[1]<120) ev={kind:'cc',num:d[1],x:d[2]/127,raw:d[2]}; else if(type===14) ev={kind:'bend',num:0,x:((d[2]<<7)|d[1])/16383}; else return;
    ev.ch=ch; last=wordsOf(ev); lamp();
    if(waiting){ if(ev.kind!=='note'||ev.x) link(ev,dev); return; } if(Splash.on||Cut.busy) return;
    if(probe){ const {m,t}=probe; if(m.num===ev.num&&ev.kind==='cc'){ if(!ev.x&&performance.now()-t<900){ m.mode='press'; if(inFilm(m.to)) Cut.commit(); else keep(); after.delete(m); draw(); probe=null; return; } probe=null; } }      // full on, then off at once: it is a button, not a knob
    for(const m of here()) if(m.kind===ev.kind&&m.num===ev.num&&m.ch===ch&&(m.dev===dev||!names.includes(m.dev))) apply(m,ev); }
  const after=new WeakMap(), due=new Map(); let raf=0, rest=0;      // after: what a link did last. due: the newest place of each knob, dealt with once a picture
  const settle=()=>{ clearTimeout(rest); rest=setTimeout(()=>App.commit(),400); };
  function apply(m,ev){
    const t=find(m.to), was=after.get(m)||{}, down=ev.x>=(ev.kind==='note'?.001:.5), edge=down&&!was.down; after.set(m,{...was,down}); if(!t) return;
    if(t.act!==undefined){ if(edge) t.act?.(); return; } if(!t.list.length) return; const s=t.s, lo=m.lo??0, hi=m.hi??1, at=()=>s===SWITCH||s===SHOWN?+t.list[0].get():frac(s,t.list[0].get());
    if(s.opts&&s.opts.length===2){ if(m.mode==='press'){ if(edge) set(t,at()>.5?0:1); } else if(down!==at()>.5) set(t,lo>hi?!down:down); return; }
    if(m.mode==='press'){ if(!edge) return; if(s.opts){ const a=Math.round(unfrac(s,Math.min(lo,hi))), b=Math.round(unfrac(s,Math.max(lo,hi))), v=t.list[0].get(); return set(t,v>=b||v<a?Math.max(a,s.from||0):v+1); } return set(t,unfrac(s,Math.abs(at()-hi)<Math.abs(at()-lo)?lo:hi)); }
    if(m.mode==='hold') return set(t,unfrac(s,down?hi:lo));
    if(m.mode==='rel'){ const r=ev.raw??64, d=r>43&&r<85?r-64:r<64?r:r-128; due.set(m,{by:(due.get(m)?.by||0)+d}); } else due.set(m,{x:ev.x}); raf||=requestAnimationFrame(flush); }
  function flush(){
    raf=0; for(const [m,q] of due){ const t=find(m.to); if(!t?.list?.length) continue; const s=t.s, lo=m.lo??0, hi=m.hi??1, now=frac(s,t.list[0].get()); let f;
      if(q.by!==undefined){ const w=after.get(m)||{}, from=w.free!==undefined&&Math.abs(w.free-now)<(s.opts?1/s.opts.length:.001)?w.free:now; f=clamp(from+q.by*.01*(hi<lo?-1:1),Math.min(lo,hi),Math.max(lo,hi)); after.set(m,{...w,free:f}); }
      else { f=lo+(hi-lo)*q.x; const w=after.get(m)||{}, held=w.set!==undefined&&Math.abs(w.set-now)<.02, met=Math.abs(f-now)<.03||w.f!==undefined&&(w.f-now)*(f-now)<=0; after.set(m,{...w,f}); if(grab&&!s.opts&&!held&&!met){ after.set(m,{...w,f,set:undefined}); continue; } after.set(m,{...w,f,set:f}); }
      let v=unfrac(s,f); if(stepped(s)){ v=Math.max(Math.round(v),s.from||0); if(v===t.list[0].get()) continue; } set(t,v); }
    due.clear(); }
  function set(t,v){
    for(const q of t.list) q.put(v===true?1:v===false?0:v); App.touch(); settle();
    for(const e of document.querySelectorAll('#strip [data-map]')) if(e.at&&t.list.some(q=>q.o===e.at[0]&&q.k===e.at[1])){ if(e.tell) e.tell(); else redraw(); } if(t.s.opts) redraw(); }
  let again=0; const redraw=()=>{ again||=requestAnimationFrame(()=>{ again=0; Devices.draw(); if(Cut.on) Timeline.draw(); }); };        // choices and switches are drawn anew; a dial only turns

  // ---- on the screen
  const tag=(e,o,k)=>{ e.at=[o,k]; e.dataset.map=o==='load'?'pad':''; return e; }, addr=e=>e.at&&toOf(...e.at);
  // Lines for a right-click menu.
  const items=(o,k)=>{ const to=can&&!Cut.busy&&toOf(o,k); if(!to) return []; const m=linkOf(to); return m?[[`Unlink ${wordsOf(m)}`,()=>unlink(to)],['Link another MIDI control',()=>begin(to)]]:[['Link a MIDI control',()=>begin(to)]]; };
  let painted=false; function paint(){       // which controls are linked, and to what
    const some=own.length>0||!!Cut.film?.midi; if(some) wake(); if(!on&&!some&&!painted) return; painted=on||some;
    for(const e of document.querySelectorAll('[data-map]')){ const to=addr(e), m=linkOf(to), w=m?wordsOf(m).replace(/^Note /,''):''; if(w) e.dataset.midi=w; else delete e.dataset.midi; e.classList.toggle('chosen',on&&!!to&&to===pick); } }
  function lamp(){ const b=$('midi'); b.classList.add('hit'); clearTimeout(lamp.t); lamp.t=setTimeout(()=>b.classList.remove('hit'),110); const h=$('midi-last'); if(h) h.textContent=last; }
  function draw(){
    document.body.classList.toggle('mapping',on); const b=$('midi'), bar=$('mapbar'); b.setAttribute('aria-pressed',on); b.classList.toggle('live',names.length>0); bar.hidden=!on; if(on){ const t=pick&&find(pick), m=linkOf(pick), q=bar.querySelector('p');
      q.replaceChildren(...(state==='asking'?['Allow MIDI in the question your browser is asking']:!can?['This browser cannot use MIDI. Chrome, Edge or the desktop app can.']:state==='no'?['MIDI is blocked for this page. Allow it beside the address, then try again.']:!names.length?['Plug in your MIDI device. It is found by itself.']:waiting?['Now move a knob or press a pad for ',el('b',{},t?t.name:'it')]:m?[el('b',{},wordsOf(m)),t?.act!==undefined?' presses ':' moves ',el('b',{},t?t.name:'it'),'. Click the next control, or press Done.']:['Click any control with a blue edge'])); bar.classList.toggle('waiting',waiting&&names.length>0); }
    paint(); if(UI.tab==='midi') UI.draw(); }
  UI.views.midi=()=>{
    const hint=t=>el('p',{class:'hint'},t), rows=here(), row=m=>{ const t=find(m.to), sel=pick===m.to, s=t?.s, two=s?.opts?.length===2;
      const f=(k,label,d)=>{ const q=slider('ml-'+k,S(k,label,0,1,d,{fmt:x=>{ const v=unfrac(s,x); return s.opts?s.opts[Math.round(v)]:show(s,stepped(s)?Math.round(v):v); }}),()=>m[k]??d,v=>{ if(v===d) delete m[k]; else m[k]=v; after.delete(m); if(!inFilm(m.to)) keep(); }); return el('div',{class:'row'},el('label',{for:'ml-'+k},label),el('div',{class:'sl'},q.inp),q.out); };
      const works=m.kind==='note'?[['press','Each press switches'],['hold','Only while held']]:[['follow',two?'Follows it':'Follows the knob'],['press','It is a button'],...(two||m.kind==='bend'?[]:[['rel','Endless knob']])];
      return el('li',{class:(sel?'open':'')+(t?'':' gone')},el('button',{class:'mrow',id:'mr-'+m.to.replace(/\W/g,'_'),'aria-expanded':String(sel),onclick:()=>{ pick=sel?null:m.to; waiting=false; if(!on){ on=true; back=''; } draw(); }},el('b',{},wordsOf(m)),el('span',{},t?t.name:'No longer there',el('small',{},t?.part||''))),
        el('button',{class:'x','aria-label':`Unlink ${wordsOf(m)}`,title:'Unlink',onclick:()=>unlink(m.to)},'\u00d7'),
        sel&&t?el('div',{class:'mopt'},t.act!==undefined?null:chips('How it works',works,m.mode,v=>{ m.mode=v; after.delete(m); if(inFilm(m.to)) Cut.commit(); else keep(); draw(); },'ml-mode'),s&&!two?[f('lo','From',0),f('hi','To',1)]:null,el('button',{class:'btn',id:'ml-again',onclick:()=>choose(m.to)},'Use a different knob')):null); };
    const mine=rows.filter(m=>!/^(do|load)\|/.test(m.to)), keys=rows.filter(m=>/^(do|load)\|/.test(m.to)), group=(name,l)=>l.length?[el('h2',{},name),el('ul',{class:'links'},l.map(row))]:[];
    return [el('div',{class:'midi-in'+(names.length?' yes':'')},el('div',{},el('b',{},names.length?names.join(', '):!can?'MIDI does not work in this browser':state==='no'?'MIDI is blocked':state==='on'?'No device found yet':'Not connected'),el('small',{id:'midi-last'},names.length?last||'Move something to see it here':'')),state==='no'||!state&&can?el('button',{class:'btn',id:'midi-ask',onclick:()=>{ state=''; connect(); }},'Connect'):null),
      rows.length?null:el('ol',{class:'howto'},el('li',{},'Click a control. Anything with a blue edge will do.'),el('li',{},'Turn a knob, move a fader, or press a key or pad.'),el('li',{},'That is it. They are linked, and it is saved.')),
      ...group(Cut.on?'Linked in this film':'Linked in Live',mine),...group('Buttons and presets',keys),
      Cut.on?hint(mine.length?'Press Record on the timeline and turn them while the film plays. The moves become automation you can edit.':'Links to the timeline are saved inside the film. Links in Live stay in the app.'):hint('A link to an effect works in every preset. To put a preset on a pad, right-click its picture.'),
      rows.some(m=>m.kind!=='note')?el('div',{class:'pick'},el('span',{},'If a knob and its dial disagree'),chips('If a knob and its dial disagree',[[false,'Jump to the knob'],[true,'Wait until they meet']],grab,v=>{ grab=v; keep(); draw(); },'ml-grab')):null,
      el('div',{class:'acts'},el('button',{class:'btn main',id:'midi-done',onclick:end},'Done'),el('button',{class:'btn',id:'midi-learn',onclick:()=>{ end(); Learn.open('midi'); }},'How it works'),rows.length>1?el('button',{class:'btn',id:'midi-none',onclick:clearAll},'Unlink all'):null)]; };
  async function clearAll(){ const n=here().length; if(await UI.confirm(`Unlink all ${n}?`,Cut.on?'This takes away the links in this film and those to buttons.':'This takes away every link in Live and those to buttons.',[['yes','Unlink all'],['no','Cancel']])!=='yes') return; pick=null; own=Cut.on?own.filter(m=>!/^do\|/.test(m.to)):[]; keep(); if(Cut.on&&Cut.film.midi){ delete Cut.film.midi; Cut.commit(); } draw(); }

  function init(){
    try{ const s=JSON.parse(localStorage.getItem('grains.midi'))||{}; own=cleanLinks(s.links).filter(m=>!inFilm(m.to)); grab=!!s.grab; if(s.used) wake(); }catch{}
    for(const [id,k] of [['play','play'],['next','next'],['prev','prev'],['shuffle','shuffle'],['t-play','play'],['t-rec','rec'],['t-loop','loop'],['t-home','home']]) tag($(id),'do',k);
    $('midi').onclick=()=>on?end():begin(); $('mapbar').querySelector('button').onclick=end;
    addEventListener('contextmenu',e=>{ const t=!e.defaultPrevented&&e.target.closest?.('[data-map]'), l=t?items(...t.at):[]; if(l.length){ e.preventDefault(); UI.menu(e.clientX,e.clientY,l); } });      // controls without a menu of their own
    // While linking, a click on a control chooses it and does nothing else.
    const press=e=>{ if(!on||e.button) return; const t=e.target.closest?.('[data-map=""]'); if(!t) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.type==='pointerdown'){ const to=addr(t); if(to) choose(to); } }; ['pointerdown','mousedown','click','dblclick'].forEach(n=>addEventListener(n,press,true));
    addEventListener('keydown',e=>{ const t=e.target, k=e.key, typing=t.matches?.('input:not([type=range]),textarea'); if((e.ctrlKey||e.metaKey)&&!e.shiftKey&&!e.altKey&&k.toLowerCase()==='m'){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) on?end():begin(); return; }
      if(!on||typing||document.querySelector('.menu,dialog[open]')) return; const stop=()=>{ e.preventDefault(); e.stopImmediatePropagation(); }, at=t.closest?.('[data-map=""]');
      if(k==='Escape'){ stop(); if(waiting&&!once){ waiting=false; pick=null; draw(); } else end(); } else if((k==='Enter'||k===' ')&&at){ stop(); choose(addr(at)); } else if((k==='Delete'||k==='Backspace')&&linkOf(pick)){ stop(); unlink(pick); } },true);
    draw(); }
  return {init,tag,items,paint,begin,end,find,toOf,get ready(){return names.length>0;},get on(){return on;}};
})();
