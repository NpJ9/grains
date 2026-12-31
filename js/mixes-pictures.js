// Presets built on the pictures in scenes-points.js and scenes-rooms.js: each of those leads one, and many are crossed with
// Crossing points, Dancing specks, Flying squares, Passing headlights, Soft forms, Shutters or Gliding lines. Same format as mixes-more.js.
const POINT_REELS=[
lab('echo','Dusk flock','Starlings pouring over a violet field',[
  L('starlings',{a:.5,b:.45,c:.6,pal:2,level:.6},{b:['m1',.25],c:['bass',.35]},{seed:31}),
  L('fields',{a:0,b:1,c:.5,pal:6,level:.09,size:1.5},{c:['bass',.3]},{blend:0,seed:12})],
  {echo:{trail:.18,zoom:.03,twist:.02,hue:0},...worn(3,.5,.7,.5,.45)},{echo:{trail:['level',.2]}}),
lab('multi','Ticker tape','A board of lamps, printed out of register',[
  L('dotboard',{a:.5,b:.45,c:0,pal:0,speed:1.2},{b:['bass',.35]},{seed:104})],
  {multi:{n:3,x:.05,y:.03,turn:0,size:-.05,hue:.35},...worn(2,.4,.9,.6,.42)},{multi:{x:['hit',.12]}}),
lab('hal','Star map','Joined dots over crossing lines',[
  L('joined',{a:.6,b:.4,c:.3,pal:9},{b:['mids',.45]},{seed:18}),
  L('mosaic',{a:.4,b:.3,c:.4,pal:9,level:.8},{b:['hit',.5]},{blend:0,seed:66})],
  {...worn(6,.45,.9,.3,.45)},{hal:{glow:['hit',.35]}}),
lab('echo','Polyrhythm','Points bouncing in and out of step',[
  L('bounce',{a:.5,b:.4,c:.3,pal:1,speed:1.2},{b:['bass',.3]},{seed:0})],
  {echo:{trail:.55,zoom:.02,twist:0,hue:.08},...worn(3,.35,1,.4,.42)},{echo:{zoom:['hit',.12]}}),
lab('echo rev','Pendulum hour','Weights drawing slow curves of light',[
  L('pendula',{a:.8,b:.3,c:.75,pal:3},{b:['bass',.25]},{seed:8})],
  {echo:{trail:.82,zoom:0,twist:0,hue:.05},...worn(9,.4,.7,.6,.42)},{hal:{glow:['bass',.3]}}),
lab('focus','Meadow','Fireflies at the end of a warm day',[
  L('fireflies',{a:.6,b:.55,c:.6,pal:8,level:1.2},{b:['highs',.5]},{seed:44}),
  L('particles',{a:.15,b:.1,c:.2,pal:8,level:.4,size:.9,speed:.5},{c:['hit',.4]},{blend:0,seed:9})],
  {focus:{amt:.08,edge:.5,breath:.3},...worn(1,.45,1.1,.6,.45)},{hal:{glow:['level',.35]}}),
lab('spin','Planet of dots','A dotted world with light streaming off it',[
  L('globe',{a:.45,b:.4,c:.8,pal:9},{b:['bass',.4]},{seed:21}),
  L('stars',{a:.35,b:.1,c:.2,level:.7},{},{blend:0,seed:3})],
  {spin:{turn:.06,zoom:.22,x:0,y:0,keep:.55},...worn(3,.45,.9,.4,.42)},{spin:{zoom:['hit',.25]}}),
lab('hal','Parade','Confetti falling past slow dark shapes',[
  L('confetti',{a:.3,b:.45,c:.8,pal:7},{b:['hit',.3]},{seed:71}),
  L('forms',{a:.3,b:.7,c:.55,level:.45,size:1.6,speed:.6},{},{blend:0,seed:19})],
  {...worn(1,.5,.7,.6,.48)},{hal:{glow:['hit',.35]}}),
];
const BAR_REELS=[
lab('echo','Open strings','Strings struck by the drums, each leaving a blur',[
  L('strings',{a:.4,b:.5,c:.25,pal:3},{b:['hit',.5]},{seed:14})],
  {echo:{trail:.5,zoom:0,twist:0,hue:.04},...worn(2,.35,.9,.6,.42)},{hal:{glow:['bass',.35]}}),
lab('mirror','Paper peacock','Folding fans opening on both sides',[
  L('fan',{a:.55,b:.5,c:.5,pal:8,x:.0},{b:['bass',.4]},{seed:27})],
  {mirror:{mode:4,seg:3,ang:30,off:.12},...worn(2,.35,.7,.5,.42)},{mirror:{ang:['m1',.06]}}),
lab('hal','Signal box','Bars sliding under shutters',[
  L('sliding',{a:.45,b:.4,c:.7,pal:0,speed:1.2},{b:['bass',.35]},{seed:52}),
  L('slats',{a:.3,b:.6,c:.6,level:.35,turn:90},{},{blend:4,seed:18})],
  {...worn(2,.4,.8,.6,.42)},{hal:{glow:['hit',.35]}}),
lab('hal','Rhythm 21','Light squares and dark ones, after Hans Richter',[
  L('richter',{a:.55,b:.5,c:0,pal:2,speed:1.2},{b:['bass',.25]},{seed:7})],
  {...worn(5,.85,.5,.3,.58,{proj:{weave:.55,flick:.4},dust:{dust:.5,scr:.45,hair:.3}})},{hal:{glow:['hit',.35]}}),
lab('echo','Diagonals','Strokes that draw themselves and leave ghosts, after Viking Eggeling',[
  L('eggeling',{a:.45,b:.5,c:.6,pal:9,level:.75,speed:1.2},{b:['mids',.2]},{seed:63})],
  {echo:{trail:.6,zoom:.10,twist:.03,hue:.1},...worn(6,.6,.8,.3,.52,{proj:{weave:.5,flick:.35}})},{echo:{zoom:['bass',.12]}}),
lab('matte','Op art','Two gratings crossing in a round window',[
  L('gratings',{a:.25,b:.7,c:.25,pal:1,speed:1.1},{c:['mids',.3],b:['m1',.3]},{seed:39})],
  {matte:{shape:0,size:.62,soft:.03},...worn(3,.4,.8,.3,.42)},{matte:{size:['bass',.25]}}),
lab('relief','Loose weave','Loose ribbons in low light',[
  L('weave',{a:.12,b:.5,c:.7,pal:11,level:.8},{b:['mids',.2]},{seed:83}),
  L('passing',{a:.0,b:.6,c:.7,level:1.3,size:1.4},{},{blend:3,seed:31})],
  {relief:{amt:.35,ang:135,size:1.6,gloss:.25,col:1},...worn(1,.4,.8,.7,.45)},{hal:{glow:['bass',.35]}}),
lab('hal','Endless corridor','Doorway after doorway with squares flying through',[
  L('doorways',{a:.5,b:.4,c:.6,pal:6,level:.8},{b:['bass',.25]},{seed:29}),
  L('quadrate',{a:.45,b:.15,c:.5,pal:6,level:.7},{b:['hit',.3]},{blend:0,seed:77})],
  {...worn(3,.45,.7,.4,.45)},{hal:{glow:['hit',.35]}}),
lab('echo','Compass rose','Threads winding round a ring of nails',[
  L('nails',{a:.8,b:.08,c:.4,pal:6,size:1.05},{b:['m1',.12],c:['mids',.4]},{seed:11}),
  L('mosaic',{a:.5,b:.25,c:.4,pal:6,level:.8},{b:['hit',.5]},{blend:0,seed:55})],
  {echo:{trail:.45,zoom:.12,twist:.06,hue:.12},...worn(3,.4,.8,.4,.42)},{echo:{twist:['bass',.15]}}),
];
const SOFT_REELS=[
lab('hal','Lunar calendar','Rows of moons, a little out of step',[
  L('phases',{a:.45,b:.3,c:.35,pal:9,level:.62},{b:['mids',.25],size:['bass',.05]},{seed:12})],
  {...worn(6,.45,.9,.3,.48)},{hal:{glow:['bass',.35]}}),
lab('focus','Night lamp','Warm wax going up and coming down',[
  L('wax',{a:.6,b:.4,c:.6,pal:0},{c:['bass',.5]},{seed:36})],
  {focus:{amt:.05,edge:.5,breath:.2},...worn(2,.35,1,.8,.42)},{hal:{glow:['bass',.35]}}),
lab('spin','Night bloom','A flower opening on the bass',[
  L('petals',{a:.45,b:.45,c:.7,pal:6,level:.85},{b:['bass',.4]},{seed:58})],
  {spin:{turn:.10,zoom:.06,x:0,y:0,keep:.6},...worn(3,.4,.9,.4,.42)},{hal:{glow:['hit',.35]}}),
lab('hal','Magenta hour','Fields of colour with a few lines gliding over them',[
  L('fields',{a:.25,b:.6,c:.7,pal:11,speed:.8},{c:['bass',.45]},{seed:90}),
  L('lines',{a:.2,b:0,c:.0,level:.5},{},{blend:0,seed:120})],
  {...worn(1,.5,.7,.7,.55)},{hal:{glow:['bass',.35]}}),
lab('print','Overprint','Crossing discs in coarse printed dots',[
  L('discs',{a:.3,b:.65,c:.2,pal:7},{b:['bass',.3]},{seed:47})],
  {print:{shape:0,size:.32,ang:20,split:.35,ink:.12},...worn(1,.4,.6,.5,.4)},{print:{ang:['m1',.05]}}),
lab('hal','Cut-paper valley','Sheets of paper with headlights passing over',[
  L('canyon',{a:.4,b:.5,c:.8,pal:1,level:.95},{b:['mids',.12]},{seed:24}),
  L('passing',{a:.0,b:.0,c:.5,level:1.5,size:2.2,speed:1.2},{},{blend:3,seed:8})],
  {...worn(6,.35,.7,.4,.45)},{hal:{glow:['bass',.35]}}),
lab('echo','Gymnast','A ribbon and the arc it leaves behind',[
  L('ribbon',{a:.0,b:.4,c:.6,pal:0,speed:1.8},{b:['bass',.3]},{seed:6})],
  {echo:{trail:.7,zoom:.10,twist:.04,hue:.18},...worn(2,.35,.8,.5,.42)},{echo:{zoom:['hit',.15]}}),
];
const ROOM_REELS=[
lab('rays','Someone is up','A door left open, and somebody on the stairs',[
  L('door',{a:.35,b:.7,c:.9,pal:3},{a:['bass',.3]},{seed:16})],
  {rays:{amt:.35,len:.6,x:.25,y:.2,cut:.35,dust:.6},...worn(1,.5,.9,.7,.52)},{rays:{amt:['level',.3]}}),
lab('swoosh','Engine room','A slow fan chopping up the light',[
  L('blades',{a:.2,b:.75,c:.5,pal:4,level:.8},{b:['bass',.4]},{seed:40}),
  L('slats',{a:.5,b:.8,c:.4,level:.12},{},{blend:0,seed:18})],
  {swoosh:{len:.10,ang:20,bend:.2,hand:.2,keep:.6,burn:.3},...worn(10,.4,.9,.3,.52)},{hal:{glow:['hit',.35]}}),
lab('echo','Last dance','A mirror ball in an empty ballroom',[
  L('mirrorball',{a:.15,b:.45,c:.5,pal:6},{c:['bass',.5]},{seed:33})],
  {echo:{trail:.4,zoom:0,twist:0,hue:0},...worn(3,.45,1,.5,.45)},{hal:{glow:['hit',.4]}}),
lab('flare','Keeper','A lighthouse turning through the fog',[
  L('lighthouse',{a:.4,b:.7,c:.6,pal:9},{b:['bass',.35]},{seed:5})],
  {flare:{str:.35,ang:0,ghost:.25,cut:.6,tint:.4},...worn(6,.45,.8,.3,.5)},{flare:{str:['hit',.3]}}),
lab('hal','Third floor','An old lift going past lit landings',[
  L('floors',{a:.6,b:.3,c:.7,pal:0},{b:['level',.2]},{seed:20}),
  L('passing',{a:.5,b:.0,c:.3,level:.18,speed:1.3},{},{blend:0,seed:31})],
  {...worn(1,.55,.8,.7,.52)},{hal:{glow:['bass',.35]}}),
lab('focus','Premiere','Searchlights with sparks dancing in them',[
  L('searchlights',{a:.5,b:.4,c:.6,pal:1},{b:['bass',.4]},{seed:62}),
  L('particles',{a:.35,b:.2,c:.4,pal:1,level:.7,size:1.3,speed:.7},{c:['hit',.5]},{blend:0,seed:12})],
  {focus:{amt:.05,edge:.5,breath:.3},...worn(3,.4,1,.4,.45)},{hal:{glow:['hit',.4]}}),
lab('drip','Rear window','A house across the street, through wet glass',[
  L('windows',{a:.4,b:.75,c:.6,pal:2},{a:['level',.2]},{seed:48})],
  {drip:{len:.35,w:.2,ang:0,cut:.35,wave:.35},...worn(1,.55,1,.7,.52)},{drip:{len:['bass',.3]}}),
lab('echo','Night mail','Lit carriages, smeared by the speed',[
  L('train',{a:.8,b:.15,c:.8,pal:5,speed:1.1},{b:['bass',.4]},{seed:15})],
  {echo:{trail:.22,zoom:.02,twist:0,hue:.03},...worn(2,.45,1,.6,.48)},{echo:{trail:['level',.2]}}),
];
for(const [group,list] of [['points',POINT_REELS],['bars',BAR_REELS],['soft',SOFT_REELS],['room',ROOM_REELS]]){ list.forEach(r=>r.group=group); REELS.push(...list); }
const PICTURE_REELS=[...POINT_REELS,...BAR_REELS,...SOFT_REELS,...ROOM_REELS];
