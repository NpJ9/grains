// The film: everything on the timeline, as plain data. Times are in beats, so clips stay on the grid.
//   { name, bpm, bar, fps, ratio, p, m, a, react, smooth, deaf, loop:{on,a,b}, marks:[{id,at,name}], folded:[rows made thin], heights:{row: pixels}, files:[{id,name,kind,dur,w,h,beat}],
//     tracks:[{id,name,on,solo,deaf,blend,p,m,a,fx, clips:[{id,name,start,len,lead,in,out,p,m,a,off,patch}]}],   first track is on top
//     midi:[links to knobs and pads, see midi.js],
//     sound:{on, clips:[{id,name,file,start,len,lead,gain,in,out}]}, fx, movers }
// off mutes a clip; if any track has solo, only those tracks show.
// deaf: it does not follow the sound. The film, a track, a clip's patch, a picture, an effect and a rack can each have it.
// lead is how much has been trimmed off the front: beats for pictures, seconds for sound.
// A song's beat is what tempo.js found in it: {bpm, first, open, ok}. ok: 0 no beat, 1 its tempo moves about, 2 steady.
// A clip's patch is an ordinary reel. fx and movers on the film itself apply to the whole film.

// A clip's, a track's and the film's speed are multiplied together, and drive the pictures only: the song and the cuts stay where they are.
const FILM_PARAMS=[S('light','Exposure',-4,2,0),S('speed','Speed',0,3,1)], CLIP_PARAMS=[S('pace','Speed',0,3,1)];
const TRACK_PARAMS=[S('level','Opacity',0,1,1),S('speed','Speed',0,3,1)], TRACK_BLENDS=['Cover',...BLENDS];
const RATIOS={'16:9':16/9,'4:3':4/3,'1:1':1,'4:5':4/5,'9:16':9/16,'21:9':21/9};
const RATES=[12,18,24,25,30,60];
const isId=v=>typeof v==='string'&&/^[a-z0-9]{3,24}$/.test(v);
const uid=()=>'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);

const fadeAt=(c,beat)=>{                    // 0..1 from the fades at a clip's ends
  const x=beat-c.start; let g=1;
  if(c.in>0&&x<c.in) g=Math.max(0,x/c.in);
  if(c.out>0&&x>c.len-c.out) g=Math.min(g,Math.max(0,(c.len-x)/c.out));
  return ease(g);
};

function cleanFilm(x){                      // accepts anything, returns a film that is safe to run
  const seen=new Set(), id=v=>{ v=isId(v)&&!seen.has(v)?v:uid(); seen.add(v); return v; };
  const n=(v,a,b,d)=>{ v=typeof v==='number'&&isFinite(v)?v:d; return clamp(v,a,b); }, name=(v,d)=>String(v||d).slice(0,60), list=v=>Array.isArray(v)?v.filter(q=>q&&typeof q==='object'):[];
  const edges=c=>{ const len=n(c.len,.05,1e5,16), i=n(c.in,0,len,0); return {start:n(c.start,0,1e5,0),len,in:i,out:n(c.out,0,len-i,0)}; };
  const files=list(x?.files).filter(f=>isId(f.id)).map(f=>({id:f.id,name:String(f.name||'File').slice(0,120),kind:['video','image','sound'].includes(f.kind)?f.kind:'video',dur:n(f.dur,0,1e6,0),w:n(f.w,0,1e5,0),h:n(f.h,0,1e5,0),...(f.beat&&f.beat.bpm>0?{beat:{bpm:n(f.beat.bpm,20,400,120),first:n(f.beat.first,-1,1e5,0),open:n(f.beat.open,0,1e5,0),ok:clamp(Math.round(+f.beat.ok||0),0,2)}}:{})}));
  const tracks=list(x?.tracks).slice(0,16).map((t,i)=>({id:id(t.id),name:name(t.name,'Track '+(i+1)),on:t.on!==false,...(t.solo?{solo:true}:{}),...isDeaf(t),
    blend:clamp(Math.round(+t.blend||0),0,TRACK_BLENDS.length-1),...cleanParams(t,TRACK_PARAMS),fx:cleanFx(t.fx),
    clips:list(t.clips).map(c=>{ const patch=cleanPatch(c.patch), clip={id:id(c.id),name:name(c.name,patch.name),...edges(c),lead:n(c.lead,0,1e5,0),...cleanParams(c.p?c:{p:{pace:c.pace}},CLIP_PARAMS),...(c.off?{off:true}:{}),patch}; bringMovers(patch.movers,[clip]); return clip; })}));
  const marks=list(x?.marks).slice(0,300).map(q=>({id:id(q.id),at:n(q.at,0,1e5,0),name:name(q.name,'Marker')})).sort((a,b)=>a.at-b.at), folded=[...new Set((Array.isArray(x?.folded)?x.folded:[]).filter(q=>typeof q==='string'&&/^[\w/-]{3,120}$/.test(q)))].slice(0,400);
  const heights=Object.fromEntries(Object.entries(x?.heights&&typeof x.heights==='object'?x.heights:{}).filter(([k,v])=>(k==='sound'||seen.has(k))&&isFinite(v)).slice(0,40).map(([k,v])=>[k,clamp(Math.round(v),40,240)]));
  const f={
    v:1,...isDeaf(x), name:name(x?.name,'Untitled film'), bpm:n(x?.bpm,30,300,90), bar:clamp(Math.round(+x?.bar||4),2,12), fps:RATES.includes(x?.fps)?x.fps:24,
    ratio:Object.hasOwn(RATIOS,x?.ratio)?x.ratio:'16:9', ...cleanParams(x?.p?x:{p:{light:x?.light}},FILM_PARAMS), react:n(x?.react,0,2,1), smooth:n(x?.smooth,0,1,.45),
    loop:{on:!!x?.loop?.on,a:n(x?.loop?.a,0,1e5,0),b:n(x?.loop?.b,0,1e5,0)}, ...(marks.length?{marks}:{}), ...(folded.length?{folded}:{}), ...(Object.keys(heights).length?{heights}:{}), files,
    tracks:tracks.length?tracks:[2,1].map(i=>({id:id(),name:'Track '+i,on:true,blend:i>1?1:0,...cleanParams({},TRACK_PARAMS),fx:cleanFx([]),clips:[]})),
    sound:{on:x?.sound?.on!==false,clips:list(x?.sound?.clips).filter(c=>files.some(f=>f.id===c.file)).map(c=>({id:id(c.id),file:c.file,name:name(c.name,'Sound'),...edges(c),lead:n(c.lead,0,1e6,0),gain:n(c.gain,0,2,1),...(c.off?{off:true}:{})}))},
    fx:cleanFx(x?.fx), movers:cleanMovers(x?.movers), ...(x?.midi?.length?{midi:cleanLinks(x.midi)}:{}),
  };
  bringMovers(f.movers,[f,...flatFx(f.fx),...f.tracks.flatMap(t=>[t,...flatFx(t.fx)])]); return f;
}
const lit=f=>f.tracks.some(t=>t.solo)?f.tracks.filter(t=>t.solo):f.tracks.filter(t=>t.on);   // the tracks that show
// The film as text, in pages: everything but the clips, and then every clip by itself. Put together they are one piece of JSON.
const bindPages=(head,rows)=>{ const bits=head.split('"clips":[]'); return bits[0]+rows.map((r,i)=>`"clips":[${r.join()}]${bits[i+1]}`).join('')+bits.slice(rows.length+1).map(b=>'"clips":[]'+b).join(''); };
const allClips=f=>[...f.tracks.flatMap(t=>t.clips),...f.sound.clips];
const filmEnd=f=>allClips(f).reduce((e,c)=>Math.max(e,c.start+c.len),0);

// Keeps the film and its files in this browser between visits. Falls back to memory.
const Vault = (() => {
  let db; const mem=new Map(); 
  const open=()=>db??=new Promise((y,n)=>{ const r=indexedDB.open('grains',1); r.onupgradeneeded=()=>{ r.result.createObjectStore('film'); r.result.createObjectStore('files'); }; r.onsuccess=()=>y(r.result); r.onerror=()=>n(r.error); r.onblocked=()=>n(new Error('blocked')); });
  const run=async(store,mode,f)=>{ const d=await open(); return new Promise((y,n)=>{ const t=d.transaction(store,mode), r=f(t.objectStore(store)); t.oncomplete=()=>y(r.result); t.onerror=t.onabort=()=>n(t.error||r.error); }); };
  return {
    async put(store,key,v){ mem.set(store+key,v); try{ await run(store,'readwrite',s=>s.put(v,key)); if(store==='files') mem.delete(store+key); return true; }catch{ return false; } },
    async get(store,key){ try{ const v=await run(store,'readonly',s=>s.get(key)); if(v!==undefined) return v; }catch{} return mem.get(store+key); },
    async sweep(keep){ try{ for(const k of await run('files','readonly',s=>s.getAllKeys())) if(!keep.has(k)) await run('files','readwrite',s=>s.delete(k)); }catch{} },
  };
})();
