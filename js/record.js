// Recording: whatever you turn while the film plays, with the mouse or a MIDI device, is written into its automation.
// From the moment you touch a control it writes over what was there, until you stop or the loop comes round. One take is one step to undo.
const Rec = (() => {
  const eps=1e-6, REST=.12, frac=UI.kit.frac;
  let on=false, passes=[], drawnAt=0, moved=new Set(), rows=new Set();        // passes: controls being written now, {o, s, clip, from, at, last, was, pts}
  const sec=()=>Cut.film.bpm/60;            // beats in a second
  const local=(p,beat)=>p.clip?clamp(beat-p.clip.start+p.clip.lead,p.clip.lead,p.clip.lead+p.clip.len):beat;

  // ---- a control in your hand
  function hold(o,k,v,from){ let h=HELD.get(o); if(!h) HELD.set(o,h={}); if(h[k]) h[k].v=v; else h[k]={v,from}; }
  function letGo(o,k){ const h=HELD.get(o); if(!h) return; delete h[k]; if(!Object.keys(h).length) HELD.delete(o); }

  // Points a straight line would pass through anyway are left out, so a take stays easy to edit by hand.
  function thin(P,s){
    if(stepped(s)) return P.filter((p,i)=>i<2||p[1]!==P[i-1][1]); if(P.length<4) return P;
    const F=P.map(p=>frac(s,p[1])), keep=new Set([0,1,P.length-1]), todo=[[1,P.length-1]];
    while(todo.length){ const [a,b]=todo.pop(); let far=0, at=-1; for(let i=a+1;i<b;i++){ const d=Math.abs(F[a]+(F[b]-F[a])*(P[i][0]-P[a][0])/(P[b][0]-P[a][0]||1)-F[i]); if(d>far){ far=d; at=i; } } if(far>.008){ keep.add(at); todo.push([a,at],[at,b]); } }
    return P.filter((p,i)=>keep.has(i));
  }
  function lay(p,x){                         // the curve as it stands: what was there before, the take so far, and what was there after
    const {o,s}=p, W=p.was?.map(q=>[...q]); x=Math.max(x,p.at); if(W){ knot(W,p.from,s); knot(W,x,s); }
    (o.a??={})[s.k]=tidy([...(W||[]).filter(q=>q[0]<p.from-eps),...p.pts.map(q=>[...q]),...(x>p.at+eps?[[x,p.last]]:[]),...(W||[]).filter(q=>q[0]>x-eps)]);
    const h=HELD.get(o)?.[s.k]; if(h) h.from=x;
  }
  function finish(p,x){ p.pts=thin(p.pts,p.s); lay(p,x); letGo(p.o,p.s.k); passes.splice(passes.indexOf(p),1); }

  function write(o,s,v,x,clip,track){        // x: where the playhead is, in the beats of whatever the control belongs to
    let p=passes.find(p=>p.o===o&&p.s.k===s.k); if(p&&x<p.at-eps){ finish(p,p.at); p=null; }
    if(!p){ const had=o.a?.[s.k], v0=had?curve(had,x,s):s===SWITCH?+o.on:o.p[s.k]; p={o,s,clip,from:x,at:x,last:v,was:had?.map(q=>[...q]),pts:[[x,v0],[x,v]]}; passes.push(p); moved.add(s.label); rows.add(track||null); hold(o,s.k,v,x); lay(p,x); if(s===SWITCH) o.on=true; return; }
    if(v===p.last) return; const gap=(x-p.at)/sec();
    if(gap<.001) p.pts[p.pts.length-1][1]=v; else { if(!stepped(s)&&(gap>REST&&Math.abs(frac(s,v)-frac(s,p.last))>.02||gap>.8)) p.pts.push([x-.03*sec(),p.last]); p.pts.push([x,v]); }      // it rested here before it moved on
    p.at=x; p.last=v; hold(o,s.k,v,x); if(p.pts.length>600) p.pts=thin(p.pts,s);
  }

  // ---- coming and going
  const wrap=beat=>{ for(const p of [...passes]) finish(p,local(p,beat)); };        // the playhead is about to jump
  function tick(){                           // with every frame: end what has run out of clip, and now and then show the take on its lane
    if(!passes.length) return; const T=Cut.T; for(const p of [...passes]) if(p.clip&&T>=p.clip.start+p.clip.len) finish(p,p.clip.lead+p.clip.len);
    const now=performance.now(); if(now-drawnAt<160) return; drawnAt=now; passes.forEach(p=>lay(p,local(p,T))); Cut.stir();
  }
  function start(){
    if(on||Cut.busy) return; if(!filmEnd(Cut.film)) return UI.say('Put a clip or a song on the timeline first'); Cut.commit(); moved.clear(); rows.clear(); on=true; if(!Cut.playing) Cut.play(true); Timeline.state(); UI.top();
    UI.say(Midi.ready?'Recording. Turn anything, here or on your MIDI device.':'Recording. Turn any dial and it is written down.'); }
  function stop(){
    if(!on) return; wrap(Cut.now()); on=false; Timeline.state(); UI.top(); if(!moved.size) return UI.say('Nothing was turned, so nothing was recorded');
    rows.forEach(t=>Lanes.open.add(t?t.id:'film')); Cut.commit(); UI.draw(); const n=[...moved]; UI.say(`Recorded ${n.length>3?n.length+' controls':n.length>1?n.slice(0,-1).join(', ')+' and '+n.at(-1):n[0]}. Ctrl Z takes it back.`); }
  return {start,stop,toggle:()=>on?stop():start(),write,hold,wrap,tick,get on(){return on;}};
})();
