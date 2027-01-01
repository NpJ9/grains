// Saving and opening films, the same everywhere: Save, Save as, Open, New, and the films you had open lately.
// The part that touches the disk comes from js/desktop.js in the app, or from webDisk below in a browser.
//   a disk has: real (it can save over the same file), start, pickSave, pickOpen, writer, blob, ask, film, title, busy, recent
const webDisk=()=>{
  const real=window.self===window.top&&!!window.showSaveFilePicker, held=new Map(), TYPE=[{description:'Film',accept:{'application/octet-stream':['.grains']}}]; let db;
  const store=()=>db??=new Promise((y,n)=>{ const r=indexedDB.open('grains-files',1); r.onupgradeneeded=()=>r.result.createObjectStore('recent'); r.onsuccess=()=>y(r.result); r.onerror=()=>n(r.error); });
  const list=async()=>{ try{ const d=await store(); return await new Promise((y,n)=>{ const q=d.transaction('recent').objectStore('recent').get('all'); q.onsuccess=()=>y(q.result||[]); q.onerror=()=>n(q.error); }); }catch{ return []; } };
  const hold=h=>{ for(const [token,q] of held) if(q===h) return {token,name:h.name}; const token=uid(); held.set(token,h); return {token,name:h.name}; };
  const may=async(h,mode)=>await h.queryPermission?.({mode})==='granted'||await h.requestPermission?.({mode})==='granted';
  const no=e=>{ if(e.name==='AbortError') return null; throw e; };
  return { real,
    async start(){ const h=(await list())[0]; return {open:null,last:h?.handle?{...hold(h.handle)}:null}; },
    pickSave:name=>showSaveFilePicker({suggestedName:name,types:TYPE}).then(hold,no),
    pickOpen:()=>real?showOpenFilePicker({types:TYPE}).then(([h])=>hold(h),no):new Promise(y=>{ const i=UI.kit.el('input',{type:'file',accept:'.grains,.json',hidden:true}); document.body.append(i); const end=v=>{ i.remove(); y(v); }; i.onchange=()=>{ const f=i.files[0]; if(!f) return end(null); const token=uid(); held.set(token,{getFile:async()=>f,name:f.name}); end({token,name:f.name}); }; i.oncancel=()=>end(null); i.click(); }),
    writer(f){ const h=held.get(f.token); let w=null; return {token:f.token,name:f.name,async createWritable(){ if(!await may(h,'readwrite')) throw new Error('The browser was not allowed to write to that file'); return w=await h.createWritable(); },discard:async()=>{ try{ await w?.abort(); }catch{} }}; },
    async blob(f){ const h=held.get(f.token); if(h.queryPermission&&!await may(h,'read')) throw 0; return h.getFile(); },
    ask:name=>UI.confirm(`Save the changes to ${name}?`,'If you do not save, the changes since the last save are lost.',[['save','Save'],['no','Do not save'],['cancel','Cancel']]),
    async film(f){ const h=f&&held.get(f.token); if(!h?.createWritable) return; const l=[{name:h.name,when:Date.now(),handle:h}]; for(const q of await list()) if(l.length<8&&!await q.handle.isSameEntry(h).catch(()=>true)) l.push(q); try{ (await store()).transaction('recent','readwrite').objectStore('recent').put(l,'all'); }catch{} },
    async recent(){ if(!real) return []; const l=[]; for(const q of await list()){ let h=q.handle; for(const g of held.values()) if(g.isSameEntry&&await g.isSameEntry(h).catch(()=>false)){ h=g; break; } l.push({...hold(h),name:q.name,when:q.when}); } return l; },
    title(name,dirty,app){ document.title=name?`${name}${dirty?' (not saved)':''} - ${app}`:`${app} film visuals`; }, busy(){} };
};

const Files = (() => {
  const D=Desktop?.disk||webDisk(), KEY='grains.desk', get=()=>{ try{ return JSON.parse(localStorage.getItem(KEY))||{}; }catch{ return {}; } }, put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify({...get(),...o})); }catch{} };
  // Only what the film holds counts as a change. Layers are numbered afresh each time, and fields may come in another order.
  const bare=(k,v)=>k==='folded'||k==='heights'?undefined:k==='layers'?v.map(({id,...l})=>l):typeof v==='number'?Math.round(v*1e5)/1e5:v, gist=s=>{ try{ return JSON.stringify(cleanFilm(JSON.parse(s)),bare); }catch{ return s; } };
  // The same for the film being worked on, without going through clips that have not changed since the last time.
  let known=new Map(); const gistOf=({head,rows})=>{ const next=new Map(), clip=s=>{ const g=next.get(s)??known.get(s)??JSON.stringify(cleanFilm({tracks:[{clips:[JSON.parse(s)]}]}).tracks[0].clips[0],bare); next.set(s,g); return g; }, all=rows.map(r=>r.map(clip)); known=next; return bindPages(gist(head),all); };
  const hash=q=>mash(gist(q)), mash=s=>{ let a=0xdeadbeef, b=0x41c6ce57; for(let i=0;i<s.length;i++){ const c=s.charCodeAt(i); a=Math.imul(a^c,2654435761); b=Math.imul(b^c,1597334677); } return (a>>>0).toString(36)+(b>>>0).toString(36)+s.length; };
  let file=null, saved='', seen=null, sig='', working='';          // file: {token,name} of the film on disk; saved: what the film was when last written; working: what is being done with it
  const now=()=>{ const s=Cut.pages; if(s!==seen){ seen=s; sig=mash(gistOf(s)); } return sig; }, dirty=()=>!!Cut.film&&now()!==saved&&(!!file||filmEnd(Cut.film)>0);
  const settle=(f,s)=>{ file=f; saved=s; put({saved:s,file:!!f}); D.film(f||null); title(); if(Cut.on) UI.draw(); };
  const called=()=>file?file.name.replace(/\.grains$/i,''):Cut.film?.name;
  let shown=''; const title=()=>{ const d=Cut.on&&dirty(), t=JSON.stringify([Cut.on?called():'',d,Splash.look.name]); if(t!==shown){ shown=t; D.title(...JSON.parse(t)); } UI.top(); };
  const status=()=>working==='save'?'Saving':!Cut.film?'':!D.real?'Kept in this browser':dirty()?file?'Changes not saved':'Not saved yet':file?'Saved':'New film';
  const loaded=async()=>{ while(Cut.loading) await new Promise(r=>setTimeout(r,50)); };

  async function save(as){                   // true once it is safely on disk
    if(!Cut.film||Cut.busy||working) return false; if(!D.real){ await Export.keep(); saved=now(); title(); return true; } document.activeElement?.blur?.(); working='save'; let h=null;
    try{
      const film=Cut.film; if(file&&as!==true) h=D.writer(file); else{ const f=await D.pickSave((film.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'Film')+'.grains'); if(!f) return false; h=D.writer(f); }
      if(film.name==='Untitled film'){ film.name=h.name.replace(/\.grains$/i,'').slice(0,60)||film.name; Cut.commit(); }
      await loaded();                        // its videos and songs have to be in hand before they can go in the file
      const blob=Cut.bundle(), s=now(), lost=Cut.film.files.filter(f=>!Cut.files.has(f.id)).length; UI.say('Saving'); UI.top(); D.busy(true);
      await blob.stream().pipeTo(await h.createWritable());
      settle({token:h.token,name:h.name},s); UI.say(lost?`Saved ${h.name}, but ${lost===1?'one missing file is':lost+' missing files are'} not in it`:`Saved ${h.name}`); return true;
    }catch(e){ console.warn(e); await h?.discard(); UI.say(`Not saved. ${e.message}`); return false; }finally{ working=''; D.busy(false); title(); }
  }
  async function safe(){                     // before the film on the timeline is replaced
    if(!dirty()) return true; const a=await D.ask(called()); return a==='no'||a==='save'&&await save();
  }
  // Replacing the film; nothing may be saved until the new one is in, or it would go in the old one's file. True if it was replaced.
  const swap=f=>async(...a)=>{
    if(Cut.busy||working) return UI.say(working?'Still busy with the last file':'Wait for the export to finish'),false; if(!Cut.on) await Cut.open(); if(!Cut.on) return false; await loaded(); if(!await safe()||working) return false;
    working='swap'; try{ return await f(...a); }catch(e){ console.warn(e); UI.say('That did not work'); return false; }finally{ working=''; title(); }
  };
  const load=swap(async f=>{
    UI.say(`Opening ${f.name}`); let blob; try{ blob=await D.blob(f); }catch{ return UI.say(`${f.name} could not be read. It may have been moved or deleted.`),false; }
    const s=await Cut.unbundle(blob); if(!s) return false; Cut.forget(); settle(/\.grains$/i.test(f.name)?f:null,hash(s)); return true;
  });
  const open=async f=>{ f??=await D.pickOpen(); return f?load(f):false; };       // picked first, while the press that asked for it still counts
  const drop=async q=>{ const f=await D.adopt?.(q); if(f) return load(f); if(D.adopt) return UI.say(`${q.name} could not be opened`),false; return swap(async()=>{ const s=await Cut.unbundle(q); if(!s) return false; Cut.forget(); settle(null,hash(s)); return true; })(); };
  const fresh=swap(async songs=>{ const s=await Cut.clear(); Cut.forget(); settle(null,hash(s)); UI.go('add'); if(Array.isArray(songs)&&songs.length){ await Cut.addFiles(songs); UI.say(`Press Space to play. Drag presets onto a track to cut pictures to it.`); } return true; });
  const earlier=v=>swap(async()=>{ const s=await Cut.recall(v); Cut.forget(); settle(null,''); UI.say(`This is ${v.name} as it was. Save it to keep it.`); return !!s; })();
  const rename=()=>{ UI.go('film'); $f('f-name')?.focus(); $f('f-name')?.select(); }, $f=id=>document.getElementById(id);

  // The menu behind the film's name.
  async function menu(x,y){
    const [films,old]=await Promise.all([recent(),Cut.versions()]), K=Desktop, ago=ms=>new Date(ms).toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'});
    UI.menu(x,y,[['New film',()=>fresh(),false,K?'Ctrl N':''],['Open a film',()=>open(),false,'Ctrl O'],...films.filter(f=>f.token!==file?.token).slice(0,5).map(f=>[f.name.replace(/\.grains$/i,''),()=>open(f),false,ago(f.when)]),'',
      [D.real?file?'Save':'Save as a file':'Save a copy',()=>save(),false,'Ctrl S'],...(D.real&&file?[['Save as',()=>save(true),false,'Ctrl Shift S']]:[]),['Rename',rename,false,'Ctrl R'],
      ...(old.length?['',...old.slice(0,5).map(v=>[`Go back to ${v.name}`,()=>earlier(v),false,ago(v.when)])]:[])]);
  }
  const recent=()=>D.recent().catch(()=>[]);

  addEventListener('keydown',e=>{
    const k=e.key.toLowerCase(), sh=e.shiftKey; if(!(e.ctrlKey||e.metaKey)||e.altKey||Splash.on&&k!=='o') return;
    const f=k==='s'?()=>Cut.on?save(sh):UI.savePreset():k==='o'&&!sh?()=>open().then(ok=>ok&&Splash.leave()):k==='n'&&!sh&&Desktop?()=>fresh():null; if(f){ e.preventDefault(); e.stopImmediatePropagation(); if(!e.repeat) f(); } },true);

  let begun=false; const begin=()=>start().finally(()=>{ begun=true; });
  async function start(){                    // which film this is, and the one that was double-clicked if there was one
    const s=await D.start(), p=get(); file=p.file?s.last:null; saved=p.file&&!file?'':p.saved||''; if(s.open){ await load(s.open); return true; } if(p.cut&&Splash.skip) await Cut.open(); return false; }
  let was=null; const where=()=>{ if(begun&&!Splash.on&&Cut.on!==was) put({cut:was=Cut.on}); };        // live or the timeline, for next time
  setInterval(()=>{ if(typeof App!=='undefined'&&App.engine){ title(); where(); } },1000); addEventListener('pagehide',where);
  return {where,save,open,fresh,drop,begin,menu,recent,status,called,title,real:D.real,untouched:s=>{ saved=hash(s); put({saved}); },get file(){return file;},get dirty(){return dirty();},get working(){return !!working;}};
})();
