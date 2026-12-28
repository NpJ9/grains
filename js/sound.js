// Sound on the timeline: opens sound files, measures them from start to finish, plays them in
// step with the picture, and mixes them down for an export. Measuring ahead of time means a
// moment always looks the same, whether you play it, jump to it or export it.
const Sound = (() => {
  const RATE=48, N=2048, KEYS=['level','bass','mids','highs','hit'], W=Ear.W;
  const shelf=new Map();                    // file id -> {buf, n, raw, hits, rows, v, smooth}
  let ctx=null, nodes=[], t0=0, from=0, going=false;

  // ---- measuring
  const cosT=new Float32Array(N/2), sinT=new Float32Array(N/2), win=new Float32Array(N), rev=new Uint16Array(N);
  for(let i=0;i<N/2;i++){ cosT[i]=Math.cos(2*Math.PI*i/N); sinT[i]=Math.sin(2*Math.PI*i/N); }
  for(let i=0;i<N;i++){ win[i]=.42-.5*Math.cos(2*Math.PI*i/N)+.08*Math.cos(4*Math.PI*i/N); let r=0; for(let b=0,x=i;b<11;b++,x>>=1) r=r<<1|x&1; rev[i]=r; }
  const re=new Float32Array(N), im=new Float32Array(N);
  function spectrum(wave,bins){              // decibels, matching what the browser gives for live sound
    for(let i=0;i<N;i++){ re[rev[i]]=wave[i]*win[i]; im[i]=0; }
    for(let s=2;s<=N;s*=2){ const h=s/2, k=N/s;
      for(let i=0;i<N;i+=s) for(let j=0;j<h;j++){ const c=cosT[j*k],d=sinT[j*k],a=i+j,b=a+h,x=re[b]*c+im[b]*d,y=im[b]*c-re[b]*d; re[b]=re[a]-x; im[b]=im[a]-y; re[a]+=x; im[a]+=y; } }
    for(let i=0;i<N/2;i++) bins[i]=20*Math.log10(Math.hypot(re[i],im[i])/N+1e-12);
  }
  async function measure(buf,tell){
    const n=Math.max(1,Math.ceil(buf.duration*RATE)), an={buf,n,raw:new Float32Array(n*4),hits:new Uint8Array(n),rows:new Uint8Array(n*W*2),on:{kick:[],snare:[],hit:[]}};     // on: when each drum is struck, in seconds
    const chans=[...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i)), wave=new Float32Array(N), bins=new Float32Array(N/2), read=Ear.meter();
    let due=performance.now()+30;
    for(let f=0;f<n;f++){
      const at=Math.round(f/RATE*buf.sampleRate)-N/2;
      for(let i=0;i<N;i++){ let s=0; for(const c of chans) s+=c[at+i]||0; wave[i]=s/chans.length; }
      spectrum(wave,bins);
      const m=read(bins,wave,buf.sampleRate,1/RATE,1,an.rows.subarray(f*W*2,(f+1)*W*2));
      for(let k=0;k<4;k++) an.raw[f*4+k]=m[KEYS[k]]; an.hits[f]=m.hit?1:0; for(const k in an.on) if(m[k]) an.on[k].push(f/RATE);
      if(performance.now()>due){ tell?.(f/n); await new Promise(r=>setTimeout(r)); due=performance.now()+30; }
    }
    return an;
  }
  function smoothed(an,smooth){              // the same easing as live, laid down once
    if(an.smooth===smooth) return an.v; an.smooth=smooth;
    const v={level:0,bass:0,mids:0,highs:0,hit:0}, out=an.v=new Float32Array(an.n*5), now={};
    for(let f=0;f<an.n;f++){ for(let k=0;k<4;k++) now[KEYS[k]]=an.raw[f*4+k]; now.hit=an.hits[f]; Ear.settle(v,now,1/RATE,smooth); for(let k=0;k<5;k++) out[f*5+k]=v[KEYS[k]]; }
    return out;
  }
  const decode=async blob=>new OfflineAudioContext(2,1,48000).decodeAudioData(await blob.arrayBuffer());
  async function load(id,blob,tell){ if(!shelf.has(id)) shelf.set(id,await measure(await decode(blob),tell)); return shelf.get(id); }

  // ---- what is sounding at a moment
  const clips=film=>film.sound.on?film.sound.clips.filter(c=>!c.off&&shelf.has(c.file)):[];
  const spb=film=>60/film.bpm;
  const reach=(c,film)=>{ const a=c.start*spb(film); return [a,a+c.len*spb(film)]; };
  function at(film,sec,out){
    for(const k of KEYS) out[k]=0;
    for(const c of clips(film)){ const [a,b]=reach(c,film); if(sec<a||sec>=b) continue;
      const an=shelf.get(c.file), f=Math.floor((c.lead+sec-a)*RATE); if(f<0||f>=an.n) continue;
      const v=smoothed(an,film.smooth), g=fadeAt(c,sec/spb(film))*Math.min(1,c.gain);
      for(let k=0;k<5;k++) out[KEYS[k]]=Math.max(out[KEYS[k]],v[f*5+k]*g); }
    return out;
  }
  // The last kick, snare or hit before a moment and the next one after it, in seconds. Without drums the grid stands in.
  function trig(film,sec,kind){
    let last=-1e9, next=1e9, any=false;
    for(const c of clips(film)){ const T=shelf.get(c.file).on[kind]; if(T.length<4) continue; any=true; const [a,b]=reach(c,film), off=a-c.lead, t=sec-off+1e-6; let lo=0, hi=T.length; while(lo<hi){ const m=lo+hi>>1; T[m]<=t?lo=m+1:hi=m; }
      let i=lo-1; while(i>=0&&T[i]+off>=b) i--; if(i>=0&&T[i]>=c.lead-1e-6) last=Math.max(last,T[i]+off); let j=lo; while(j<T.length&&T[j]<c.lead) j++; if(j<T.length&&T[j]+off<b) next=Math.min(next,T[j]+off); }
    return any?{since:sec-last,next:next-sec}:gridTrig(kind,sec/spb(film),spb(film));
  }
  function picture(film,sec,data){           // fills the texture the pictures draw sound from
    const list=clips(film), H=Ear.H;
    if(!list.length){ for(let r=0;r<H;r++) for(let i=0;i<W;i++) data[r*W+i]=r?Ear.humSpec(i/(W-1),sec-(r-1)/24):Ear.humWave(i/(W-1),sec); return; }
    for(let r=0;r<H;r++){ const t=r?sec-(r-1)/24:sec, o=r*W; let hit=null;
      for(const c of list){ const [a,b]=reach(c,film); if(t>=a&&t<b){ const f=Math.floor((c.lead+t-a)*RATE), an=shelf.get(c.file); if(f>=0&&f<an.n) hit=an.rows.subarray((f*2+(r?1:0))*W,(f*2+(r?1:0)+1)*W); } }
      if(hit) data.set(hit,o); else data.fill(r?0:127,o,o+W); }
  }

  // ---- playing and mixing
  function schedule(c,film,sec,ac,when){     // one clip into an audio context, from film second sec, heard at context time when
    const [a,b]=reach(c,film), an=shelf.get(c.file), s=Math.max(a,sec), into=c.lead+s-a, len=Math.min(b-s,an.buf.duration-into); if(len<=.005) return null;
    const src=ac.createBufferSource(), g=ac.createGain(), at0=when+s-sec, bs=spb(film), n=Math.max(2,Math.min(4000,Math.ceil(len*50)));
    src.buffer=an.buf; const env=new Float32Array(n); for(let i=0;i<n;i++) env[i]=c.gain*fadeAt(c,(s+len*i/(n-1))/bs);
    if(c.in||c.out) g.gain.setValueCurveAtTime(env,at0,len); else g.gain.value=c.gain;
    src.connect(g).connect(ac.destination); src.start(at0,into,len); return src;
  }
  function hush(){ nodes.forEach(n=>{ try{ n.stop(); }catch{} n.disconnect(); }); nodes=[]; }
  async function play(film,sec){
    hush(); ctx??=new AudioContext({latencyHint:'playback'}); going=true; from=sec; t0=1e12;                // holds still until the sound has really started
    if(ctx.state!=='running') await ctx.resume(); if(!going) return;
    t0=ctx.currentTime+.06; nodes=clips(film).map(c=>schedule(c,film,sec,ctx,t0)).filter(Boolean);
  }
  function stop(){ going=false; hush(); }
  const now=()=>!ctx||!going?from:Math.max(from,from+ctx.currentTime-t0-(ctx.outputLatency||0));
  async function mix(film,a,b){              // film seconds a..b as one stereo recording, or null when silent
    const list=clips(film).filter(c=>{ const [x,y]=reach(c,film); return y>a&&x<b; }); if(!list.length) return null;
    const ac=new OfflineAudioContext(2,Math.max(1,Math.round((b-a)*48000)),48000); list.forEach(c=>schedule(c,film,a,ac,0)); return ac.startRendering();
  }
  return {load,has:id=>shelf.has(id),get:id=>shelf.get(id),only:ids=>{ for(const id of shelf.keys()) if(!ids.has(id)) shelf.delete(id); },heard:film=>clips(film).length>0,at,trig,picture,play,stop,now,mix};
})();
