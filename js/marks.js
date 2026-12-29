// Markers: named places on the ruler, to find your way round a film and to line things up. They live in the film as marks:[{id,at,name}], at in beats.
const Marks = (() => {
  const $=id=>document.getElementById(id), {el}=UI.kit, eps=1e-6, LIMIT=300; let chosen=null;       // chosen: the marker Delete would take away
  const list=()=>Cut.film.marks||[], find=id=>list().find(m=>m.id===id), put=l=>{ if(l.length) Cut.film.marks=l.sort((a,b)=>a.at-b.at); else delete Cut.film.marks; };
  const near=(b,skip)=>list().find(m=>m!==skip&&Math.abs(m.at-b)<.02), after=b=>list().find(m=>m.at>b+eps);

  function add(at){                          // at the cursor, or while playing at the nearest line of the grid, so you can tap them in as you listen
    const b=Math.max(0,at??(Cut.playing?Timeline.toGrid(Cut.now()):Cut.mark)), had=near(b); if(had){ chosen=had.id; Timeline.draw(); return UI.say(`${had.name} is already there`); } if(list().length>=LIMIT) return UI.say(`${LIMIT} markers is the limit`);
    const n=1+Math.max(0,...list().map(m=>+/^Marker (\d+)$/.exec(m.name)?.[1]||0)), m={id:uid(),at:b,name:'Marker '+n}; put([...list(),m]); chosen=m.id; Cut.commit(); UI.say(`${m.name} added. Double-click it to give it a name.`); }
  function remove(id=chosen){ const m=find(id); chosen=null; if(!m) return false; put(list().filter(q=>q!==m)); Cut.commit(); UI.say(`Removed ${m.name}`); return true; }
  function go(m){ chosen=m.id; Cut.seek(m.at); Timeline.draw(); Timeline.show(m.at); }
  function step(d){ const b=Cut.playing?Cut.now():Cut.mark, back=Cut.playing?Cut.film.bpm/60*.6:.01, m=d>0?after(b+.01):list().findLast(m=>m.at<b-back); if(m) return go(m); if(d<0&&b>.01){ Cut.seek(0); Timeline.show(0); } else UI.say(list().length?'There is no marker further on':'There are no markers yet. Press M to add one.'); }      // while playing, back goes one further if you have only just passed one
  function rename(m){ const r=$('mk-'+m.id)?.getBoundingClientRect(); if(!r) return; chosen=m.id; UI.ask(r.left,r.bottom+6,'Name this marker',m.name,t=>{ t=t.trim().slice(0,60); if(!t||!list().includes(m)||t===m.name) return; m.name=t; Cut.commit(); }); }
  function loop(m){ const L=Cut.film.loop, z=after(m.at)?.at??filmEnd(Cut.film); if(z<=m.at+.1) return UI.say('There is nothing after this one'); Object.assign(L,{on:true,a:m.at,b:z}); Cut.commit(); }
  const drop=()=>{ if(!chosen) return false; chosen=null; return true; }, has=()=>!!chosen&&!!find(chosen);

  // ---- on the screen
  const lines=()=>list().map(m=>el('i',{class:'mline','data-m':m.id,style:`left:calc(var(--head) + ${(m.at*Timeline.ppb).toFixed(1)}px)`}));
  function flags(){ const l=list(); return l.map((m,i)=>el('button',{class:'flag'+(m.id===chosen?' on':''),id:'mk-'+m.id,'data-m':m.id,'data-i':'marker',style:`left:${(m.at*Timeline.ppb).toFixed(1)}px;max-width:${i<l.length-1?Math.max(7,(l[i+1].at-m.at)*Timeline.ppb-2).toFixed(1)+'px':'220px'}`,'aria-label':`${m.name}, at bar ${Math.floor(m.at/Cut.film.bar+eps)+1}`,onclick:e=>{ if(!e.detail) go(m); },onkeydown:e=>{ if(e.key==='F2'){ e.preventDefault(); rename(m); } }},m.name)); }
  function down(e,flag,twice){                // click goes there, drag moves it, double-click names it
    const m=find(flag.dataset.m), at0=m.at, from=Timeline.beatAt(e), box=Timeline.box; let moved=false; e.preventDefault(); document.activeElement?.blur?.();
    Timeline.hold(q=>{ if(!moved&&Math.abs(q.clientX-e.clientX)<4) return; moved=true; const b=Math.max(0,Timeline.toEdges(at0+Timeline.beatAt(q)-from,m,q)); m.at=b; for(const n of box.querySelectorAll(`[data-m="${m.id}"]`)) n.style.left=n===flag?(b*Timeline.ppb).toFixed(1)+'px':`calc(var(--head) + ${(b*Timeline.ppb).toFixed(1)}px)`; },
      ()=>{ if(moved){ chosen=m.id; const under=near(m.at,m); if(under) put(list().filter(q=>q!==under)); else put(list()); return Cut.commit(); } if(twice) setTimeout(()=>rename(m)); else go(m); }); }
  function menu(id){ const m=find(id); if(!m) return []; chosen=id; Timeline.draw();
    return [['Go here',()=>go(m)],['Play from here',()=>{ Cut.play(false); Cut.place(m.at); Cut.play(true); }],['Rename',()=>rename(m),false,'Double-click'],['Loop from here to the next',()=>loop(m)],['Delete',()=>remove(id),false,'Delete'],'',...rulerMenu(null)]; }
  const rulerMenu=b=>[...(b===null?[]:[['Add a marker here',()=>add(b),false,'M']]),['Next marker',()=>step(1),!list().length,'Ctrl Right'],['Last marker',()=>step(-1),!list().length,'Ctrl Left'],...(list().length>1?[['Delete all markers',()=>{ const n=list().length; put([]); chosen=null; Cut.commit(); UI.say(`Removed ${n} markers. Ctrl Z brings them back.`); }]]:[])];

  // ---- when time itself is opened up, closed or copied
  const open=(x,len)=>list().forEach(m=>{ if(m.at>=x-eps) m.at+=len; });
  const close=(a,b)=>put(list().filter(m=>m.at<a+eps||m.at>=b-eps).map(m=>{ if(m.at>=b-eps) m.at-=b-a; return m; }).filter((m,i,l)=>!i||l.findIndex(q=>Math.abs(q.at-m.at)<.02)===i));
  const grab=(a,b)=>list().filter(m=>m.at>=a-eps&&m.at<b-eps).map(m=>({at:m.at-a,name:m.name}));
  const lay=(x,l=[])=>put([...list(),...l.filter(q=>!near(x+q.at)).map(q=>({id:uid(),at:x+q.at,name:q.name}))].slice(0,LIMIT));
  return {add,remove,step,flags,lines,down,menu,rulerMenu,open,close,grab,lay,drop,get list(){return list();},get has(){return has();}};
})();
