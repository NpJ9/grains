// Racks: several effects set up to work together, dropped onto a track in one go. The order listed is the order the picture runs through.
// rack(name, note, group, effects, movement): movement links a control to a mover, as in reels.js.
const rack=(name,note,group,fx,mv={})=>({name,note,group,on:true,p:{amt:1},fx:Object.entries(fx).map(([id,p])=>({id,on:true,p,m:links(mv[id]||{})}))});
const RACK_GROUPS=[['film','Film and projector'],['light','Lenses and light'],['trance','Trance and optical printing'],['screen','Television and signal']];

const RACKS=[
// ---- film and projector
rack('Super 8 holiday','Warm, soft, jumpy, with leaks at the edges','film',
  {proj:{weave:.55,flick:.4,slip:.12},focus:{amt:.16,edge:.4,breath:.4},hal:{glow:.9,rad:.45,warm:.85,knee:.35},leak:{amt:.4,speed:.5},stock:{type:2,amt:.85,con:1.12,sat:1.1,fade:.3},dust:{dust:.4,scr:.25,hair:.3},grain:{amt:.58,size:2.1,col:.45},gate:{frame:.9,corner:.6,soft:.45,vig:.55}}),
rack('Sixteen millimetre','A clean documentary print, 1972','film',
  {proj:{weave:.2,flick:.18},hal:{glow:.65,rad:.4,warm:.7,knee:.4},stock:{type:1,amt:.8,con:1.12,sat:.95,fade:.28},dust:{dust:.2,scr:.18,hair:.08},grain:{amt:.46,size:1.5,col:.35},gate:{corner:.3,soft:.25,vig:.4}}),
rack('Silent era','Silver, flicker and heavy scratches','film',
  {proj:{weave:.5,flick:.8,slip:.15},focus:{amt:.14,edge:.7},stock:{type:5,amt:1,con:1.25,fade:.2},dust:{dust:.7,scr:.85,hair:.45},grain:{amt:.6,size:1.8,col:0},gate:{frame:1,corner:.8,soft:.6,vig:.85}}),
rack('Lost nitrate','A sepia reel that has started to melt','film',
  {warp:{amt:.18,size:1.6,speed:.35},proj:{weave:.6,flick:.55,slip:.2},stock:{type:7,amt:.95,con:1.15,fade:.35},leak:{amt:.3,speed:.3,hue:10},dust:{dust:.8,scr:.6,hair:.5},grain:{amt:.66,size:2.2,col:.05},gate:{frame:.9,corner:.7,soft:.8,vig:.7}},{warp:{amt:['m2',.2]}}),
rack('Expired roll','Magenta shadows, washed highlights, coarse grain','film',
  {disp:{amt:.14,rad:.8},hal:{glow:.8,rad:.5,warm:.6,knee:.3},stock:{type:11,amt:.9,con:1.15,sat:1.2,fade:.32},leak:{amt:.28,speed:.35,hue:-20},grain:{amt:.62,size:1.9,col:.7},gate:{corner:.4,soft:.4,vig:.5}}),
rack('Darkroom blue','A cyanotype, printed soft','film',
  {focus:{amt:.12,edge:.2},hal:{glow:.6,rad:.7,warm:0,knee:.2},stock:{type:6,amt:1,con:1.2,fade:.1},dust:{dust:.35,scr:.05,hair:.3},grain:{amt:.5,size:1.7,col:.05},gate:{corner:.5,soft:.9,vig:.45}}),
// ---- lenses and light
rack('Anamorphic night','Blue streaks across the frame, deep blacks','light',
  {flare:{str:.85,ang:0,ghost:.35,cut:.4,pal:9,tint:.7},disp:{amt:.16,ang:0,rad:.7},hal:{glow:.7,rad:.7,warm:.35,knee:.5},stock:{type:9,amt:.8,con:1.25,sat:1.05,fade:.12},grain:{amt:.4,size:1.3,col:.4}},{flare:{str:['m2',.2]}}),
rack('Shutter drag','The camera swept sideways with the shutter open','light',
  {swoosh:{len:.46,ang:-10,bend:.4,hand:.35,keep:.12,burn:.34},hal:{glow:.6,rad:.5,warm:.8,knee:.6},stock:{type:9,amt:.75,con:1.35,sat:1.2,fade:.1},grain:{amt:.55,size:1.7,col:.5}},{swoosh:{ang:['m2',.12],len:['m1',.2]}}),
rack('Neon rain','Wet glass, spread colours, Tokyo light','light',
  {warp:{amt:.22,size:.7,speed:.7},disp:{amt:.3,ang:90,rad:.25},gel:{pal:1,amt:.75,own:.7,sky:.5},hal:{glow:1.3,rad:.7,warm:.3,knee:.25},grain:{amt:.42,size:1.4,col:.5}}),
rack('Uncoated lens','Ghosts, veils and soft corners','light',
  {focus:{amt:.28,edge:.85,breath:.3},flare:{str:.35,ang:35,ghost:.75,cut:.45,pal:2,tint:.55},hal:{glow:.75,rad:.85,warm:.7,knee:.35},leak:{amt:.12,speed:.3},stock:{type:3,amt:.6,con:1.15,sat:1.15,fade:.3}},{flare:{ghost:['m2',.25]}}),
rack('Sodium haze','Orange street light through mist','light',
  {focus:{amt:.2,edge:.2,breath:.5},gel:{pal:3,amt:.85,own:.45,sky:.55},hal:{glow:1.6,rad:.95,warm:.9,knee:.15},stock:{type:12,amt:.5,con:1.05,fade:.3},grain:{amt:.52,size:1.8,col:.3}}),
rack('Prism','Every edge split into a spectrum','light',
  {disp:{amt:.6,ang:25,rad:.45},hal:{glow:.9,rad:.6,warm:.2,knee:.3},stock:{type:3,amt:.5,con:1.1,sat:1.35,fade:.1},grain:{amt:.35,size:1.3,col:.5}},{disp:{ang:['m1',.4],amt:['m2',.2]}}),
// ---- trance and optical printing
rack('Kaleidoscope','Eight mirrors that turn very slowly','trance',
  {mirror:{mode:4,seg:8,ang:0,off:.12},disp:{amt:.2,rad:1},hal:{glow:.9,rad:.6,warm:.5,knee:.3},stock:{type:2,amt:.6,con:1.1,sat:1.15,fade:.15},grain:{amt:.38,size:1.4,col:.4}},{mirror:{ang:['m1',.5],off:['m2',.2]}}),
rack('Feedback tunnel','The picture falling into itself','trance',
  {echo:{trail:.68,zoom:.75,twist:.35,hue:.35},disp:{amt:.12,rad:1},stock:{type:8,amt:.3,con:1.3,sat:1.25,fade:.05},grain:{amt:.38,size:1.4,col:.4}},{echo:{twist:['m1',.35],zoom:['m2',.2]}}),
rack('Liquid light show','Oil and dye on an overhead projector','trance',
  {warp:{amt:.65,size:1.7,speed:.6},gel:{pal:10,amt:.7,own:.8,sky:.35},echo:{trail:.5,zoom:.1,hue:.15},hal:{glow:1,rad:.75,warm:.6,knee:.2},grain:{amt:.42,size:1.6,col:.4}},{warp:{amt:['m2',.25]}}),
rack('Solar etching','Highlights turned inside out, split by colour','trance',
  {rev:{amt:.85,pt:.45,split:.6},disp:{amt:.14,rad:.6},hal:{glow:.6,rad:.5,warm:.4,knee:.4},stock:{type:10,amt:.6,con:1.15,sat:1.2},grain:{amt:.5,size:1.5,col:.5}},{rev:{pt:['m2',.35]}}),
rack('Mirror hall','Folded, swept and folded again in the echo','trance',
  {swoosh:{len:.3,ang:90,bend:.2,hand:.2,keep:.15,burn:.1},mirror:{mode:3,seg:6,off:.05},echo:{trail:.38,zoom:.5,hue:.3},stock:{type:3,amt:.6,con:1.4,sat:1.35,fade:.05},hal:{glow:.45,rad:.6,warm:.5,knee:.5}},{mirror:{off:['m1',.25]}}),
// ---- television and signal
rack('Mission control','A monitor in a dark room, 1969','screen',
  {focus:{amt:.12,edge:.3},stock:{type:5,amt:.9,con:1.3,fade:.1},tv:{lines:.75,curve:.45,bleed:.1,track:.12},hal:{glow:1.1,rad:.6,warm:.05,knee:.2},grain:{amt:.42,size:1.3,col:0}}),
rack('Late night VHS','Smeared colour and a rolling band','screen',
  {disp:{amt:.18,ang:0,rad:0},tv:{lines:.35,curve:.15,bleed:.85,track:.5},stock:{type:1,amt:.5,con:.95,sat:1.35,fade:.35},hal:{glow:.6,rad:.5,warm:.4,knee:.3},grain:{amt:.4,size:1.5,col:.7}}),
rack('Signal lost','The last pictures before the probe went quiet','screen',
  {proj:{weave:.3,flick:.7,slip:.8},echo:{trail:.45,zoom:0,twist:0,hue:.5},disp:{amt:.42,ang:0,rad:0},tv:{lines:.8,curve:.3,bleed:.6,track:1},stock:{type:8,amt:.6,con:1.25,fade:.1},grain:{amt:.6,size:1.6,col:.5}},{disp:{amt:['m3',.35]}}),
];
