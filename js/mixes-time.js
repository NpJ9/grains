// Presets on the pictures in scenes-time.js, each of which leads one, and then ten relatives of Polyrhythm, Parade, Pendulum hour, Open strings,
// Signal box, Diagonals, Loose weave, Lunar calendar, Magenta hour and Gymnast, each through one of the newer effects. Same format as mixes-more.js.
// size:['off',0] keeps the bass from zooming a picture that leaves echoes, which would draw every line twice.
const TIME_REELS=[
lab('echo','Click track','Seven metronomes that never quite agree',[
  L('metronomes',{a:.45,b:.6,c:.5,pal:0},{b:['bass',.2],size:['off',0]},{seed:12})],
  {echo:{trail:.35,zoom:0,twist:0,hue:.04},...worn(2,.35,.9,.6,.42)},{hal:{glow:['hit',.35]}}),
lab('hal','A million minutes','A wall of clocks that falls into patterns',[
  L('clocks',{a:.5,b:.4,c:.3,pal:2,level:.9},{b:['bass',.2]},{seed:46})],
  {...worn(1,.45,.7,.6,.45)},{hal:{glow:['bass',.35]}}),
lab('echo','Odd metres','Rows of steps with different lengths',[
  L('sequencer',{a:.55,b:.4,c:.55,pal:1},{c:['level',.3],size:['off',0]},{seed:30})],
  {echo:{trail:.3,zoom:.02,twist:0,hue:.05},...worn(3,.35,1,.4,.42)},{hal:{glow:['hit',.4]}}),
lab('focus','Lullaby','A paper roll going through a music box',[
  L('musicbox',{a:.4,b:.5,c:.7,pal:3,speed:.8},{b:['hit',.25]},{seed:21})],
  {focus:{amt:.06,edge:.6,breath:.3},...worn(1,.5,.9,.8,.48)},{hal:{glow:['hit',.35]}}),
lab('relief','Figures in sand','Sand finding the quiet places on a plate',[
  L('chladni',{a:.45,b:.7,c:.35,pal:2,size:1.25},{c:['bass',.6]},{seed:62})],
  {relief:{amt:.25,ang:140,size:1.2,gloss:.1,col:1},...worn(1,.4,.6,.6,.45)},{hal:{glow:['bass',.35]}}),
lab('hal','Times table','Beads counting, every wire at its own speed',[
  L('abacus',{a:.6,b:.6,c:.4,pal:10},{b:['bass',.15]},{seed:33})],
  {...worn(2,.45,.6,.6,.45)},{hal:{glow:['hit',.35]}}),
lab('hal','Slow balance','Painted shapes on wires, after Alexander Calder',[
  L('mobile',{a:.6,b:.6,c:.5,pal:7,level:1.1,y:-.07},{c:['bass',.3],size:['off',0]},{seed:55})],
  {...worn(1,.5,.6,.6,.48)},{hal:{glow:['bass',.3]}}),
lab('loom','In three parts','Three strands plaited, and the plait woven into cloth',[
  L('braid',{a:.1,b:.75,c:.55,pal:5,size:1.15},{c:['bass',.25]},{seed:18})],
  {loom:{n:92,kind:1,deep:.55,run:.2,loose:.15,ang:20},...worn(2,.35,.6,.6,.38)},{hal:{glow:['bass',.35]}}),
lab('echo','Spiral stair','Three ladders winding upwards',[
  L('helix',{a:.5,b:.6,c:.5,pal:6},{c:['m1',.15],size:['off',0]},{seed:70})],
  {echo:{trail:.45,zoom:.10,twist:.02,hue:.06},...worn(3,.4,.9,.4,.42)},{hal:{glow:['hit',.35]}}),
lab('hal','Crossing paths','Tiles turn over and every road leads somewhere else',[
  L('truchet',{a:.28,b:.35,c:0,pal:11,level:.8},{b:['bass',.3]},{seed:24})],
  {...worn(2,.4,.8,.6,.45)},{hal:{glow:['bass',.35]}}),
lab('hal','Departures','A flap board with nowhere to go',[
  L('flaps',{a:.35,b:.6,c:.45,pal:0,level:.85},{c:['hit',.4]},{seed:80})],
  {...worn(1,.55,.6,.6,.48)},{hal:{glow:['hit',.3]}}),
lab('hal','Two suns','Posts with a warm shadow and a cold one',[
  L('sundial',{a:.25,b:.6,c:.6,pal:3,speed:1.3},{b:['bass',.25]},{seed:9})],
  {...worn(1,.45,.6,.6,.5)},{hal:{glow:['level',.25]}}),
lab('hal','Paper birds','Triangles folding over, a few at a time',[
  L('folds',{a:.35,b:.35,c:.6,pal:8},{b:['mids',.25]},{seed:41})],
  {...worn(3,.4,.7,.5,.45)},{hal:{glow:['hit',.35]}}),
lab('echo','Whole numbers','Every curve two circles can make',[
  L('curvetable',{a:.35,b:.35,c:.7,pal:9},{b:['mids',.3],size:['off',0]},{seed:14})],
  {echo:{trail:.4,zoom:0,twist:0,hue:.08},...worn(6,.35,1,.3,.42)},{hal:{glow:['mids',.35]}}),
lab('hal','Engine organ','Light escaping between the pistons',[
  L('pistons',{a:.5,b:.55,c:.7,pal:0,level:.85},{b:['bass',.3]},{seed:27})],
  {...worn(2,.45,1,.7,.45)},{hal:{glow:['bass',.4]}}),
lab('pins','Sliced noon','The sun in strips, pressed into a board of pins',[
  L('sunslices',{a:.4,b:.45,c:.35,pal:2,size:1.1},{b:['bass',.35]},{seed:36})],
  {pins:{n:96,h:.6,ang:130,size:.7,col:.85,back:.3},...worn(1,.4,.9,.8,.4)},{pins:{h:['bass',.35]}}),
lab('focus','Beaded door','Somebody has just gone through',[
  L('beads',{a:.4,b:.5,c:.6,pal:4,level:.95},{c:['bass',.5]},{seed:64}),
  L('passing',{a:.0,b:.3,c:.5,level:.13,size:1.6},{},{blend:0,seed:31})],
  {focus:{amt:.08,edge:.6,breath:.3},...worn(3,.45,.8,.5,.48)},{hal:{glow:['hit',.35]}}),
lab('hal','Gauze','Curtains of coloured gauze drifting across a lit stage',[
  L('veils',{a:.55,b:.55,c:.55,pal:11},{c:['bass',.2]},{seed:22})],
  {...worn(1,.45,.8,.7,.52)},{hal:{glow:['bass',.35]}}),
lab('echo','Chain of events','Dominoes go over, think about it and get up again',[
  L('dominoes',{a:.55,b:.4,c:.4,pal:5},{size:['off',0]},{seed:16})],
  {echo:{trail:.4,zoom:0,twist:0,hue:.04},...worn(2,.4,.8,.6,.44)},{hal:{glow:['hit',.4]}}),
lab('focus','Watchmaker','Brass wheels turning under a lamp',[
  L('gears',{a:1,b:.5,c:.4,pal:3,size:1.05},{c:['bass',.4]},{seed:11})],
  {focus:{amt:.10,edge:.8,breath:.2},...worn(1,.5,.8,.8,.48)},{hal:{glow:['bass',.35]}}),
// ---- relatives of the ten
lab('dials','Cross-rhythm','Bouncing points on rings that turn against each other',[
  L('bounce',{a:.6,b:.45,c:.9,pal:6,size:.95,y:-.08},{b:['bass',.3]},{seed:3})],
  {dials:{n:4,amt:.10,step:.45,gap:.10,in:0,speed:.6},...worn(3,.35,1,.4,.42)},{dials:{amt:['bass',.15]}}),
lab('smoke','Street party','Confetti with smoke curling off every scrap',[
  L('confetti',{a:.22,b:.4,c:.8,pal:1,level:.9},{b:['hit',.3]},{seed:71})],
  {smoke:{trail:.72,rise:.5,swirl:.7,size:1.3,hue:.15,soft:.3},...worn(3,.4,.8,.5,.45)},{smoke:{swirl:['bass',.35]}}),
lab('smoke','Incense','Pendulums trailing smoke',[
  L('pendula',{a:.5,b:.3,c:.7,pal:2},{b:['bass',.25],size:['off',0]},{seed:8})],
  {smoke:{trail:.84,rise:.45,swirl:.55,size:1.5,hue:.03,soft:.45},...worn(1,.4,.8,.7,.45)},{smoke:{swirl:['bass',.35]}}),
lab('contour','Echo sounder','Strings drawn as the map of a sea bed',[
  L('strings',{a:.35,b:.65,c:.6,pal:9},{b:['hit',.5]},{seed:14})],
  {contour:{n:9,w:.2,soft:.55,fill:.12,col:.9,speed:.4},...worn(6,.45,.9,.3,.42)},{contour:{w:['hit',.35]}}),
lab('tilt','Goods yard','Sliding bars running away to the horizon',[
  L('sliding',{a:.5,b:.45,c:.6,pal:0,speed:1.2},{b:['bass',.35]},{seed:52})],
  {tilt:{amt:.78,turn:0,size:.9,curl:0,fade:.4,speed:.35},...worn(2,.4,1,.6,.42)},{hal:{glow:['hit',.4]}}),
lab('slices','Cutting room','Drawn strokes cut into strips and shuffled',[
  L('eggeling',{a:.5,b:.5,c:.6,pal:2,level:.85,speed:1.1},{b:['mids',.2]},{seed:63})],
  {slices:{n:11,amt:.3,step:.45,ang:-20,gap:.12,speed:.5},...worn(5,.6,.8,.3,.52,{proj:{weave:.45,flick:.3}})},{slices:{amt:['bass',.3]}}),
lab('loom','Tweed','Loose ribbons turned into real cloth',[
  L('weave',{a:.15,b:.6,c:.7,pal:8,level:.95},{b:['mids',.2]},{seed:83})],
  {loom:{n:72,kind:0,deep:.65,run:.45,loose:.2,ang:12},...worn(1,.45,.5,.6,.4)},{hal:{glow:['bass',.35]}}),
lab('contact','Moon diary','A month of moons on one contact sheet',[
  L('phases',{a:.4,b:.3,c:.45,pal:9,level:.7,size:2.1},{b:['mids',.25]},{seed:12})],
  {contact:{n:3,vary:.55,gap:.45,hue:.10,near:.45,speed:.5},...worn(6,.4,.8,.3,.46)},{hal:{glow:['bass',.35]}}),
lab('type','Love letter','Fields of colour, typed out sign by sign',[
  L('fields',{a:.25,b:.8,c:.7,pal:11,speed:.9},{c:['bass',.5]},{seed:90}),
  L('lines',{a:.2,b:0,c:0,level:.8},{},{blend:0,seed:120})],
  {type:{n:92,set:0,con:.3,col:.95,worn:.5,keep:.05},...worn(1,.4,.8,.7,.38)},{type:{con:['bass',.3]}}),
lab('scan','Copy shop','A moving ribbon caught by a slow lamp',[
  L('ribbon',{a:.1,b:.5,c:.5,pal:0,speed:2},{b:['bass',.25],size:['off',0]},{seed:6})],
  {scan:{n:3,ang:20,soft:.08,glow:.4,hue:.25,speed:.8},...worn(2,.35,.9,.6,.42)},{scan:{glow:['hit',.5]}}),
];
TIME_REELS.forEach(r=>r.group='time'); REELS.push(...TIME_REELS);
