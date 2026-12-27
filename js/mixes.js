// Twenty mixes built on the Bubble chamber picture. They began as random combinations, the best of which were kept and tuned.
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
