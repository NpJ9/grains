// The small pictures in the panel. Drawing all of them takes a while, so they are kept between visits
// and drawn again only when something that makes them has changed.
const Stills = (() => {
  let db=null, sig='', saveT;
  const got=new Map(), open=()=>db??=new Promise((y,n)=>{ const r=indexedDB.open('grains-pics',1); r.onupgradeneeded=()=>r.result.createObjectStore('pics'); r.onsuccess=()=>y(r.result); r.onerror=()=>n(r.error); });
  // One short word for everything that decides how a picture looks: the drawing programs, the reels and the racks.
  function word(){ const s=[JSON.stringify([SCENES,EFFECTS,PASSES,PALETTES,REELS,RACKS,SAMPLE],(k,v)=>typeof v==='function'?String(v):v),Engine,cleanPatch,FX_SAMPLE].join('|'); let a=5381,b=52711; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=a*33^c; b=b*33^c; } return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length.toString(36); }
  async function load(){ try{ sig=word(); const d=await open(), v=await new Promise((y,n)=>{ const q=d.transaction('pics').objectStore('pics').get('all'); q.onsuccess=()=>y(q.result); q.onerror=()=>n(q.error); }); if(v?.sig===sig) for(const [k,u] of v.pics) got.set(k,u); }catch{} return got; }
  function save(keep){ clearTimeout(saveT); saveT=setTimeout(async()=>{ try{ const d=await open(); d.transaction('pics','readwrite').objectStore('pics').put({sig,pics:[...got].filter(([k])=>keep(k))},'all'); }catch{} },800); }
  const put=(k,url)=>{ if(url) got.set(k,url); };
  return {load,save,put,got};
})();
