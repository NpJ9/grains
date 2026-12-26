// The patch: everything that describes a reel, as plain data.
//   { name, note, layers:[{id,scene,on,blend,p,m}], fx:[{id,on,p,m}], movers:[{shape,sync,secs,beats}] }
// p holds control values, m holds movement links: m.size = {s:'m1', d:.4} moves size by source m1.
// On the timeline there may also be a: curves drawn over time, a.size = [[beat,value],...].

const LAYER_PARAMS = [
  S('level','Exposure',0,2,1),S('speed','Speed',0,3,1),S('size','Size',.2,5,1,{log:1}),S('turn','Turn',-180,180,0,DEG),
  S('x','Across',-1.5,1.5,0),S('y','Up',-1.5,1.5,0),S('hue','Hue',-180,180,0,DEG),S('sat','Colour',0,2,1),
];
const ABC = ['a','b','c'];
const MIRROR_PARAMS = [S('mir','Mirror',0,8,0,{opts:MIRRORS}),S('seg','Facets',2,16,6,{step:1}),S('mang','Mirror turn',-180,180,0,DEG),S('moff','Mirror offset',-1,1,0)];
const sceneParams = id => [...ABC.map((k,i)=>S(k,SCENES[id].abc[i],0,1,SCENES[id].def[i])),...(SCENES[id].pal===undefined?[]:[palSpec(SCENES[id].pal)])];   // some pictures take a palette
const layerSpecs = l => [...sceneParams(l.scene),...LAYER_PARAMS,...MIRROR_PARAMS];

const SHAPES = ['Sine','Wander','Step','Pulse','Ramp'];
const BEATS = [[1,'1 beat'],[2,'2 beats'],[4,'1 bar'],[8,'2 bars'],[16,'4 bars'],[32,'8 bars'],[64,'16 bars'],[128,'32 bars']];
const MOVERS = [{shape:0,sync:0,secs:47,beats:32},{shape:1,sync:0,secs:26,beats:16},{shape:2,sync:0,secs:9,beats:4},{shape:3,sync:1,secs:4,beats:4}];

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
    if(l&&!s.opts&&/^[a-z0-9]{1,12}$/.test(l.s)) m[s.k]={s:l.s,d:clamp(+l.d||0,-1,1)};
    const c=o?.a?.[s.k];
    if(Array.isArray(c)){ const pts=c.filter(q=>Array.isArray(q)&&isFinite(q[0])&&isFinite(q[1])).slice(0,600).map(q=>[+q[0],clamp(+q[1],s.min,s.max)]).sort((x,y)=>x[0]-y[0]); if(pts.length) a[s.k]=pts; }
  }
  return Object.keys(a).length?{p,m,a}:{p,m};
}
const stepped=s=>!!(s.opts||s.step);         // choices jump from one to the next instead of gliding
function curve(pts,x,s){                     // value of a drawn curve at beat x
  if(x<=pts[0][0]) return pts[0][1];
  if(stepped(s)){ let v=pts[0][1]; for(const p of pts){ if(p[0]>x+1e-6) break; v=p[1]; } return Math.round(v); }
  for(let i=1;i<pts.length;i++) if(x<pts[i][0]){ const [a,u]=pts[i-1],[b,v]=pts[i],f=(x-a)/(b-a||1);
    return s.log?Math.exp(Math.log(u)+f*Math.log(v/u)):u+f*(v-u); }
  return pts.at(-1)[1];
}
function cleanLayer(l){
  const scene=Object.hasOwn(SCENES,l?.scene)?l.scene:'nebula';
  return {id:nextId++,scene,on:l?.on!==false,blend:clamp(Math.round(+l?.blend||0),0,BLENDS.length-1),
    seed:clamp(+l?.seed||0,0,5000),...(SCENES[scene].own?{file:String(l.file||'').slice(0,40)}:{}),...cleanParams(l,layerSpecs({scene}))};
}
const SWITCH=S('on','On or off',0,1,1,{opts:['Off','On']});   // exists only to be automated
const running=(f,env)=>f.on&&!(env?.when!==undefined&&f.a?.on&&curve(f.a.on,env.when,SWITCH)<.5);
function cleanFx(fx){                       // every effect once, in the order given
  const got=Array.isArray(fx)?fx.filter(f=>f&&Object.hasOwn(EFFECTS,f.id)):[];
  const seen=new Set(), order=[];
  for(const f of got) if(!seen.has(f.id)){ seen.add(f.id); order.push(f); }
  Object.keys(EFFECTS).forEach((id,i)=>{ if(!seen.has(id)) order.splice(Math.min(i,order.length),0,{id,on:false}); });
  return order.map(f=>({id:f.id,on:!!f.on,...cleanParams(f,[SWITCH,...EFFECTS[f.id].params])}));
}
const cleanMovers=ms=>MOVERS.map((d,i)=>{ const m=ms?.[i]||d; return {
  shape:clamp(Math.round(+m.shape||0),0,SHAPES.length-1),sync:m.sync?1:0,
  secs:clamp(+m.secs||d.secs,.5,240),beats:BEATS.some(b=>b[0]===m.beats)?m.beats:d.beats}; });
function cleanPatch(x){                     // accepts anything, returns a patch that is safe to run
  return {
    name:String(x?.name||'Untitled reel').slice(0,60), note:String(x?.note||'').slice(0,160),
    layers:(Array.isArray(x?.layers)&&x.layers.length?x.layers.slice(0,4):[{scene:'nebula'}]).map(cleanLayer),
    fx:cleanFx(x?.fx), movers:cleanMovers(x?.movers),
  };
}

window.waveShape=wave;
// What live music does when nobody has patched it by hand. Amounts are gentle; the Reaction dial scales them.
const EAR_LAYER={level:['level',.16],size:['bass',.045]}, EAR_FX={hal:{glow:['bass',.30]},disp:{amt:['highs',.10]},warp:{amt:['bass',.20]},leak:{amt:['level',.35]},echo:{zoom:['bass',.10]},swoosh:{len:['hit',.14]},flare:{str:['highs',.30]}};
// Your own files stay as they were filmed unless you link something to them.
const earLink=(o,k)=>o.scene?(SCENES[o.scene].own?null:SCENES[o.scene].ear?.[k]||EAR_LAYER[k]):EAR_FX[o.id]?.[k];

// Value of a control right now: where the slider sits, plus whatever moves it.
function live(o,s,src,env){
  const drawn=env.when!==undefined&&o.a?.[s.k]; let v=drawn?curve(drawn,env.when,s):o.p[s.k]; const l=o.m[s.k];
  if(l&&src){
    const x=(src[l.s]||0)*l.d*env.move*.5;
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
