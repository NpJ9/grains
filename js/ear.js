// Live listening. Nothing is recorded, kept or sent: each moment is measured and dropped.
// Ear.v holds level, bass, mids, highs and hit, each 0..1. Ear.data is a 256x64 picture for the
// shaders: row 0 is the waveform, rows 1..63 the spectrum now and over the last couple of seconds.
const Ear = (() => {
  const W=256, H=64, data=new Uint8Array(W*H), v={level:0,bass:0,mids:0,highs:0,hit:0};
  const names={level:'Loudness',bass:'Bass',mids:'Mids',highs:'Highs',hit:'Hits'};
  const FLOOR={level:.012,bass:.004,mids:.0016,highs:.0005,wave:.03};
  let ctx=null, stream=null, an=null, bins=null, wave=null, rate=48000, kind='', label='', device='', turn=0;
  let read=null, clock=0; const beats_={kick:[],snare:[],hit:[]};     // when each was last heard, for movers that wait for them
  for(const k in names) SOURCES[k]={name:()=>names[k],get:()=>v[k]};

  const can={
    input:()=>!!navigator.mediaDevices?.getUserMedia,
    system:()=>!!navigator.mediaDevices?.getDisplayMedia&&window.self===window.top,
  };
  const raw={echoCancellation:false,noiseSuppression:false,autoGainControl:false};

  function stop(){ turn++; stream?.getTracks().forEach(t=>{ t.onended=null; t.stop(); }); ctx?.close().catch(()=>{}); ctx=stream=an=read=null; kind=label=''; for(const k in v) v[k]=0; for(const k in beats_) beats_[k].length=0; }
  // Start from a click. Resolves to '' when listening, or to a sentence saying why not.
  async function start(want,id){
    stop(); const me=turn;
    const AC=window.AudioContext||window.webkitAudioContext, c=new AC({latencyHint:'interactive'}); let s=null;
    const fail=m=>{ s?.getTracks().forEach(t=>t.stop()); c.close().catch(()=>{}); return m; };
    try{
      if(want==='system'){
        s=await navigator.mediaDevices.getDisplayMedia({video:{width:{max:320},frameRate:{max:1}},audio:{...raw,suppressLocalAudioPlayback:false},systemAudio:'include'});
        if(!s.getAudioTracks().length) return fail(Desktop?'Windows did not pass on any sound. Check that a sound output is connected.':'No sound was shared. Choose Entire screen and switch on "Also share system audio".');
      } else s=await navigator.mediaDevices.getUserMedia({audio:{...raw,...(id?{deviceId:{exact:id}}:{})}});
    }catch(e){
      return fail(e.name==='NotAllowedError'?(want==='system'?(Desktop?'The sound of this computer could not be opened':'Sharing was cancelled'):Desktop?'Windows is keeping this app from listening. In Settings, under Privacy, Microphone, let desktop apps use it.':window.self!==window.top?'Not allowed yet. If you just said yes, press it once more.':'The browser was told not to listen. Allow the microphone for this page, then try again.')
        :e.name==='NotFoundError'||e.name==='OverconstrainedError'?'That input was not found'
        :e.name==='NotReadableError'?'Another program has that input to itself. Close it there, or listen to the computer instead.':'That sound could not be opened');
    }
    if(me!==turn) return fail('');
    const track=s.getAudioTracks()[0]; if(Desktop) s.getVideoTracks().forEach(t=>t.stop());      // only the sound is wanted; browsers need the picture kept
    await c.resume().catch(()=>{});
    if(me!==turn) return fail('');
    ctx=c; stream=s; rate=c.sampleRate; an=c.createAnalyser(); an.fftSize=2048; an.smoothingTimeConstant=0; an.minDecibels=-110;
    c.createMediaStreamSource(new MediaStream([track])).connect(an);   // never connected to the speakers
    bins=new Float32Array(an.frequencyBinCount); wave=new Float32Array(an.fftSize);
    kind=want; label=want==='system'?'This computer':track.label||'Microphone'; device=track.getSettings?.().deviceId||'';
    read=meter();
    track.onended=()=>{ stop(); App.heard('The sound input was disconnected'); };
    return '';
  }
  async function inputs(){ try{ return (await navigator.mediaDevices.enumerateDevices()).filter(d=>d.kind==='audioinput'&&d.label&&d.deviceId!=='communications').map(d=>[d.deviceId,d.label]); }catch{ return []; } }

  const glide=(v,k,x,dt,smooth)=>{ const t=x>v[k]?.012+smooth*smooth*.45:.07+smooth*smooth*2.4; v[k]+=(x-v[k])*(1-Math.exp(-dt/t)); };
  const settle=(v,now,dt,smooth)=>{ for(const k of ['level','bass','mids','highs']) glide(v,k,now[k],dt,smooth); if(now.hit) v.hit=1; else v.hit*=Math.exp(-dt/(.10+smooth*.55)); };

  // Measures one moment of sound. Used live, and by sound.js to go through a whole song.
  //   bins: decibels per frequency, wave: samples, row: 512 bytes to fill, waveform then spectrum
  function meter(){
    const peak={}, lately=[], gap={kick:9,snare:9}, tops={low:-90,snap:-90,kick:-90,snare:-90}; let last=null, fluxMean=0, sinceHit=9, T=0;
    // Loudest recent moment counts as full scale, so quiet and loud playing both use the whole range.
    const fit=(k,x,dt,gain)=>{ const f=FLOOR[k]/gain; peak[k]=Math.max(x,(peak[k]||f)*Math.exp(-dt/14),f); return Math.pow(Math.min(1,x/peak[k]),.85); };
    return (bins,wave,rate,dt,gain,row)=>{
      const hz=rate/wave.length, amp=i=>{ const d=bins[i]; return d>-200?Math.pow(10,d/20):0; }, out={};
      const band=(a,b)=>{ let s=0,n=0; for(let i=Math.max(1,Math.round(a/hz));i<=Math.min(bins.length-1,Math.round(b/hz));i++){ const x=amp(i); s+=x*x; n++; } return Math.sqrt(s/Math.max(1,n)); };
      let e=0, top=0; for(const x of wave){ e+=x*x; if(Math.abs(x)>top) top=Math.abs(x); }
      out.level=fit('level',Math.sqrt(e/wave.length),dt,gain);
      out.bass=fit('bass',band(30,150),dt,gain); out.mids=fit('mids',band(250,2200),dt,gain); out.highs=fit('highs',band(4000,13000),dt,gain);
      // hits: sudden rises across the whole spectrum
      const now=[]; for(let i=0;i<32;i++){ const f=45*Math.pow(260,i/32); now.push(Math.max(-75,20*Math.log10(band(f,f*1.19)*gain+1e-7))); }
      let flux=0; if(last) now.forEach((x,i)=>flux+=Math.max(0,x-last[i]-1.5)); flux/=32; last=now; sinceHit+=dt;
      out.hit=flux>2.2&&flux>fluxMean*1.7&&sinceHit>.13&&top*gain>.01; if(out.hit) sinceHit=0;
      fluxMean+=(flux-fluxMean)*Math.min(1,dt*1.5);
      // drums: a kick is a sudden rise at the very bottom, a snare one in its body and its rattle together
      const db=(a,b)=>20*Math.log10(band(a,b)*gain+1e-6), z_={t:T+=dt,low:db(38,110),body:db(170,420),mid:db(700,1500),snap:db(1700,7500)}, up=k=>z_[k]-Math.min(...lately.map(q=>q[k]),z_[k]); gap.kick+=dt; gap.snare+=dt;
      for(const k of ['low','snap']) tops[k]=Math.max(z_[k],tops[k]-dt*1.6,-78);
      const loud=top*gain>.01; out.kick=loud&&gap.kick>.17&&up('low')>5&&z_.low>tops.low-10; out.snare=loud&&gap.snare>.17&&up('snap')>7&&up('body')>4&&z_.snap>tops.snap-9;
      for(const [k,x,least] of [['kick',z_.low,6],['snare',(z_.body+z_.mid)/2,6]]){ tops[k]-=dt*.3; if(!out[k]) continue; if(x>tops[k]) tops[k]=x; else if(x<tops[k]-least) out[k]=false; if(out[k]) gap[k]=0; }      // as strong as the others lately, or it is a hat or a bass note
      lately.push(z_); while(lately.length>1&&lately[0].t<T-.075) lately.shift();
      // pictures of the sound
      const pk=peak.wave=Math.max(top,(peak.wave||0)*Math.exp(-dt/6),FLOOR.wave/gain);
      let z=0; for(let i=1;i<900;i++) if(wave[i-1]<0&&wave[i]>=0){ z=i; break; }
      let mx=-200; for(const d of bins) if(d>mx) mx=d; peak.db=Math.max(mx,(peak.db??-60)-dt*2.5,-72-20*Math.log10(gain));
      for(let n=0;n<W;n++){ const x=n/(W-1), f=38*Math.pow(330,x)/hz, i=Math.floor(f), a=bins[i], b=bins[Math.min(i+1,bins.length-1)], d=a+(b-a)*(f-i);
        row[n]=127.5+clamp(wave[Math.min(wave.length-1,z+Math.floor(x*1100))]/pk,-1,1)*127.5;
        row[W+n]=isFinite(d)?clamp((d-peak.db+46+x*22)/50,0,1)*255:0; }
      return out;
    };
  }
  // A slow made-up signal for the pictures when nothing is playing, at any moment.
  const humSpec=(x,clock)=>{ const n=(x,s)=>wave1(x,s)*.5+.5; return clamp(Math.pow(n(x*2.6+clock*.05,3)*.6+n(x*7-clock*.09,9)*.4,2.2)*.95*(1-.3*x),0,1)*255; };
  const humWave=(x,clock)=>127.5+127.5*clamp(.5*Math.sin(x*12.5+clock*.9)*Math.sin(clock*.23+x*3)+.28*Math.sin(x*31-clock*1.3)*Math.sin(clock*.17+1),-1,1);
  const hum=(data,sec)=>{ for(let r=0;r<H;r++) for(let i=0;i<W;i++) data[r*W+i]=r?humSpec(i/(W-1),sec-(r-1)/24):humWave(i/(W-1),sec); };
  const row=new Uint8Array(W*2);
  function tick(dt,smooth,gain){
    clock+=dt;
    if(!an) for(let i=0;i<W;i++){ row[i]=humWave(i/(W-1),clock); row[W+i]=humSpec(i/(W-1),clock); }
    else { an.getFloatFrequencyData(bins); an.getFloatTimeDomainData(wave); const m=read(bins,wave,rate,dt,gain,row); settle(v,m,dt,smooth); for(const k in beats_) if(m[k]){ beats_[k].push(clock); if(beats_[k].length>6) beats_[k].shift(); } }
    data.copyWithin(W*2,W,W*(H-1)); data.set(row.subarray(W),W); data.set(row.subarray(0,W),0);
  }
  // How long ago the last kick, snare or hit was, and how long until the next one should come if they go on as they have.
  function trig(kind){ const l=beats_[kind], n=l.length, last=n?l[n-1]:-1e9, gaps=l.slice(1).map((t,i)=>t-l[i]).sort((a,b)=>a-b), next=n>2?last+gaps[gaps.length>>1]-clock:1e9; return {since:clock-last,next:next<0?1e9:next}; }
  const wave1=(x,s)=>window.waveShape(1,x,s);
  return {W,H,data,v,can,meter,settle,hum,start,stop,inputs,tick,trig,names,get on(){return !!an;},get kind(){return kind;},get label(){return label;},get device(){return device;}};
})();
