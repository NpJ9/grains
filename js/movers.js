// Movers: what turns a dial by itself, like the LFOs and envelopes of a synth.
//   {shape, sync, secs, beats}  and, when they are used: run, pts, grid, smooth, start, wait, name
//   run   when it runs: round and round, once, at every kick or snare, or so that it lands on the next one (RUNS)
//   pts   the drawn shape: [[x,y,bend],...], both 0..1, from the start of a round to its end
//   of    the place it had before one ahead of it was taken away, so that it goes on moving exactly as it did
// A drawn shape only ever pushes a dial one way, from where it is set, by up to its Depth. The others swing to both sides.
// Everything is worked out from the place in the film, so a moment always looks the same.
const DRAWN=5, MOVER_MAX=12, NEAR1=1-1e-9;
const RUNS=['Keeps looping','Once, then holds','On every kick','On every snare','On every hit','Lands on the snare','Lands on the kick'], RUN_ON=[,,'kick','snare','hit','snare','kick'];
const GRIDS=[[0,'No grid'],[3,'3 steps'],[4,'4 steps'],[6,'6 steps'],[8,'8 steps'],[12,'12 steps'],[16,'16 steps'],[32,'32 steps']];

function cleanPts(list){                     // accepts anything, returns a shape that starts at 0 and ends at 1
  const p=(Array.isArray(list)?list:[]).filter(q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])).slice(0,64).map(q=>{ const c=clamp(+q[2]||0,-1,1); return c?[clamp(+q[0],0,1),clamp(+q[1],0,1),c]:[clamp(+q[0],0,1),clamp(+q[1],0,1)]; }).sort((a,b)=>a[0]-b[0]);
  if(!p.length) return [[0,0],[.5,1],[1,0]]; if(p[0][0]>0) p.unshift([0,p[0][1]]); if(p.length<2||p.at(-1)[0]<1) p.push([1,p.at(-1)[1]]); return p;
}
// The other shapes as points, so that one can be picked and then drawn on.
const asPoints=shape=>[()=>[[0,.5,.176],[.25,1,-.176],[.5,.5,.176],[.75,0,-.176],[1,.5]],()=>[[0,.4],[.2,.75],[.45,.2],[.65,.95],[.85,.35],[1,.4]],()=>[[0,.3],[.25,.3],[.25,.9],[.5,.9],[.5,.1],[.75,.1],[.75,.6],[1,.6]],()=>[[0,1,.4],[1,0]],()=>[[0,0],[1,1]],()=>[[0,0],[.5,1],[1,0]]][shape]();

// ---- its value at a moment.  c: {loop: rounds so far, local: seconds since its clip began, bs: seconds in a beat, trig(kind): {since, next} in seconds}
const hold=x=>clamp(x,0,NEAR1);
function moverPhase(m,c){
  if(!m.run) return c.loop+(m.start||0); const len=m.sync?m.beats*c.bs:m.secs;
  if(m.run===1) return hold((c.local-(m.wait||0)*(m.sync?c.bs:1))/len);
  const t=c.trig(RUN_ON[m.run]); return m.run>4?hold(1-t.next/len):hold(t.since/len);
}
const shapeAt=(m,i,ph)=>m.shape===DRAWN?curve(m.pts,ph-Math.floor(ph),0)*2:wave(m.shape,ph,(m.of??i)*50);      // twice, so that a full Depth carries a dial from one end to the other
function moverAt(m,i,c){
  const ph=moverPhase(m,c); let v;
  if(m.smooth>0){ const w=m.smooth*.25; v=0; for(let k=-4;k<=4;k++){ const q=ph+k/8*w; v+=shapeAt(m,i,m.run?hold(q):q)/9; } } else v=shapeAt(m,i,ph);
  if(m.run>4){ const end=shapeAt(m,i,NEAR1)*Math.exp(-c.trig(RUN_ON[m.run]).since*6); v=Math.max(v,end); }       // it has landed: let it ring for a moment
  return v;
}
const moverUp=(m,v)=>m.shape===DRAWN?v>1:m.shape===3?v>.5:v>0;     // for switches: is it in its upper half
function moversInto(out,ms,c){ ms.forEach((m,i)=>{ const v=out['m'+(i+1)]=moverAt(m,i,c(i,m)); out['m'+(i+1)+'up']=moverUp(m,v); }); return out; }
// With no drums to listen to, the grid stands in for them: a kick on every beat, a snare on 2 and 4.
function gridTrig(kind,beat,bs){ const per=kind==='snare'?2:1, x=((beat-(kind==='snare'?1:0))%per+per)%per; return {since:x*bs,next:(per-x)*bs}; }

// Its dials. bar: beats in a bar, for words
function moverDial(m,k,bar=4){
  const time=x=>m.sync?+(x*m.beats).toFixed(2)+' b':+(x*m.secs).toFixed(2)+' s', bars=v=>v>=bar?+(v/bar).toFixed(2)+(v===bar?' bar':' bars'):+v.toFixed(2)+(v===1?' beat':' beats');
  return {secs:()=>S('secs',m.run?'Length':'Cycle',.1,240,30,{log:1,fmt:v=>v<10?v.toFixed(1)+' s':Math.round(v)+' s'}),smooth:()=>S('smooth','Smooth',0,1,0),start:()=>S('start','Start',0,1,0,{fmt:v=>v?time(v):'0'}),wait:()=>S('wait','Wait',0,m.sync?256:240,0,{step:1,fmt:v=>v?m.sync?bars(v):Math.round(v)+' s':'None'})}[k]();
}

// ---- keeping them safe
function cleanMover(m,d){
  const o={shape:clamp(Math.round(+m.shape||0),0,SHAPES.length-1),sync:m.sync?1:0,secs:clamp(+m.secs||d.secs,.1,240),beats:BEATS.find(b=>Math.abs(b[0]-m.beats)<.001)?.[0]??d.beats}, part=(k,a,b)=>{ const v=clamp(+m[k]||0,a,b); if(v) o[k]=v; };
  part('run',0,RUNS.length-1); if(o.run) o.run=Math.round(o.run); if(o.shape===DRAWN||Array.isArray(m.pts)){ o.pts=cleanPts(m.pts); o.grid=GRIDS.some(g=>g[0]===m.grid)?m.grid:8; }
  part('smooth',0,1); part('start',0,1); part('wait',0,1024); part('of',0,MOVER_MAX); if(o.of) o.of=Math.round(o.of); if(m.name) o.name=String(m.name).slice(0,40); return o;
}
// Where nothing is said there are the usual four. A list is kept as it is, so any of them can be taken away.
const cleanMovers=ms=>(Array.isArray(ms)?ms.slice(0,MOVER_MAX):MOVERS).map((m,i)=>cleanMover(m||MOVERS[i]||{},MOVERS[i]||MOVERS[3]));
const PLAIN_MOVERS=new Set(), isPlain=m=>{ if(!PLAIN_MOVERS.size) MOVERS.forEach(d=>PLAIN_MOVERS.add(JSON.stringify(cleanMover(d,d)))); const {of,...q}=m; return PLAIN_MOVERS.has(JSON.stringify(q)); };      // one of the usual four, as it came
// Something with movement of its own has come in, such as a rack. If one of the usual movers it needs is not here any more, it is put back.
function bringMovers(ms,things){
  const here=ms.length, at={}; for(const o of things) for(const k in o.m||{}){ const n=+/^m(\d+)$/.exec(o.m[k].s)?.[1]; if(!(n>here)) continue;
    if(!at[n]&&MOVERS[n-1]&&ms.length<MOVER_MAX) at[n]=ms.push(cleanMover(MOVERS[n-1],MOVERS[n-1])); if(at[n]) o.m[k].s='m'+at[n]; else delete o.m[k]; }
  return ms;
}
// Taking one away: whatever it moved is let go, and links to the ones after it move down by one.
function dropMover(ms,i,things){
  ms.forEach((m,j)=>{ if(j>i) m.of??=j; }); ms.splice(i,1); for(const o of things) for(const k in o.m||{}){ const n=+/^m(\d+)$/.exec(o.m[k].s)?.[1]; if(n===i+1) delete o.m[k]; else if(n>i+1) o.m[k].s='m'+(n-1); }
}

// ---- ready-made ones
const MOVER_GROUPS=[['build','Build-ups'],['drums','On the drums'],['beat','On the beat'],['switch','For switching things on and off'],['slow','Slow and alive']];
const mv=(name,note,group,beats,pts,x={})=>({name,note,group,m:{shape:DRAWN,sync:1,secs:8,beats,grid:8,pts,...x,name}});
const STEPS=(n,f)=>[...Array(n).keys()].flatMap(i=>[[i/n,f(i)],[(i+1)/n,f(i)]]);
const MOVER_PRESETS=[
mv('Riser, 4 bars','Climbs for four bars, then drops back','build',16,[[0,0,-.12],[1,1]],{grid:4}),
mv('Riser, 8 bars','Climbs for eight bars, then drops back','build',32,[[0,0,-.12],[1,1]]),
mv('Riser, 16 bars','Climbs for sixteen bars, then drops back','build',64,[[0,0,-.12],[1,1]],{grid:16}),
mv('Last-minute riser, 8 bars','Hardly moves for six bars, then rushes to the top','build',32,[[0,0],[.5,.06,-.1],[.75,.22,-.3],[1,1]]),
mv('Riser with a breath, 8 bars','Climbs for seven and a half bars, then falls silent just before the drop','build',32,[[0,0,-.12],[.9375,1],[.9375,0],[1,0]],{grid:16}),
mv('Stairs, 8 bars','One step up at every bar','build',32,STEPS(8,i=>(i+1)/8)),
mv('Swell and settle, 16 bars','Eight bars up, eight bars down','build',64,[[0,0,-.12],[.5,1,.12],[1,0]],{grid:16}),
mv('Drop and fade, 8 bars','Full at the drop, gone eight bars later','build',32,[[0,1,.12],[1,0]]),
mv('One long rise, 32 bars','Climbs once from the start of the clip and stays up','build',128,[[0,0],[1,1]],{run:1,grid:16}),

mv('Pump on the kick','Ducks at every kick and swells back, like a sidechain','drums',1,[[0,0],[.12,0,-.1],[.85,1],[1,1]],{run:2}),
mv('Punch on the kick','Jumps up at every kick, then falls away','drums',1,[[0,1,.35],[1,0]],{run:2}),
mv('Snap on the snare','A flash at every snare','drums',1,[[0,1,.5],[1,0]],{run:3}),
mv('Lands on the snare','Winds up through the beat before and peaks exactly on the snare','drums',1,[[0,0,-.35],[1,1]],{run:5}),
mv('Lands on the kick','Winds up and peaks exactly on the kick','drums',.5,[[0,0,-.35],[1,1]],{run:6}),
mv('Snare tail','Opens on the snare and takes a whole bar to close','drums',4,[[0,1,.25],[1,0]],{run:3}),
mv('Shiver on every hit','Three quick shakes at any sudden sound','drums',1,[[0,1],[.17,.1],[.33,.7],[.5,.05],[.67,.4],[.83,0],[1,0]],{run:4,grid:6}),

mv('Pump on every beat','A sidechain on the grid, whatever the drums do','beat',1,[[0,0],[.12,0,-.1],[.85,1],[1,1]]),
mv('Backbeat, 2 and 4','Hits on the second and fourth beat of the bar','beat',2,[[0,0],[.5,0],[.5,1,.3],[1,0]],{grid:4}),
mv('Off-beat lift','Rises between the beats','beat',1,[[0,0,.2],[.5,1,-.2],[1,0]],{grid:4}),
mv('Gallop','Long, short, short, once a beat','beat',1,[[0,1,.3],[.5,0],[.5,.7,.3],[.75,0],[.75,.7,.3],[1,0]]),
mv('Rock, 1 bar','Up and down once a bar','beat',4,[[0,0,-.18],[.25,.5,.18],[.5,1,-.18],[.75,.5,.18],[1,0]]),

mv('Every other bar','One bar on, one bar off','switch',8,[[0,1],[.5,1],[.5,0],[1,0]],{grid:4}),
mv('Last bar of four','Off for three bars, on for the fourth','switch',16,[[0,0],[.75,0],[.75,1],[1,1]],{grid:4}),
mv('Last bar of eight','Off for seven bars, on for the eighth','switch',32,[[0,0],[.875,0],[.875,1],[1,1]]),
mv('Second eight bars','Eight bars off, eight bars on','switch',64,[[0,0],[.5,0],[.5,1],[1,1]],{grid:4}),
mv('Chop, twice a beat','On and off in half beats','switch',.5,[[0,1],[.5,1],[.5,0],[1,0]],{grid:4}),
mv('Stutter fill, 4 bars','Quiet, then a stutter through the last bar','switch',16,[[0,0],[.75,0],...STEPS(8,i=>i%2?0:1).map(([x,y])=>[.75+x*.25,y])],{grid:32}),
mv('Blink on the snare','On for half a beat at every snare','switch',1,[[0,1],[.5,1],[.5,0],[1,0]],{run:3}),

mv('Slow breath, 4 bars','In and out, never quite the same speed','slow',16,[[0,0,-.18],[.2,.5,.18],[.42,1,-.14],[.72,.5,.18],[1,0]]),
mv('Tide, 32 bars','So slow that nobody sees it move','slow',128,[[0,0,-.18],[.25,.5,.18],[.5,1,-.18],[.75,.5,.18],[1,0]]),
{name:'Wander',note:'Drifts at random without ever jumping',group:'slow',m:{shape:1,sync:0,secs:26,beats:16,name:'Wander'}},
{name:'New place every bar',note:'Jumps somewhere else at every bar and waits there',group:'slow',m:{shape:2,sync:1,secs:9,beats:4,name:'New place every bar'}},
];
// A small drawing of one, for the shelf.
const moverPic=m=>{ const W=160,H=90,Y=v=>(H-12-v*(H-24)).toFixed(1); let d=''; for(let x=0;x<=W;x+=1){ const ph=x/W*(m.shape===DRAWN?NEAR1:2.4), v=m.shape===DRAWN?shapeAt(m,0,ph)/2:shapeAt(m,0,ph)/2+.5; d+=(x?'L':'M')+x+' '+Y(v); }
  return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#150f10"/><path d="M0 45H160M40 0V90M80 0V90M120 0V90" stroke="#3a3334" fill="none"/><path d="${d}V${H}H0Z" fill="#ff8d92" opacity=".16"/><path d="${d}" fill="none" stroke="#ff8d92" stroke-width="2.4" stroke-linejoin="round"/></svg>`); };
