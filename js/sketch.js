// Drawing a mover's shape: press to add a point, drag it, drag the small ring between two points to bend the line,
// double-click a point to take it away. Points snap to the grid; Alt lets go of it.
const Sketch=(()=>{
  const NS='http://www.w3.org/2000/svg', W=300, H=108, P=8, node=(t,a)=>{ const e=document.createElementNS(NS,t); for(const k in a) e.setAttribute(k,a[k]); return e; };
  const X=x=>P+x*(W-2*P), Y=y=>H-P-y*(H-2*P), picked=new WeakMap(), {el}=UI.kit;
  // m: the mover. at(): where it is now, 0..1. moved(done): called while drawing, and once at the end. words(x): a place as time.
  function make(m,id,{at,changed,words,length}){
    const svg=node('svg',{viewBox:`0 0 ${W} ${H}`,id,class:'sketch',tabindex:0,role:'application'}), line=node('path',{class:'ln'}), fill=node('path',{class:'fl'}), dots=node('g',{}), now=node('circle',{r:4,class:'now'}), stem=node('path',{class:'stem'}), grid=node('path',{class:'gr'}), strong=node('path',{class:'gr hi'});
    svg.append(grid,strong,fill,line,stem,dots,now); let fresh=0, over=null;
    const pts=()=>m.pts, sel=()=>clamp(picked.get(m)??pts().length-1,0,pts().length-1), pick=i=>picked.set(m,i), end=()=>pts().length-1;
    const read=el('span',{class:'at'}), time=field('Time',v=>{ const i=sel(); if(i>0&&i<end()){ pts()[i][0]=clamp(v/length(),pts()[i-1][0],pts()[i+1][0]); changed(true); } }), high=field('Height',v=>{ pts()[sel()][1]=clamp(v/100,0,1); changed(true); });
    function field(label,go){ const inp=el('input',{type:'text',class:'field',id:id+'-'+label.toLowerCase(),inputmode:'decimal','data-i':'mover.point','aria-label':`${label} of this point`,onchange:e=>{ const v=parseFloat(e.target.value.replace(',','.')); if(isFinite(v)) go(v); paint(); },onkeydown:e=>{ e.stopPropagation(); if(e.key==='Enter') e.target.blur(); }}); return inp; }
    function paint(){
      const p=pts(), n=m.grid||0, s=sel(); let g='', h=''; for(let i=0;n&&i<=n;i++){ const x=X(i/n).toFixed(1); (i%(n%3?4:3)===0?h+=`M${x} ${P}V${H-P}`:g+=`M${x} ${P}V${H-P}`); } for(const y of [0,.25,.5,.75,1]) (y===.5?h+=`M${P} ${Y(y)}H${W-P}`:g+=`M${P} ${Y(y)}H${W-P}`); grid.setAttribute('d',g); strong.setAttribute('d',h);
      let d=`M${X(0)} ${Y(p[0][1]).toFixed(1)}`; for(let i=1;i<p.length;i++){ const [a,u,c]=p[i-1],[b,v]=p[i], k=c&&b>a?16:1; for(let j=1;j<=k;j++) d+=`L${X(a+(b-a)*j/k).toFixed(1)} ${Y(u+bend(j/k,c)*(v-u)).toFixed(1)}`; } line.setAttribute('d',d); fill.setAttribute('d',d+`V${H-P}H${X(0)}Z`);
      dots.replaceChildren(...p.flatMap((q,i)=>{ const o=[]; if(i<end()){ const z=p[i+1]; if(z[0]-q[0]>.03&&Math.abs(z[1]-q[1])>.04) o.push(node('circle',{class:'mid',r:3.2,cx:X((q[0]+z[0])/2),cy:Y(q[1]+bend(.5,q[2])*(z[1]-q[1]))})); } return o; }),...p.map((q,i)=>node('circle',{class:'pt'+(i===s?' on':''),r:i===s?5.5:4.2,cx:X(q[0]),cy:Y(q[1])})));
      if(document.activeElement!==time) time.value=words(p[s][0]); if(document.activeElement!==high) high.value=Math.round(p[s][1]*100)+'%'; time.disabled=s===0||s===end(); svg.setAttribute('aria-label',`Shape of the mover, ${p.length} points. Point ${s+1} is at ${words(p[s][0])}, height ${Math.round(p[s][1]*100)}%. Arrows move it, comma and full stop choose another, Enter adds one, Delete takes it away.`); tick(true);
    }
    let was=-1; function tick(f){ const x=at(); if(!f&&Math.abs(x-was)<.001) return; was=x; now.setAttribute('cx',X(x)); now.setAttribute('cy',Y(curve(pts(),x,0))); stem.setAttribute('d',`M${X(x)} ${P}V${H-P}`); }
    const place=e=>{ const r=svg.getBoundingClientRect(); return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]; }, unX=x=>clamp((x-P)/(W-2*P),0,1), unY=y=>{ const v=clamp((H-P-y)/(H-2*P),0,1); return v<.03?0:v>.97?1:v; };
    const snap=(x,e)=>m.grid&&!e.altKey?Math.round(x*m.grid)/m.grid:x;
    function hit(e){ const [x,y]=place(e), p=pts(); let best=null, d=11; p.forEach((q,i)=>{ const f=Math.hypot(X(q[0])-x,Y(q[1])-y)-(i===sel()?1:0); if(f<d){ d=f; best={i}; } }); if(best) return best; d=8;
      for(let i=0;i<end();i++){ const q=p[i], z=p[i+1]; if(z[0]-q[0]<=.03||Math.abs(z[1]-q[1])<=.04) continue; const f=Math.hypot(X((q[0]+z[0])/2)-x,Y(q[1]+bend(.5,q[2])*(z[1]-q[1]))-y); if(f<d){ d=f; best={bend:i}; } } return best; }
    function add(x,y){ const p=pts(); if(p.length>=64) return -1; let i=p.findIndex(q=>q[0]>x+1e-9); if(i<1) i=end(); const a=p[i-1]; if(a[2]) a.length=2; p.splice(i,0,[x,y]); pick(i); return i; }
    function remove(i){ if(i<=0||i>=end()) return; pts().splice(i,1); pick(Math.max(0,i-1)); paint(); changed(true); }
    svg.addEventListener('pointerdown',e=>{ if(e.button) return; e.preventDefault(); e.stopPropagation(); svg.focus({preventScroll:true}); let h=hit(e), did=false; const [x0,y0]=place(e); if(!h){ const i=add(snap(unX(x0),e),unY(y0)); if(i<0) return; h={i}; did=true; fresh=e.timeStamp; }
      if(h.i!==undefined) pick(h.i); paint(); svg.setPointerCapture(e.pointerId); const c0=h.bend!==undefined?pts()[h.bend][2]||0:0; let go=false;
      const move=n=>{ const [x,y]=place(n), p=pts(); if(!go&&Math.hypot(x-x0,y-y0)<2.5) return; go=did=true; if(h.bend!==undefined){ const q=p[h.bend], c=clamp(c0+(y0-y)/(H-2*P)*1.6*(p[h.bend+1][1]>=q[1]?1:-1)*(n.shiftKey?.3:1),-1,1); if(Math.abs(c)<.03) q.length=2; else q[2]=c; } else { const i=h.i; p[i][1]=unY(y); if(i>0&&i<end()) p[i][0]=clamp(snap(unX(x),n),p[i-1][0],p[i+1][0]); } paint(); changed(false); };
      const up=()=>{ svg.removeEventListener('pointermove',move); svg.removeEventListener('pointerup',up); svg.removeEventListener('pointercancel',up); if(did) changed(true); }; svg.addEventListener('pointermove',move); svg.addEventListener('pointerup',up); svg.addEventListener('pointercancel',up); });
    svg.addEventListener('dblclick',e=>{ e.stopPropagation(); if(e.timeStamp-fresh<600) return; const h=hit(e); if(h?.i!==undefined) remove(h.i); else if(h){ pts()[h.bend].length=2; paint(); changed(true); } });
    svg.addEventListener('pointermove',e=>{ if(e.buttons) return; const h=hit(e); svg.style.cursor=h?.i!==undefined?'grab':h?'ns-resize':'copy'; });
    const redo=p=>{ m.pts=cleanPts(p); picked.delete(m); paint(); changed(true); };
    svg.addEventListener('contextmenu',e=>{ e.preventDefault(); e.stopPropagation(); const h=hit(e), i=h?.i; UI.menu(e.clientX,e.clientY,[...(i>0&&i<end()?[['Take this point away',()=>remove(i),false,'Delete'],'']:h?.bend!==undefined?[['Straighten this line',()=>{ pts()[h.bend].length=2; paint(); changed(true); }],'']:[]),
      ['Upside down',()=>redo(pts().map(([x,y,c])=>c?[x,1-y,c]:[x,1-y]))],['Back to front',()=>{ const p=pts(); redo(p.map((q,i)=>{ const c=i?p[i-1][2]:0; return c?[1-q[0],q[1],-c]:[1-q[0],q[1]]; }).reverse()); }],['Twice as fast',()=>redo([...pts().map(([x,y,...c])=>[x/2,y,...c]),...pts().map(([x,y,...c])=>[.5+x/2,y,...c])].slice(0,64)),pts().length>32],'',
      ...[['Triangle',[[0,0],[.5,1],[1,0]]],['Ramp up',[[0,0],[1,1]]],['Ramp down',[[0,1],[1,0]]],['Square',[[0,1],[.5,1],[.5,0],[1,0]]],['Sine',asPoints(0)],['Four steps',STEPS(4,i=>(i+1)/4)]].map(([n,p])=>['Draw: '+n.toLowerCase(),()=>redo(p)])]); });
    svg.addEventListener('keydown',e=>{ const i=sel(), p=pts(), k=e.key, step=e.shiftKey?.01:.05; if(e.ctrlKey||e.metaKey||e.altKey) return; const did=()=>{ e.preventDefault(); e.stopPropagation(); paint(); };
      if(k==='ArrowUp'||k==='ArrowDown'){ p[i][1]=clamp(p[i][1]+(k==='ArrowUp'?step:-step),0,1); did(); changed(true); }
      else if(k==='ArrowLeft'||k==='ArrowRight'){ if(i>0&&i<end()){ const g=e.shiftKey||!m.grid?.01:1/m.grid; p[i][0]=clamp(p[i][0]+(k==='ArrowRight'?g:-g),p[i-1][0],p[i+1][0]); } did(); changed(true); }
      else if(k===','||k==='.'){ pick(clamp(i+(k==='.'?1:-1),0,end())); did(); } else if(k==='Delete'||k==='Backspace'){ e.preventDefault(); e.stopPropagation(); remove(i); }
      else if(k==='Enter'){ const j=Math.min(i,end()-1), x=(p[j][0]+p[j+1][0])/2; add(x,curve(p,x,0)); did(); changed(true); } });
    paint(); return {svg,time,high,tick,paint};
  }
  return {make};
})();
