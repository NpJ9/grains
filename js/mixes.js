// First, twenty mixes built on the Bubble chamber picture. They began as random combinations, the best of which were kept and tuned.
// Their movers run in tempo: m1 over eight bars, m2 over four, m4 a pulse on every bar.
const IN_TEMPO=[{shape:0,sync:1,beats:32},{shape:1,sync:1,beats:16},{shape:2,sync:1,beats:4},{shape:3,sync:1,beats:4}];
const CHAMBER_REELS=[
reel('Rose window','Tracks folded into stained glass, a galaxy behind',[
  L('tracks',{a:.59,b:.83,c:.89,level:.94,size:.9,turn:-20,hue:-140,sat:.92,speed:.46,mir:5,seg:10,mang:-74.14,moff:-.09},{mang:['m1',.25],c:['m2',.3]},{seed:221}),
  L('galaxy',{a:.82,b:.32,c:.65,level:.23,size:1.35,turn:-20,hue:120,sat:1.01,speed:.52},{turn:['m1',.15]},{seed:308})],
  {hal:{glow:.71,rad:.52,warm:.78,knee:.15},stock:{type:1,amt:.55,con:1.09,fade:.3},dust:{dust:.36,scr:.43,hair:.14},grain:{amt:.5,size:1.67,col:.31},gate:{vig:.5},mirror:{mode:4,seg:12,ang:-57.06},leak:{amt:.22,hue:-90}},{hal:{glow:['m4',.12]}},IN_TEMPO),
reel('Cold light','Dotted tracks passing a pale blue orb',[
  L('tracks',{a:.26,b:.6,c:.69,level:1.04,size:1.28,turn:-20,hue:40,sat:.72,speed:.83},{turn:['m1',.05],x:['m2',.06]},{seed:145}),
  L('inner',{a:.62,b:.19,c:.65,level:.56,size:2.1,turn:90,hue:-60,sat:.63,speed:.49,mir:4,seg:12,mang:80.7,moff:.18},{size:['m1',.12],b:['m2',.3]},{blend:4,seed:5})],
  {hal:{glow:1.16,rad:.48,warm:.21,knee:.22},stock:{type:6,amt:.89,con:1.13,fade:.3},dust:{dust:.47,scr:.19,hair:.15},grain:{amt:.41,size:1.59,col:.02},gate:{vig:.35},focus:{amt:.23,edge:.65}},{},IN_TEMPO),
reel('Cyclotron','Particles wound up inside a turning zoom',[
  L('tracks',{a:.25,b:.55,c:.33,level:1.28,size:1.49,turn:180,hue:120,sat:.75,speed:1.26,mir:7,seg:10,mang:-36.11,moff:.11},{mang:['m1',.2]},{seed:151}),
  L('burst',{a:.54,b:.49,c:.83,level:.33,size:1.07,turn:180,hue:40,sat:1.24,speed:1.07,pal:11},{b:['m1',.3],a:['m2',.25]},{seed:307})],
  {hal:{glow:1.49,rad:.72,warm:.43,knee:.24},stock:{type:2,amt:.76,con:1.05,fade:.35},dust:{dust:.4,scr:.27,hair:.11},grain:{amt:.46,size:1.44,col:.36},gate:{vig:.34},gel:{pal:8,amt:.88,own:.62,sky:.19},disp:{amt:.19,rad:.13}},{disp:{amt:['m4',.15]}},IN_TEMPO),
reel('Strange attractor','Harmonic curves with tracks caught in the petals',[
  L('curves',{a:.63,b:.27,c:.23,level:.84,size:2.36,hue:-140,sat:1.29,speed:.68},{b:['m1',.35],c:['m2',.25]},{seed:381}),
  L('tracks',{a:.45,b:.27,c:.65,level:.54,size:1.79,hue:-60,sat:1.04,speed:.52,mir:3,seg:6,mang:-62.07,moff:.16},{mang:['m1',.2]},{blend:1,seed:70})],
  {hal:{glow:1.28,rad:.51,warm:.86,knee:.15},stock:{type:2,amt:.76,con:1.05,fade:.17},dust:{dust:.24,scr:.24,hair:.14},grain:{amt:.53,size:1.79,col:.22},gate:{vig:.4},warp:{amt:.22,size:1.8,speed:.4}},{},IN_TEMPO),
reel('Slipstream','Hoops and spirals in a river of coloured light',[
  L('passing',{a:.47,b:.38,c:.49,level:.38,size:2.18,turn:90,hue:170,sat:.78,speed:.67,mir:1,seg:10,mang:40.12,moff:-.24},{x:['m1',.1]},{seed:313}),
  L('whip',{a:.45,b:.39,c:.8,level:.84,size:1.63,sat:.81,speed:1.07,pal:8},{b:['m1',.3],a:['m2',.2]},{seed:84}),
  L('tracks',{a:.22,b:.77,c:.13,level:.63,size:.73,turn:90,hue:170,sat:.98,speed:1.22},{turn:['m1',.06]},{seed:286})],
  {hal:{glow:.74,rad:.66,warm:.66,knee:.21},stock:{type:2,amt:.61,con:1.18,fade:.29},dust:{dust:.41,scr:.34,hair:.17},grain:{amt:.43,size:1.53,col:0},gate:{vig:.49},leak:{amt:.24,hue:-90}},{},IN_TEMPO),
reel('Ultraviolet','Loose coils over a planet you can only just see',[
  L('tracks',{a:.76,b:.65,c:.19,level:1.03,size:1.58,turn:90,hue:120,sat:.68,speed:.97},{turn:['m1',.05],b:['m2',.15]},{seed:84}),
  L('planet',{a:.74,b:.47,c:.13,level:.31,size:1.7,turn:-20,hue:170,sat:.83,speed:.63},{c:['m1',.15]},{blend:1,seed:173})],
  {hal:{glow:1.45,rad:.5,warm:.21,knee:.25},stock:{type:10,amt:.87,con:1.02,fade:.23},dust:{dust:.37,scr:.18,hair:.1},grain:{amt:.53,size:1.79,col:.22},gate:{vig:.45},gel:{pal:6,amt:.79,own:.42,sky:.42}},{hal:{glow:['m4',.14]}},IN_TEMPO),
reel('Faraday cage','Lines and tracks bent into electric web',[
  L('nebula',{a:.37,b:.52,c:.61,level:.25,size:1.32,hue:40,sat:.81,speed:.71},{c:['m2',.3]},{seed:96}),
  L('lines',{a:.72,b:.22,c:.67,level:.95,size:1.08,turn:35,sat:1.05,speed:.99},{b:['m1',.25]},{seed:370}),
  L('tracks',{a:.73,b:.66,c:.19,level:.64,size:1.04,sat:.78,speed:.95},{b:['m1',.2]},{seed:195})],
  {hal:{glow:1.23,rad:.44,warm:.44,knee:.2},stock:{type:6,amt:.71,con:1.12,fade:.22},dust:{dust:.35,scr:.39,hair:.2},grain:{amt:.48,size:1.47,col:.01},gate:{vig:.35},warp:{amt:.33,size:1.87,speed:.4},mirror:{mode:3,seg:6,ang:69.44}},{mirror:{ang:['m1',.08]}},IN_TEMPO),
reel('Petrol station','Tracks drawn over a film of oil',[
  L('soundtrack',{a:.37,b:.21,c:.41,level:.17,size:1.39,sat:1.22,speed:1.21},{},{seed:202}),
  L('fringes',{a:.77,b:.6,c:.86,level:.88,size:1.68,hue:-140,sat:1.28,speed:1.11},{c:['m1',.3],b:['m2',.2]},{seed:326}),
  L('tracks',{a:.78,b:.6,c:.29,level:.54,size:.85,hue:-60,sat:.88,speed:1.14},{turn:['m1',.05]},{blend:1,seed:335})],
  {hal:{glow:.99,rad:.72,warm:.2,knee:.25},stock:{type:9,amt:.81,con:1.17,fade:.25},dust:{dust:.49,scr:.17,hair:.17},grain:{amt:.42,size:1.64,col:.36},gate:{vig:.42},leak:{amt:.37}},{},IN_TEMPO),
reel('Bathysphere','Looking down a long blue shaft',[
  L('tracks',{a:.51,b:.38,c:.46,level:1.17,size:1.55,hue:40,sat:.94,speed:.88},{turn:['m1',.08],c:['m2',.3]},{seed:140}),
  L('tunnel',{a:.78,b:.79,c:.34,level:.59,size:1.04,turn:35,hue:40,sat:1.21,speed:.84,pal:9,mir:3,seg:4,mang:-39.59,moff:-.1},{c:['m1',.3]},{blend:5,seed:152})],
  {hal:{glow:.94,rad:.58,warm:.56,knee:.29},stock:{type:6,amt:.86,con:1.15,fade:.17},dust:{dust:.23,scr:.19,hair:.17},grain:{amt:.41,size:1.36,col:.38},gate:{vig:.39},mirror:{mode:7,seg:12,ang:62.27}},{mirror:{ang:['m1',.12]}},IN_TEMPO),
reel('Ion trap','Mercury green rings that open and close',[
  L('tracks',{a:.75,b:.71,c:.24,level:1.05,size:1.48,turn:180,hue:40,sat:.98,speed:.7},{b:['m1',.25],x:['m2',.08]},{seed:223}),
  L('oil',{a:.58,b:.7,c:.45,level:.38,size:2.05,turn:-20,sat:1.37,speed:1.18,mir:6,seg:12,mang:-36.79,moff:.07},{c:['m1',.3]},{blend:1,seed:177})],
  {hal:{glow:1.22,rad:.45,warm:.31,knee:.11},stock:{type:10,amt:.66,con:1.02,fade:.29},dust:{dust:.31,scr:.32,hair:.17},grain:{amt:.44,size:1.73,col:.05},gate:{vig:.32},mirror:{mode:7,seg:8,ang:17.6},flare:{str:.31,ghost:.3},gel:{pal:4,amt:.81,own:.51,sky:.5}},{mirror:{ang:['m1',.1]}},IN_TEMPO),
reel('Capillaries','Tail lights and tracks tiled like something alive',[
  L('tracks',{a:.75,b:.62,c:.08,level:1.08,size:2.34,hue:40,sat:1.39,speed:.81},{b:['m1',.2]},{seed:284}),
  L('motorway',{a:.82,b:.6,c:.24,level:.57,size:1.32,sat:.64,speed:.82,pal:10},{b:['m1',.3]},{seed:179})],
  {hal:{glow:.88,rad:.53,warm:.76,knee:.24},stock:{type:4,amt:.86,con:1.18,fade:.29},dust:{dust:.4,scr:.32,hair:.24},grain:{amt:.53,size:1.76,col:.29},gate:{vig:.46},warp:{amt:.17,size:1.34,speed:.4},gel:{pal:5,amt:.59,own:.63,sky:.2},mirror:{mode:6,seg:4,ang:-41}},{mirror:{ang:['m1',.08]},hal:{glow:['m4',.12]}},IN_TEMPO),
reel('Under ice','Rays of blue through moving water',[
  L('tracks',{a:.45,b:.75,c:.08,level:.94,size:2.25,turn:90,hue:-60,sat:.6,speed:.87},{turn:['m1',.06]},{seed:334}),
  L('squiggle',{a:.29,b:.56,c:.87,level:.23,size:1.77,hue:120,sat:.67,speed:.89,pal:10},{b:['m2',.3]},{seed:27}),
  L('water',{a:.35,b:.31,c:.24,level:.32,size:1.11,turn:-20,hue:170,sat:.83,speed:1.27,mir:1,seg:12,mang:-12.05,moff:-.13},{a:['m2',.25]},{seed:190})],
  {hal:{glow:1.3,rad:.58,warm:.53,knee:.28},stock:{type:6,amt:.81,con:1.07,fade:.18},dust:{dust:.24,scr:.28,hair:.24},grain:{amt:.44,size:1.66,col:.35},gate:{vig:.31},mirror:{mode:7,seg:12,ang:9.55},echo:{trail:.56,zoom:-.11,twist:-.02,hue:.23}},{},IN_TEMPO),
reel('Kiln','Fire and tracks fired into a tile',[
  L('embers',{a:.57,b:.17,c:.75,level:.94,size:.92,turn:35,sat:1.34,speed:1.24},{a:['m4',.25],c:['m1',.2]},{seed:188}),
  L('tracks',{a:.84,b:.23,c:.8,level:.8,size:1.2,turn:90,hue:170,sat:1.15,speed:1.08,mir:3,seg:3,mang:-27.93,moff:.01},{mang:['m1',.15]},{blend:2,seed:218})],
  {hal:{glow:1.39,rad:.61,warm:.85,knee:.21},stock:{type:3,amt:.75,con:1.19,fade:.33},dust:{dust:.41,scr:.34,hair:.2},grain:{amt:.43,size:1.72,col:.15},gate:{vig:.36},mirror:{mode:6,seg:8,ang:42.78},focus:{amt:.2,edge:.31}},{mirror:{ang:['m1',.08]}},IN_TEMPO),
reel('Heavy element','Batik rings with fine tracks cutting across',[
  L('batik',{a:.22,b:.37,c:.21,level:.71,size:1.65,turn:-20,hue:-140,sat:1.02,speed:1.12},{b:['m1',.3],turn:['m1',.05]},{seed:356}),
  L('tracks',{a:.64,b:.51,c:.45,level:.7,size:1.75,turn:90,hue:170,sat:.95,speed:.42},{turn:['m1',-.05],b:['m2',.15]},{blend:1,seed:44})],
  {hal:{glow:1.35,rad:.43,warm:.62,knee:.15},stock:{type:10,amt:.56,con:1.17,fade:.15},dust:{dust:.21,scr:.27,hair:.17},grain:{amt:.52,size:1.59,col:.38},gate:{vig:.37},disp:{amt:.23,rad:.26}},{},IN_TEMPO),
reel('Andromeda, printed wrong','A galaxy turned inside out in the darkroom',[
  L('galaxy',{a:.47,b:.38,c:.84,level:.74,size:1.43,sat:1.1,speed:.56},{turn:['m1',.08],c:['m2',.4]},{seed:293}),
  L('tracks',{a:.22,b:.62,c:.59,level:.83,size:.89,sat:1.4,speed:1.21},{x:['m2',.08]},{blend:4,seed:80})],
  {hal:{glow:1.26,rad:.66,warm:.22,knee:.16},stock:{type:6,amt:.6,con:1.1,fade:.16},dust:{dust:.42,scr:.37,hair:.11},grain:{amt:.42,size:1.4,col:.15},gate:{vig:.42},rev:{amt:.72,pt:.44,split:.42},disp:{amt:.24,rad:.57},warp:{amt:.13,size:.81,speed:.4}},{rev:{pt:['m1',.15]}},IN_TEMPO),
reel('Colour bars','Tracks across the brightest strips of the spectrum',[
  L('spectra',{a:.38,b:.62,c:.79,level:.88,size:1.65,turn:180,hue:40,sat:1.39,speed:.86},{x:['m1',.12],c:['m2',.2]},{seed:37}),
  L('tracks',{a:.36,b:.79,c:.51,level:.85,size:1.88,sat:.97,speed:.81},{turn:['m1',.06]},{seed:51})],
  {hal:{glow:1.25,rad:.43,warm:.64,knee:.29},stock:{type:10,amt:.82,con:1.08,fade:.3},dust:{dust:.36,scr:.33,hair:.24},grain:{amt:.45,size:1.3,col:.19},gate:{vig:.3},swoosh:{len:.25,ang:54.31,bend:-.29,keep:.58},focus:{amt:.17,edge:.67}},{swoosh:{len:['m4',.12]}},IN_TEMPO),
reel('Magnetic north','Northern lights with charged rain going through',[
  L('tracks',{a:.34,b:.8,c:.14,level:1.13,size:1.21,turn:-20,sat:1.32,speed:.98},{b:['m1',.15],x:['m2',.06]},{seed:72}),
  L('aurora',{a:.5,b:.3,c:.52,level:.51,size:1.57,turn:-20,hue:40,sat:.7,speed:.44},{a:['m2',.3],c:['m1',.3]},{blend:2,seed:204}),
  L('water',{a:.48,b:.34,c:.82,level:.2,size:1.15,turn:180,hue:-60,sat:.67,speed:.62},{b:['m2',.2]},{seed:398})],
  {hal:{glow:1.07,rad:.54,warm:.35,knee:.3},stock:{type:12,amt:.67,con:1.11,fade:.28},dust:{dust:.42,scr:.28,hair:.19},grain:{amt:.47,size:1.61,col:.28},gate:{vig:.39},disp:{amt:.3,rad:.2},leak:{amt:.36,hue:-90},rev:{amt:.5,pt:.56,split:.01}},{},IN_TEMPO),
reel('Contour map','Copper lines around tracks, like a survey of nowhere',[
  L('bokeh',{a:.29,b:.78,c:.63,level:.16,size:2.1,sat:.97,speed:.52},{},{seed:287}),
  L('whip',{a:.21,b:.75,c:.47,level:.79,size:1,sat:1.07,speed:.76,pal:0,mir:1,seg:4,mang:34.85,moff:.1},{b:['m1',.35],mang:['m1',.1]},{seed:367}),
  L('tracks',{a:.54,b:.71,c:.7,level:.75,size:.98,sat:.99,speed:.73},{turn:['m1',.04]},{seed:32})],
  {hal:{glow:.79,rad:.59,warm:.28,knee:.29},stock:{type:12,amt:.82,con:1.12,fade:.3},dust:{dust:.49,scr:.33,hair:.21},grain:{amt:.5,size:1.7,col:.06},gate:{vig:.3},leak:{amt:.43},gel:{pal:7,amt:.78,own:.77,sky:.49}},{},IN_TEMPO),
reel('Marigold','Hand-painted petals with a slow gold afterimage',[
  L('painted',{a:.55,b:.54,c:.87,level:.86,size:2.25,turn:90,hue:40,sat:.97,speed:.96,mir:4,seg:10,mang:10.23,moff:.15},{mang:['m1',.2],c:['m2',.12]},{seed:306}),
  L('tracks',{a:.31,b:.72,c:.45,level:.58,size:1.16,turn:90,hue:170,sat:1.18,speed:.46},{turn:['m1',.08]},{blend:5,seed:73})],
  {hal:{glow:1.36,rad:.52,warm:.59,knee:.19},stock:{type:12,amt:.66,con:1.02,fade:.33},dust:{dust:.47,scr:.21,hair:.2},grain:{amt:.53,size:1.75,col:.31},gate:{vig:.48},echo:{trail:.69,zoom:-.01,twist:.04,hue:.14},leak:{amt:.33}},{},IN_TEMPO),
reel('Coronal discharge','Lightning over a dark sun',[
  L('tracks',{a:.52,b:.5,c:.69,level:.96,size:1.99,sat:1.23,speed:.71},{b:['m2',.2],turn:['m1',.04]},{seed:15}),
  L('eclipse',{a:.32,b:.27,c:.57,level:.5,size:2.44,sat:1.29,speed:1.21},{b:['m1',.3],c:['m4',.4]},{blend:4,seed:270})],
  {hal:{glow:1.02,rad:.66,warm:.64,knee:.25},stock:{type:12,amt:.63,con:1.17,fade:.25},dust:{dust:.34,scr:.39,hair:.11},grain:{amt:.45,size:1.36,col:.16},gate:{vig:.4},warp:{amt:.29,size:.83,speed:.4}},{hal:{glow:['m4',.15]}},IN_TEMPO),
];
CHAMBER_REELS.forEach(r=>r.group='chamber');
REELS.push(...CHAMBER_REELS);

// Experiments: any pictures, any blend, effects in any order. Unlike the others they are wired to the sound by hand:
// bass, mids, highs, hit and level move them, and m1 to m4 drift in tempo, so they also live in silence.
const lab=(order,...a)=>{ const r=reel(...a,IN_TEMPO), first=order.split(' '); r.fx=[...first.map(id=>r.fx.find(f=>f.id===id)),...r.fx.filter(f=>!first.includes(f.id))]; return r; };
const LAB_REELS=[
lab('echo tv disp','Solar pool','A sun sunk in bright water. The bass makes it breathe',[
  L('spectra',{a:.76,b:.78,c:.14,level:.39,size:.81,hue:170,sat:1.01,speed:.87,mir:4,seg:12,mang:-51.6,moff:-.11},{size:['bass',.12],mang:['m1',.2],level:['m2',.03]},{seed:0}),
  L('water',{a:.39,b:.44,c:.19,level:.31,size:.71,sat:1.47,speed:.47},{b:['mids',.5],a:['m2',.2],level:['m2',.03]},{blend:4,seed:323})],
  {echo:{trail:.55,zoom:.24,twist:.03,hue:.36},tv:{lines:.48,curve:.25,bleed:.26,track:.2},disp:{amt:.25,rad:.63},hal:{glow:.8,rad:.52,warm:.1,knee:.19},stock:{type:2,amt:.55,con:1.09,fade:.13},dust:{dust:.22,scr:.38,hair:.26},grain:{amt:.48,size:1.69,col:.05},gate:{vig:.33}},{hal:{glow:['m2',.05]},echo:{zoom:['hit',.2]}}),
lab('rev focus tv','Test card','A wheel of colour that will not tune in',[
  L('curves',{a:.5,b:.36,c:.39,level:1.04,size:1.2,turn:180,hue:-140,sat:1.15,speed:.85},{b:['mids',.4],turn:['m1',.15]},{seed:206}),
  L('lines',{a:.77,b:.88,c:.11,level:.61,size:.67,sat:1.32,speed:.69,mir:7,seg:12,mang:31.1,moff:-.02},{a:['m2',.2]},{blend:4,seed:372})],
  {rev:{amt:.68,pt:.63,split:.63},focus:{amt:.29,edge:.54},tv:{lines:.23,curve:.11,bleed:.26,track:.29},hal:{glow:.88,rad:.54,warm:.26,knee:.12},stock:{type:3,amt:.53,con:1.11,fade:.18},dust:{dust:.45,scr:.25,hair:.16},grain:{amt:.55,size:1.51,col:.38},gate:{vig:.4}},{tv:{track:['hit',.7]},rev:{pt:['bass',.25]}}),
lab('mirror rev flare','Circuit bent','Your sound drawn as a square, folded round a galaxy',[
  L('soundtrack',{a:.6,b:.1,c:.15,level:.74,size:2.01,turn:180,hue:170,sat:.91,speed:.91},{b:['m2',.3],level:['m2',.03]},{seed:375}),
  L('galaxy',{a:.4,b:.32,c:.38,level:.7,size:1.68,turn:180,hue:-140,sat:1.47,speed:.61},{size:['bass',.15],turn:['m1',.2],level:['m2',.03]},{blend:4,seed:58})],
  {mirror:{mode:4,seg:4,ang:-75.73,off:-.08},rev:{amt:.63,pt:.64,split:.26},flare:{str:.56,ghost:.32},hal:{glow:.69,rad:.49,warm:.24,knee:.21},stock:{type:2,amt:.65,con:1.22,fade:.26},dust:{dust:.22,scr:.19,hair:.27},grain:{amt:.48,size:1.45,col:.25},gate:{vig:.45}},{hal:{glow:['m2',.05]},mirror:{ang:['m1',.12]},flare:{str:['highs',.6]}}),
lab('leak rev','Emerald star','Wires and neon in a green dark',[
  L('lines',{a:.28,b:.84,c:.9,level:.84,size:1.28,turn:40,sat:1.39,speed:.87,mir:4,seg:6,mang:-49.02,moff:.12},{b:['bass',.35],mang:['m1',.12]},{seed:348}),
  L('neon',{a:.64,b:.82,c:.84,level:.48,size:.56,turn:90,hue:-140,sat:.71,speed:.62},{a:['hit',.7]},{blend:5,seed:215})],
  {leak:{amt:.29,hue:120},rev:{amt:.53,pt:.51,split:.63},hal:{glow:.98,rad:.45,warm:.66,knee:.33},stock:{type:10,amt:.65,con:1.23,fade:.17},dust:{dust:.16,scr:.38,hair:.05},grain:{amt:.49,size:1.61,col:.32},gate:{vig:.45}},{rev:{pt:['m2',.15]}}),
lab('disp swoosh','Taxi window','City rain dragged sideways by every hit',[
  L('inner',{a:.2,b:.33,c:.91,level:1.12,size:.6,hue:-140,sat:1.08,speed:.32},{a:['bass',.4]},{seed:255}),
  L('bokeh',{a:.4,b:.77,c:.29,level:.53,size:1.17,sat:1.07,speed:1.38},{a:['m1',.2]},{blend:4,seed:87}),
  L('whip',{a:.37,b:.61,c:.22,level:.38,size:3.03,turn:-25,hue:120,sat:.99,speed:.32,pal:4,mir:4,seg:5,mang:-80.81,moff:-.06},{b:['m2',.2]},{blend:4,seed:334})],
  {disp:{amt:.41,rad:.51},swoosh:{len:.39,ang:-62.72,bend:-.02,keep:.69},hal:{glow:1.14,rad:.72,warm:.47,knee:.26},stock:{type:10,amt:.46,con:1.18,fade:.21},dust:{dust:.19,scr:.34,hair:.16},grain:{amt:.42,size:1.67,col:.25},gate:{vig:.41}},{swoosh:{len:['hit',.5]},disp:{amt:['highs',.4]}}),
lab('flare','Seed head','Spiral dots inside a spinning zoom',[
  L('burst',{a:.57,b:.64,c:.63,level:.48,size:3.63,hue:-140,sat:.7,speed:.65,pal:7},{a:['hit',.4],b:['m1',.3],level:['m2',.03]},{seed:252}),
  L('moon',{a:.89,b:.2,c:.4,level:.36,size:1.86,turn:180,hue:-140,sat:1.42,speed:1.33},{level:['m2',.03]},{blend:5,seed:235}),
  L('dots',{a:.65,b:.5,c:.17,level:.45,size:3.32,turn:40,hue:170,sat:1.16,speed:.85},{b:['bass',.55],c:['m2',.3],level:['m2',.03]},{seed:294})],
  {flare:{str:.65,ghost:.48},hal:{glow:.63,rad:.55,warm:.29,knee:.11},stock:{type:5,amt:.66,con:1.07,fade:.12},dust:{dust:.37,scr:.15,hair:.13},grain:{amt:.55,size:1.55,col:.07},gate:{vig:.5}},{hal:{glow:['m2',.05]},flare:{str:['highs',.5]}}),
lab('rev disp','Loom','Threads of colour, woven tighter by the bass',[
  L('whip',{a:.85,b:.25,c:.91,level:1,size:2.27,turn:90,sat:1.02,speed:1.24,pal:9,mir:2,seg:12,mang:-47.54,moff:-.29},{b:['bass',.4]},{seed:136}),
  L('curves',{a:.26,b:.63,c:.57,level:.52,size:2.72,turn:90,hue:-60,sat:1.48,speed:1.24,mir:4,seg:6,mang:83.85,moff:.27},{b:['m1',.3]},{blend:4,seed:335}),
  L('lines',{a:.51,b:.54,c:.22,level:.47,size:.83,sat:.61,speed:.69,mir:4,seg:12,mang:-81.55,moff:.27},{a:['m2',.2]},{blend:5,seed:190})],
  {rev:{amt:.9,pt:.53,split:.6},disp:{amt:.33,rad:.15},hal:{glow:1.29,rad:.57,warm:.59,knee:.14},stock:{type:10,amt:.67,con:1.17,fade:.13},dust:{dust:.34,scr:.17,hair:.12},grain:{amt:.5,size:1.62,col:.09},gate:{vig:.41}},{disp:{amt:['hit',.6]}}),
lab('flare focus swoosh','Acid rain','Green city light coming down in sheets',[
  L('inner',{a:.42,b:.44,c:.56,level:1.13,size:.99,turn:-25,hue:170,sat:.71,speed:.36},{a:['bass',.35]},{seed:377}),
  L('tunnel',{a:.39,b:.76,c:.72,level:.9,size:1.2,hue:120,sat:.87,speed:.84,pal:2,mir:5,seg:5,mang:-47.5,moff:.18},{a:['m2',.2],b:['m1',.2]},{blend:3,seed:38})],
  {flare:{str:.47,ghost:.54},focus:{amt:.14,edge:.78},swoosh:{len:.63,ang:-64.18,bend:.4,keep:.68},hal:{glow:1.01,rad:.76,warm:.72,knee:.2},stock:{type:12,amt:.57,con:1.01,fade:.29},dust:{dust:.24,scr:.3,hair:.12},grain:{amt:.51,size:1.8,col:.13},gate:{vig:.37}},{swoosh:{len:['hit',.4],ang:['m1',.06]}}),
lab('warp','Synapse','Lightning running between soft islands',[
  L('orbs',{a:.61,b:.54,c:.13,level:1.12,size:1.06,hue:170,sat:.61,speed:1.19},{size:['m1',.05]},{seed:18}),
  L('orbits',{a:.87,b:.87,c:.35,level:.76,size:1.43,hue:170,sat:1.13,speed:.41},{b:['mids',.4],size:['bass',.14]},{blend:1,seed:179})],
  {warp:{amt:.53,size:1.65,speed:.21},hal:{glow:.92,rad:.73,warm:.49,knee:.11},stock:{type:3,amt:.83,con:1.17,fade:.19},dust:{dust:.16,scr:.18,hair:.18},grain:{amt:.56,size:1.75,col:.38},gate:{vig:.49}},{warp:{amt:['bass',.3]},hal:{glow:['hit',.5]}}),
lab('leak disp flare','Highway to the sun','Tail lights pouring out of a magenta glare',[
  L('motorway',{a:.52,b:.68,c:.08,level:.74,size:1.67,sat:1.01,speed:.88,pal:0},{a:['level',.5],b:['m1',.2],level:['m2',.03]},{seed:379}),
  L('inner',{a:.45,b:.31,c:.41,level:.54,size:1.75,turn:-25,sat:1.39,speed:1.31},{a:['bass',.45],b:['m2',.3],level:['m2',.03]},{blend:4,seed:274})],
  {leak:{amt:.45,hue:-90},disp:{amt:.4,rad:.44},flare:{str:.49,ghost:.55},hal:{glow:1.06,rad:.64,warm:.51,knee:.25},stock:{type:2,amt:.46,con:1.24,fade:.21},dust:{dust:.29,scr:.34,hair:.24},grain:{amt:.5,size:1.63,col:.07},gate:{vig:.39}},{hal:{glow:['m2',.05]},flare:{str:['highs',.5]}}),
lab('swoosh warp','Jellyfish','Loops of light blooming over a night sea',[
  L('snaps',{a:.41,b:.85,c:.59,level:1.11,size:.7,turn:180,hue:170,sat:.63,speed:.5,pal:10},{a:['hit',.5],b:['m1',.3]},{seed:347}),
  L('moon',{a:.64,b:.21,c:.25,level:.4,size:2.41,hue:120,sat:1.38,speed:1.31},{x:['m1',.1]},{seed:125})],
  {swoosh:{len:.4,ang:63.35,bend:-.77,keep:.68},warp:{amt:.18,size:1.08,speed:.67},hal:{glow:.8,rad:.73,warm:.27,knee:.25},stock:{type:10,amt:.87,con:1.04,fade:.32},dust:{dust:.22,scr:.11,hair:.23},grain:{amt:.47,size:1.69,col:.35},gate:{vig:.39}},{warp:{amt:['bass',.35]},swoosh:{ang:['m1',.08]}}),
lab('mirror tv warp','Third eye','Hot pink and blue, staring back',[
  L('ghosts',{a:.83,b:.22,c:.3,level:1.12,size:3.35,hue:-60,sat:.72,speed:1.21,pal:5},{size:['m1',.08]},{seed:196}),
  L('painted',{a:.44,b:.24,c:.86,level:.6,size:3.63,turn:-25,hue:-60,sat:1.14,speed:.66,mir:4,seg:12,mang:7.61,moff:.21},{mang:['m1',.15]},{blend:2,seed:219}),
  L('inner',{a:.54,b:.58,c:.22,level:.91,size:1.27,turn:40,hue:-60,sat:.98,speed:.66},{a:['bass',.5],b:['m2',.3]},{blend:2,seed:92})],
  {mirror:{mode:2,seg:4,ang:-6.09,off:-.26},tv:{lines:.42,curve:.29,bleed:.42,track:.32},warp:{amt:.41,size:.99,speed:.47},hal:{glow:.84,rad:.73,warm:.4,knee:.34},stock:{type:2,amt:.6,con:1.15,fade:.3},dust:{dust:.38,scr:.31,hair:.12},grain:{amt:.48,size:1.36,col:.21},gate:{vig:.41}},{warp:{amt:['mids',.3]},tv:{track:['hit',.6]}}),
lab('warp','Peacock','Concentric feathers with squiggles let loose on top',[
  L('whip',{a:.43,b:.79,c:.6,level:.99,size:.65,sat:.89,speed:.58,pal:7,mir:5,seg:8,mang:26.34,moff:-.07},{b:['bass',.4]},{seed:213}),
  L('squiggle',{a:.47,b:.33,c:.64,level:.52,size:2.29,turn:180,hue:45,sat:1.14,speed:.35,pal:9},{b:['mids',.4]},{blend:2,seed:354}),
  L('tunnel',{a:.36,b:.43,c:.92,level:.52,size:.69,turn:40,hue:45,sat:1.29,speed:.94,pal:1},{c:['m1',.3]},{seed:224})],
  {warp:{amt:.17,size:1.1,speed:.31},hal:{glow:.92,rad:.41,warm:.19,knee:.32},stock:{type:10,amt:.78,con:1.09,fade:.2},dust:{dust:.21,scr:.39,hair:.23},grain:{amt:.4,size:1.69,col:.26},gate:{vig:.3}},{warp:{amt:['m2',.2]},hal:{glow:['hit',.45]}}),
lab('echo disp','Event horizon','Star trails wound into the middle by a slow echo',[
  L('galaxy',{a:.49,b:.74,c:.93,level:.88,size:.65,turn:90,hue:170,sat:.91,speed:1.05},{c:['bass',.7],turn:['m1',.12]},{seed:220}),
  L('nebula',{a:.41,b:.85,c:.83,level:.95,size:1.23,hue:170,sat:.84,speed:.65},{c:['m2',.3]},{blend:5,seed:336})],
  {echo:{trail:.7,zoom:-.41,twist:-.49,hue:.39},disp:{amt:.18,rad:.79},hal:{glow:.83,rad:.73,warm:.42,knee:.12},stock:{type:3,amt:.82,con:1.25,fade:.25},dust:{dust:.32,scr:.36,hair:.22},grain:{amt:.51,size:1.62,col:.31},gate:{vig:.45}},{echo:{twist:['m1',.3],zoom:['hit',.25]}}),
lab('warp','Storm cell','Lightning caught inside blue cloud',[
  L('embers',{a:.25,b:.43,c:.09,level:.9,size:2.08,turn:40,hue:-140,sat:1.41,speed:.51},{b:['hit',.8],a:['bass',.4]},{seed:295}),
  L('water',{a:.31,b:.61,c:.27,level:.74,size:3.22,turn:180,sat:1.11,speed:.53},{b:['m1',.3]},{seed:292})],
  {warp:{amt:.54,size:.46,speed:.27},hal:{glow:.61,rad:.52,warm:.3,knee:.14},stock:{type:1,amt:.7,con:1.18,fade:.25},dust:{dust:.39,scr:.24,hair:.09},grain:{amt:.51,size:1.71,col:.26},gate:{vig:.45}},{warp:{amt:['m2',.25]},hal:{glow:['hit',.6]}}),
lab('focus','Lilac engine','A violet turbine with lamps in its blades',[
  L('tunnel',{a:.43,b:.81,c:.14,level:.92,size:1.67,sat:1.24,speed:1.31,pal:8,mir:4,seg:6,mang:57.14,moff:.04},{a:['bass',.35],mang:['m1',.2]},{seed:234}),
  L('planet',{a:.89,b:.64,c:.85,level:.85,size:3.53,hue:-140,sat:1.36,speed:1.23,mir:7,seg:3,mang:-19.15,moff:-.24},{size:['m1',.06]},{blend:4,seed:357})],
  {focus:{amt:.13,edge:.38},hal:{glow:.93,rad:.55,warm:.13,knee:.32},stock:{type:11,amt:.59,con:1.02,fade:.25},dust:{dust:.16,scr:.21,hair:.26},grain:{amt:.44,size:1.7,col:.1},gate:{vig:.45}},{hal:{glow:['m4',.2]}}),
lab('rev','Oil slick galaxy','Every colour at once, pouring down the plughole',[
  L('galaxy',{a:.26,b:.21,c:.77,level:.86,size:3.16,turn:180,sat:1.18,speed:.85},{turn:['m1',.2],c:['bass',.5],level:['m2',.03]},{seed:195}),
  L('motorway',{a:.71,b:.34,c:.31,level:.59,size:.63,hue:120,sat:.94,speed:.99,pal:3,mir:4,seg:5,mang:59.07,moff:-.15},{a:['hit',.4],level:['m2',.03]},{blend:4,seed:33})],
  {rev:{amt:.87,pt:.38,split:.1},hal:{glow:.79,rad:.49,warm:.5,knee:.29},stock:{type:12,amt:.58,con:1.24,fade:.25},dust:{dust:.21,scr:.29,hair:.2},grain:{amt:.44,size:1.89,col:.25},gate:{vig:.31}},{hal:{glow:['m2',.05]},rev:{pt:['m2',.18]}}),
lab('swoosh focus mirror','Voltage','Pink lightning folded into a flower',[
  L('stars',{a:.85,b:.47,c:.8,level:.72,size:1.54,turn:180,hue:-60,sat:1.45,speed:.39,mir:8,seg:6,mang:76.25,moff:.04},{a:['m2',.15],level:['m2',.03]},{seed:160}),
  L('motorway',{a:.59,b:.11,c:.81,level:.52,size:3.35,turn:180,sat:1.25,speed:.42,pal:6},{b:['bass',.4],level:['m2',.03]},{blend:3,seed:49}),
  L('eclipse',{a:.24,b:.76,c:.63,level:.41,size:3.35,turn:90,hue:170,sat:.84,speed:.6},{b:['mids',.4],level:['m2',.03]},{blend:4,seed:212})],
  {swoosh:{len:.56,ang:-24.87,bend:-.06,keep:.26},focus:{amt:.17,edge:.46},mirror:{mode:4,seg:3,ang:-89.98,off:.25},hal:{glow:.96,rad:.72,warm:.38,knee:.3},stock:{type:10,amt:.6,con:1.03,fade:.33},dust:{dust:.26,scr:.18,hair:.1},grain:{amt:.47,size:1.32,col:.19},gate:{vig:.41}},{hal:{glow:['m2',.05]},mirror:{ang:['m1',.1]},swoosh:{len:['hit',.35]}}),
lab('flare warp focus','Moonrise, wrong planet','Airbrushed spheres sliding behind a cut-out eclipse',[
  L('eclipse',{a:.79,b:.18,c:.57,level:.88,size:1.77,turn:40,hue:-60,sat:1.02,speed:.45,mir:4,seg:3,mang:-37.83,moff:-.3},{c:['hit',.8],b:['bass',.4]},{seed:3}),
  L('orbs',{a:.44,b:.18,c:.63,level:.82,size:3.63,hue:-60,sat:.67,speed:.42},{size:['m1',.1]},{blend:2,seed:149})],
  {flare:{str:.35,ghost:.35},warp:{amt:.31,size:2.36,speed:.42},focus:{amt:.28,edge:.74},hal:{glow:.61,rad:.46,warm:.82,knee:.26},stock:{type:10,amt:.51,con:1.13,fade:.2},dust:{dust:.28,scr:.38,hair:.15},grain:{amt:.51,size:1.61,col:.23},gate:{vig:.44}},{warp:{amt:['bass',.3]}}),
lab('mirror','Tapestry','A corridor of light woven into a carpet',[
  L('corridor',{a:.88,b:.24,c:.64,level:.83,size:1.05,turn:180,hue:170,sat:1.35,speed:1.01},{b:['bass',.4],c:['m1',.4]},{seed:98}),
  L('whip',{a:.34,b:.44,c:.43,level:.74,size:.63,hue:170,sat:1.34,speed:1.22,pal:7,mir:6,seg:4,mang:73.36,moff:.19},{a:['m2',.3]},{seed:91})],
  {mirror:{mode:7,seg:12,ang:57.23,off:.06},hal:{glow:.93,rad:.74,warm:.61,knee:.3},stock:{type:1,amt:.81,con:1.11,fade:.12},dust:{dust:.24,scr:.17,hair:.14},grain:{amt:.53,size:1.63,col:.12},gate:{vig:.35}},{mirror:{ang:['m1',.08],off:['m2',.1]}}),
lab('flare','Laser floor','Beams from the back of the club, lamps under your feet',[
  L('motorway',{a:.32,b:.2,c:.86,level:.99,size:2.08,turn:180,hue:170,sat:1.44,speed:1.19,pal:1},{a:['level',.5],c:['m2',.3]},{seed:142}),
  L('console',{a:.44,b:.31,c:.61,level:.47,size:2.97,hue:120,sat:.91,speed:1.12},{a:['hit',.8]},{blend:2,seed:70}),
  L('beam',{a:.7,b:.73,c:.17,level:.85,size:.76,turn:40,hue:45,sat:.76,speed:.45},{b:['bass',.5]},{blend:5,seed:348})],
  {flare:{str:.57,ghost:.42},hal:{glow:.96,rad:.43,warm:.28,knee:.21},stock:{type:8,amt:.78,con:1.1,fade:.34},dust:{dust:.37,scr:.26,hair:.09},grain:{amt:.41,size:1.52,col:.21},gate:{vig:.31}},{flare:{str:['highs',.6]}}),
lab('mirror disp','Northern star','Night traffic folded into a snowflake',[
  L('whip',{a:.54,b:.3,c:.54,level:1.1,size:1.46,turn:180,hue:-60,sat:1.45,speed:1.35,pal:4},{b:['bass',.3]},{seed:182}),
  L('silk',{a:.2,b:.28,c:.7,level:.87,size:3.6,turn:90,hue:45,sat:.68,speed:.87,pal:6,mir:5,seg:3,mang:51.62,moff:-.26},{b:['m2',.3]},{blend:5,seed:240})],
  {mirror:{mode:4,seg:8,ang:-47.56,off:.12},disp:{amt:.28,rad:.05},hal:{glow:1.16,rad:.68,warm:.66,knee:.18},stock:{type:10,amt:.75,con:1.22,fade:.24},dust:{dust:.16,scr:.19,hair:.23},grain:{amt:.43,size:1.34,col:.35},gate:{vig:.36}},{mirror:{ang:['m1',.15]},disp:{amt:['hit',.5]}}),
lab('echo disp rev','Radioactive','A green sun, eaten away from the inside',[
  L('sun',{a:.38,b:.59,c:.43,level:.8,size:1.15,hue:170,sat:1.4,speed:.52},{c:['bass',.45],b:['m2',.3],level:['m2',.03]},{seed:330}),
  L('night',{a:.73,b:.8,c:.81,level:.29,size:2.2,hue:45,sat:.95,speed:1.3,mir:1,seg:12,mang:6.13,moff:-.1},{b:['m1',.2],level:['m2',.03]},{blend:5,seed:363}),
  L('hills',{a:.9,b:.31,c:.62,level:.47,size:.74,turn:180,hue:120,sat:.65,speed:1.16},{a:['m2',.2],level:['m2',.03]},{blend:5,seed:14})],
  {echo:{trail:.8,zoom:.1,twist:-.11,hue:.05},disp:{amt:.36,rad:.95},rev:{amt:.61,pt:.55,split:.53},hal:{glow:.7,rad:.7,warm:.49,knee:.31},stock:{type:0,amt:.62,con:1.08,fade:.22},dust:{dust:.18,scr:.32,hair:.23},grain:{amt:.53,size:1.7,col:.27},gate:{vig:.3}},{hal:{glow:['m2',.05]},rev:{pt:['m1',.12]},echo:{zoom:['hit',.25]}}),
lab('warp rev','Broken monitor','Three colours sliding off the screen',[
  L('forms',{a:.53,b:.47,c:.36,level:1.03,size:1.58,turn:90,hue:-60,sat:.83,speed:1.28},{b:['m1',.3],c:['m2',.3]},{seed:254}),
  L('spectra',{a:.77,b:.89,c:.75,level:.61,size:1.26,sat:1.44,speed:.58},{b:['bass',.4],a:['m2',.2]},{blend:2,seed:241})],
  {warp:{amt:.52,size:1.7,speed:.37},rev:{amt:.54,pt:.63,split:.7},hal:{glow:.82,rad:.49,warm:.21,knee:.22},stock:{type:10,amt:.54,con:1.01,fade:.14},dust:{dust:.39,scr:.13,hair:.27},grain:{amt:.5,size:1.87,col:.28},gate:{vig:.43}},{warp:{amt:['hit',.5]}}),
];
LAB_REELS.forEach(r=>r.group='lab');
REELS.push(...LAB_REELS);

// More experiments: relatives of Jellyfish, Synapse, Taxi window, Solar pool, Radioactive and Broken monitor, with the pictures in scenes-lab.js, and a few that wandered off.
const LAB_MORE=[
lab('disp','Deep-sea lightning','Jellyfish drifting through a thunderstorm',[
  L('medusa',{a:.39,b:.7,c:.82,level:.94,size:1.26,hue:120,sat:1.44,speed:1.07,pal:8},{a:['bass',.55],b:['mids',.3]},{seed:139}),
  L('nerves',{a:.64,b:.36,c:.37,level:.43,size:1.26,sat:1.1,speed:.94,pal:4},{a:['hit',.6],b:['mids',.25]},{blend:2,seed:107})],
  {disp:{amt:.5,rad:.53},hal:{glow:.93,rad:.63,warm:.42,knee:.13},stock:{type:2,amt:.84,con:1.22,fade:.19},dust:{dust:.22,scr:.19,hair:.2},grain:{amt:.46,size:1.5,col:.08},gate:{vig:.42}},{disp:{amt:['hit',.5]}}),
lab('disp','Medusa','One green jellyfish against a wall of red cells. She swims on the bass',[
  L('medusa',{a:.74,b:.73,c:.15,level:1.02,size:1.62,turn:40,hue:120,sat:1.4,speed:.79,pal:5},{a:['bass',.65],b:['mids',.4]},{seed:307}),
  L('reactor',{a:.42,b:.6,c:.76,level:.4,size:1.39,turn:-25,sat:.79,speed:1.01,pal:0,mir:4,seg:8,mang:89.12,moff:.19},{a:['level',.4]},{blend:2,seed:101})],
  {disp:{amt:.25,rad:.48},hal:{glow:.96,rad:.64,warm:.14,knee:.22},stock:{type:9,amt:.53,con:1.22,fade:.19},dust:{dust:.3,scr:.24,hair:.2},grain:{amt:.5,size:1.37,col:.03},gate:{vig:.33}},{disp:{amt:['highs',.4]}}),
lab('disp gel','Aquarium after closing','Lilac jellyfish, and headlights through the blinds',[
  L('medusa',{a:.28,b:.71,c:.67,level:.96,size:2.44,turn:180,hue:-140,sat:1.09,speed:.81,pal:2},{a:['bass',.55],b:['mids',.3]},{seed:155}),
  L('passing',{a:.56,b:.35,c:.78,level:.64,size:1.27,hue:-60,sat:1.28,speed:1.29},{c:['level',.2]},{blend:2,seed:300})],
  {disp:{amt:.29,rad:.41},gel:{pal:3,amt:.62,own:.82,sky:.27},hal:{glow:.94,rad:.41,warm:.44,knee:.29},stock:{type:11,amt:.73,con:1.11,fade:.13},dust:{dust:.26,scr:.3,hair:.23},grain:{amt:.41,size:1.69,col:.05},gate:{vig:.38}},{disp:{amt:['m2',.15]}}),
lab('warp','Grey matter','Pale worlds wired together. Every hit is a thought',[
  L('orbs',{a:.5,b:.83,c:.16,level:1.01,size:1,sat:.61,speed:1.19},{size:['m1',.05],level:['m2',.03]},{seed:22}),
  L('nerves',{a:.71,b:.57,c:.55,level:.68,size:2.39,sat:1.12,speed:1.23,pal:7,mir:3,seg:12,mang:46.77,moff:.1},{a:['hit',.6],b:['mids',.25],level:['m2',.03]},{blend:1,seed:240})],
  {warp:{amt:.21,size:1.65,speed:.21},hal:{glow:.45,rad:.65,warm:.77,knee:.29},stock:{type:9,amt:.61,con:1.16,fade:.16},dust:{dust:.21,scr:.32,hair:.08},grain:{amt:.46,size:1.47,col:.33},gate:{vig:.46}},{warp:{amt:['bass',.3]},hal:{glow:['hit',.4]}}),
lab('warp','Short circuit','Every colour of wire, all live',[
  L('reactor',{a:.24,b:.65,c:.48,level:.61,size:.75,hue:-60,sat:1.49,speed:.91,pal:4},{a:['bass',.5]},{seed:181}),
  L('squiggle',{a:.2,b:.76,c:.6,level:.77,size:2.25,hue:120,sat:.75,speed:.58,pal:8},{b:['mids',.5]},{blend:4,seed:361}),
  L('nerves',{a:.73,b:.72,c:.55,level:.94,size:1.7,sat:1.47,speed:.96,pal:8},{a:['hit',.6],b:['mids',.25]},{seed:107})],
  {warp:{amt:.39,size:.65,speed:.68},hal:{glow:.85,rad:.51,warm:.3,knee:.33},stock:{type:12,amt:.68,con:1.14,fade:.22},dust:{dust:.39,scr:.25,hair:.17},grain:{amt:.54,size:1.64,col:.14},gate:{vig:.37}},{warp:{amt:['bass',.35]},hal:{glow:['hit',.4]}}),
lab('disp echo focus','Coil','A blue core throwing sparks at the edges',[
  L('reactor',{a:.31,b:.71,c:.67,level:.88,size:.84,hue:45,sat:1.1,speed:.84,pal:5},{a:['bass',.55],c:['level',.3]},{seed:0}),
  L('nerves',{a:.39,b:.75,c:.33,level:.58,size:1.63,hue:120,sat:1.28,speed:.4,pal:8},{a:['hit',.7]},{blend:4,seed:224})],
  {disp:{amt:.18,rad:.32},echo:{trail:.46,zoom:.04,twist:.18,hue:.41},focus:{amt:.12,edge:.54},hal:{glow:.86,rad:.59,warm:.78,knee:.1},stock:{type:6,amt:.75,con:1.24,fade:.15},dust:{dust:.34,scr:.21,hair:.2},grain:{amt:.46,size:1.78,col:.01},gate:{vig:.43}},{echo:{zoom:['hit',.2],twist:['m1',.1]},disp:{amt:['highs',.4]}}),
lab('disp swoosh','Last bus home','Green and blue streets sliding past a tired window',[
  L('medusa',{a:.68,b:.65,c:.43,level:1.12,size:.87,hue:-140,sat:1.19,speed:.93,pal:0},{a:['bass',.55],b:['mids',.3]},{seed:121}),
  L('bokeh',{a:.21,b:.9,c:.17,level:.53,size:1.6,sat:1.07,speed:1.38,hue:120},{a:['bass',.4]},{blend:4,seed:64}),
  L('whip',{a:.37,b:.74,c:.05,level:.38,size:3.22,turn:-25,hue:45,sat:.99,speed:.32,pal:3,mir:4,seg:5,mang:-80.81,moff:-.06},{b:['m2',.2]},{blend:4,seed:11})],
  {disp:{amt:.41,rad:.79},swoosh:{len:.4,ang:-62.72,bend:-.02,keep:.34},hal:{glow:.74,rad:.42,warm:.61,knee:.2},stock:{type:10,amt:.75,con:1.09,fade:.13},dust:{dust:.2,scr:.18,hair:.13},grain:{amt:.51,size:1.71,col:.33},gate:{vig:.46}},{swoosh:{len:['hit',.5]},disp:{amt:['highs',.4]}}),
lab('disp focus','Car wash','Blue water winding round the windscreen',[
  L('wetglass',{a:.56,b:.26,c:.15,level:.88,size:.96,hue:45,sat:.87,speed:.93,pal:9},{a:['level',.25],b:['bass',.3]},{seed:245}),
  L('burst',{a:.78,b:.48,c:.35,level:.71,size:.9,turn:40,hue:170,sat:1.16,speed:.94,pal:0},{a:['bass',.4],b:['m1',.25]},{blend:2,seed:171})],
  {disp:{amt:.24,rad:.32},focus:{amt:.2,edge:.7},hal:{glow:.98,rad:.53,warm:.23,knee:.24},stock:{type:6,amt:.78,con:1.11,fade:.11},dust:{dust:.36,scr:.1,hair:.25},grain:{amt:.46,size:1.72,col:.1},gate:{vig:.31}},{disp:{amt:['hit',.5]},focus:{amt:['m2',.15]}}),
lab('disp echo','Rain check','Neon through a wet windscreen, blinking on the beat',[
  L('wetglass',{a:.85,b:.66,c:.53,level:1.1,size:1.58,hue:120,sat:1.41,speed:.54,pal:4},{b:['bass',.5]},{seed:289}),
  L('aurora',{a:.32,b:.62,c:.58,level:.87,size:.65,hue:-140,sat:1.18,speed:.54},{a:['level',.3],b:['m1',.3]},{blend:5,seed:14})],
  {disp:{amt:.31,rad:.11},echo:{trail:.52,zoom:.36,twist:.06,hue:.49},hal:{glow:.81,rad:.59,warm:.57,knee:.14},stock:{type:10,amt:.77,con:1.21,fade:.19},dust:{dust:.17,scr:.15,hair:.11},grain:{amt:.48,size:1.32,col:.28},gate:{vig:.33}},{echo:{zoom:['hit',.25]},disp:{amt:['highs',.5]}}),
lab('echo tv disp','Noon at the lido','A gold sun on the bottom of the pool',[
  L('spectra',{a:.66,b:.95,c:.35,level:.39,size:.86,hue:-60,sat:1.01,speed:.87,mir:4,seg:12,mang:-51.6,moff:-.11},{size:['bass',.12],mang:['m1',.2]},{seed:107}),
  L('water',{a:.39,b:.69,c:.29,level:.31,size:.71,sat:1.47,speed:.47,hue:170},{b:['mids',.5]},{blend:4,seed:192}),
  L('ripples',{a:.52,b:.65,c:.18,level:.69,size:.83,hue:120,sat:1.12,speed:.6,pal:6},{b:['bass',.6],c:['level',.25]},{seed:313})],
  {echo:{trail:.55,zoom:-.03,twist:.39,hue:.36},tv:{lines:.48,curve:.25,bleed:.26,track:.13},disp:{amt:.25,rad:.97},hal:{glow:.6,rad:.67,warm:.68,knee:.23},stock:{type:10,amt:.71,con:1.06,fade:.14},dust:{dust:.29,scr:.28,hair:.23},grain:{amt:.43,size:1.84,col:.39},gate:{vig:.34}},{echo:{zoom:['hit',.2]}}),
lab('echo tv disp','Lily pads','A pink flower opening on dark green water',[
  L('spectra',{a:.63,b:.73,c:.42,level:.39,size:.62,hue:-60,sat:1.01,speed:.87,mir:4,seg:12,mang:-51.6,moff:-.11},{size:['bass',.1],mang:['m1',.15]},{seed:23}),
  L('medusa',{a:.25,b:.78,c:.62,level:.31,size:.87,hue:120,sat:1.34,speed:.98,pal:3,mir:5,seg:6,mang:58.97,moff:-.05},{a:['bass',.55],b:['mids',.3]},{blend:4,seed:70})],
  {echo:{trail:.55,zoom:.3,twist:.03,hue:.36},tv:{lines:.48,curve:.14,bleed:.4,track:.06},disp:{amt:.25,rad:.35},hal:{glow:.61,rad:.66,warm:.56,knee:.1},stock:{type:2,amt:.57,con:1.21,fade:.14},dust:{dust:.29,scr:.18,hair:.2},grain:{amt:.51,size:1.62,col:.34},gate:{vig:.42}},{echo:{zoom:['hit',.2]}}),
lab('echo tv disp','Merry-go-round','Searchlights spinning round a tiny sun',[
  L('spectra',{a:.65,b:.95,c:.27,level:.39,size:.68,hue:45,sat:1.01,speed:.87,mir:4,seg:12,mang:-51.6,moff:-.11},{size:['bass',.15],mang:['m1',.2]},{seed:137}),
  L('corridor',{a:.47,b:.7,c:.77,level:.31,size:.63,turn:-25,hue:-60,sat:.86,speed:.65},{b:['bass',.4],c:['m1',.3]},{blend:4,seed:348})],
  {echo:{trail:.55,zoom:.24,twist:.03,hue:.1},tv:{lines:.48,curve:.12,bleed:.26,track:.23},disp:{amt:.21,rad:.63},hal:{glow:1.15,rad:.41,warm:.73,knee:.22},stock:{type:11,amt:.76,con:1.25,fade:.11},dust:{dust:.19,scr:.31,hair:.2},grain:{amt:.52,size:1.73,col:.16},gate:{vig:.31}},{echo:{zoom:['hit',.25]},tv:{track:['hit',.4]}}),
lab('echo disp rev','Cold fusion','A sun made of glass and pale blue water',[
  L('sun',{a:.36,b:.44,c:.69,level:.8,size:1.45,hue:170,sat:1.4,speed:.52},{c:['bass',.45],b:['m2',.3]},{seed:62}),
  L('night',{a:.43,b:.95,c:.72,level:.29,size:2.38,hue:45,sat:.95,speed:1.3,mir:1,seg:12,mang:6.13,moff:-.1},{b:['m1',.2]},{blend:5,seed:176}),
  L('ripples',{a:.38,b:.57,c:.65,level:.47,size:2.25,turn:90,hue:-140,sat:1.27,speed:.77,pal:8},{b:['bass',.6],c:['level',.25]},{blend:5,seed:202})],
  {echo:{trail:.62,zoom:-.14,twist:-.11,hue:.05},disp:{amt:.36,rad:.21},rev:{amt:.61,pt:.55,split:.53},hal:{glow:.62,rad:.67,warm:.57,knee:.19},stock:{type:6,amt:.53,con:1.14,fade:.14},dust:{dust:.29,scr:.17,hair:.1},grain:{amt:.51,size:1.7,col:.18},gate:{vig:.37}},{echo:{zoom:['hit',.25]},rev:{pt:['m1',.1]}}),
lab('echo tv disp','Meltdown','A green core coming apart in pink water',[
  L('reactor',{a:.78,b:.59,c:.33,level:.39,size:.78,hue:45,sat:.92,speed:.81,pal:3,mir:4,seg:4,mang:-19.65,moff:-.23},{a:['bass',.6],mang:['m1',.15]},{seed:167}),
  L('water',{a:.22,b:.45,c:.4,level:.31,size:.94,sat:1.47,speed:.47,hue:120},{b:['mids',.5],a:['m2',.2]},{blend:4,seed:262})],
  {echo:{trail:.46,zoom:.08,twist:.03,hue:.36},tv:{lines:.37,curve:.25,bleed:.26,track:.2},disp:{amt:.25,rad:.26},hal:{glow:.69,rad:.59,warm:.32,knee:.22},stock:{type:2,amt:.66,con:1.18,fade:.13},dust:{dust:.3,scr:.21,hair:.11},grain:{amt:.5,size:1.59,col:.04},gate:{vig:.37}},{echo:{zoom:['hit',.2]},tv:{track:['hit',.5]}}),
lab('rev echo','Core temperature','Orange cells packed round a white-hot heart',[
  L('reactor',{a:.61,b:.25,c:.35,level:.87,size:2.18,sat:1.33,speed:.88,pal:0},{a:['bass',.55],c:['level',.3],level:['m2',.03]},{seed:395}),
  L('night',{a:.41,b:.74,c:.34,level:.39,size:1.06,sat:1.12,speed:1.28},{b:['level',.3],level:['m2',.03]},{blend:4,seed:87})],
  {rev:{amt:.47,pt:.41,split:.76},echo:{trail:.68,zoom:.37,twist:.17,hue:.13},hal:{glow:.49,rad:.59,warm:.32,knee:.25},stock:{type:12,amt:.64,con:1.21,fade:.25},dust:{dust:.29,scr:.3,hair:.16},grain:{amt:.51,size:1.61,col:.15},gate:{vig:.33}},{hal:{glow:['m2',.05]},echo:{zoom:['hit',.2]},rev:{pt:['m1',.1]}}),
lab('warp rev','Power cut','Colour bars, and the lightning that took them out',[
  L('nerves',{a:.81,b:.2,c:.58,level:1.03,size:2.27,turn:180,sat:.97,speed:.61,pal:0},{a:['hit',.75]},{seed:116}),
  L('spectra',{a:.53,b:.68,c:.82,level:.61,size:1.01,sat:1.44,speed:.58,hue:45},{b:['bass',.4],a:['m2',.2]},{blend:2,seed:381})],
  {warp:{amt:.22,size:1.7,speed:.37},rev:{amt:.83,pt:.63,split:.7},hal:{glow:.9,rad:.41,warm:.5,knee:.19},stock:{type:11,amt:.65,con:1.2,fade:.27},dust:{dust:.35,scr:.22,hair:.16},grain:{amt:.52,size:1.79,col:.12},gate:{vig:.43}},{warp:{amt:['hit',.45]}}),
lab('disp','Signal lost','A screen kicked in, still trying to show you something',[
  L('ripples',{a:.36,b:.56,c:.19,level:.92,size:.81,turn:180,hue:-60,sat:1.24,speed:1.27,pal:9},{b:['bass',.6],c:['level',.25]},{seed:31}),
  L('aurora',{a:.2,b:.21,c:.56,level:.36,size:1.9,turn:90,hue:-140,sat:1.27,speed:.73,mir:3,seg:8,mang:41.85,moff:.14},{a:['mids',.4]},{blend:4,seed:212}),
  L('cracked',{a:.56,b:.27,c:.82,level:.88,size:1.2,hue:-60,sat:.8,speed:.43,pal:1,mir:2,seg:4,mang:73.13,moff:.3},{a:['hit',.65],b:['highs',.4]},{blend:4,seed:205})],
  {disp:{amt:.36,rad:.33},hal:{glow:.99,rad:.46,warm:.69,knee:.31},stock:{type:10,amt:.78,con:1.22,fade:.12},dust:{dust:.2,scr:.26,hair:.16},grain:{amt:.5,size:1.58,col:.18},gate:{vig:.34}},{disp:{amt:['hit',.6]}}),
lab('warp','Blue screen','Dead lines round a hole in the screen, deep underwater',[
  L('cracked',{a:.81,b:.63,c:.68,level:.75,size:.73,hue:-140,sat:.98,speed:1.24,pal:7},{a:['hit',.65],b:['highs',.4]},{seed:179}),
  L('reactor',{a:.61,b:.28,c:.49,level:1.01,size:1.34,hue:170,sat:1.08,speed:1.27,pal:11,mir:6,seg:4,mang:-21.17,moff:.18},{a:['bass',.55],c:['level',.3]},{blend:5,seed:163})],
  {warp:{amt:.15,size:1.37,speed:.46},hal:{glow:.84,rad:.63,warm:.63,knee:.28},stock:{type:6,amt:.8,con:1.19,fade:.2},dust:{dust:.22,scr:.23,hair:.09},grain:{amt:.46,size:1.4,col:.18},gate:{vig:.39}},{warp:{amt:['bass',.4]}}),
lab('mirror','Stained glass storm','Lightning trapped in a purple window',[
  L('nerves',{a:.49,b:.73,c:.42,level:.93,size:.96,turn:90,hue:-140,sat:.8,speed:.82,pal:0},{a:['hit',.6],b:['mids',.25]},{seed:375}),
  L('spectra',{a:.5,b:.56,c:.79,level:.7,size:1.19,hue:120,sat:.87,speed:.6},{b:['bass',.4],a:['m2',.2]},{seed:101})],
  {mirror:{mode:5,seg:4,ang:57.9,off:-.08},hal:{glow:1.18,rad:.47,warm:.33,knee:.25},stock:{type:10,amt:.75,con:1.18,fade:.16},dust:{dust:.27,scr:.12,hair:.15},grain:{amt:.48,size:1.85,col:.32},gate:{vig:.48}},{mirror:{ang:['m1',.12]},hal:{glow:['hit',.4]}}),
lab('swoosh focus','Passion flower','Petals of light round a green eye',[
  L('curves',{a:.76,b:.68,c:.74,level:.43,size:1.65,turn:90,sat:1.13,speed:1.14},{b:['mids',.35],turn:['m1',.12],level:['m2',.03]},{seed:37}),
  L('eclipse',{a:.56,b:.73,c:.75,level:.36,size:1.48,turn:180,sat:1.1,speed:.68},{b:['bass',.4],level:['m2',.03]},{blend:1,seed:204}),
  L('ripples',{a:.65,b:.34,c:.55,level:.58,size:.62,sat:1.19,speed:.67,pal:0},{b:['bass',.5],level:['m2',.03]},{blend:4,seed:1})],
  {swoosh:{len:.17,ang:-72.02,bend:.51,keep:.36},focus:{amt:.12,edge:.49},hal:{glow:.77,rad:.51,warm:.65,knee:.15},stock:{type:2,amt:.77,con:1.02,fade:.17},dust:{dust:.31,scr:.3,hair:.25},grain:{amt:.47,size:1.74,col:.07},gate:{vig:.49}},{hal:{glow:['m2',.05]},swoosh:{len:['hit',.3]}}),
lab('focus mirror','Neon idol','A mask in blue tube light that flares on the hits',[
  L('neon',{a:.51,b:.82,c:.61,level:.87,size:1.13,hue:170,sat:1.42,speed:1.26},{a:['hit',.6]},{seed:7}),
  L('nerves',{a:.39,b:.51,c:.46,level:.98,size:1.63,hue:-140,sat:1.18,speed:.85,pal:1,mir:2,seg:4,mang:-64.47,moff:-.1},{mang:['m1',.12]},{seed:3})],
  {focus:{amt:.19,edge:.6},mirror:{mode:7,seg:6,ang:-51.82,off:.11},hal:{glow:.94,rad:.51,warm:.19,knee:.35},stock:{type:9,amt:.61,con:1.25,fade:.21},dust:{dust:.27,scr:.12,hair:.19},grain:{amt:.44,size:1.35,col:.38},gate:{vig:.4}},{mirror:{off:['m2',.06]},hal:{glow:['bass',.25]}}),
lab('tv mirror','Switchboard','A tunnel of lamps that all light up when it gets loud',[
  L('console',{a:.59,b:.41,c:.79,level:.42,size:.79,hue:-60,sat:1.12,speed:.45},{a:['level',.5],b:['bass',.3]},{seed:329}),
  L('medusa',{a:.78,b:.71,c:.35,level:1,size:1.11,hue:120,sat:1.27,speed:.56,pal:9},{a:['bass',.55],b:['mids',.3]},{blend:4,seed:263})],
  {tv:{lines:.47,curve:.27,bleed:.63,track:.29},mirror:{mode:7,seg:5,ang:-46.23,off:.2},hal:{glow:.6,rad:.43,warm:.21,knee:.14},stock:{type:1,amt:.47,con:1.04,fade:.21},dust:{dust:.33,scr:.31,hair:.23},grain:{amt:.55,size:1.71,col:.26},gate:{vig:.31}},{mirror:{ang:['m1',.2]},tv:{track:['hit',.5]}}),
lab('warp','Pollen','Gold dust and boulders round a slow spiral',[
  L('orbs',{a:.5,b:.76,c:.21,level:1.12,size:1.39,hue:45,sat:.61,speed:1.19},{size:['m1',.06]},{seed:367}),
  L('dots',{a:.57,b:.45,c:.27,level:.76,size:1.52,turn:40,sat:.86,speed:1.27},{b:['bass',.55],c:['m2',.3]},{blend:1,seed:97})],
  {warp:{amt:.53,size:1.65,speed:.36},hal:{glow:.63,rad:.6,warm:.66,knee:.14},stock:{type:2,amt:.68,con:1.09,fade:.1},dust:{dust:.2,scr:.15,hair:.06},grain:{amt:.43,size:1.32,col:.15},gate:{vig:.42}},{warp:{amt:['mids',.3]},hal:{glow:['hit',.35]}}),
lab('disp warp','Coral','A blue honeycomb growing over hot pink',[
  L('reactor',{a:.72,b:.55,c:.71,level:.99,size:.76,turn:-25,hue:-140,sat:1.14,speed:.58,pal:2},{a:['bass',.55],c:['level',.3]},{seed:321}),
  L('forms',{a:.42,b:.45,c:.71,level:.9,size:1.15,turn:180,hue:170,sat:1.35,speed:1.03},{b:['mids',.35],a:['m2',.2]},{blend:1,seed:365})],
  {disp:{amt:.17,rad:.72},warp:{amt:.53,size:2.36,speed:.43},hal:{glow:.98,rad:.49,warm:.24,knee:.22},stock:{type:0,amt:.49,con:1.04,fade:.3},dust:{dust:.23,scr:.34,hair:.14},grain:{amt:.43,size:1.41,col:.27},gate:{vig:.44}},{warp:{amt:['bass',.35]},disp:{amt:['hit',.5]}}),
];
LAB_MORE.forEach(r=>r.group='lab');
REELS.push(...LAB_MORE);
