// The Learn tab: a short start, lessons you do on the real picture, and a page for every effect and picture.
const Learn = (() => {
  const $=id=>document.getElementById(id), {el,chips}=UI.kit;
  let page='start', from='effects', wipe=50, watch=[], got=new Set();          // got: steps of the open lesson already done
  const P=()=>UI.cx().patch, punch=()=>P().movers.find(m=>m.shape===DRAWN&&m.run===2), fx=id=>P().fx.find(f=>f.id===id), hint=t=>el('p',{class:'hint'},t), p=t=>el('p',{class:'say'},t);
  const touch=()=>{ App.commit(); UI.draw(); };
  const first=v=>{ const l=P().movers; if(!l.length) bringMovers(l,[{m:{x:{s:'m1'}}}]); Object.assign(l[0],v); touch(); };      // changes the first mover, and puts one there if they have all been taken away
  const turnOn=(id,v={})=>{ const f=fx(id); f.on=true; Object.assign(f.p,v); Devices.reveal('F-'+id); touch(); };
  const set=(id,k,v)=>{ fx(id).p[k]=v; touch(); }, pic=()=>P().layers[0];
  const only=(layers,on={})=>({name:'Lesson',note:'Change anything, nothing here is precious',layers,fx:Object.keys(EFFECTS).map(id=>({id,on:!!on[id],p:on[id]||{}}))});
  const begin=patch=>Cut.on?Promise.resolve(Cut.add({patch})):App.show(patch);

  let had=0; const clips=()=>Cut.film.tracks.reduce((n,t)=>n+t.clips.length,0);
  // Each step: what to do, what to point at, how to do it for them, how to tell that it is done.
  const LESSONS=[
    {name:'Find your way round',what:'Switch a device off and on, turn a dial, put it back.',start:()=>only([{scene:'neon',seed:4}],{hal:{glow:1,rad:.6},grain:{amt:.4}}),steps:[
      ['The strip at the bottom is your picture. It starts on the left and runs through each device to the right.','#flow-pictures'],
      ['Every device has a round switch. Switch Halation off and watch the glow vanish.','#F-hal-on',()=>{ fx('hal').on&&$('F-hal-on')?.click(); },()=>!fx('hal').on],
      ['Switch it on again.','#F-hal-on',()=>turnOn('hal'),()=>fx('hal').on],
      ['Drag the Glow dial upwards until the sign blooms. Hold Shift for finer steps.','#F-hal-glow',()=>set('hal','glow',1.9),()=>fx('hal').p.glow>1.5],
      ['Double-click the dial to put it back to normal.','#F-hal-glow',()=>set('hal','glow',1),()=>Math.abs(fx('hal').p.glow-1)<.01],
      ['Point at any dial and read the box at the bottom left. It explains every control in the app.','#info']]},
    {name:'Make it look like old film',what:'The five effects that turn a clean picture into 1972.',start:()=>only([{scene:'nebula',seed:40,p:{size:1.15}}]),steps:[
      ['Start with the film itself. Add Film stock and choose Faded Eastman. The colours turn warm and the blacks lift.','#F-stock-type',()=>turnOn('stock',{type:1,amt:.85,con:1.12,fade:.3}),()=>fx('stock').on&&fx('stock').p.type===1],
      ['Add Halation, so bright parts glow red-orange at the edges.','#F-hal-glow',()=>turnOn('hal',{glow:.9,rad:.5,warm:.75,knee:.35}),()=>fx('hal').on],
      ['Add Grain, and turn the amount to about 0.5. It holds the whole picture together.','#F-grain-amt',()=>turnOn('grain',{amt:.5,size:1.5,col:.35}),()=>fx('grain').on&&fx('grain').p.amt>.42],
      ['Add Dust and scratches, but only a little. Too much looks like a joke.','#F-dust-dust',()=>turnOn('dust',{dust:.2,scr:.15,hair:.1}),()=>fx('dust').on],
      ['Finish with Film gate for round corners and darker edges.','#F-gate-vig',()=>turnOn('gate',{corner:.4,soft:.35,vig:.5}),()=>fx('gate').on],
      ['Keep it: press Group into a rack, name it, then Save rack. It will be in the Add tab under Racks from now on.','#make-rack']]},
    {name:'Swoosh a neon sign',what:'The night photograph with the camera moving.',start:()=>only([{scene:'neon',seed:4,p:{a:.1,b:.6,c:.3}}],{grain:{amt:.45,size:1.6}}),steps:[
      ['Add Camera swoosh. Every light becomes a line, because the camera moves while the shutter is open.','#F-swoosh-len',()=>turnOn('swoosh',{len:.4}),()=>fx('swoosh').on],
      ['Turn Length up. This is how far the camera travels.','#F-swoosh-len',()=>set('swoosh','len',.62),()=>fx('swoosh').p.len>.55],
      ['Turn Keep the picture down to nothing, so only the trails are left.','#F-swoosh-keep',()=>set('swoosh','keep',0),()=>fx('swoosh').p.keep<.06],
      ['Turn Burn the lights up. The ends of each trail get hot, as on a real slide.','#F-swoosh-burn',()=>set('swoosh','burn',.95),()=>fx('swoosh').p.burn>.8],
      ['Add Palette and choose Tokyo rain to recolour the lot.','#F-gel-pal',()=>turnOn('gel',{pal:1,amt:.8}),()=>fx('gel').on&&fx('gel').p.pal===1],
      ['Add Halation last, so the trails glow.','#F-hal-glow',()=>turnOn('hal',{glow:1.3,rad:.65,warm:.4}),()=>fx('hal').on]]},
    {name:'Make it move by itself',what:'Connect a mover, like an LFO on a synth.',start:()=>only([{scene:'galaxy',seed:20}],{stock:{type:3,amt:.6},grain:{amt:.4}}),steps:[
      ['Point at the Size dial on Galaxy and press the small wave beside it. Something can now move it.','#L0-size-link',()=>{ pic().m.size={s:'m1',d:.25}; touch(); },()=>!!pic()?.m.size],
      ['The coloured arc shows how far it will travel. In the little window, set Depth to about 60%.','#L0-size-link',()=>{ pic().m.size={s:'m1',d:.6}; touch(); },()=>Math.abs(pic()?.m.size?.d||0)>=.5],
      ['Go to Mover 1, after the effects. Press its second shape, Wander, so it never repeats exactly.','#mv0-shape',()=>first({shape:1}),()=>P().movers[0]?.shape===1],
      ['Shorten its Cycle to about 10 seconds and watch it speed up.','#mv0-secs',()=>first({secs:10}),()=>P().movers[0]?.sync||P().movers[0]?.secs<13],
      ['Slow is usually better. Around 30 seconds the picture feels alive but nobody sees why.','#mv0-secs',()=>first({secs:32}),()=>P().movers[0]?.secs>=25]]},
    {name:'Pump an effect with the drums',what:'A drawn mover on Dry / wet, like a sidechain.',start:()=>only([{scene:'neon',seed:4,p:{b:.3}}],{mirror:{mode:4,seg:6,ang:15},hal:{glow:.9},grain:{amt:.4}}),steps:[
      ['Open the Movers shelf and double-click Punch on the kick. With no music playing it follows the tempo.','#add-mover',()=>{ if(!punch()) Devices.addMover(MOVER_PRESETS.find(q=>q.name==='Punch on the kick').m); },()=>!!punch()],
      ['Drag the arrows in its title bar onto Dry / wet on Mirror. Or press the wave beside that dial and choose it there.','#F-mirror-mix',()=>{ if(!punch()) return; fx('mirror').p.mix=0; fx('mirror').m.mix={s:'m'+(P().movers.indexOf(punch())+1),d:1}; touch(); },()=>!!fx('mirror').m.mix],
      ['Now draw. Press on the shape to add a point, drag it about, and drag a small ring to bend the line.','#'+'mv0-draw',()=>{ const m=punch(); if(!m) return; m.pts=[[0,1,.35],[.5,.2],[.75,.6],[1,0]]; touch(); },()=>(punch()?.pts.length||0)>2],
      ['Change Length to 2 beats, so it takes longer to fall away.','#'+'mv0-beats',()=>{ const m=punch(); if(m) m.beats=2; touch(); },()=>punch()?.beats>=2],
      ['Press Fold all at the bottom left when the strip gets full. New devices open by themselves.','#fold-all']]},
    {name:'Follow your music',what:'Let bass and hits drive the picture.',live:true,start:()=>only([{scene:'inner',seed:12},{scene:'stars',p:{level:.5}}],{hal:{glow:.8,rad:.7},grain:{amt:.4}}),steps:[
      ['Open the Music tab and choose where the sound comes from. This computer follows anything Windows is playing.','#tab-music',()=>UI.go('music'),()=>Ear.on],
      ['Play something. Most pictures already answer a little on their own.','#tab-music'],
      ['On Halation, press the wave beside Glow and choose Bass.','#F-hal-glow-link',()=>{ fx('hal').m.glow={s:'bass',d:.5}; touch(); },()=>fx('hal').m.glow?.s==='bass'],
      ['Set the Depth high enough to see it, then back it off until you only feel it.','#F-hal-glow-link',()=>{ fx('hal').m.glow={s:'bass',d:.35}; touch(); }],
      ['Hits are good on things that flash: try them on Bloom of the Stars picture.','#L1-c-link',()=>{ const l=P().layers[1]; if(l) l.m.c={s:'hit',d:.7}; touch(); },()=>P().layers[1]?.m.c?.s==='hit']]},
    {name:'Double exposure',what:'Two pictures on one piece of film.',start:()=>only([{scene:'sun',seed:15,p:{a:.55}}],{hal:{glow:.9},stock:{type:2,amt:.7},grain:{amt:.42}}),steps:[
      ['Press Add a picture at the end of the pictures, then double-click City lights.','#add-layer',()=>Devices.addPicture('bokeh'),()=>P().layers.length>1],
      ['Turn the second picture\'s Exposure down to about 0.5. One of the two should always lead.','#L1-level',()=>{ P().layers[1].p.level=.5; touch(); },()=>P().layers[1]?.p.level<.6],
      ['Change Expose as to Through highlights. The city now shows only inside the bright Sun.','#L1-blend',()=>{ P().layers[1].blend=5; touch(); },()=>P().layers[1]?.blend===5],
      ['Try Multiply and Lighten too. Then turn Size on the second picture: big and small together always look good.','#L1-size',()=>{ P().layers[1].p.size=2.2; touch(); },()=>P().layers[1]?.p.size>1.6]]},
    {name:'Why the order matters',what:'The same two effects, two different pictures.',start:()=>only([{scene:'neon',seed:4,p:{b:.3}}],{mirror:{mode:4,seg:6,ang:15},echo:{trail:.8,zoom:.45,twist:.5},hal:{glow:.8}}),steps:[
      ['The picture is folded by Mirror first, then Echo repeats the pattern. The echoes spiral across the folds.','#F-echo-open'],
      ['Now drag Echo by its title bar to the left of Mirror. You can also use its menu.','#F-echo-open',()=>{ const F=P().fx, e=fx('echo'), m=fx('mirror'); F.splice(F.indexOf(e),1); F.splice(F.indexOf(m),0,e); touch(); },()=>P().fx.indexOf(fx('echo'))<P().fx.indexOf(fx('mirror'))],
      ['The echoes are folded too, so everything stays perfectly symmetrical. Neither is right; the order is part of the sound, as with pedals.','#F-mirror-open'],
      ['A good rule: shape first, then light, then colour, then film. Grain and Film gate go last.','#flow-effects']]},
    {name:'Cut pictures to a song',what:'The grid follows the song, so clips land on the beat.',cut:true,start:()=>{ had=clips()+1; return only([{scene:'tracks',seed:22}],{hal:{glow:1},grain:{amt:.45}}); },steps:[
      ['Drop a song anywhere on the window. Its tempo is found for you, and the first beat of a bar lands on a bar line.','#row-sound',null,()=>Cut.film.sound.clips.length>0],
      ['Click the song. The Beat device shows the tempo. If the bars feel twice too long or short, press Half or Double.','#row-sound',()=>{ const c=Cut.film.sound.clips[0]; if(!c) return UI.say('Drop a song first'); Timeline.choose('sound',c.id); },()=>Cut.cur().kind==='sound'],
      ['If the first beat is in the wrong place, press Beat later or Beat earlier until the loud first beats sit on the numbered lines.','#b-late'],
      ['Under Add, drag a preset onto a track. It is eight bars long and snaps to the grid, so it changes with the music.','#tab-add',()=>{ Cut.select('track',Cut.film.tracks.at(-1).id); Cut.add({patch:CHAMBER_REELS[6]}); },()=>clips()>had],
      ['Drag the end of a clip to a bar where the song changes, and start the next one there. Hold Alt to ignore the grid.','#tl']]},
  ];

  // ---- pointing at something on the screen
  function point(sel){
    if(sel.startsWith('#F-')||sel.startsWith('#L')||sel.startsWith('#mv')){ const id=/^#(F-[a-z0-9]+|L\d|mv\d)/.exec(sel)[1]; document.body.classList.add('devs'); if(Devices.shut) Devices.toggle(false); Devices.reveal(id); UI.draw(); }
    let t=document.querySelector(sel); if(!t){ const id=/^#F-([a-z]+)/.exec(sel)?.[1]; if(EFFECTS[id]){ UI.say(`${EFFECTS[id].name} is not in the strip yet. Find it here, or press Do it for me.`); UI.browse('effects'); t=$('add-fx-'+id); } } if(!t) return UI.say('That is not on the screen right now');
    t=t.closest('.knob,.choice')||t; t.scrollIntoView({block:'nearest',inline:'center'}); t.classList.remove('point'); void t.offsetWidth; t.classList.add('point'); setTimeout(()=>t.classList.remove('point'),3200);
  }
  const compare=id=>{ const a=UI.fxStills.plain, b=UI.fxStills[id]; if(!a||!b) return el('div',{class:'big','data-still':'fx:'+id},b?el('img',{src:b,alt:''}):null);
    const top=el('img',{src:b,alt:'With the effect'}), r=el('input',{type:'range',id:'wipe',min:0,max:100,value:wipe,'aria-label':'Slide between without and with the effect',oninput:e=>{ wipe=+e.target.value; put(); }}), box=el('div',{class:'wipe'},el('img',{src:a,alt:'Without the effect'}),top,el('i'),r), put=()=>{ top.style.clipPath=`inset(0 0 0 ${wipe}%)`; box.style.setProperty('--at',wipe+'%'); }; put(); return el('div',{},box,el('p',{class:'ends2'},el('span',{},'Without'),el('span',{},'With'))); };
  const controls=l=>el('dl',{class:'learn'},l.flatMap(([a,b])=>[el('dt',{},a),el('dd',{},b)]));
  const backTo=(to,t)=>el('button',{class:'back',id:'learn-back',onclick:()=>open(to)},'\u2190 '+t);
  const tile=(id,name,src,go,color)=>{ const b=UI.kit.pic(id,name,src,false,go); b.removeAttribute('aria-pressed'); if(color) b.style.setProperty('--c',color); return b; };

  const PAGES={
    start:()=>[el('h2',{},'How it works'),
      el('ol',{class:'path'},[['Pictures','Up to four, exposed over one another'],['Effects','The picture runs through these, left to right'],['Screen','What you see, and what you export']].map(([a,b])=>el('li',{},el('b',{},a),el('span',{},b)))),
      p('Movers and music sit beside this. They turn the dials for you while you play.'),
      el('h2',{},'Five things worth knowing'),
      controls([['Point at anything','The box at the bottom left says what it is for.'],['Drag a dial up or down','Shift for fine steps, double-click to reset, or click the number and type.'],['The round switch','Turns a device off for a moment. Use it often: it is how you learn what each one does.'],['The wave by a dial','Lets a mover or the music turn it.'],['The title bar','Drag it to change the order. Double-click to fold it away.']]),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'learn-go',onclick:()=>openLesson(0)},'Start the first lesson'))],
    lessons:()=>[hint('Short lessons done on the real picture. A lesson starts with a new picture, so save yours first if you want to keep it.'),...LESSONS.map((l,i)=>el('button',{class:'lesson',id:'lesson-'+i,disabled:l.live&&Cut.on,onclick:()=>openLesson(i)},el('b',{},l.name),el('span',{},l.live&&Cut.on?'For live visuals. Go back to Live first.':l.cut&&!Cut.on?l.what+' Opens the timeline.':l.what)))],
    effects:()=>[hint('Press an effect to see what it does and how to use it.'),...Object.entries(FX_KINDS).flatMap(([k,[n,c]])=>[el('h2',{style:`color:${c}`},n),el('div',{class:'pics small'},Object.keys(EFFECTS).filter(id=>HELP_FX[id].kind===k).map(id=>tile('learn-fx-'+id,EFFECTS[id].name,UI.fxStills[id],()=>open('fx.'+id),c)))])],
    pictures:()=>[hint('Press a picture to read about its three own controls.'),...PICTURE_GROUPS.flatMap(([g,n])=>[el('h2',{},n),el('div',{class:'pics small'},PICTURES().filter(k=>UI.groupOf(k)===g).map(k=>tile('learn-pic-'+k,SCENES[k].name,UI.sceneStills[k],()=>open('scene.'+k))))])],
    movers:()=>[el('h2',{},'Movement'),p('A mover is a hand that turns a dial for you, like the LFOs and envelopes of a synth. They sit at the right-hand end of the strip, up to twelve of them. Drag the arrows in a mover\'s title bar onto any dial, or press the wave beside the dial. To be rid of one, press its title and then Delete.'),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'learn-movers',onclick:()=>UI.browse('movers')},'Ready-made movers')),
      el('h2',{},'Shapes'),controls([['Sine','Smooth, back and forth. The safe choice.'],['Wander','Drifts at random without ever jumping. Best for long sessions.'],['Step','Jumps to a new place and waits there. Good on colour or facets.'],['Pulse','Hits, then fades. Set it to In tempo for a kick drum.'],['Ramp','Climbs, then starts again. Good on Turn, where the jump does not show.'],['Drawn','Any shape you like. Press to add a point, drag it, drag a small ring to bend the line, double-click a point to take it away.']]),
      el('h2',{},'When it runs'),controls([['Keeps looping','Round and round, in step with the beat or in seconds.'],['Once, then holds','From the start of the clip, then it stays where it ended. Wait makes it start later.'],['On every kick, snare or hit','Starts afresh each time the drum is struck.'],['Lands on the snare or kick','Winds up beforehand and peaks exactly as the drum lands.']]),
      p('Drums are found in the song on the timeline, or in what is playing live. With no drums to follow, a kick is taken on every beat and a snare on 2 and 4. If a busy song confuses it, use the ones under On the beat.'),
      el('h2',{},'Strength, and on and off'),p('Every effect has Dry / wet and On / off on its right-hand side. Both take a mover, and both can be drawn on the timeline: right-click them, or press the wave.'),
      el('h2',{},'Music'),controls([['Loudness','The whole sound. Good on exposure.'],['Bass','Kick and bass line. Good on size and glow.'],['Mids','Voices, guitars, pads. Good on bend and swirl.'],['Highs','Hats and air. Good on sparkle: grain, stars, dispersion.'],['Hits','Any sudden sound. Good on flashes and swooshes.']]),
      p('Small depths are stronger than you expect. If you can see the movement at once, halve it.')],
    midi:()=>[el('h2',{},'Link a knob or a pad'),el('ol',{class:'howto'},['Plug in your device and press MIDI at the top, or Ctrl M.','Click a control. Everything with a blue edge can be linked: dials, switches, choices, tracks and the play buttons.','Turn a knob, move a fader or press a pad. They are linked, and it is saved.'].map(t=>el('li',{},t))),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'learn-midi',onclick:()=>Midi.begin()},'Link something now')),
      p('Or right-click any control and choose Link a MIDI control. The same menu unlinks it. A small blue dot marks what is linked.'),
      el('h2',{},'Make it fit'),controls([['From and To','How far the control moves over the whole turn of the knob. Put From above To and it works the other way round.'],['It is a button','Each press moves on to the next choice, or switches between From and To.'],['Only while held','On while you hold the key, off when you let go. Good for flashes.'],['Endless knob','For knobs without a beginning or an end.'],['Wait until they meet','Nothing jumps when you change preset: a knob takes hold only when it reaches the dial.']]),
      p('Links in Live work in every preset. Links on the timeline are kept in the film, and move the clip under the playhead. To put a preset on a pad, right-click its picture under Presets.'),
      el('h2',{},'Record your moves'),el('ol',{class:'howto'},['On the timeline, press the red button or R. The film plays from the cursor.','Turn anything, with the mouse or your device. It is written down as you go.','Press R again to stop recording, or Space to stop the film. The curves open under their track, ready to edit.'].map(t=>el('li',{},t))),
      p('From the moment you turn something it writes over what was there, until you stop or a loop comes round again. Ctrl Z takes back the whole take. Without Record, turning a control that has a curve lasts only until you stop.')],
    keys:()=>{ const live=[['Space','Pause'],['Left, right','Change preset, within the group you chose'],['L','Favourite, or not any more'],['Ctrl S','Save as your own preset'],['S','Shuffle'],['F','Full screen'],['C','Open or close controls'],['M','Music'],['Ctrl M','Link knobs and pads'],['T','Tap tempo'],['Q','Swap a picture'],['Tab','To the timeline, after using the mouse'],['Ctrl F','Search the browser'],['Ctrl Z, Y','Undo, redo']], cut=Timeline.KEYLIST(), dev=[['Drag up or down','Turn a dial. Shift for fine steps'],['Double-click','Reset a dial'],['A number key','Type a value'],['Arrows','Turn the chosen dial'],['Ctrl left, right','Move the chosen device'],['Ctrl G','Group effects into a rack'],['Ctrl Shift G','Take a rack apart'],['Alt click a switch','Every effect on or off'],['Delete','Remove the chosen device'],['Ctrl click, Shift click','Choose several devices'],['Ctrl A','Choose every device, with the strip in use'],['Ctrl Alt L','Show or hide the devices']]; const list=l=>el('dl',{class:'keys'},l.flatMap(([a,b])=>b?[el('dt',{},a),el('dd',{},b)]:el('h3',{},a)));
      return [p('If you know Ableton Live, your hands already know most of these.'),el('h2',{},'Timeline'),list(cut),el('h2',{},'Devices'),list(dev),el('h2',{},'Live visuals'),list(live),el('h2',{},'Finding your way on the timeline'),controls([['Fold','The arrow on a track or a lane makes it a thin strip. Alt-click folds them all, and Fold all is at the top left.'],['Markers','Name the drop, the verse or the chorus. Press M while the song plays to mark a beat, then click a marker to go there.'],['Speed','A clip, a track and the whole film each have a Speed dial. Right-click it to draw it over time. It changes the picture, never the song.']])]; },
  };
  function effectPage(id){
    const h=HELP_FX[id], E=EFFECTS[id], f=fx(id), use=v=>{ const q=fx(id); E.params.forEach(s=>q.p[s.k]=v[s.k]??(s.k in v?v[s.k]:s.def)); turnOn(id); UI.say(`${E.name} is on ${Cut.on?'what you selected':'the picture'}`); };
    return [backTo('effects','All effects'),el('h2',{class:'title',style:`--c:${Help.color(id)}`},E.name),compare(id),p(h.what),el('h2',{},'When to use it'),p(h.when),
      el('h2',{},'Try it'),el('div',{class:'tries'},h.tries.map(([n,v],i)=>el('button',{class:'btn',id:'try-'+i,onclick:()=>use(v)},n)),f?.on?el('button',{class:'btn quiet',id:'try-off',onclick:()=>{ fx(id).on=false; touch(); }},'Take it off'):null),
      el('h2',{},'Its controls'),controls(E.params.map(s=>[s.label,h.k[s.k]])),el('h2',{},'Goes well with'),el('div',{class:'tries'},h.mates.map(m=>el('button',{class:'btn quiet',id:'mate-'+m,onclick:()=>open('fx.'+m)},EFFECTS[m].name)))];
  }
  function picturePage(k){
    const h=HELP_SCENE[k], s=SCENES[k]; return [backTo('pictures','All pictures'),el('h2',{class:'title'},s.name),el('div',{class:'big','data-still':'scene:'+k},UI.sceneStills[k]?el('img',{src:UI.sceneStills[k],alt:''}):null),p(h[0]),
      el('h2',{},'Its own controls'),controls([...s.abc.map((n,i)=>[n,h[i+1]]),...(s.pal===undefined?[]:[['Palette',HELP_LAYER.pal]])]),hint('Every picture also has exposure, speed, size, position, colour and a mirror.'),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'learn-see',onclick:()=>begin(only([{scene:k,seed:40}],{hal:{glow:.7},grain:{amt:.35}}))},Cut.on?'Add it as a clip':'Show it on its own'),P().layers.length&&P().layers.length<4?el('button',{class:'btn',id:'learn-over',onclick:()=>Devices.addPicture(k)},'Expose it over this'):null)];
  }
  let lesson=null;
  async function openLesson(i){ const l=LESSONS[i]; if(l.cut&&!Cut.on){ await Cut.open(); if(!Cut.on) return; } lesson=i; got=new Set(); await begin(l.start()); if(Devices.shut) Devices.toggle(false); open('lesson'); }
  function lessonPage(){
    const l=LESSONS[lesson]; if(!l) return PAGES.lessons(); const last=lesson===LESSONS.length-1;
    return [backTo('lessons','All lessons'),el('h2',{class:'title'},l.name),el('ol',{class:'steps'},l.steps.map(([t,at,go,ok],n)=>{ const li=el('li',{class:got.has(n)?'got':''},el('p',{},t),el('div',{class:'tries'},at?el('button',{class:'btn quiet',id:'show-'+n,onclick:()=>{ if(!ok) mark(n); point(at); }},'Show me'):null,go?el('button',{class:'btn quiet',id:'do-'+n,onclick:()=>{ go(); mark(n); }},'Do it for me'):null)); if(ok) watch.push([n,ok]); return li; })),
      el('div',{class:'acts'},el('button',{class:'btn',id:'lesson-again',onclick:()=>openLesson(lesson)},'Start again'),last?null:el('button',{class:'btn main',id:'lesson-next',onclick:()=>openLesson(lesson+1>LESSONS.length-1||LESSONS[lesson+1].live&&Cut.on?lesson+2:lesson+1)},'Next lesson'))];
  }
  function mark(n){ if(got.has(n)) return; got.add(n); document.querySelectorAll('.steps>li')[n]?.classList.add('got'); }
  let next=0; function tick(){ if(page!=='lesson'||performance.now()<next) return; next=performance.now()+300; for(const [n,ok] of watch){ let v=false; try{ v=ok(); }catch{} if(v&&(n===0||got.has(n-1))) mark(n); } }   // one after another, so a later step is not ticked before its turn

  UI.views.learn=()=>{
    watch=[]; const [a,b]=page.split('.'), top={fx:'effects',scene:'pictures',lesson:'lessons'}[a]||a;
    return [el('div',{class:'who'},chips('Learn about',[['start','Start here'],['lessons','Lessons'],['effects','Effects'],['pictures','Pictures'],['movers','Movement'],['midi','MIDI and recording'],['keys','Keys']],top,open,'learn')),...(a==='fx'?effectPage(b):a==='scene'?picturePage(b):a==='lesson'?lessonPage():PAGES[a]())];
  };
  function open(to){ page=to; if($('panel').hidden) UI.toggle(true); UI.go('learn'); }
  return {open,tick,LESSONS,get page(){return page;}};
})();
