// Presets: quiet and minimal ones, and ones made of moving shapes. Same format as mixes.js.
// worn(stock, how much, halation, warmth, grain): the worn print they are all shown from
const worn=(type,amt,glow,warm,grain,more={})=>({hal:{glow,rad:.55,warm,knee:.2},stock:{type,amt,con:1.08,fade:.22},dust:{dust:.24,scr:.18,hair:.12},grain:{amt:grain,size:1.75,col:.2},gate:{vig:.45},...more});
const QUIET_REELS=[
lab('focus','Night train','One window of light sliding over the wall',[
  L('passing',{a:.12,b:.05,c:.25,level:.33,size:1.1,hue:-150,sat:1.2,speed:1.2},{c:['m2',.2],size:['bass',.14]},{seed:31}),
  L('forms',{a:.12,b:.7,c:.2,level:.55,size:1.7,hue:170,sat:1.1,speed:.6},{b:['mids',.3]},{blend:1,seed:12})],
  {focus:{amt:.16,edge:.3,breath:.3},...worn(6,.55,.7,.3,.52)},{hal:{glow:['hit',.35]}}),
lab('warp','Red room','A red shape breathing in the dark',[
  L('forms',{a:.3,b:.55,c:.05,level:1.1,size:1.9,hue:0,sat:1.4,speed:.55},{b:['m1',.2],size:['bass',.16]},{seed:77})],
  {warp:{amt:.3,size:2.2,speed:.3},...worn(1,.6,.9,.8,.55)},{warp:{amt:['bass',.35]}}),
lab('raster','Dial tone','A ball of light drawn in level lines',[
  L('inner',{a:.45,b:.3,c:.6,level:1.1,size:1.1,hue:0,sat:.9,speed:.5},{a:['bass',.4]},{seed:14})],
  {raster:{n:.35,h:.6,w:.22,soft:.6,col:1},...worn(9,.5,.9,.3,.42)},{raster:{h:['bass',.4]}}),
lab('drip','Wet paint','Pink light running down a black wall',[
  L('forms',{a:.3,b:.2,c:.5,level:1.05,size:1.35,hue:95,sat:1.2,speed:.7},{b:['mids',.2]},{seed:254})],
  {drip:{len:.7,w:.3,cut:.12,wave:.25},...worn(12,.55,.85,.5,.5)},{drip:{len:['bass',.4]}}),
lab('burn','Last reel','The film sticks and starts to burn',[
  L('passing',{a:.3,b:.4,c:.7,level:.9,size:1.2},{c:['m2',.2]},{seed:8})],
  {burn:{amt:.2,size:.75,glow:.85,char:.9,lamp:.25,speed:.7},...worn(1,.7,.9,.85,.55)},{burn:{amt:['level',.25]}}),
lab('matte','Porthole','Blue water through a round window',[
  L('ripples',{a:.35,b:.4,c:.35,level:.8,size:1.5,hue:0,sat:1.2,speed:.6,pal:1},{b:['bass',.4]},{seed:5})],
  {matte:{shape:0,size:.42,soft:.08},...worn(6,.5,.9,.3,.5)},{matte:{size:['bass',.2]}}),
lab('matte','Amber windows','Lit squares in a dark house',[
  L('passing',{a:.45,b:.3,c:.85,level:1.2,size:1.1,sat:1.3},{c:['m2',.2]},{seed:91})],
  {matte:{shape:1,size:.62,n:3,soft:.05,out:.03},...worn(2,.6,.9,.8,.55)},{matte:{size:['bass',.2]}}),
lab('glitch','Dead channel','Bars of colour losing the signal',[
  L('spectra',{a:.25,b:.35,c:.3,level:.95,size:1.4,turn:90,hue:-60,sat:1.3,speed:.5},{c:['bass',.5]},{seed:241})],
  {glitch:{amt:.18,size:.75,slip:.6,smear:.5,speed:.6},...worn(10,.5,.8,.2,.5)},{glitch:{amt:['hit',.55]}}),
lab('slit','Night flight','A dark horizon with city lights rushing under',[
  L('wetglass',{a:.1,b:.5,c:.1,level:1.1,size:1,hue:0,sat:1.2,speed:.5,pal:3},{level:['m2',.03]},{seed:22})],
  {slit:{amt:1,ang:0,pos:.42,gap:.55,speed:.3},...worn(1,.45,1,.6,.48)},{slit:{gap:['bass',-.4]},hal:{glow:['hit',.4]}}),
lab('warp rev','Green corona','A red sun with a green crown that swells with the bass',[
  L('forms',{a:.22,b:.8,c:.3,level:1.1,size:2,turn:90,hue:-90,sat:1.3,speed:.7},{b:['m1',.2]},{seed:145}),
  L('inner',{a:.25,b:.2,c:.4,level:.7,size:1.6,hue:-120,sat:1.1,speed:.4},{a:['bass',.45]},{blend:4,seed:9})],
  {warp:{amt:.35,size:2,speed:.3},rev:{amt:.5,pt:.6,split:.6},...worn(10,.5,.8,.2,.5)},{warp:{amt:['bass',.4]}}),
lab('cut','Blue moon','A paper moon with one slow halo',[
  L('eclipse',{a:.5,b:.3,c:.2,level:1,size:1.3,speed:.6},{b:['bass',.6]},{seed:3})],
  {cut:{tones:4,flat:.5,shade:.6,pal:9,tint:1},...worn(6,.4,.7,.3,.45)},{hal:{glow:['bass',.4]}}),
lab('print','Sodium','A wall of orange lamps that lights in patches',[
  L('forms',{a:.42,b:.7,c:.1,level:1,size:1.6,hue:20,sat:1.3,speed:.8},{size:['bass',.2]},{seed:63})],
  {print:{shape:0,size:.72,ang:0,split:0,ink:.25},...worn(2,.5,1,.8,.42)},{hal:{glow:['hit',.4]}}),
];
const SHAPE_REELS=[
lab('echo','Ring road','Rings opening in the dark, each with a tail',[
  L('kreise',{a:.3,b:.4,c:.45,pal:0,size:1.1,speed:.9},{size:['bass',.10]},{seed:71})],
  {echo:{trail:.45,zoom:.05,twist:.03,hue:.05},...worn(1,.45,.7,.6,.42)},{echo:{zoom:['bass',.2]}}),
lab('multi','Diamond jazz','Diamonds in step, printed five times',[
  L('allegretto',{a:.28,b:.25,c:.3,pal:1,speed:1.1},{b:['bass',.35]},{seed:20})],
  {multi:{n:4,x:.16,y:0,turn:0,size:-.12,hue:.45},...worn(0,.3,.7,.5,.4)},{multi:{x:['bass',.12]}}),
lab('hal','Blue paper','Paper moons on a deep blue wall',[
  L('poem',{a:.18,b:.85,c:.7,pal:9,speed:.7},{b:['bass',.35]},{seed:33})],
  {...worn(6,.45,.8,.3,.5)},{hal:{glow:['hit',.3]}}),
lab('hal','Dab by dab','Spirals laid down one dab at a time',[
  L('mopaint',{a:.38,b:.55,c:.7,pal:7,speed:1.4,level:.85},{size:['bass',.06]},{seed:61})],
  {...worn(2,.4,.5,.6,.4)},{hal:{glow:['bass',.35]}}),
lab('hal','Bebop','Paint and scratches dancing to the drums',[
  L('boogie',{a:.12,b:.55,c:.6,pal:0,speed:1.3,level:.8},{c:['hit',.5],a:['bass',.15]},{seed:16})],
  {...worn(2,.45,.6,.6,.45)},{hal:{glow:['hit',.35]}}),
lab('hal','First contact','Two ringed cells reaching out in the dark',[
  L('tusalava',{a:.05,b:.45,c:.6,pal:0,speed:1.1},{b:['mids',.3],size:['bass',.08]},{seed:41})],
  {...worn(1,.6,.5,.7,.52)},{hal:{glow:['bass',.35]}}),
lab('echo','Scratch swarm','White scratches swarming on black film',[
  L('particles',{a:.55,b:.6,c:.45,pal:9,sat:.4,size:1.2,speed:1.2},{c:['hit',.5],b:['bass',.4]},{seed:52})],
  {echo:{trail:.4,zoom:.03,twist:.02,hue:0},...worn(5,.6,.7,.4,.55)},{echo:{trail:['level',.3]}}),
lab('multi','Every colour','A swarm printed in every colour',[
  L('particles',{a:.4,b:.75,c:.25,pal:7,size:1.5,speed:.9},{b:['bass',.3]},{seed:12})],
  {multi:{n:7,x:.14,y:.05,turn:8,size:-.08,hue:1},...worn(0,.3,.9,.4,.42)},{multi:{turn:['bass',.15]}}),
lab('slit','Light gate','Squares pulled into walls of colour',[
  L('quadrate',{a:.8,b:.6,c:.7,pal:1,speed:1.2},{b:['bass',.3]},{seed:77})],
  {slit:{amt:1,ang:90,pos:.5,gap:.35,speed:.6},...worn(6,.35,.9,.4,.42)},{slit:{gap:['bass',-.3]}}),
lab('print','Halftone moon','One great disc in printed dots',[
  L('kreise',{a:.12,b:.2,c:.2,pal:11,size:1.4,speed:.8},{size:['bass',.12]},{seed:19})],
  {print:{shape:0,size:.5,ang:20,split:.5,ink:.15},...worn(1,.4,.8,.6,.42)},{print:{ang:['m1',.08]}}),
lab('matte','Organ pipes','Bars of colour opening with the bass',[
  L('colourbox',{a:.75,b:0,c:.05,pal:8,speed:.9},{},{seed:88})],
  {matte:{shape:4,size:.5,n:3,soft:.02},...worn(2,.4,.8,.5,.45)},{matte:{size:['bass',.45]}}),
lab('edge','Blackboard','Rings drawn in chalk',[
  L('kreise',{a:.3,b:.35,c:.5,pal:10,speed:.9},{size:['bass',.12]},{seed:140})],
  {edge:{amt:1,w:.15,cut:.1,fill:.03,tint:0},...worn(5,.4,.8,.4,.5)},{hal:{glow:['hit',.45]}}),
];
QUIET_REELS.forEach(r=>r.group='quiet'); SHAPE_REELS.forEach(r=>r.group='shapes');
REELS.push(...QUIET_REELS,...SHAPE_REELS);
