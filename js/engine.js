// WebGL2 engine: compiles shaders in the background, renders layers, runs the effects chain.
const VERT = `#version 300 es
out vec2 v;void main(){v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}`;
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;in vec2 v;out vec4 o;
${GLSL_COMMON}`;
const SCENE_MAIN = `
void main(){vec2 p=(v-.5)*2.*vec2(uRes.x/uRes.y,1.);
 p=fold(p,int(uMir.x+.5),uMir.y,radians(uMir.z),uMir.w);
 p=rot(radians(uXf.w))*(p-uXf.xy)/uXf.z;
 vec3 c=max(scene(p,uT,2./uRes.y/uXf.z*max(1.,uK)),0.);
 float l=dot(c,vec3(.3,.59,.11));c=max(mix(vec3(l),c,uCol.z),0.);
 if(abs(uCol.y)>.01)c=hueT(c,radians(uCol.y));
 o=vec4(min(c*uCol.x,vec3(40.)),1);}`;

class Engine {
  constructor(canvas){
    this.canvas=canvas;
    const gl=this.gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false});
    if(!gl) throw new Error('webgl2');
    this.init();
  }
  init(){
    const gl=this.gl;
    this.float=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));
    this.par=gl.getExtension('KHR_parallel_shader_compile');
    this.vao=gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.progs={}; this.errors=[]; this.main=null; this.minis={}; this.hum=null;
    const tex=gl.createTexture(); this.ear={tex}; gl.bindTexture(gl.TEXTURE_2D,tex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,Ear.W,Ear.H);
    for(const [k,v] of [['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]);
  }
  // ---- programs
  source(key){
    const [t,id]=key.split(':');
    if(t==='s') return HEAD+`uniform sampler2D uEar;uniform vec2 uRes;uniform float uT,uK,A,B,C;
      float ear(float x,float g){return texture(uEar,vec2(clamp(x,.004,.996),(1.5+clamp(g,0.,1.)*62.)/64.)).r;}
      float wav(float x){return texture(uEar,vec2(clamp(x,.004,.996),.5/64.)).r*2.-1.;}
      uniform sampler2D uMedia;uniform float uMA;uniform vec4 uMir,uXf;uniform vec3 uCol,uPal[5];
      vec3 hueT(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return c*q+cross(k,c)*s+k*dot(k,c)*(1.-q);}`+SCENES[id].glsl+SCENE_MAIN;
    return HEAD+FX_COMMON+(t==='f'?EFFECTS[id].glsl:PASSES[id]);
  }
  want(key){
    if(this.progs[key]) return this.progs[key];
    const gl=this.gl, sh=(type,src)=>{ const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); return s; };
    const p=gl.createProgram(), vs=sh(gl.VERTEX_SHADER,VERT), fs=sh(gl.FRAGMENT_SHADER,this.source(key));
    gl.attachShader(p,vs); gl.attachShader(p,fs); gl.linkProgram(p);
    return this.progs[key]={p,fs,u:null,ok:null};
  }
  ready(key){                               // true once usable; never blocks while the driver is compiling
    const gl=this.gl, r=this.want(key);
    if(r.ok!==null) return r.ok;
    if(this.par&&!gl.getProgramParameter(r.p,this.par.COMPLETION_STATUS_KHR)) return false;
    r.ok=!!gl.getProgramParameter(r.p,gl.LINK_STATUS);
    if(!r.ok&&!gl.isContextLost()){ const e=key+': '+(gl.getShaderInfoLog(r.fs)||gl.getProgramInfoLog(r.p)); this.errors.push(e); console.error(e); }
    r.u={}; return r.ok;
  }
  settled(key){ this.ready(key); return this.progs[key].ok!==null; }
  all(keys){ keys.forEach(k=>this.want(k)); return keys.every(k=>this.settled(k)); }   // ask for them together, not one after another
  asked(keys){ return keys.every(k=>this.progs[k]); }
  busy(){ let n=0; for(const k in this.progs) if(this.progs[k].ok===null&&!this.settled(k)) n++; return n; }
  keysFor(patch){
    const k=['p:blend','p:copy','p:out'];
    patch.layers.forEach(l=>l.on&&k.push('s:'+l.scene));
    const add=f=>{ if(!f.on) return; if(!f.fx&&(f.p?.mix<1||f.m?.mix||f.a?.mix)) k.push('p:mix'); if(f.fx){ k.push('p:mix'); f.fx.forEach(add); return; } k.push('f:'+f.id); if(f.id==='hal') k.push('p:bright','p:blur'); };
    patch.fx.forEach(add);
    return k;
  }
  allKeys(){ return [...Object.keys(PASSES).map(k=>'p:'+k),...Object.keys(EFFECTS).map(k=>'f:'+k),...Object.keys(SCENES).filter(k=>!SCENES[k].splash).map(k=>'s:'+k)]; }
  // ---- targets
  target(w,h,mips,bytes){
    const gl=this.gl, tex=gl.createTexture(); w=Math.max(1,w|0); h=Math.max(1,h|0);
    gl.bindTexture(gl.TEXTURE_2D,tex);
    const half=this.float&&!bytes;
    gl.texStorage2D(gl.TEXTURE_2D,mips?Math.floor(Math.log2(Math.max(w,h)))+1:1,half?gl.RGBA16F:gl.RGBA8,w,h);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    const fbo=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
    gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
    return {tex,fbo,w,h};
  }
  rig(w,h){
    const t=(d=1,m)=>this.target(w/d,h/d,m);
    return {w,h,a:t(),b:t(),layer:t(),hist:{},h1:t(4),h2:t(4),h3:t(10),h4:t(10)};      // mip, snap, dry and wet are added the first time something needs them
  }
  freeRig(r){ if(!r) return; const gl=this.gl, kill=t=>{gl.deleteTexture(t.tex);gl.deleteFramebuffer(t.fbo);};
    Object.values(r).forEach(t=>t?.tex&&kill(t)); Object.values(r.hist).forEach(kill); }
  size(w,h){ if(this.main&&this.main.w===w&&this.main.h===h) return false; this.freeRig(this.main); this.last=null; this.main=this.rig(w,h); return true; }
  listen(data){ const gl=this.gl; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,this.ear.tex); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Ear.W,Ear.H,gl.RED,gl.UNSIGNED_BYTE,data); }
  // The slow made-up sound, for pictures that draw sound but are not to follow it.
  calm(sec){
    if(!this.hum){ const gl=this.gl, tex=gl.createTexture(); this.hum={tex,at:-1,data:new Uint8Array(Ear.W*Ear.H)}; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,tex); gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,Ear.W,Ear.H); for(const [k,v] of [['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]); }
    if(this.hum.at!==sec){ this.hum.at=sec; Ear.hum(this.hum.data,sec); const gl=this.gl; gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D,this.hum.tex); gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,Ear.W,Ear.H,gl.RED,gl.UNSIGNED_BYTE,this.hum.data); }
    return this.hum;
  }
  // ---- drawing
  draw(key,dst,texs,un){
    const gl=this.gl, r=this.progs[key];
    gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.fbo:null);
    const w=dst?dst.w:this.canvas.width, h=dst?dst.h:this.canvas.height;
    gl.viewport(0,0,w,h); gl.useProgram(r.p);
    const loc=n=>n in r.u?r.u[n]:(r.u[n]=gl.getUniformLocation(r.p,n));
    ['uTex','uB','uC','uEar','uMedia'].forEach((n,i)=>{ if(texs[i]){ gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,texs[i].tex); gl.uniform1i(loc(n),i); } });
    gl.uniform2f(loc('uRes'),w,h);
    for(const n in un){ const x=un[n], l=loc(n); if(l===null) continue;
      if(typeof x==='number') gl.uniform1f(l,x); else if(n==='uP'){ const q=this.six??=new Float32Array(6); q.fill(0); q.set(x); gl.uniform1fv(l,q); }
      else if(n==='uPal') gl.uniform3fv(l,x);
      else if(x.length===3) gl.uniform3fv(l,x); else gl.uniform4fv(l,x); }
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
  // Renders a patch into a rig and returns the finished linear picture.
  //   env: {t, frame, move, age, src, phase(layer)}, and on the timeline also {when, hk, media(layer)}
  render(patch,rig,env){ return this.chain(patch.fx,this.compose(patch,rig,env),rig,env); }
  compose(patch,rig,env){                  // the layers, exposed one over another
    const gl=this.gl, K=rig.h/810; let cur=rig.a, alt=rig.b, first=true;
    const swap=()=>{ [cur,alt]=[alt,cur]; };
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER,cur.fbo); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT);
    if(!this.ready('p:blend')||!this.ready('p:copy')) return cur;
    for(const l of patch.layers){
      if(!running(l,env)||!this.ready('s:'+l.scene)) continue;
      const own=SCENES[l.scene].own?env.media?.(l):null; if(SCENES[l.scene].own&&!own) continue;
      const v={}; for(const s of layerSpecs(l)) v[s.k]=live(l,s,env.src,env);
      this.draw('s:'+l.scene,first?cur:rig.layer,[,,,env.deaf||l.deaf?this.calm(env.sec??env.t):this.ear,own],{uMA:own?own.w/own.h:1,uT:env.phase(l),uK:K,A:v.a,B:v.b,C:v.c,uMir:[v.mir,v.seg,v.mang,v.moff],uXf:[v.x,v.y,v.size,v.turn],uCol:[v.level,v.hue,v.sat],...(v.pal===undefined?{}:{uPal:PALETTES[v.pal].flat})});
      if(!first){ this.draw('p:blend',alt,[cur,rig.layer],{uP:[l.blend]}); swap(); } first=false;      // the first one goes straight on, as there is nothing under it
    }
    return cur;
  }
  chain(fx,cur,rig,env){                   // the effects, one after another
    const gl=this.gl, K=rig.h/810; let alt=cur===rig.a?rig.b:rig.a;
    const swap=()=>{ cur=alt; alt=cur===rig.a?rig.b:rig.a; };
    for(const f of fx){
      if(!running(f,env)){ const h=EFFECTS[f.id]?.history&&!this.used&&rig.hist[(env.hk||'')+f.id]; if(h&&!h.clean){ this.wipe(h); h.clean=true; } continue; }      // an echo that was off starts afresh
      if(f.fx){                              // a rack: its own chain, then mixed with what came in
        const amt=live(f,RACK_PARAMS[0],env.src,env); if(amt<.002) continue;
        const part=amt<.998&&this.ready('p:mix')&&this.ready('p:copy'); if(part) this.draw('p:copy',rig.dry??=this.target(rig.w,rig.h),[cur],{});
        cur=this.chain(f.fx,cur,rig,{...env,hk:(env.hk||'')+f.id+':'}); alt=cur===rig.a?rig.b:rig.a;
        if(part){ this.draw('p:mix',alt,[rig.dry,cur],{uP:[0,amt]}); swap(); } continue;
      }
      if(!this.ready('f:'+f.id)||f.id==='hal'&&(!this.ready('p:bright')||!this.ready('p:blur'))) continue;
      const E=EFFECTS[f.id], wet=f.p.mix===undefined?1:live(f,MIX,env.src,env), part=wet<.998&&this.ready('p:mix'); if(wet<.002&&!E.history) continue;
      const to=part?rig.wet??=this.target(rig.w,rig.h):alt, un={uT:env.clock?.(f)??env.t,uF:env.frame,uK:K,uP:E.params.map(s=>live(f,s,env.src,env))}, pi=E.params.findIndex(s=>s.k==='pal'); if(pi>=0) un.uPal=PALETTES[un.uP[pi]].flat;
      if(f.id==='hal'){
        const r=.55+un.uP[1]*2.2, asp=1;
        this.draw('p:bright',rig.h1,[cur],{uP:[un.uP[3]]});
        this.draw('p:blur',rig.h2,[rig.h1],{uP:[r*asp*K*1.1,0]}); this.draw('p:blur',rig.h1,[rig.h2],{uP:[0,r*K*1.1]});
        this.draw('p:copy',rig.h3,[rig.h1],{});
        this.draw('p:blur',rig.h4,[rig.h3],{uP:[r*K*1.25,0]}); this.draw('p:blur',rig.h3,[rig.h4],{uP:[0,r*K*1.25]});
        this.draw('p:blur',rig.h4,[rig.h3],{uP:[r*K*.6,0]}); this.draw('p:blur',rig.h3,[rig.h4],{uP:[0,r*K*.6]});
        this.draw('f:hal',to,[cur,rig.h1,rig.h3],un);
      } else if(E.mips){
        this.draw('p:copy',rig.mip??=this.target(rig.w,rig.h,true),[cur],{}); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,rig.mip.tex); gl.generateMipmap(gl.TEXTURE_2D);
        this.draw('f:'+f.id,to,[rig.mip],un);
      } else if(E.history){
        const k=(env.hk||'')+f.id, h=rig.hist[k]||(rig.hist[k]=this.target(rig.w,rig.h)); this.used?.add(k);
        h.clean=false; this.draw('f:'+f.id,to,[cur,h],un); this.draw('p:copy',h,[to],{});
      } else this.draw('f:'+f.id,to,[cur],un);
      if(part) this.draw('p:mix',alt,[cur,to],{uP:[0,wet]}); swap();
    }
    return cur;
  }
  frame(patch,env,exposure,dissolve){
    if(!this.main||!this.ready('p:out')) return;
    this.last=this.render(patch,this.main,env);
    this.draw('p:out',null,[this.last,this.main.snap||this.last],{uF:env.frame,uP:[exposure,dissolve]});
  }
  // ---- the timeline: whole films
  begin(){                                  // two spare pictures for the film so far, two for a track
    const r=this.main; for(const k of ['f1','f2','t1','t2']) r[k]??=this.target(r.w,r.h);
    this.used=new Set(); this.wipe(r.f1); return r;
  }
  wipe(t){ const gl=this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo); gl.clearColor(0,0,0,1); gl.clear(gl.COLOR_BUFFER_BIT); }
  end(pic,frame,exposure){                  // shows the picture and drops echoes nobody used
    const h=this.main.hist; for(const k in h) if(!this.used.has(k)){ this.gl.deleteTexture(h[k].tex); this.gl.deleteFramebuffer(h[k].fbo); delete h[k]; }
    this.used=null; this.last=pic; this.draw('p:out',null,[pic,pic],{uF:frame,uP:[exposure,0]});
  }
  upload(slot,source,w,h){                  // a video frame or photograph, into slot.tex
    const gl=this.gl; gl.activeTexture(gl.TEXTURE4);
    if(!slot.tex){ slot.tex=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,slot.tex);
      for(const [k,v] of [['MIN_FILTER','LINEAR'],['MAG_FILTER','LINEAR'],['WRAP_S','CLAMP_TO_EDGE'],['WRAP_T','CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],gl[v]); }
    gl.bindTexture(gl.TEXTURE_2D,slot.tex); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source); slot.w=w; slot.h=h;
  }
  hold(){ if(this.main&&this.last&&this.ready('p:copy')){ this.draw('p:copy',this.main.snap??=this.target(this.main.w,this.main.h),[this.last],{}); return true; } return false; }
  forget(){ if(!this.main) return; const gl=this.gl; Object.values(this.main.hist).forEach(t=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo); gl.clear(gl.COLOR_BUFFER_BIT); }); }
  still(patch,env,w=240,h=135,warm=0,later){      // small picture of a patch, as a data URL; warm: moments to run first, for echoes; later: see fetch
    const gl=this.gl; if(!this.ready('p:out')) return '';
    const {rig,out}=this.minis[w+'x'+h]??={rig:this.rig(w*2,h*2),out:this.target(w,h,false,true)};      // one for each size: clips on the timeline are smaller than the panel's
    Object.values(rig.hist).forEach(t=>{ gl.bindFramebuffer(gl.FRAMEBUFFER,t.fbo); gl.clear(gl.COLOR_BUFFER_BIT); });
    for(let i=warm;i>0;i--) this.render(patch,rig,{...env,t:env.t-i*.3,phase:l=>env.phase(l)-i*.3});
    const r=this.render(patch,rig,env); this.draw('p:out',out,[r,r],{uF:1,uP:[1.1,0]});
    const px=new Uint8ClampedArray(w*h*4); if(later) return this.fetch(px,w,h); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,px); return this.print(px,w,h);
  }
  fetch(px,w,h){                            // the same, without stopping to wait for the graphics card: ready() says when, url() gives the picture
    const gl=this.gl, b=gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER,b); gl.bufferData(gl.PIXEL_PACK_BUFFER,px.length,gl.STREAM_READ); gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null);
    const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); gl.flush();
    return {ready:()=>gl.isContextLost()||gl.getSyncParameter(f,gl.SYNC_STATUS)===gl.SIGNALED,url:()=>{ if(gl.isContextLost()) return ''; gl.bindBuffer(gl.PIXEL_PACK_BUFFER,b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,px); gl.bindBuffer(gl.PIXEL_PACK_BUFFER,null); gl.deleteBuffer(b); gl.deleteSync(f); return this.print(px,w,h); }};
  }
  print(px,w,h){
    const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d',{willReadFrequently:true}), im=x.createImageData(w,h);      // kept off the graphics card, which would make reading it back ten times slower
    for(let y=0;y<h;y++) im.data.set(px.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);
    for(let i=3;i<im.data.length;i+=4) im.data[i]=255;
    x.putImageData(im,0,0); return c.toDataURL('image/jpeg',.82);
  }
}

// How large a picture this computer can keep up with, as a share of full size. It gives way when frames come late, and tries
// again later. If trying was a mistake it waits twice as long before the next time.
class Detail {
  constructor(){ this.scale=1; this.wait=15000; this.tried=-1e9; this.fresh(); }
  fresh(){ this.n=0; this.avg=0; this.since=performance.now(); }
  late(gap,aim){                            // gap: ms since the last frame, aim: ms there should be. True if the size should change
    const now=performance.now(); if(gap>500) return this.fresh(),false; this.avg=this.n++?this.avg+(gap-this.avg)*.06:aim; if(this.n<70) return false;
    if(this.avg>aim*1.4&&this.scale>.42){ if(now-this.tried<20000) this.wait=Math.min(this.wait*2,600000); this.scale*=.82; this.fresh(); return true; }
    if(this.avg<aim*1.12&&this.scale<1&&now-this.since>this.wait){ this.scale=Math.min(1,this.scale/.82); this.tried=now; this.fresh(); return true; }
    return false;
  }
}
