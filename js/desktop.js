// The desktop app's side of things: films as real files, with Save, Save as and Open. In a browser this is null and nothing changes.
// The app itself is in desktop/. It hands over files as tokens; see desktop/preload.js for everything it offers.
const Desktop = (() => {
  const D=window.grainsDesktop; if(!D) return null;
  const KEY='grains.desk', get=()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } }, put=o=>localStorage.setItem(KEY,JSON.stringify({...get(),...o}));
  // Only what the film holds counts as a change. Layers are numbered afresh each time, and fields may come in another order.
  const gist=s=>{ try{ return JSON.stringify(cleanFilm(JSON.parse(s)),(k,v)=>k==='layers'?v.map(({id,...l})=>l):typeof v==='number'?Math.round(v*1e5)/1e5:v); }catch{ return s; } };
  const hash=q=>{ const s=gist(q); let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length; };
  let file=null, saved='', seen=null, sig='', working=false;       // file: {token,name} of the film on disk; saved: what the film was when last written
  const now=()=>{ const s=Cut.stamp; if(s!==seen){ seen=s; sig=hash(s); } return sig; }, dirty=()=>!!Cut.film&&now()!==saved&&(!!file||filmEnd(Cut.film)>0);
  const settle=(f,s)=>{ file=f; saved=s; put({saved:s,file:!!f}); D.film(f?.token||null); title(); if(Cut.on) UI.draw(); };
  let shown=''; const title=()=>{ const t=JSON.stringify(Cut.on?[file?file.name.replace(/\.grains$/i,''):Cut.film.name,dirty()]:['',false]); if(t!==shown){ shown=t; D.title(...JSON.parse(t)); } };
  const loaded=async()=>{ while(Cut.loading) await new Promise(r=>setTimeout(r,50)); };

  // Something that behaves like a file the browser has been allowed to write to.
  const plain=e=>new Error(/ENOSPC/.test(e.message)?'The disk is full':/ENOENT/.test(e.message)?'That folder is no longer there':'That file cannot be written to. It may be open in another program.');
  const handle=f=>{ let id=null, size=0; const h={name:f.name,token:f.token,
    async createWritable(){ id=await D.writeOpen(f.token).catch(e=>{ throw plain(e); }); const go=p=>p.catch(e=>{ throw plain(e); }); return new WritableStream({
      write:c=>c instanceof Uint8Array?go(D.write(id,c,null)):go(D.write(id,c.data,c.position)),
      close:async()=>{ const q=id; if(!q) return; const r=await go(D.writeClose(q)); id=null; size=r.size; h.name=r.name; h.token=r.token; }, abort:()=>h.discard()}); },
    getFile:async()=>({size}), async discard(){ const q=id; id=null; if(q) await D.writeDrop(q); }}; return h; };       // leaves whatever was there before
  const place=async(name,what,ext)=>{ const f=await D.pickSave(name,what,ext.slice(1)); if(!f) throw new DOMException('Cancelled','AbortError'); return handle(f); };

  async function save(as){                   // true once it is safely on disk
    if(!Cut.film||Cut.busy||working) return false; document.activeElement?.blur?.(); working=true; let h=null;
    try{
      const film=Cut.film; if(file&&as!==true) h=handle(file); else{ const f=await D.pickSave((film.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'Film')+'.grains','Grains film','grains'); if(!f) return false; h=handle(f); }
      if(film.name==='Untitled film'){ film.name=h.name.replace(/\.grains$/i,'').slice(0,60)||film.name; Cut.commit(); }
      await loaded();                        // its videos and songs have to be in hand before they can go in the file
      const blob=Cut.bundle(), s=now(), lost=Cut.film.files.filter(f=>!Cut.files.has(f.id)).length; UI.say('Saving'); D.busy(true);
      await blob.stream().pipeTo(await h.createWritable());
      settle({token:h.token,name:h.name},s); UI.say(lost?`Saved ${h.name}, but ${lost===1?'one missing file is':lost+' missing files are'} not in it`:`Saved ${h.name}`); return true;
    }catch(e){ console.warn(e); await h?.discard(); UI.say(`Not saved. ${e.message}`); return false; }finally{ working=false; D.busy(false); }
  }
  async function safe(){                     // before the film on the timeline is replaced
    if(!dirty()) return true; const a=await D.askSave(file?.name||Cut.film.name); return a==='no'||a==='save'&&await save();
  }
  const swap=f=>async(...a)=>{               // replacing the film; nothing may be saved until the new one is in, or it would go in the old one's file
    if(Cut.busy||working) return UI.say(working?'Still busy with the last file':'Wait for the export to finish'); if(!Cut.on) await Cut.open(); if(!Cut.on) return; await loaded(); if(!await safe()||working) return;
    working=true; try{ await f(...a); }catch(e){ console.warn(e); UI.say('That did not work'); }finally{ working=false; }
  };
  const open=swap(async f=>{
    f??=await D.pickOpen(); if(!f) return; UI.say(`Opening ${f.name}`);
    let blob; try{ const r=await fetch('/__file/'+f.token); if(!r.ok) throw 0; blob=await r.blob(); }catch{ return UI.say(`${f.name} could not be read`); }
    const s=await Cut.unbundle(blob); if(s){ Cut.forget(); settle(/\.grains$/i.test(f.name)?f:null,hash(s)); }
  });
  const fresh=swap(async()=>{ const s=await Cut.clear(); Cut.forget(); settle(null,hash(s)); UI.go('add'); });
  const drop=async q=>{ const f=await D.adopt(q); f?await open(f):UI.say(`${q.name} could not be opened`); };

  // ---- keys that only make sense here
  addEventListener('keydown',e=>{
    const k=e.key.toLowerCase(), c=e.ctrlKey||e.metaKey, sh=e.shiftKey; if(k==='f11'){ e.preventDefault(); if(!e.repeat) D.full(); return; } if(!c||e.altKey) return;
    const f=k==='s'?()=>Cut.on?save(sh):UI.say('Press Timeline first. A live reel is saved under Reels.'):k==='o'&&!sh?()=>open():k==='n'&&!sh?fresh:k==='r'&&sh?()=>{ if(Cut.on) UI.go('export'); }:k==='q'?D.quit:null;
    if(f){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) f(); } },true);

  D.onOpen(open); D.onLeaving(async()=>{ put({cut:Cut.on}); try{ await Cut.away(); }finally{ D.left(); } });
  let up=null, was=null, ready=false; setInterval(()=>{ if(!ready) return; title(); const v=!document.hidden&&(Cut.on?Cut.playing||Cut.busy:!App.paused); if(v!==up) D.awake(up=v); if(Cut.on!==was) put({cut:was=Cut.on}); },1000);
  async function begin(){                    // back to where you left off, or to the film that was double-clicked
    const s=await D.start(), p=get(); file=s.last; saved=p.file&&!file?'':p.saved||''; if(s.open) await open(s.open); else if(p.cut) await Cut.open(); ready=true; title(); }
  return {place,save,open,fresh,drop,begin,busy:D.busy,reveal:h=>D.reveal(h.token),untouched:s=>{ saved=hash(s); put({saved}); },get file(){return file;},get dirty(){return dirty();}};
})();
