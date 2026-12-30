// The names to choose from and the logos to set them in. Any name works in any logo: the lettering is put together from js/letters.js when it is needed.
// A logo has a mark, which also works as an icon, and the whole thing with its name, both as SVG. {i} is the ink, {a} and {b} are the two lights.
const NAMES=[
{name:'Heliochrome',note:'What the first colour photographs were called: sun colour'},
{name:'Grains',note:'The first name it had'},
{name:'Terrella',note:'The magnetised globe that made the first artificial aurora, in a glass tank around 1900'},
{name:'Regolith',note:'The loose grains that cover the Moon'},
{name:'Perihelion',note:'The point of an orbit nearest the Sun'},
{name:'Analemma',note:'The figure of eight the Sun draws in a year of noons'},
{name:'Cosmorama',note:'A Victorian peepshow of faraway places'},
{name:'Syzygy',note:'Three worlds in one straight line'},
{name:'Airglow',note:'The faint light the night sky makes by itself'},
{name:'Tholin',note:'The red dust that colours the outer moons'},
{name:'Apsis',note:'The two far ends of an orbit'},
{name:'Umbra',note:'The darkest part of a shadow'},
{name:'Ephemeris',note:'A printed table of where the planets will be'},
];

const Logo = (() => {
  const INK={i:'#f4f0ea',a:'#ff8d92',b:'#7fa8ff'}, I='{i}', A='{a}', B='{b}', T=Math.PI*2, D=Math.PI/180;
  const n=v=>String(+v.toFixed(2)), P=(a,r,x=50,y=50)=>[x+r*Math.cos(a),y+r*Math.sin(a)], pt=p=>p.map(n).join(' '), poly=l=>'M'+l.map(pt).join('L');
  const dot=(x,y,r,f=I)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"/>`, fill=(d,f=I,x='')=>`<path d="${d}" fill="${f}"${x}/>`, line=(d,w,f=I,x='')=>`<path d="${d}" stroke="${f}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"${x}/>`;
  const ring=(x,y,r)=>`M${n(x-r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(2*r)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-2*r)} 0Z`, at=(x,y,k,s,f=I)=>`<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})" fill="${f}">${s}</g>`;

  // ---- lettering
  const kerns={}, kern=(face,pair)=>{ let m=kerns[face]; if(!m){ m=kerns[face]=new Map(); for(const q of LETTERS[face].kern.split(' ')){ const i=q.indexOf(':'), v=+q.slice(0,i); for(let j=i+1;j<q.length;j+=2) m.set(q.substr(j,2),v); } } return m.get(pair)||0; };
  function word(face,text,track=0){          // the outlines side by side, starting at 0, standing on 0
    const G=LETTERS[face].g; let x=0, svg=''; const L=[]; for(const [i,c] of [...text].entries()){ if(c===' '){ x+=32+track; continue; } const g=G[c]; if(!g) continue; if(i) x+=kern(face,text[i-1]+c); svg+=`<path transform="translate(${n(x)})" d="${g[5]}"/>`; L.push({c,x1:x+g[1],y1:g[2],x2:x+g[3],y2:g[4]}); x+=g[0]+track; }
    if(!L.length) return {svg:'',x:0,y:-70,w:1,h:70,L}; const x1=Math.min(...L.map(l=>l.x1)), y1=Math.min(...L.map(l=>l.y1)), x2=Math.max(...L.map(l=>l.x2)), y2=Math.max(...L.map(l=>l.y2)); return {svg,x:x1,y:y1,w:x2-x1,h:y2-y1,L};
  }
  const title=s=>s.toLowerCase().replace(/(^|[ -])([a-z])/g,(m,a,b)=>a+b.toUpperCase()), up=s=>s.toUpperCase(), low=s=>s.toLowerCase();
  const letter=(face,c,size)=>{ const w=word(face,c), k=size/Math.max(w.w,w.h); return [50-(w.x+w.w/2)*k,50-(w.y+w.h/2)*k,k,w.svg]; };
  // The same shape on one piece of film twice, the camera nudged between them. Where the two lights meet they turn white.
  const twice=(s,dx,dy)=>`<g style="isolation:isolate"><g transform="translate(${n(-dx)} ${n(-dy)})" fill="${A}">${s}</g><g transform="translate(${n(dx)} ${n(dy)})" fill="${B}" style="mix-blend-mode:screen">${s}</g></g>`;
  const comet=(x,y,r,l,f,o=1)=>`<path d="M${n(x)} ${n(y-r)}A${n(r)} ${n(r)} 0 0 0 ${n(x)} ${n(y+r)}L${n(x+l)} ${n(y+.5)}A.5 .5 0 0 0 ${n(x+l)} ${n(y-.5)}Z" fill="${f}"${o<1?` opacity="${o}"`:''}/>`;
  // The lit part of a moon: lit from -1 (new) to 1 (full), the bright side turned to a.
  const moon=(x,y,r,lit,a,f=I)=>`<path transform="translate(${n(x)} ${n(y)}) rotate(${n(a)})" d="M0 ${n(-r)}A${n(r)} ${n(r)} 0 0 1 0 ${n(r)}A${n(Math.max(.01,Math.abs(lit)*r))} ${n(r)} 0 0 ${lit>0?1:0} 0 ${n(-r)}Z" fill="${f}"/>`;

  // ---- the marks, each in a 100 by 100 square
  const M={
    swing(){ const N=72, a0=-28*D, a1=262*D, R=36, o=[], i=[]; for(let k=0;k<=N;k++){ const f=k/N, a=a0+(a1-a0)*f, w=.5+7.5*f**1.25; o.push(P(a,R+w)); i.unshift(P(a,R-w)); } return fill(poly([...o,...i])+'Z')+dot(...P(a1,R),12.5,A); },
    leader(name){ const R=43, r=33, g=-44*D; if(up(name)[0]==='G') return fill(`M${pt(P(g,R))}A${R} ${R} 0 1 0 ${pt(P(0,R))}L93 45L50 45L50 55L82.6 55A${r} ${r} 0 1 1 ${pt(P(g,r))}Z`)+fill(`M${pt(P(-29*D,13))}L${pt(P(g+9*D,R))}A${R} ${R} 0 0 1 ${pt(P(-15*D,R))}Z`,A);
      return fill(ring(50,50,46)+ring(50,50,39),I,' fill-rule="evenodd"')+line('M4 50H96M50 4V96',2)+line(ring(50,50,29),2)+fill(`M50 50L50 11A39 39 0 0 1 ${pt(P(-22*D,39))}Z`,A); },
    seed(){ let s=''; for(let k=1;k<=118;k++){ const r=4.35*Math.sqrt(k); if(r>47) break; s+=dot(...P(k*2.39996,r),k===24?4.4:2.55*(1-(r/50)**2.6)+.42,k===24?A:I); } return s; },
    wave(){ return [.42,.86,.6,1,.7,1,.82,.52,.9,.46].map((v,k)=>{ const x=50+(k-4.5)*9.2, H=Math.sqrt(47*47-(x-50)**2)*(.5+.5*v); return `<rect x="${n(x-3)}" y="${n(50-H)}" width="6" height="${n(H*2)}" rx="3" fill="${k===5?A:I}"/>`; }).join(''); },
    double(name){ const [x,y,k,s]=letter('krona-one',low(name)[0],84); return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k)})">${twice(s,5.5,2.5)}</g>`; },
    kernel(){ const k=(x,y,a,l,w,f)=>`<path transform="translate(${n(x)} ${n(y)}) rotate(${a})" d="M0 0C${n(w)} ${n(-l*.28)} ${n(w)} ${n(-l*.72)} 0 ${n(-l)}C${n(-w)} ${n(-l*.72)} ${n(-w)} ${n(-l*.28)} 0 0Z" fill="${f}"/>`; return line('M50 98C50 80 50 66 50 31',2.6)+[[84,29],[68,33],[52,31],[36.5,25]].map(([y,l],i)=>k(53,y,50-i*4,l,7.6,I)+k(47,y,-50+i*4,l,7.6,I)).join('')+k(50,26,0,24,7.4,A); },
    rings(){ let s=''; for(let k=0;k<6;k++){ const r=46-k*7.6, a=(-90+k*47)*D; s+=line(`M${pt(P(a,r))}A${n(r)} ${n(r)} 0 1 1 ${pt(P(a+(262-k*6)*D,r))}`,3.9,k===3?A:I); } return s; },
    gate(){ const q=(x,y,w,h,r)=>`M${x+r} ${y}h${w-2*r}a${r} ${r} 0 0 1 ${r} ${r}v${h-2*r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w-2*r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h-2*r)}a${r} ${r} 0 0 1 ${r} ${-r}z`; return fill(q(5,12,90,76,9)+q(11,22,8,12,2.5)+q(11,44,8,12,2.5)+q(11,66,8,12,2.5)+q(26,20,62,60,7),I,' fill-rule="evenodd"')+fill('M35 72A22 22 0 0 1 79 72Z',A)+`<rect x="32" y="74.6" width="50" height="1.8" rx=".9" fill="${I}"/>`; },
    neon(name){ return at(...letter('monoton',up(name)[0],94)); },
    smear(){ return comet(24,28,9,68,I,.45)+comet(20,50,15,77,A)+comet(30,73,7,56,I,.7); },
    ringed(){                                // a planet of stripes; its ring goes behind it and comes out in front
      const R=29, c=-20*D, el=a=>{ const x=48*Math.cos(a), y=11.5*Math.sin(a); return [50+x*Math.cos(c)-y*Math.sin(c),50+x*Math.sin(c)+y*Math.cos(c)]; }, cut=[-1,-.52,-.4,-.13,.01,.2,.36,.48,.66,.72,1]; let s='';
      for(let i=0;i<10;i+=2){ const y0=cut[i]*R, y1=cut[i+1]*R, x0=Math.sqrt(Math.max(0,R*R-y0*y0)), x1=Math.sqrt(Math.max(0,R*R-y1*y1)); s+=fill(`M${pt([50-x0,50+y0])}L${pt([50+x0,50+y0])}A${R} ${R} 0 0 1 ${pt([50+x1,50+y1])}L${pt([50-x1,50+y1])}A${R} ${R} 0 0 1 ${pt([50-x0,50+y0])}Z`); }
      let run=[]; const go=()=>{ if(run.length>1) s+=line(poly(run),4.4,A); run=[]; }; for(let k=0;k<=60;k++){ const p=el(Math.PI+Math.PI*k/60); Math.hypot(p[0]-50,p[1]-50)>R+4.5?run.push(p):go(); } go(); return s+line(poly(Array.from({length:61},(_,k)=>el(Math.PI*k/60))),4.4,A); },
    bead(){ const [x,y]=P(-48*D,40), ray=(l,w,a)=>`<path transform="translate(${n(x)} ${n(y)}) rotate(${a})" d="M0 ${-l}L${w} 0L0 ${l}L${-w} 0Z" fill="${A}"/>`; return fill(ring(50,50,43.5)+ring(48.6,51.5,40.6),I,' fill-rule="evenodd"')+ray(19,2.6,42)+ray(19,2.6,132)+dot(x,y,8.4,A); },
    phases(){ let s=''; for(let k=0;k<8;k++){ const a=(k*45-90)*D, [x,y]=P(a,37); s+=k===4?dot(x,y,13,A):k===0?line(ring(x,y,11.6),2):moon(x,y,12.6,[0,-.5,0.001,.55,1,.55,.001,-.5][k],k<4?0:180); } return s; },
    rosette(){ const l=[]; for(let k=0;k<=420;k++){ const t=T*k/420; l.push([50+30*Math.cos(t)+17.5*Math.cos(-7*t),50+30*Math.sin(t)+17.5*Math.sin(-7*t)]); } return line(poly(l),1.9)+dot(50,50,6,A); },
    vertigo(){ let d='', x=50, y=50, r=48; for(let k=0;k<8;k++){ d+=ring(x,y,r); r-=5.4; const a=(50+k*38)*D; x+=2.3*Math.cos(a); y+=2.3*Math.sin(a); } return fill(d,I,' fill-rule="evenodd"')+dot(x,y,6.2,A); },
    atom(){ let s=''; for(let k=0;k<3;k++){ const c=(90+k*60)*D, e=a=>{ const u=46*Math.cos(a), v=16*Math.sin(a); return [50+u*Math.cos(c)-v*Math.sin(c),50+u*Math.sin(c)+v*Math.cos(c)]; }; s+=line(poly(Array.from({length:73},(_,i)=>e(T*i/72)))+'Z',2.6)+dot(...e([.75,3.7,5.5][k]),5.2); } return s+dot(50,50,9,A); },
    pulsar(){ const x=44, y=53, L=[[0,54],[23,30],[41,44],[62,27],[84,41],[103,33],[128,50],[151,29],[172,42],[196,36],[221,46],[243,30],[268,49],[291,38],[317,45],[340,24]]; return L.map(([a,l],i)=>{ const p=P(a*D,l,x,y), q=P(a*D,7,x,y); return line(`M${pt(q)}L${pt(p)}`,i?1.9:3.4,i?I:A,i?` stroke-dasharray="${[18,3.4,3.4,3.4,9,3.4].map((_,j,z)=>z[(i*2+j)%6]).join(' ')}" stroke-linecap="butt"`.replace(' stroke-linecap="butt"',''):'')+(i?'':dot(...p,3.4,A)); }).join('')+dot(x,y,3.6); },
    slices(){ const R=41, by=[0,5,-7,11,-4,8,-3,0], H=R*2/8; return by.map((dx,k)=>{ const y0=-R+k*H+.9, y1=y0+H-1.8, x0=Math.sqrt(R*R-y0*y0), x1=Math.sqrt(Math.max(0,R*R-y1*y1)); return fill(`M${pt([50+dx-x0,50+y0])}L${pt([50+dx+x0,50+y0])}A${R} ${R} 0 0 1 ${pt([50+dx+x1,50+y1])}L${pt([50+dx-x1,50+y1])}A${R} ${R} 0 0 1 ${pt([50+dx-x0,50+y0])}Z`,k===3?A:I); }).join(''); },
    halftone(){ let s=''; const R=42, g=6.6; for(let j=-8;j<9;j++) for(let i=-8;i<9;i++){ const x=(i+(j&1)/2)*g, y=j*g*.866, q=Math.hypot(x,y); if(q>R) continue; const z=Math.sqrt(R*R-q*q)/R, l=Math.max(0,(-x*.62-y*.5)/R+z*.55), r=.95+2.75*Math.min(1,l*1.05)**.8; s+=dot(47+x,53+y,r); } return s+dot(87,14,7,A); },
    align(){ return dot(50,11.5,11.5,A)+`<path d="M35 43.5A15 15 0 0 1 65 43.5A20.6 20.6 0 0 0 35 43.5Z" fill="${I}"/>`+fill('M4 100A46 46 0 0 1 96 100Z'); },
  };

  // ---- how the mark and the name go together
  const spot=(face,how,size,gap,make,track=0)=>({face,how,size,gap,make,track});
  const look={
    swing:spot('jost','row',.62,22,title,-1), leader:spot('jost','row',.62,18,up,5), seed:spot('caprasimo','row',.6,16,title), wave:spot('michroma','row',.46,22,low,1), double:spot('krona-one','double',1,0,low,-2),
    kernel:spot('instrument-serif','row',.76,11,title), rings:spot('syncopate','stack',.3,26,up,7), gate:spot('courier-prime','row',.54,20,low), neon:spot('monoton','word',1,0,up,2), smear:spot('bagel-fat-one','smear',1,0,low,1),
    ringed:spot('righteous','row',.66,18,title), bead:spot('tenor-sans','stack',.34,26,up,16), phases:spot('limelight','row',.62,20,title), rosette:spot('unica-one','row',.66,22,up,7), vertigo:spot('dela-gothic-one','row',.56,20,low,-1),
    atom:spot('nova-round','row',.66,18,title,1), pulsar:spot('aldrich','row',.4,22,up,9), slices:spot('zen-dots','row',.5,20,low), halftone:spot('poller-one','stack',.4,17,title), align:spot('geostar-fill','stack',.3,20,up,6)};
  function lay(id,name){
    const s=look[id], mark=M[id](name); let text=s.make(name), full, W, H;
    if(id==='leader'&&text[0]==='G'&&text.length>1){ const w=word(s.face,text.slice(1),s.track), k=.84*100/72; return {mark,full:mark+at(109-w.x*k,50-w.y*k/2,k,w.svg),w:109+w.w*k,h:100}; }     // the G is the clock
    if(s.how==='smear'){                     // the dot of the first i becomes the light; without one, a light passes over the word
      const i=text.indexOf('i'), t=i<0?text:text.slice(0,i)+'\u0131'+text.slice(i+1), w=word(s.face,t,s.track), l=w.L[i<0?Math.min(1,w.L.length-1):t.slice(0,i).replace(/ /g,'').length]; if(!l) return {mark,full:mark,w:100,h:100}; const cx=(l.x1+l.x2)/2, tall=Math.min(0,...w.L.filter(q=>q.x2>l.x1).map(q=>q.y1)), y=Math.min(-71,tall-15), top=y-10.5, X=Math.max(cx+140,w.x+w.w+18);
      return {mark,full:`<g transform="translate(${n(-w.x)} ${n(-top)})"><g fill="${I}">${w.svg}</g>${comet(cx,y,10.5,X-cx,A)}</g>`,w:X-w.x,h:w.y+w.h-top}; }
    const w=word(s.face,text,s.track); if(s.how==='double') return {mark,full:`<g transform="translate(${n(6-w.x)} ${n(3-w.y)})">${twice(w.svg,6,3)}</g>`,w:w.w+12,h:w.h+6};
    if(s.how==='word') return {mark,full:at(-w.x,-w.y,1,w.svg),w:w.w,h:w.h};
    const k=s.size*100/72; if(s.how==='stack'){ W=Math.max(100,w.w*k); return {mark,full:`<g transform="translate(${n(W/2-50)} 0)">${mark}</g>`+at(W/2-(w.x+w.w/2)*k,100+s.gap-w.y*k,k,w.svg),w:W,h:100+s.gap+w.h*k}; }
    const base=50+Math.max(...w.L.map(l=>-l.y1))*k/2; return {mark,full:mark+at(100+s.gap-w.x*k,base,k,w.svg),w:100+s.gap+w.w*k,h:Math.max(100,base+(w.y+w.h)*k)};
  }
  const made=new Map(), get=(id,name)=>{ const key=id+' '+name; let l=made.get(key); if(!l){ if(made.size>200) made.clear(); const q=LOGOS.find(q=>q.id===id); made.set(key,l={...q,...lay(id,name)}); } return l; };

  const clean=s=>String(s||'').normalize('NFD').replace(/[^A-Za-z0-9 -]/g,'').replace(/\s+/g,' ').trim().slice(0,18);       // what the lettering can set
  const list=name=>LOGOS.filter(l=>!l.only||l.only.test(name)), find=(id,name=NAMES[0].name)=>get((list(name).find(l=>l.id===id)||LOGOS[0]).id,name);
  const svg=(l,what='mark',c=INK)=>{ const [w,h]=what==='mark'?[100,100]:[l.w,l.h]; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}" width="${n(w)}" height="${n(h)}" aria-hidden="true">${l[what].replace(/\{(\w)\}/g,(m,k)=>c[k])}</svg>`; };
  const node=(l,what)=>document.importNode(new DOMParser().parseFromString(svg(l,what),'image/svg+xml').documentElement,true);
  const image=async(l,what,c)=>{ const i=new Image(); i.src='data:image/svg+xml,'+encodeURIComponent(svg(l,what,c)); await i.decode(); return i; };
  return {list,find,svg,node,image,clean};
})();

const LOGOS=[
{id:'swing',name:'Lamp swing',note:'A lamp swung in front of an open shutter'},
{id:'leader',name:'Countdown',note:'The clock that counts a film in'},
{id:'seed',name:'Seed head',note:'Points thrown outward in the order a sunflower sets its seeds'},
{id:'wave',name:'Sound sun',note:'A sun made from the levels of a song'},
{id:'double',name:'Two exposures',note:'The word shot twice on one piece of film'},
{id:'kernel',name:'Ear of grain',note:'Grain you grow, stacked like a level meter',only:/grain/i},
{id:'rings',name:'Slow orbits',note:'Rings turning at different speeds, after John Whitney'},
{id:'gate',name:'Sunrise in the gate',note:'One frame of film, with its sprocket holes'},
{id:'neon',name:'Neon tubing',note:'A 1970s sign, all in one piece'},
{id:'smear',name:'Long exposure',note:'A light dragged over the word while the shutter was open'},
{id:'ringed',name:'Ringed planet',note:'A striped world off a 1970s paperback'},
{id:'bead',name:'Diamond ring',note:'The last bead of sun before an eclipse is total'},
{id:'phases',name:'Month of moons',note:'One moon, eight nights, the full one lit'},
{id:'rosette',name:'Rosette',note:'One line from a pendulum drawing machine'},
{id:'vertigo',name:'Vertigo',note:'Circles sliding off centre, like a 1950s title sequence'},
{id:'atom',name:'Atomic age',note:'Three orbits round one light'},
{id:'pulsar',name:'Pulsar map',note:'Directions to the Sun, as engraved on the Pioneer probes'},
{id:'slices',name:'Interference',note:'A planet on a badly tuned screen'},
{id:'halftone',name:'Half-lit world',note:'A planet in printer\'s dots, with one small moon'},
{id:'align',name:'Alignment',note:'Sun, moon and planet in one straight line'},
];
