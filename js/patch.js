// The patch: everything that describes a reel, as plain data.
//   { name, note, layers:[{id,scene,on,blend,p,m}], fx:[{id,on,p,m}], movers:[{shape,sync,secs,beats,...}] }   (movers.js)
// p holds control values, m holds movement links: m.size = {s:'m1', d:.4} moves size by source m1.
// On the timeline there may also be a: curves drawn over time, a.size = [[beat,value,bend],...]. bend (-1..1, or left out) shapes the line that leaves the point.
// A rack is several effects that travel as one, and sits in fx among the single effects: {id:'r...',name,on,p:{amt},m,fx:[effects]}.

const LAYER_PARAMS = [
  S('level','Exposure',0,2,1),S('speed','Speed',0,3,1),S('size','Size',.2,5,1,{log:1}),S('turn','Turn',-180,180,0,DEG),
  S('x','Across',-1.5,1.5,0),S('y','Up',-1.5,1.5,0),S('hue','Hue',-180,180,0,DEG),S('sat','Colour',0,2,1),
];
const ABC = ['a','b','c'];
const MIRROR_PARAMS = [S('mir','Mirror',0,8,0,{opts:MIRRORS}),S('seg','Facets',2,16,6,{step:1}),S('mang','Mirror turn',-180,180,0,DEG),S('moff','Mirror offset',-1,1,0)];
const sceneParams = id => [...ABC.map((k,i)=>S(k,SCENES[id].abc[i],0,1,SCENES[id].def[i])),...(SCENES[id].pal===undefined?[]:[palSpec(SCENES[id].pal)])];   // some pictures take a palette
const layerSpecs = l => [...sceneParams(l.scene),...LAYER_PARAMS,...MIRROR_PARAMS];

const SHAPES = ['Sine','Wander','Step','Pulse','Ramp','Drawn'];
const BEATS = [[.25,'1/4 beat'],[1/3,'1/3 beat'],[.5,'1/2 beat'],[2/3,'2/3 beat'],[.75,'3/4 beat'],[1,'1 beat'],[1.5,'1 1/2 beats'],[2,'2 beats'],[3,'3 beats'],[4,'1 bar'],[8,'2 bars'],[16,'4 bars'],[32,'8 bars'],[64,'16 bars'],[128,'32 bars']];
const MOVERS = [{shape:0,sync:0,secs:47,beats:32},{shape:1,sync:0,secs:26,beats:16},{shape:2,sync:0,secs:9,beats:4},{shape:3,sync:1,secs:4,beats:4}];

// The headings pictures and presets are listed under. A new one is added here and nowhere else.
const PICTURE_GROUPS=[['time','Patterns in time'],['points','Points and swarms'],['bars','Lines, bars and squares'],['soft','Soft shapes'],['room','Light in dark rooms'],['shapes','Shapes in motion'],['lab','Strange waters and broken glass'],['trail','Light trails and flares'],['light','Lights and grain'],['space','Space and laboratory'],['film','After the film-makers']];
const REEL_GROUPS=[['quiet','Quiet and minimal','Minimal'],['time','Patterns in time','Patterns in time'],['points','Points and swarms','Points'],['bars','Lines, bars and squares','Lines and bars'],['soft','Soft shapes','Soft shapes'],['room','Light in dark rooms','Dark rooms'],['shapes','Shapes in motion','Shapes'],['lab','Experiments, wired to the sound','Experiments'],['chamber','Out of the bubble chamber','Bubble chamber'],['trail','Light trails and flares','Light trails'],['light','Lights and grain','Lights'],['space','Space and laboratory','Space'],['film','After the film-makers','Film-makers']];      // the last word is for the buttons
const PICTURES = () => Object.keys(SCENES).filter(k=>!SCENES[k].own);   // everything except the slot for your own files
const hash1 = n => { const x=Math.sin(n*127.1+11.3)*43758.5453; return x-Math.floor(x); };
const ease = f => f*f*(3-2*f);
function wave(shape,ph,seed=0){            // every shape returns -1..1, Pulse returns 0..1
  const i=Math.floor(ph), f=ph-i;
  if(shape===0) return Math.sin(ph*Math.PI*2);
  if(shape===1){ const q=ph*3, j=Math.floor(q); return (hash1(j+seed)+(hash1(j+1+seed)-hash1(j+seed))*ease(q-j))*2-1; }
  if(shape===2){ const a=hash1(i+seed-1),b=hash1(i+seed); return (a+(b-a)*ease(Math.min(1,f*8)))*2-1; }
  if(shape===3) return Math.exp(-f*4.5)*Math.min(1,f*40);
  return f*2-1;
}

// Movement sources. Anything registered here can be linked to any control.
// ear.js adds the live music sources.
const SOURCES = {};

const clamp = (v,a,b) => Math.min(b,Math.max(a,v));
const num = (v,s) => { v=typeof v==='number'&&isFinite(v)?v:s.def; if(s.opts||s.step) v=Math.round(v); return clamp(v,s.min,s.max); };
let nextId = 1;

function cleanParams(o,specs){
  const p={},m={},a={};
  for(const s of specs){
    p[s.k]=num(o?.p?.[s.k],s);
    const l=o?.m?.[s.k];
    if(l&&(!s.opts||s.k==='on')&&/^[a-z0-9]{1,12}$/.test(l.s)) m[s.k]={s:l.s,d:clamp(+l.d||0,-1,1)};
    const c=o?.a?.[s.k];
    if(Array.isArray(c)){ const pts=c.filter(q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])).slice(0,20000).map(q=>{ const c=clamp(+q[2]||0,-1,1); return c&&!stepped(s)?[+q[0],clamp(+q[1],s.min,s.max),c]:[+q[0],clamp(+q[1],s.min,s.max)]; }).sort((x,y)=>x[0]-y[0]); if(pts.length) a[s.k]=pts; }
  }
  return Object.keys(a).length?{p,m,a}:{p,m};
}
const stepped=s=>!!(s.opts||s.step);         // choices jump from one to the next instead of gliding
// How far along a bent line is at f. Cutting one of these in two gives two of the same family, so splitting never changes the picture.
const bend=(f,c)=>c?(1-Math.exp(-10*c*f))/(1-Math.exp(-10*c)):f;
function curve(pts,x,s){                     // value of a drawn curve at beat x; where two points share a beat it jumps to the later one
  if(x<pts[0][0]) return pts[0][1];
  const step=stepped(s), y=step?x+1e-6:x; let i=0, j=pts.length; while(i<j){ const m=i+j>>1; pts[m][0]<=y?i=m+1:j=m; }     // i: the first point after x. A recorded curve can have thousands
  if(step) return Math.round(pts[Math.max(0,i-1)][1]); if(i===pts.length) return pts[i-1][1];
  const [a,u,c]=pts[i-1],[b,v]=pts[i],f=bend((x-a)/(b-a||1),c); return s.log?Math.exp(Math.log(u)+f*Math.log(v/u)):u+f*(v-u);
}
// Work on a list of points. knot puts a point at x without changing the shape, and returns where it is.
function knot(pts,x,s){
  let i=pts.findIndex(p=>p[0]>x-1e-6); if(i>=0&&pts[i][0]<x+1e-6) return i;
  if(i<0){ pts.push([x,pts.at(-1)[1]]); return pts.length-1; } if(!i){ pts.unshift([x,pts[0][1]]); return 0; }
  const A=pts[i-1], c=A[2]||0, f=(x-A[0])/(pts[i][0]-A[0]), v=curve(pts,x,s), p=[x,v]; if(c){ A[2]=c*f; p[2]=c*(1-f); } pts.splice(i,0,p); return i;
}
function tidy(pts){                          // no more than two points on one beat, and only where the value really jumps
  for(let i=pts.length-1;i>0;i--){ const p=pts[i], q=pts[i-1]; if(Math.abs(p[0]-q[0])>1e-6) continue; if(Math.abs(p[1]-q[1])<1e-9||i>1&&Math.abs(pts[i-2][0]-p[0])<1e-6) pts.splice(i-1,1); }
  return pts;
}
function slicePts(pts,a,b,s){                // a copy of the stretch a..b, with points at both ends
  const c=pts.map(p=>[...p]); knot(c,a,s); knot(c,b,s); const i=c.findLastIndex(p=>p[0]<a+1e-6), j=c.findIndex(p=>p[0]>b-1e-6); return c.slice(i,Math.max(i,j)+1);
}
const isDeaf=o=>o?.deaf?{deaf:true}:{};       // it does not follow the sound
function cleanLayer(l){
  const scene=Object.hasOwn(SCENES,l?.scene)?l.scene:'nebula';
  return {id:nextId++,scene,on:l?.on!==false,blend:clamp(Math.round(+l?.blend||0),0,BLENDS.length-1),
    seed:clamp(+l?.seed||0,0,5000),...isDeaf(l),...(SCENES[scene].own?{file:String(l.file||'').slice(0,40)}:{}),...cleanParams(l,[SWITCH,...layerSpecs({scene})])};
}
const SWITCH=S('on','On or off',0,1,1,{opts:['Off','On']});   // exists only to be automated or switched by a mover
const MIX=S('mix','Dry / wet',0,1,1,{fmt:v=>Math.round(v*100)+'%'});      // every effect has one: how much of it is mixed with the picture that came in
const RACK_PARAMS=[S('amt','Amount',0,1,1)], isRackId=v=>typeof v==='string'&&/^r[a-z0-9]{6,24}$/.test(v), rackId=()=>'r'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const flatFx=list=>list.flatMap(f=>f.fx?[f,...f.fx]:[f]), fxParams=f=>f.fx?RACK_PARAMS:[...EFFECTS[f.id].params,MIX], fxName=f=>f.fx?f.name:EFFECTS[f.id].name;
const oneFx=f=>({id:f.id,on:!!f.on,...isDeaf(f),...cleanParams(f,[SWITCH,...EFFECTS[f.id].params,MIX])});
function cleanRack(r){                       // accepts anything, returns a rack that is safe to run
  const seen=new Set(), fx=(Array.isArray(r?.fx)?r.fx:[]).filter(f=>f&&Object.hasOwn(EFFECTS,f.id)&&!seen.has(f.id)&&seen.add(f.id));
  return {id:isRackId(r?.id)?r.id:rackId(),name:String(r?.name||'Rack').slice(0,60),on:r?.on!==false,...isDeaf(r),...cleanParams(r,[SWITCH,...RACK_PARAMS]),fx:fx.map(f=>oneFx({...f,on:f.on!==false}))};
}
const isUp=(src,k)=>src[k+'up']??((src[k]||0)>.5);
// While the film plays, a control you are turning by hand answers to you and not to its curve: object -> {control: {v, from}}, from in its own beats.
const HELD=new Map(), heldAt=(o,k,when)=>{ const h=HELD.size&&HELD.get(o)?.[k]; return h&&(when===undefined||when>=h.from-1e-6)?h.v:undefined; };
const drawnOn=(f,when)=>(heldAt(f,'on',when)??(when!==undefined&&f.a?.on?curve(f.a.on,when,SWITCH):1))>.5;
// Following the sound can be switched off for one device, for a clip or preset (env.deaf), or everywhere. What was linked to it then stays where it is set.
const isEar=k=>!!SOURCES[k]?.get, unheard=(o,k,env)=>(o.deaf||env.deaf)&&isEar(k);
const running=(f,env)=>f.on&&drawnOn(f,env?.when)&&!(f.m?.on&&env?.src&&!unheard(f,f.m.on.s,env)&&env.move>0&&isUp(env.src,f.m.on.s)===f.m.on.d<0);     // switched on, at this moment as well
function cleanFx(fx){                       // every effect once, in the order given, and any racks among them
  const seen=new Set(), order=[]; let racks=0;
  for(const f of Array.isArray(fx)?fx:[]){ if(!f) continue;
    if(Array.isArray(f.fx)){ if(racks++<16){ const r=cleanRack(f); if(seen.has(r.id)) r.id=rackId(); seen.add(r.id); order.push(r); } }
    else if(Object.hasOwn(EFFECTS,f.id)&&!seen.has(f.id)){ seen.add(f.id); order.push(f); } }
  Object.keys(EFFECTS).forEach((id,i)=>{ if(!seen.has(id)) order.splice(Math.min(i,order.length),0,{id,on:false}); });
  return order.map(f=>f.fx?f:oneFx(f));
}
function cleanPatch(x){                     // accepts anything, returns a patch that is safe to run
  const p={
    name:String(x?.name||'Untitled reel').slice(0,60), note:String(x?.note||'').slice(0,160),...isDeaf(x),
    layers:(Array.isArray(x?.layers)&&x.layers.length?x.layers.slice(0,4):[{scene:'nebula'}]).map(cleanLayer),
    fx:cleanFx(x?.fx), movers:cleanMovers(x?.movers),
  };
  bringMovers(p.movers,[...p.layers,...flatFx(p.fx)]); return p;
}

window.waveShape=wave;
// What live music does when nobody has patched it by hand. Amounts are gentle; the Reaction dial scales them.
const EAR_LAYER={level:['level',.16],size:['bass',.045]}, EAR_FX={slices:{amt:['bass',.16]},dials:{amt:['bass',.12]},tilt:{amt:['bass',.05]},smoke:{swirl:['bass',.30]},scan:{glow:['hit',.35]},pins:{h:['bass',.30]},type:{con:['level',.20]},contour:{w:['hit',.30]},rays:{amt:['bass',.22]},rings:{amt:['hit',.30]},ball:{size:['bass',.05]},oil:{bands:['bass',.12]},spin:{turn:['hit',.08]},glitch:{amt:['hit',.35]},raster:{h:['bass',.30]},drip:{len:['level',.25]},matte:{size:['bass',.07]},multi:{x:['bass',.06]},hal:{glow:['bass',.30]},disp:{amt:['highs',.10]},warp:{amt:['bass',.20]},leak:{amt:['level',.35]},echo:{zoom:['bass',.10]},swoosh:{len:['hit',.14]},flare:{str:['highs',.30]}};
// Your own files stay as they were filmed unless you link something to them.
const earOf=(o,k)=>o.scene?(SCENES[o.scene].own?null:SCENES[o.scene].ear?.[k]||EAR_LAYER[k]):EAR_FX[o.id]?.[k];

const earLink=(o,k)=>o.deaf?null:earOf(o,k), STILL='off';       // STILL: a link to nothing, which keeps the sound from moving a control by itself

// Value of a control right now: where the slider sits, plus whatever moves it.
function live(o,s,src,env){
  const drawn=env.when!==undefined&&o.a?.[s.k]; let v=heldAt(o,s.k,env.when)??(drawn?curve(drawn,env.when,s):o.p[s.k]); const l=o.m[s.k];
  if(l&&src){
    const x=unheard(o,l.s,env)?0:(src[l.s]||0)*l.d*env.move*.5;
    if(s.log) v=Math.exp(Math.log(v)+x*Math.log(s.max/s.min)); else v+=x*(s.max-s.min);
    if(s.wrap){ const r=s.max-s.min; v=((v-s.min)%r+r)%r+s.min; } else v=clamp(v,s.min,s.max);
  }
  else if(src&&env.react>0){                // music, centred so that quiet passages sink a little
    const a=earLink(o,s.k);
    if(a){ const x=((src[a[0]]||0)-.3)*a[1]*env.react; v=clamp(s.log?v*Math.exp(x*Math.log(s.max/s.min)):v+x*(s.max-s.min),s.min,s.max); }
  }
  if(s.age) v=clamp(v*env.age,s.min,s.max);
  return v;
}
