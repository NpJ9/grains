// The desktop app's side of things: real files, the title bar, keeping the screen awake. In a browser this is null and nothing changes.
// Saving and opening themselves are in js/files.js.
// The app itself is in desktop/. It hands over files as tokens; see desktop/preload.js for everything it offers.
const Desktop = (() => {
  const D=window.grainsDesktop; if(!D) return null;
  // Something that behaves like a file the browser has been allowed to write to.
  const plain=e=>new Error(/ENOSPC/.test(e.message)?'The disk is full':/ENOENT/.test(e.message)?'That folder is no longer there':'That file cannot be written to. It may be open in another program.');
  const handle=f=>{ let id=null, size=0; const h={name:f.name,token:f.token,
    async createWritable(){ id=await D.writeOpen(f.token).catch(e=>{ throw plain(e); }); const go=p=>p.catch(e=>{ throw plain(e); }); return new WritableStream({
      write:c=>c instanceof Uint8Array?go(D.write(id,c,null)):go(D.write(id,c.data,c.position)),
      close:async()=>{ const q=id; if(!q) return; const r=await go(D.writeClose(q)); id=null; size=r.size; h.name=r.name; h.token=r.token; }, abort:()=>h.discard()}); },
    getFile:async()=>({size}), async discard(){ const q=id; id=null; if(q) await D.writeDrop(q); }}; return h; };       // leaves whatever was there before
  const place=async(name,what,ext)=>{ const f=await D.pickSave(name,what,ext.slice(1)); if(!f) throw new DOMException('Cancelled','AbortError'); return handle(f); };

  // What js/files.js needs from a disk.
  const disk={real:true,start:()=>D.start(),pickSave:name=>D.pickSave(name,'Film','grains'),pickOpen:()=>D.pickOpen(),writer:handle,ask:D.askSave,film:f=>D.film(f?.token||null),title:D.title,busy:D.busy,recent:()=>D.recent(),adopt:D.adopt,
    async blob(f){ const r=await fetch('/__file/'+f.token); if(!r.ok) throw 0; return r.blob(); }};

  // ---- keys that only make sense here
  addEventListener('keydown',e=>{
    const k=e.key.toLowerCase(), c=e.ctrlKey||e.metaKey; if(c&&!e.altKey&&/^[+=\-_0]$/.test(k)){ e.preventDefault(); e.stopImmediatePropagation(); return D.zoom(k==='0'?0:/[+=]/.test(k)?1:-1); }     // everything larger or smaller
    if(k==='f11'&&!c){ e.preventDefault(); if(!e.repeat) D.full(); return; } if(!c||e.altKey) return;
    const f=k==='r'&&e.shiftKey?()=>{ if(Cut.on) UI.go('export'); }:k==='q'?D.quit:null; if(f){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) f(); } },true);

  D.onOpen(f=>Files.open(f).then(ok=>{ if(ok) Splash.leave(); })); D.onLeaving(async()=>{ Files.where(); try{ await Cut.away(); }finally{ D.left(); } });
  let up=null; setInterval(()=>{ if(typeof App==='undefined') return; const v=!document.hidden&&!Splash.on&&(Cut.on?Cut.playing||Cut.busy:!App.paused); if(v!==up) D.awake(up=v); },1000);
  return {disk,place,busy:D.busy,full:D.full,reveal:h=>D.reveal(h.token)};
})();
