// Writes the film to a video file. Every frame is drawn in full, however long it takes, so nothing is dropped.
// The MP4 itself is put together by Mediabunny (js/vendor), which is loaded the first time it is needed.
const Export = (() => {
  const $=id=>document.getElementById(id), {el,chips}=UI.kit;
  const SIZES=[[720,'720'],[1080,'1080'],[1440,'1440'],[2160,'4K']], QUAL=[[.10,'Small file'],[.24,'Good'],[.5,'Best']];
  const pick={size:1080,q:.24,part:0}; let run=null, done=null;
  const size=()=>{ const R=RATIOS[Cut.film.ratio], s=pick.size, even=x=>Math.round(x/2)*2; return R>=1?[even(s*R),s]:[s,even(s/R)]; };
  const rate=()=>{ const [w,h]=size(); return Math.round(w*h*Math.max(24,Cut.film.fps)*pick.q); };
  const range=()=>{ const L=Cut.film.loop, end=filmEnd(Cut.film); return pick.part&&L.b>L.a?[L.a,L.b]:[0,end]; };
  const fileName=x=>(Cut.film.name.replace(/[\\/:*?"<>|]+/g,' ').trim()||'Film')+x, mb=b=>b>1e9?(b/1e9).toFixed(1)+' GB':Math.max(1,Math.round(b/1e6))+' MB';
  const words=s=>s<50?`${Math.max(5,Math.round(s/5)*5)} seconds`:s<5400?`${Math.round(s/60)||1} ${Math.round(s/60)<=1?'minute':'minutes'}`:`${(s/3600).toFixed(1)} hours`;
  const lib=()=>window.Mediabunny?Promise.resolve():new Promise((y,n)=>{ const s=document.createElement('script'); s.src='js/vendor/mediabunny.min.js'; s.onload=y; s.onerror=()=>n(new Error('The part that writes video files did not load')); document.head.append(s); });

  // ---- where files go: straight to disk where the browser allows, otherwise handed over when finished
  const outside=window.self===window.top;
  async function place(name,desc,type,ext){ if(Desktop) return Desktop.place(name,desc,ext); if(!outside||!window.showSaveFilePicker) return null; return showSaveFilePicker({suggestedName:name,types:[{description:desc,accept:{[type]:[ext]}}]}); }
  async function hand(name,blob){            // must follow a press
    if(!outside&&window.claude?.use){ const d=await window.claude.use('downloads'); if(!d) throw new Error('This page cannot save files here'); await d.save({filename:name,data:blob}); return; }
    const a=el('a',{href:URL.createObjectURL(blob),download:name}); document.body.append(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  async function keep(){                     // the film itself, with its files inside
    const blob=Cut.bundle();
    try{ if(!outside){ await hand(fileName('.json'),new Blob([JSON.stringify(Cut.film)])); return UI.say('Saved the film. Your own files are not inside it, so keep those too.'); }
      const h=await place(fileName('.grains'),'Film','application/octet-stream','.grains'); if(h){ const w=await h.createWritable(); await blob.stream().pipeTo(w); } else await hand(fileName('.grains'),blob); UI.say(`Saved a copy of ${Cut.film.name}, ${mb(blob.size)}. Look in your downloads.`);
    }catch(e){ if(e.name!=='AbortError'&&e.code!=='declined') UI.say('The film could not be saved there'); }
  }

  async function start(){
    if(run||Cut.busy) return; const film=Cut.film, [a,b]=range(), [w,h]=size(), fps=film.fps, sb=60/film.bpm; if(b-a<.01) return UI.say('Put something on the timeline first');
    if(!window.VideoEncoder) return UI.say('This browser cannot write video. Chrome or Edge can.');
    let handle=null; try{ handle=await place(fileName('.mp4'),'Video','video/mp4','.mp4'); }catch(e){ if(e.name==='AbortError') return; }
    Cut.play(false); done=null; const me=run={stop:false,at:0,note:'Getting ready',t0:0}; Cut.busy=true; Desktop?.busy(true); $('dock').inert=true; UI.go('export');
    const eng=App.engine, cv=$('screen'), css=cv.getAttribute('style'); let out=null, lock=null, file=null, failed='';
    const breathe=()=>new Promise(r=>{ const c=new MessageChannel(); c.port1.onmessage=()=>r(); c.port2.postMessage(0); });
    const check=()=>{ if(me.stop) throw new Error('stopped'); if(eng.gl.isContextLost()) throw new Error('The graphics card stopped responding. Try a smaller size.'); };
    try{
      lock=await navigator.wakeLock?.request('screen').catch(()=>null); await lib(); const M=Mediabunny;
      while(!eng.all(Cut.keysOf())){ check(); await new Promise(r=>setTimeout(r,40)); }
      const br=rate(); let codec=null; for(const c of ['avc','hevc','vp9','av1']) if(await M.canEncodeVideo(c,{width:w,height:h,bitrate:br,frameRate:fps})){ codec=c; break; } if(!codec) throw new Error('A video that size cannot be made here. Try a smaller one.');
      const mix=await Sound.mix(film,a*sb,b*sb); let voice=null; if(mix) for(const [codec,bitrate] of [['aac',256000],['aac',192000],['opus',256000]]) if(await M.canEncodeAudio(codec,{numberOfChannels:2,sampleRate:48000,bitrate})){ voice={codec,bitrate}; break; }     // Chrome stops at 192; many editors will not take Opus
      if(mix&&!voice) throw new Error('Sound cannot be put into a video here');
      if(handle) file=await handle.createWritable();
      out=new M.Output({format:new M.Mp4OutputFormat(file?{fastStart:false}:{}),target:file?new M.StreamTarget(file,{chunked:true}):new M.BufferTarget()});
      const vid=new M.CanvasSource(cv,{codec,bitrate:br,keyFrameInterval:2,latencyMode:'quality'}), aud=mix?new M.AudioBufferSource(voice):null;
      out.addVideoTrack(vid,{frameRate:fps}); if(aud) out.addAudioTrack(aud); await out.start();
      eng.size(w,h); cv.width=w; cv.height=h; eng.forget();
      const first=Math.round(a*sb*fps), total=Math.max(1,Math.round((b-a)*sb*fps)), lead=a>0?Math.min(first,Math.round(fps*Math.max(1,Cut.echoing(a)))):0; let sent=0;
      for(let i=-lead;i<0;i++){ check(); const beat=Cut.beatOf(first+i); await Cut.exactMedia(beat); Cut.paint(beat); }   // so that echoes are already under way
      me.t0=performance.now(); me.note='';
      for(let i=0;i<total;i++){
        check(); const beat=Math.min(Cut.beatOf(first+i),b-1e-6); await Cut.exactMedia(beat); if(!Cut.paint(beat)) throw new Error('A picture was not ready. Try again.');
        await vid.add(i/fps,1/fps);          // takes the picture off the screen before anything else can draw
        if(aud) while(sent<mix.length&&sent/48000<(i+1)/fps+1){ const n=Math.min(48000,mix.length-sent), part=new AudioBuffer({length:n,numberOfChannels:2,sampleRate:48000}); for(let c=0;c<2;c++) part.copyToChannel(mix.getChannelData(Math.min(c,mix.numberOfChannels-1)).subarray(sent,sent+n),c); sent+=n; await aud.add(part); }
        me.at=(i+1)/total; if(performance.now()-(me.shown||0)>250){ me.shown=performance.now(); show(); } await breathe();
      }
      me.note='Finishing the file'; show(); await out.finalize();
      const took=(performance.now()-me.t0)/1000; done={handle,name:handle?.name||fileName('.mp4'),took};
      if(!handle){ done.blob=new Blob([out.target.buffer],{type:'video/mp4'}); done.size=done.blob.size; } else done.size=(await handle.getFile()).size;
    }catch(e){ failed=me.stop?'Export stopped':e.message||'The export did not work'; if(!me.stop) console.warn(e); await handle?.discard?.(); try{ await out?.cancel(); }catch{} try{ await file?.abort(); }catch{} }
    lock?.release?.().catch(()=>{}); if(css) cv.setAttribute('style',css); run=null; Desktop?.busy(false); $('dock').inert=false; Cut.resetSlots(); Cut.busy=false; UI.go('export'); UI.say(failed||'Your video is ready');
    if(done?.blob&&outside) hand(done.name,done.blob);
  }
  function show(){ const m=run, bar=$('x-bar'); if(!m||!bar) return; bar.style.transform=`scaleX(${m.at})`; const s=(performance.now()-m.t0)/1000; $('x-note').textContent=m.note||(m.at>0&&s>3?`${Math.floor(m.at*100)}%, about ${words(s/m.at*(1-m.at))} left`:`${Math.floor(m.at*100)}%`); }

  UI.views.export=()=>{
    const f=Cut.film, [a,b]=range(), secs=(b-a)*60/f.bpm, [w,h]=size(), hasPart=f.loop.b>f.loop.a, opt=(label,k,opts)=>el('div',{class:'pick'},el('span',{},label),chips(label,opts,pick[k],v=>{ pick[k]=v; UI.draw(); },'x-'+k));
    if(run){ queueMicrotask(show); return [el('h2',{},'Making your video'),el('p',{id:'x-note',role:'status'}),el('div',{class:'progress'},el('i',{id:'x-bar'})),el('p',{class:'hint'},'Every frame is drawn in full, so this can take longer than the film. '+(Desktop?'You can use other programs meanwhile.':'Keep this tab open.')),el('div',{class:'acts'},el('button',{class:'btn',id:'x-stop',onclick:()=>{ if(run) run.stop=true; }},'Stop'))]; }
    return [el('h2',{},'Export a video'),opt('Size','size',SIZES),opt('Quality','q',QUAL),hasPart?opt('How much','part',[[0,'Whole film'],[1,'Loop only']]):null,
      el('p',{class:'hint',style:'margin-top:12px'},b-a<.01?'There is nothing on the timeline yet.':`${w} by ${h}, ${f.fps} frames a second, ${Timeline.clock(b-a)} long, about ${mb(secs*(rate()+(Sound.heard(f)?192000:0))/8)}. An MP4 for YouTube, Instagram or any editor.`),
      el('div',{class:'acts'},el('button',{class:'btn main',id:'x-go',disabled:b-a<.01,onclick:start},'Export video')),
      done?el('div',{style:'margin-top:22px'},el('p',{},`${done.name}, ${mb(done.size)}`),el('p',{class:'hint'},`Finished in ${words(done.took)}.`),done.blob?el('button',{class:'btn',id:'x-save',onclick:()=>hand(done.name,done.blob).catch(e=>e.code==='declined'||UI.say('The video could not be saved here'))},outside?'Save it again':'Save the video'):done.handle?.token?el('button',{class:'btn',id:'x-show',onclick:()=>Desktop.reveal(done.handle)},'Show in folder'):null):null,
      el('p',{class:'hint',style:'margin-top:22px'},'The shape and frame rate are set under Film.')];
  };
  addEventListener('beforeunload',e=>{ if(run&&!Desktop) e.preventDefault(); });
  return {start,keep,pick,get running(){return !!run;},get done(){return done;}};
})();
