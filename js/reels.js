// Built-in reels. L(scene, controls, movement, extras) is a layer; the fx object switches effects on.
const L = (scene,p={},m={},x={}) => ({scene,p,m:links(m),...x});
const links = m => Object.fromEntries(Object.entries(m).map(([k,[s,d]])=>[k,{s,d}]));
const BASE = {
  proj:{weave:.25,flick:.2}, hal:{glow:.8,rad:.5,warm:.7,knee:.3}, stock:{type:1,amt:.7,con:1.1,fade:.25},
  dust:{dust:.25,scr:.2,hair:.12}, grain:{amt:.42,size:1.4,col:.35}, gate:{corner:.3,soft:.3,vig:.4},
};
const reel = (name,note,layers,fx={},fm={},movers) => {
  const all={...BASE,...fx};
  return {name,note,layers,movers,fx:Object.keys(EFFECTS).map(id=>({id,on:!!all[id],p:all[id]?{...(BASE[id]||{}),...all[id]}:{},m:links(fm[id]||{})}))};
};

const REELS = [
reel('First light','Hydrogen and dust, exposed twice',[
  L('nebula',{a:.55,b:.45,c:.55,size:1.15},{size:['m1',.10],x:['m2',.08],c:['m2',.4]},{seed:40}),
  L('stars',{level:.7,a:.25,b:.1,c:.15,speed:.8})],
  {disp:{amt:.12,rad:.9},hal:{glow:.9,rad:.6}}),
reel('Island universe','A spiral seen from outside it',[
  L('galaxy',{a:.5,b:.6,c:.5,size:1.2},{turn:['m1',.06],size:['m2',.08]},{seed:20}),
  L('nebula',{level:.3,a:.5,c:.1,hue:-30,size:2.2},{},{seed:90})],
  {stock:{type:3,amt:.6,fade:.3},hal:{glow:1,rad:.7,warm:.55},disp:{amt:.1,rad:1}}),
reel('Hydrogen alpha','The Sun through a red filter',[
  L('sun',{a:.52,b:.55,c:.7,y:-.12},{c:['m2',.5],size:['m1',.06]},{seed:15}),
  L('fringes',{level:.07,a:.5,sat:.6},{},{blend:0,seed:30})],
  {hal:{glow:1.1,rad:.6,warm:.9},stock:{type:2,amt:.6,con:1.15},proj:{weave:.35,flick:.3}}),
reel('Totality','Corona, with the diamond ring sliding round',[
  L('eclipse',{a:.4,b:.6,c:.45},{b:['m1',.3],c:['m2',.6]},{seed:8}),
  L('nebula',{level:.12,a:.5,b:.6,c:.1,hue:-70,size:1.8},{x:['m1',.1]},{seed:60})],
  {stock:{type:3,amt:.7,fade:.3},disp:{amt:.22,rad:1},hal:{glow:.9,rad:.8,warm:.6}}),
reel('Outer planets','Rings against a slit-scan corridor',[
  L('planet',{a:.5,b:.7,c:.42,size:1.15,x:.1},{c:['m1',.12],x:['m2',.06]},{seed:30}),
  L('corridor',{level:.16,a:.4,b:.6,c:.4,turn:90,speed:.4},{level:['m2',.1]},{blend:0,seed:12})],
  {stock:{type:1,amt:.8,fade:.35},focus:{amt:.12,edge:.6}}),
reel('Redshift','Star spectra sliding along the plate',[
  L('spectra',{a:.55,b:.5,c:.12},{x:['m1',.06],c:['m2',.2]},{seed:4}),
  L('spectra',{a:.3,b:.0,c:.35,level:.16,size:1.4},{x:['m2',.12]},{seed:77})],
  {focus:{amt:.17,edge:.2,breath:.5},hal:{glow:1.5,rad:.6,warm:.45,knee:.15},disp:{amt:.3,rad:0,ang:0},stock:{type:0,con:1.05,fade:.2},grain:{amt:.48}},
  {focus:{amt:['m2',.15]}}),
reel('Night shift','Console lamps, out of focus',[
  L('console',{a:.42,b:.55,c:.25,turn:-4},{y:['m1',.12],size:['m2',.08]},{seed:9}),
  L('console',{a:.2,b:.95,c:.1,level:.5,turn:3,size:1.6},{x:['m1',-.15]},{seed:50})],
  {focus:{amt:.42,edge:.15,breath:.5},disp:{amt:.28,rad:.6},hal:{glow:1.5,rad:.6,warm:.85,knee:.1},stock:{type:1,amt:.6,fade:.25},grain:{amt:.46}},
  {focus:{amt:['m2',.25]}}),
reel('Bubble chamber','Particle tracks on laboratory film',[
  L('tracks',{a:.65,b:.5,c:.55,speed:1.2},{turn:['m1',.03]},{seed:22}),
  L('tracks',{a:.3,b:.8,c:.3,level:.45,size:1.8,hue:150},{x:['m2',.08]},{seed:140})],
  {echo:{trail:.45,zoom:0},hal:{glow:1.2,rad:.4,warm:.5,knee:.2},stock:{type:3,amt:.8,con:1.1,fade:.35},dust:{dust:.5,scr:.4,hair:.3},grain:{amt:.52,size:1.6,col:.2}}),
reel('Low orbit','Unmanned camera over the highlands',[
  L('moon',{a:.65,b:.62,c:.25},{x:['m1',.10],b:['m2',.10]},{seed:33})],
  {tv:{lines:.35,curve:.1,bleed:0,track:.2},stock:{type:5,amt:1,con:1.15,fade:.35},hal:{glow:.6,warm:.2,rad:.5},proj:{weave:.4,flick:.35,slip:.25},dust:{dust:.45,scr:.45,hair:.3},grain:{amt:.5,col:0,size:1.6}}),
reel('Celestial mechanics','An orbit diagram that will not hold still',[
  L('orbits',{a:.6,b:.75,c:.6},{turn:['m1',.10],c:['m2',.2]},{seed:300}),
  L('stars',{level:.5,a:.25,b:.3})],
  {echo:{trail:.7,zoom:.12,twist:.1,hue:.2},hal:{glow:1.1,rad:.5},stock:{type:1,amt:.6,fade:.3}}),
reel('Beyond','Slit scan, straight ahead',[
  L('corridor',{a:.5,b:.2,c:.55,speed:.7},{c:['m1',.5],a:['m2',.3]},{seed:60}),
  L('nebula',{level:.4,a:.5,c:.5},{},{blend:0,seed:12})],
  {hal:{glow:1.1,rad:.6,warm:.6},disp:{amt:.25,rad:1},stock:{type:2,amt:.5}},
  {disp:{amt:['m2',.25]}}),
reel('Wet show','Oil, ink and an overhead projector',[
  L('oil',{a:.35,b:.6,c:.05,speed:.8},{c:['m1',.25],size:['m2',.15]},{seed:70}),
  L('fringes',{level:.45,a:.3,b:.8},{},{blend:0,seed:9})],
  {warp:{amt:.25,size:1.6,speed:.5},focus:{amt:.12,edge:.7},stock:{type:2,amt:.7},hal:{glow:.6,rad:.6}}),
reel('Cathedral','A nebula folded into a rose window',[
  L('nebula',{a:.65,b:.5,c:.6,size:1.4,mir:4,seg:6},{mang:['m1',.3],x:['m2',.3],y:['m1',.25]},{seed:120}),
  L('spectra',{level:.25,a:.6,b:.3,mir:4,seg:12},{mang:['m1',-.3]},{seed:5})],
  {hal:{glow:1,rad:.6},disp:{amt:.18,rad:1},stock:{type:1,amt:.6,fade:.25}}),
reel('Newton\'s glass','Interference colours in a thin film',[
  L('fringes',{a:.45,b:.6,c:.35,mir:1,moff:.2},{moff:['m1',.3],c:['m2',.3]},{seed:44}),
  L('eclipse',{level:.8,a:.3,b:.7,c:.2},{size:['m1',.15]},{blend:0,seed:10})],
  {stock:{type:3,amt:.5,fade:.25},hal:{glow:.7,rad:.7,warm:.5},focus:{amt:.14,edge:.5}}),
reel('Hand painted','Ink straight onto clear leader',[
  L('painted',{a:.7,b:.5,c:.02},{c:['m1',.3]},{seed:18}),
  L('oil',{level:.22,a:.3,b:.9,c:.4},{},{blend:0,seed:3})],
  {stock:{type:2,amt:.8,con:1.1,fade:.15},hal:{glow:.35},proj:{weave:.6,flick:.3},dust:{dust:.5,scr:.6,hair:.3},grain:{amt:.4}}),
reel('Blueprint','Orbits and a galaxy as one cyanotype',[
  L('galaxy',{a:.4,b:.2,c:.4,size:1.3},{turn:['m1',.15]},{seed:5}),
  L('orbits',{a:.7,b:.5,c:.2,size:1.15},{},{blend:0,seed:100}),
  L('tracks',{a:.4,b:.6,c:.4,level:.5},{},{blend:0,seed:40})],
  {stock:{type:6,amt:1,con:.9,fade:.1},hal:{glow:.6,warm:0},grain:{amt:.5,col:0,size:1.8},dust:{dust:.5,scr:.2,hair:.4}}),
];
