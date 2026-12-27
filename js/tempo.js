// Finds the tempo of a song and where its bars begin, so the timeline's grid can be laid on top of it.
//   Tempo.find(buf, bar) -> {bpm, first, sure}
//     bpm    beats a minute, steady through the whole song
//     first  seconds to the first beat of a bar
//     sure   0..1. Below Tempo.ENOUGH there is no beat worth following.
//     same   0..1. Below Tempo.STEADY the tempo moves about, as when people play without a click.
//     open   seconds to the first sound
// 1. How suddenly each moment gets louder, 200 times a second, across the whole range and in the bass alone.
// 2. Which spacing between beats explains those moments best, first roughly and then along the whole song.
// 3. Where in the beat, and on which beat of the bar, they fall.
const Tempo = (() => {
  const RATE=200, N=1024, BANDS=24, ENOUGH=.3, STEADY=.8, LOW=70, HIGH=185;
  const rest=()=>new Promise(r=>setTimeout(r));

  // ---- 1. sudden moments
  async function listen(chans,rate){
    const step=Math.max(1,Math.round(rate/24000)), sr=rate/step, len=Math.floor(chans[0].length/step), x=new Float32Array(len), hop=sr/RATE, n=Math.floor(len/hop);
    for(const c of chans) for(let i=0,j=0;i<len;i++){ let s=0; for(let k=0;k<step;k++) s+=c[j++]; x[i]+=s/step/chans.length; }
    const cos=new Float32Array(N/2), sin=new Float32Array(N/2), win=new Float32Array(N), rev=new Uint16Array(N), re=new Float32Array(N), im=new Float32Array(N), bits=Math.log2(N);
    for(let i=0;i<N/2;i++){ cos[i]=Math.cos(2*Math.PI*i/N); sin[i]=Math.sin(2*Math.PI*i/N); }
    for(let i=0;i<N;i++){ win[i]=.5-.5*Math.cos(2*Math.PI*i/N); let r=0; for(let b=0,q=i;b<bits;b++,q>>=1) r=r<<1|q&1; rev[i]=r; }
    const edge=[...Array(BANDS+1)].map((_,i)=>Math.max(1,Math.round(35*Math.pow(10500/35,i/BANDS)*N/sr))); for(let i=1;i<=BANDS;i++) edge[i]=Math.max(edge[i],edge[i-1]+1);
    const rows=new Float32Array(n*BANDS), all=new Float32Array(n), low=new Float32Array(n); let due=performance.now()+30;
    for(let f=0;f<n;f++){
      const at=Math.round(f*hop)-N/2; for(let i=0;i<N;i++){ re[rev[i]]=(x[at+i]||0)*win[i]; im[i]=0; }
      for(let s=2;s<=N;s*=2){ const h=s/2, k=N/s; for(let i=0;i<N;i+=s) for(let j=0;j<h;j++){ const c=cos[j*k],d=sin[j*k],a=i+j,b=a+h,u=re[b]*c+im[b]*d,v=im[b]*c-re[b]*d; re[b]=re[a]-u; im[b]=im[a]-v; re[a]+=u; im[a]+=v; } }
      for(let b=0;b<BANDS;b++){ let e=0; for(let i=edge[b];i<edge[b+1];i++) e+=re[i]*re[i]+im[i]*im[i]; const v=rows[f*BANDS+b]=Math.log1p(40*Math.sqrt(e)/N*8); if(f>3){ const d=v-rows[(f-4)*BANDS+b]; if(d>0){ all[f]+=d; if(b<7) low[f]+=d; } } }
      if(performance.now()>due){ await rest(); due=performance.now()+30; }
    }
    for(const e of [all,low]){                // only what stands out from the second around it
      const sum=new Float64Array(n+1); for(let i=0;i<n;i++) sum[i+1]=sum[i]+e[i]; const w=RATE>>1, q=e.slice();
      for(let i=0;i<n;i++){ const a=Math.max(0,i-w), b=Math.min(n,i+w); e[i]=Math.max(0,q[i]-(sum[b]-sum[a])/(b-a)*1.1); }
    }
    return {x,sr,n,rows,all,low};
  }

  // ---- 2. the spacing
  function rough(e,n){                       // how well the song matches itself, moved along by one to four beats
    const max=Math.ceil(RATE*60/LOW*4)+4, ac=new Float32Array(max); for(let l=20;l<max;l++){ let s=0; for(let i=0,m=n-l;i<m;i+=2) s+=e[i]*e[i+l]; ac[l]=s/(n-l); }
    const top=(l,w)=>{ let v=0; for(let i=Math.max(20,Math.floor(l-w));i<=Math.min(max-1,Math.ceil(l+w));i++) v=Math.max(v,ac[i]); return v; };
    const out=[]; for(let b=LOW;b<=HIGH;b+=.5){ const l=RATE*60/b; let s=0; for(const [k,g] of [[1,1],[2,1],[3,.6],[4,1]]) s+=g*top(l*k,1+k*.4); s-=.5*(top(l*1.5,1.5)+top(l*2.5,1.5))*.6; out.push([b,s*Math.exp(-.5*Math.pow(Math.log2(b/118)/.75,2))]); }
    out.sort((a,b)=>b[1]-a[1]); const got=[]; for(const q of out) if(got.length<4&&!got.some(g=>Math.abs(g[0]/q[0]-1)<.05)) got.push(q); return got;
  }
  const pull=(e,n,f)=>{                      // how strongly e repeats f times a second, and where in the cycle
    const c=Math.cos(2*Math.PI*f/RATE), s=Math.sin(2*Math.PI*f/RATE); let a=1,b=0,x=0,y=0; for(let i=0;i<n;i++){ x+=e[i]*a; y+=e[i]*b; const t=a*c-b*s; b=a*s+b*c; a=t; } return [Math.hypot(x,y),Math.atan2(y,x)]; };
  const comb=(e,n,bpm)=>pull(e,n,bpm/60)[0]+pull(e,n,bpm/30)[0]+.6*pull(e,n,bpm/15)[0];
  async function exact(e,n,bpm){             // over a whole song a hundredth of a beat a minute can be told apart
    const secs=n/RATE; let best=bpm, top=comb(e,n,bpm), wide=bpm*.02; const least=60/secs*.004;
    for(let step=60/secs/8;step>least;step/=4){ const mid=best; for(let b=mid-wide;b<=mid+wide;b+=step){ const v=comb(e,n,b); if(v>top){ top=v; best=b; } } wide=step*1.5; await rest(); }
    // Music made on a computer nearly always has a round tempo. Take it if it fits as well.
    for(const r of [1,2,10]){ const q=Math.round(best*r)/r, drift=Math.abs(q-best)/best*secs; if(drift<.06&&comb(e,n,q)>top*.985) return q; } return best;
  }

  // ---- 3. where the bars begin
  function place(z,bpm,bar){
    const {x,sr,n,rows,all,low}=z, per=RATE*60/bpm, secs=60/bpm, beats=Math.floor(n/per), M=48, fold=new Float32Array(M);
    for(let i=0;i<n;i++) fold[Math.floor((i/per%1)*M)%M]+=all[i]+1.5*low[i];
    let ph=0, top=-1; for(let i=0;i<M;i++){ const v=fold[i]+.6*(fold[(i+1)%M]+fold[(i+M-1)%M]); if(v>top){ top=v; ph=i; } } let at=(ph+.5)/M*secs;       // to about a fiftieth of a beat
    // The very start of the sound, to a few thousandths of a second: where loudness climbs fastest, averaged over every beat
    const w=.045, k=Math.round(w*1000), sum=new Float32Array(2*k+1), q=sr/1000; for(let b=0;b<beats;b++){ const c=(at+b*secs)*1000; let was=0; for(let i=-k-4;i<=k;i++){ let v=0; for(let j=Math.floor((c+i)*q),e=Math.floor((c+i+1)*q);j<e;j++) v+=Math.abs(x[j]||0); v=v/q; if(i>=-k) sum[i+k]+=v; } }
    let rise=-1, lead=0; for(let i=4;i<=2*k;i++){ const d=(sum[i]+sum[Math.min(2*k,i+1)]-sum[i-3]-sum[i-4])/(sum[i-3]+sum[i-4]+.15*(sum[0]+sum[2*k])+1e-9); if(d>rise){ rise=d; lead=i-2-k; } } at+=lead/1000; at=(at%secs+secs)%secs; if(at>secs-.02) at-=secs;
    // Which beat of the bar: bass lands there, and the sound changes there, most of all where a new part begins
    let peak=0; for(const v of x) if(Math.abs(v)>peak) peak=Math.abs(v); let from=0; while(from<x.length&&Math.abs(x[from])<peak*.03) from++; const open=from/sr;
    const near=(e,t)=>{ let v=0; const c=Math.round(t*RATE); for(let i=Math.max(0,c-6);i<=Math.min(n-1,c+8);i++) v=Math.max(v,e[i]); return v; };
    const mean=new Float32Array((beats+1)*BANDS); for(let b=0;b<beats;b++){ const a=Math.max(0,Math.round((at+b*secs)*RATE)), z_=Math.min(n,Math.round((at+(b+1)*secs)*RATE)); for(let f=a;f<z_;f++) for(let i=0;i<BANDS;i++) mean[b*BANDS+i]+=rows[f*BANDS+i]/(z_-a); }
    const change=(b,m)=>{ if(b<m||b+m>beats||at+(b-m)*secs<open-.03) return 0; let d=0; for(let i=0;i<BANDS;i++){ let u=0,v=0; for(let j=0;j<m;j++){ u+=mean[(b-1-j)*BANDS+i]; v+=mean[(b+j)*BANDS+i]; } d+=Math.abs(v-u)/m; } return d; };
    const score=[...Array(bar)].map(()=>[0,0,0]), num=new Float32Array(bar); for(let b=0;b<beats;b++){ const s=score[b%bar]; s[0]+=near(low,at+b*secs); s[1]+=change(b,1); s[2]+=change(b,bar); num[b%bar]++; }
    for(let k=0;k<3;k++){ let t=0; for(let i=0;i<bar;i++){ score[i][k]/=num[i]||1; t+=score[i][k]/bar; } for(let i=0;i<bar;i++) score[i][k]=t?score[i][k]/t-1:0; }
    // A song usually starts on the first beat of a bar. If it does not start with the file, its first sound has to be as heavy as the other beats, or it is a pickup.
    const usual=[...Array(beats).keys()].reduce((v,b)=>v+near(low,at+b*secs),0)/Math.max(1,beats), trust=open<.06||near(low,open)>usual*.6?.3:0;
    let one=0, best=-9; for(let i=0;i<bar;i++){ const gap=Math.abs(((at+i*secs-open)/secs%bar+bar*1.5)%bar-bar/2), v=score[i][0]*.8+score[i][1]*.8+score[i][2]*.8+(gap<.12?trust:0); if(v>best){ best=v; one=i; } }
    return {first:at+one*secs,open};
  }
  function steady(z,bpm){                    // do the beats stay where the grid says, all the way through?
    const {n,all,low}=z, e=all.map((v,i)=>v+low[i]), seg=Math.round(RATE*Math.max(6,16*60/bpm)); let x=0,y=0,t=0,sum=0; for(const v of e) sum+=v; if(!sum) return 0;
    for(let a=0;a+seg<=n||a===0;a+=seg){ const part=e.subarray(a,Math.min(n,a+seg)); let s=0; for(const v of part) s+=v; if(!s) continue; let u=0,w=0; for(const [h,g] of [[1,1],[2,1]]){ const [m,ph]=pull(part,part.length,bpm*h/60); const p0=2*Math.PI*bpm*h/60*(a/RATE); if(h===1){ x+=m*Math.cos(ph+p0); y+=m*Math.sin(ph+p0); t+=m; } u+=m*g; w+=s*g; } }
    return t?Math.hypot(x,y)/t:0;
  }

  function uneven(z,bpm,at){                 // counted twice too fast, every other beat is a weak one. 1: all alike
    const per=60/bpm, sum=[0,0,0,0], num=[0,0]; for(let k=0;(at+k*per)*RATE<z.n-10;k++){ const c=Math.round((at+k*per)*RATE); let u=0, v=0; for(let i=Math.max(0,c-6);i<=c+8;i++){ u=Math.max(u,z.all[i]); v=Math.max(v,z.low[i]); } sum[k%2]+=u; sum[2+k%2]+=v; num[k%2]++; }
    const r=i=>{ const a=sum[i]/num[0], b=sum[i+1]/num[1]; return Math.max(a,b)?Math.min(a,b)/Math.max(a,b):1; }; return (r(0)+r(2))/2; }

  async function find(buf,bar=4){
    const z=await listen([...Array(buf.numberOfChannels)].map((_,i)=>buf.getChannelData(i)),buf.sampleRate); if(z.n<RATE*3) return {bpm:0,first:0,sure:0};
    const e=z.all.map((v,i)=>v+1.5*z.low[i]), got=rough(e,z.n); await rest(); let best=null;
    for(const [b,s] of got){ const q=await exact(e,z.n,b), v=comb(e,z.n,q)*(.5+.5*s/got[0][1]); if(!best||v>best.v) best={v,bpm:q}; }
    let sum=0; for(const v of e) sum+=v; let bpm=best.bpm, p=place(z,bpm,bar); const same=steady(z,bpm), clear=sum?comb(e,z.n,bpm)/sum/2.6:0;
    if(bpm>=130&&uneven(z,bpm,p.first)<(bpm>150?.72:.5)) p=place(z,bpm/=2,bar);
    return {bpm,first:p.first,open:p.open,sure:sum?Math.min(1,clear*2.2)*Math.max(0,same*1.25-.25):0,same,clear};
  }
  return {find,ENOUGH,STEADY};
})();
