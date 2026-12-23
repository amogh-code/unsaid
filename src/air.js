// The air. A small fluid simulation (velocity + temperature) drawn the way a
// schlieren mirror draws it: you never see the heat, only how it bends the light.
//
// World units: y runs 0 (bottom) to 1 (top), x runs 0 to aspect.

const VERT = `#version 300 es
precision highp float; layout(location=0) in vec2 p; out vec2 uv;
void main(){ uv = p*.5+.5; gl_Position = vec4(p,0.,1.); }`;

const HEAD = `#version 300 es
precision highp float; precision highp sampler2D; in vec2 uv; out vec4 o;
uniform vec2 px; uniform float aspect; uniform float dt;
`;

const FRAG = {
  // carry velocity along itself
  advectVel: `uniform sampler2D vel; uniform float drag;
  void main(){ vec2 v = texture(vel,uv).xy; vec2 q = uv - dt*v/vec2(aspect,1.);
    o = vec4(texture(vel,q).xy*drag,0.,1.); }`,

  // carry temperature along velocity; Catmull-Rom keeps the filaments sharp
  advectHeat: `uniform sampler2D vel; uniform sampler2D heat; uniform float keep, soft;
  vec4 cr(sampler2D t, vec2 u){
    vec2 s = u/px - .5, f = fract(s), c = (floor(s)+.5)*px;
    vec2 w0 = f*(-.5+f*(1.-.5*f)), w1 = 1.+f*f*(-2.5+1.5*f), w2 = f*(.5+f*(2.-1.5*f)), w3 = f*f*(-.5+.5*f);
    vec2 w12 = w1+w2, o12 = w2/w12;
    vec2 a = c-px, b = c+o12*px, d = c+2.*px;
    vec4 r = texture(t,vec2(b.x,a.y))*w12.x*w0.y + texture(t,vec2(a.x,b.y))*w0.x*w12.y
           + texture(t,b)*w12.x*w12.y + texture(t,vec2(d.x,b.y))*w3.x*w12.y + texture(t,vec2(b.x,d.y))*w12.x*w3.y;
    float w = w12.x*w0.y+w0.x*w12.y+w12.x*w12.y+w3.x*w12.y+w12.x*w3.y; r /= w;
    vec4 n0 = texture(t,c), n1 = texture(t,c+vec2(px.x,0.)), n2 = texture(t,c+vec2(0.,px.y)), n3 = texture(t,c+px);
    return clamp(r, min(min(n0,n1),min(n2,n3)), max(max(n0,n1),max(n2,n3)));
  }
  void main(){ vec2 v = texture(vel,uv).xy; vec2 q = uv - dt*v/vec2(aspect,1.);
    vec4 h = cr(heat,q);
    vec4 n = .25*(texture(heat,q+vec2(px.x*1.5,0.))+texture(heat,q-vec2(px.x*1.5,0.))+texture(heat,q+vec2(0.,px.y*1.5))+texture(heat,q-vec2(0.,px.y*1.5)));
    h = mix(h,n,soft); float e = smoothstep(0.,.03,uv.y)*smoothstep(0.,.03,1.-uv.y)*smoothstep(0.,.03,uv.x)*smoothstep(0.,.03,1.-uv.x);
    o = h*keep*mix(.9,1.,e); }`,

  // warm air rises, cold air falls, and everything curls
  forces: `uniform sampler2D vel; uniform sampler2D heat; uniform float buoy, curl, time, stir;
  float w(vec2 u){ return (texture(vel,u+vec2(px.x,0.)).y-texture(vel,u-vec2(px.x,0.)).y)-(texture(vel,u+vec2(0.,px.y)).x-texture(vel,u-vec2(0.,px.y)).x); }
  vec2 h2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))); return -1.+2.*fract(sin(p)*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
    return mix(mix(dot(h2(i),f),dot(h2(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h2(i+vec2(0,1)),f-vec2(0,1)),dot(h2(i+1.),f-1.),u.x),u.y); }
  void main(){ vec2 v = texture(vel,uv).xy; vec4 h = texture(heat,uv);
    float c=w(uv), l=abs(w(uv-vec2(px.x,0.))), r=abs(w(uv+vec2(px.x,0.))), b=abs(w(uv-vec2(0.,px.y))), t=abs(w(uv+vec2(0.,px.y)));
    vec2 g = vec2(t-b, l-r); g /= length(g)+1e-4; v += curl*c*g*dt;
    v.y += buoy*h.x*dt;
    vec2 P = uv*vec2(aspect,1.);
    float a = abs(h.y)*stir; // air that carries unrest shivers
    if(a>.001){ float s=22.; vec2 e=vec2(.01,0.); vec3 k=vec3(P*s,time*2.6);
      float n0=n(k.xy+vec2(k.z,-k.z*.7)), nx=n(k.xy+e.xy*s+vec2(k.z,-k.z*.7)), ny=n(k.xy+e.yx*s+vec2(k.z,-k.z*.7));
      v += a*vec2(ny-n0,-(nx-n0))*dt*60.; }
    o = vec4(v,0.,1.); }`,

  div: `uniform sampler2D vel;
  void main(){ float l=texture(vel,uv-vec2(px.x,0.)).x, r=texture(vel,uv+vec2(px.x,0.)).x, b=texture(vel,uv-vec2(0.,px.y)).y, t=texture(vel,uv+vec2(0.,px.y)).y;
    vec2 c=texture(vel,uv).xy; if(uv.x-px.x<0.) l=-c.x; if(uv.x+px.x>1.) r=-c.x; if(uv.y-px.y<0.) b=-c.y; if(uv.y+px.y>1.) t=-c.y;
    o = vec4(.5*(r-l+t-b),0.,0.,1.); }`,
  prs: `uniform sampler2D prs; uniform sampler2D div;
  void main(){ float l=texture(prs,uv-vec2(px.x,0.)).x, r=texture(prs,uv+vec2(px.x,0.)).x, b=texture(prs,uv-vec2(0.,px.y)).x, t=texture(prs,uv+vec2(0.,px.y)).x;
    o = vec4((l+r+b+t-texture(div,uv).x)*.25,0.,0.,1.); }`,
  grad: `uniform sampler2D prs; uniform sampler2D vel;
  void main(){ float l=texture(prs,uv-vec2(px.x,0.)).x, r=texture(prs,uv+vec2(px.x,0.)).x, b=texture(prs,uv-vec2(0.,px.y)).x, t=texture(prs,uv+vec2(0.,px.y)).x;
    o = vec4(texture(vel,uv).xy-.5*vec2(r-l,t-b),0.,1.); }`,

  // add a soft round push / a soft round warmth (drawn with blending, only where it lands)
  splat: `uniform vec2 at; uniform vec4 add; uniform float rad;
  void main(){ vec2 d=(uv-at/vec2(aspect,1.))*vec2(aspect,1.); o = add*exp(-dot(d,d)/(rad*rad)); }`,
  // hold a round area near a set temperature (a body, not a puff)
  hold: `uniform vec2 at; uniform vec4 to; uniform float rad, rate, wob, time;
  void main(){ vec2 d=(uv-at/vec2(aspect,1.))*vec2(aspect,1.); float a=atan(d.y,d.x);
    float r=rad*(1.+wob*(.5*sin(a*3.+time*1.7)+.3*sin(a*5.-time*2.9)+.2*sin(a*9.+time*4.1)));
    float m=1.-smoothstep(r*.55,r*1.05,length(d)); o = vec4(to.xy,0.,clamp(m*rate,0.,1.)); }`,
  // letters that are warmer or colder than the room
  stamp: `uniform sampler2D mask; uniform float rate;
  void main(){ vec4 m=texture(mask,vec2(uv.x,1.-uv.y)); o = vec4((m.r-.5)*2.3,m.g,0.,clamp(m.a*rate,0.,1.)); }`,

  // the mirror
  view: `uniform sampler2D heat; uniform sampler2D ink; uniform vec2 res; uniform vec3 lens; uniform float cut, gain, angle, grain, time, inkOn, inkIn, edge;
  uniform vec3 paper, inkCol, paperN, inkN, field, warm, cold, lift, dark; uniform vec4 rings[8]; uniform float seen, fine;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
  vec2 g(vec2 u, float k){ vec2 e=px*k; return vec2(texture(heat,u+vec2(e.x,0.)).x-texture(heat,u-vec2(e.x,0.)).x, texture(heat,u+vec2(0.,e.y)).x-texture(heat,u-vec2(0.,e.y)).x)/(2.*k); }
  void main(){
    vec2 P = uv*vec2(aspect,1.); float dd = length(P-lens.xy), aa = 1.2/res.y;
    // where the knife is: day on one side of it, night on the other, with the
    // faint fringes light really makes beside a straight edge
    float q0 = ((P.x-aspect*.5)*.94+(P.y-.5)*.34)/(aspect*.47+.17)-cut, knife = smoothstep(-.0012,.0012,q0);
    float fr = q0>0. ? exp(-q0*16.)*cos(q0*q0*2600.+.8)*.10 : 0.;
    float inside = 1.-smoothstep(lens.z-aa,lens.z+aa,dd);
    vec2 G = g(uv,1.)*fine + g(uv,3.)*1.0 + g(uv,7.)*1.6;   // fine and broad bending; summing scales stands in for looking through a depth of air
    vec2 B = g(uv,6.);
    float T = texture(heat,uv).x;
    for(int i=0;i<8;i++){ vec4 r=rings[i]; if(r.w<.004) continue; vec2 d=P-r.xy; float L=length(d); float w=.0065+.012*r.z;
      float q=(L-r.z)/w; G += (d/max(L,1e-4))*(-q)*exp(-q*q)*r.w*.12; }
    vec2 D = G*gain;                                       // how far the light is thrown
    vec2 k = vec2(cos(angle),sin(angle)); float s = dot(D,k), m = length(D);
    // knife edge: 1 = open (bright field), 0 = closed (dark field)
    float lum = mix( .018 + 1.15*pow(smoothstep(0.,1.15,m),.72)*(.66+.34*tanh(s*1.4)), 1.+ .62*tanh(s*.95) - .10*tanh(m), knife);
    vec3 tint = mix(cold,warm,smoothstep(-.10,.10,T));
    vec3 col = field*lum;
    float c = 1.-exp(-m*1.15);
    vec3 bright = mix(col, col*mix(vec3(1.),tint*1.55,.9), c*.80) + lift*max(0.,s)*.10;
    vec3 night = dark + tint*lum*1.45 + mix(vec3(.75,.9,1.),vec3(1.,.88,.74),smoothstep(-.1,.1,T))*smoothstep(.55,2.4,m)*.75;
    vec3 inr = mix(night,bright,knife);
    float vig = smoothstep(lens.z, lens.z*.55, dd); inr *= mix(.93,1.,vig);
    // the words, seen through moving air
    vec2 bend = clamp(B*gain*.006,-.010,.010)*inkOn;
    float a0 = texture(ink,vec2(uv.x,1.-uv.y)).a, a1 = texture(ink,vec2(uv.x+bend.x/aspect,1.-uv.y-bend.y)).a;
    vec3 page = mix(paperN,paper,knife), pen = mix(inkN,inkCol,knife);
    vec3 outc = mix(page,pen,a0*inkOn);
    inr = mix(inr, pen, a1*inkOn*inkIn);
    inr = mix(page,inr,seen);
    vec3 r = mix(outc,inr,inside);
    float ring = 1.-smoothstep(0.,aa*1.3,abs(dd-lens.z)); r = mix(r, pen, ring*edge);
    r += fr*knife;
    r += (hash(uv*res+fract(time)*91.7)-.5)*grain;
    o = vec4(r,1.); }`,
};

const DOTS_V = `#version 300 es
precision highp float; layout(location=1) in vec3 pos; layout(location=2) in vec3 sa; layout(location=3) in vec3 sb;
uniform mat3 rot; uniform vec3 lens, wa, wb; uniform float aspect, size, zoom; out float on, deep;
void main(){ vec3 p = rot*((pos-vec3(0.,-16.,8.))/88.); float k = 1./(1.-p.z*.22); vec2 q = lens.xy + p.xy*k*lens.z*zoom;
  on = clamp(dot(sa,wa)+dot(sb,wb),0.,1.); deep = p.z*.5+.5; gl_Position = vec4(q.x/aspect*2.-1., q.y*2.-1., 0., 1.); gl_PointSize = size*k*(1.+1.1*on*on); }`;
const DOTS_F = `#version 300 es
precision highp float; in float on, deep; out vec4 o; uniform vec3 base, hot; uniform float alpha;
void main(){ vec2 d = gl_PointCoord-.5; float m = 1.-smoothstep(.32,.5,length(d)); float a = m*alpha*mix(.10+.55*deep*deep, .35+.65*deep, on*on); o = vec4(mix(base,hot,smoothstep(.15,.6,on)),a); }`;

export class Air {
  constructor(canvas, { simShort = 168, heatShort = 640, jacobi = 16 } = {}) {
    this.canvas = canvas; this.opt = { simShort, heatShort, jacobi };
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.gl = gl;
    if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('float');
    gl.getExtension('OES_texture_float_linear');
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.P = {}; for (const k in FRAG) this.P[k] = this.program(FRAG[k]);
    this.time = 0; this.rings = Array.from({length:8},()=>[0,0,0,0]); this.ringI = 0;
    this.ink = this.tex2d(); this.mask = this.tex2d(); this.hasMask = false;
    this.buoy = 1.5; this.curl = .003; this.cool = 2.6; this.stir = .5; this.drag = .55; this.soft = .22;
    this.look = { lens: [.5, .5, .3], cut: -1.2, gain: 8, angle: .6, grain: .016, inkOn: 0, inkIn: 1, edge: .9, seen: 1, fine: .15,
      paper: [.898, .906, .922], ink: [.086, .09, .118], paperN: [.035, .037, .05], inkN: [.93, .94, .96],
      field: [.914, .922, .937], warm: [1, .55, .36], cold: [.36, .66, .86], lift: [1, .95, .86], dark: [.02, .022, .034] };
    this.resize();
  }
  program(f, v = VERT) {
    const gl=this.gl, sh=(t,s)=>{ const o=gl.createShader(t); gl.shaderSource(o,s); gl.compileShader(o); if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)+'\n'+s.slice(0,200)); return o; };
    const p=gl.createProgram(); gl.attachShader(p,sh(gl.VERTEX_SHADER,v)); gl.attachShader(p,sh(gl.FRAGMENT_SHADER,v===VERT?HEAD+f:f)); gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u={}; for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){ const a=gl.getActiveUniform(p,i); u[a.name.replace('[0]','')]=gl.getUniformLocation(p,a.name); }
    return {p,u};
  }
  tex2d(){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v); return t; }
  target(w,h,int,fmt){ const gl=this.gl,t=gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D,t); gl.texImage2D(gl.TEXTURE_2D,0,int,w,h,0,fmt,gl.HALF_FLOAT,null);
    for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
    const f=gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER,f); gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0); gl.viewport(0,0,w,h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); return {t,f,w,h}; }
  pair(...a){ let x=this.target(...a), y=this.target(...a); return { get r(){return x}, get w(){return y}, swap(){[x,y]=[y,x]}, all:()=>[x,y] }; }
  resize(){
    const gl=this.gl,c=this.canvas,W=c.width,H=c.height; if(this.W===W&&this.H===H&&this.made===this.opt.heatShort) return; this.made=this.opt.heatShort; this.W=W; this.H=H; this.aspect=W/H;
    for(const p of [this.vel,this.heat,this.prs]) if(p) for(const t of p.all()){ gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } if(this.dv){ gl.deleteTexture(this.dv.t); gl.deleteFramebuffer(this.dv.f); }
    const dims=s=>W>H?[Math.round(s*Math.min(W/H,2.4)),s]:[s,Math.round(s*Math.min(H/W,2.4))]; const [sw,shh]=dims(this.opt.simShort),[hw,hh]=dims(this.opt.heatShort);
    this.vel=this.pair(sw,shh,gl.RG16F,gl.RG); this.prs=this.pair(sw,shh,gl.R16F,gl.RED); this.dv=this.target(sw,shh,gl.R16F,gl.RED); this.heat=this.pair(hw,hh,gl.RGBA16F,gl.RGBA);
  }
  upload(which,cv){ const gl=this.gl; gl.bindTexture(gl.TEXTURE_2D,this[which]); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv); if(which==='mask') this.hasMask=true; }
  run(name,dst,tex,uni){ const gl=this.gl,{p,u}=this.P[name]; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER,dst?dst.f:null); const w=dst?dst.w:this.W,h=dst?dst.h:this.H; gl.viewport(0,0,w,h);
    if(u.px) gl.uniform2f(u.px,1/w,1/h); if(u.aspect) gl.uniform1f(u.aspect,this.aspect); if(u.dt) gl.uniform1f(u.dt,this.dt||0); if(u.time) gl.uniform1f(u.time,this.time);
    let i=0; for(const k in tex){ if(!u[k]) continue; gl.activeTexture(gl.TEXTURE0+i); gl.bindTexture(gl.TEXTURE_2D,tex[k]); gl.uniform1i(u[k],i++); }
    for(const k in uni){ const v=uni[k]; if(u[k]===undefined||u[k]===null) continue; if(typeof v==='number') gl.uniform1f(u[k],v); else if(v.length===2) gl.uniform2fv(u[k],v); else if(v.length===3) gl.uniform3fv(u[k],v); else if(v.length===4) gl.uniform4fv(u[k],v); else gl.uniform4fv(u[k],v); }
    gl.drawArrays(gl.TRIANGLES,0,3); }
  // draw straight into a texture, touching only a square around (x,y)
  blend(name,dst,uni,tex,x,y,r,mode){
    const gl=this.gl; gl.enable(gl.BLEND); if(mode==='add') gl.blendFunc(gl.ONE,gl.ONE); else gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
    if(r){ const sx=dst.w/this.aspect, sy=dst.h, x0=Math.max(0,Math.floor((x-r)*sx)), y0=Math.max(0,Math.floor((y-r)*sy)), x1=Math.min(dst.w,Math.ceil((x+r)*sx)), y1=Math.min(dst.h,Math.ceil((y+r)*sy)); if(x1<=x0||y1<=y0){ gl.disable(gl.BLEND); return; } gl.enable(gl.SCISSOR_TEST); gl.scissor(x0,y0,x1-x0,y1-y0); }
    this.run(name,dst,tex||{},uni); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.BLEND);
  }
  push(x,y,dx,dy,r=.05){ this.blend('splat',this.vel.r,{at:[x,y],add:[dx,dy,0,0],rad:r},null,x,y,r*2.6,'add'); }
  puff(x,y,temp,unrest=0,r=.05){ this.blend('splat',this.heat.r,{at:[x,y],add:[temp,unrest,0,0],rad:r},null,x,y,r*2.6,'add'); }
  body(x,y,temp,unrest,r,rate=.2,wob=0){ this.blend('hold',this.heat.r,{at:[x,y],to:[temp,unrest,0,1],rad:r,rate,wob},null,x,y,r*1.5,'mix'); }
  letters(rate){ if(this.hasMask) this.blend('stamp',this.heat.r,{rate},{mask:this.mask},0,0,0,'mix'); }
  still(){ const gl=this.gl; for(const p of [this.vel,this.heat,this.prs]) for(const t of p.all()){ gl.bindFramebuffer(gl.FRAMEBUFFER,t.f); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); } for(const r of this.rings) r[3]=0; }
  ring(x,y,amp=1){ this.rings[this.ringI++%8]=[x,y,.004,amp]; }
  step(dt){
    this.dt=dt; this.time+=dt; const o=this;
    o.run('forces',o.vel.w,{vel:o.vel.r.t,heat:o.heat.r.t},{buoy:o.buoy,curl:o.curl/ (1/o.vel.r.h),stir:o.stir}); o.vel.swap();
    o.run('div',o.dv,{vel:o.vel.r.t}); for(let i=0;i<o.opt.jacobi;i++){ o.run('prs',o.prs.w,{prs:o.prs.r.t,div:o.dv.t}); o.prs.swap(); }
    o.run('grad',o.vel.w,{prs:o.prs.r.t,vel:o.vel.r.t}); o.vel.swap();
    o.run('advectVel',o.vel.w,{vel:o.vel.r.t},{drag:Math.exp(-dt*o.drag)}); o.vel.swap();
    o.run('advectHeat',o.heat.w,{vel:o.vel.r.t,heat:o.heat.r.t},{keep:Math.exp(-dt/o.cool),soft:o.soft}); o.heat.swap();
    for(const r of o.rings){ if(r[3]>.001){ r[2]+=dt*(.34); r[3]*=Math.exp(-dt*2.6); } }
  }
  draw(){ const l=this.look; const R=new Float32Array(32); this.rings.forEach((r,i)=>R.set(r,i*4));
    this.run('view',null,{heat:this.heat.r.t,ink:this.ink},{res:[this.W,this.H],lens:l.lens,cut:l.cut,gain:l.gain,angle:l.angle,grain:l.grain,inkOn:l.inkOn,inkIn:l.inkIn,edge:l.edge,seen:l.seen,fine:l.fine,paper:l.paper,inkCol:l.ink,paperN:l.paperN,inkN:l.inkN,field:l.field,warm:l.warm,cold:l.cold,lift:l.lift,dark:l.dark,rings:R}); }
  // points: Int8 xyz (mm) and six Uint8 strengths, nine bytes each
  loadDots(buf){ const gl=this.gl; this.dots={ n:buf.byteLength/9|0, b:gl.createBuffer(), prog:this.program(DOTS_F,DOTS_V) }; gl.bindBuffer(gl.ARRAY_BUFFER,this.dots.b); gl.bufferData(gl.ARRAY_BUFFER,buf,gl.STATIC_DRAW);
    gl.vertexAttribPointer(1,3,gl.BYTE,false,9,0); gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,9,3); gl.vertexAttribPointer(3,3,gl.UNSIGNED_BYTE,true,9,6); }
  drawDots({ rot, weights, alpha=1, size=2, zoom=.80, base, hot }){ if(!this.dots||alpha<.004) return; const gl=this.gl,{p,u}=this.dots.prog; gl.useProgram(p); gl.bindFramebuffer(gl.FRAMEBUFFER,null); gl.viewport(0,0,this.W,this.H);
    for(const i of [1,2,3]) gl.enableVertexAttribArray(i); gl.uniformMatrix3fv(u.rot,false,rot); gl.uniform3fv(u.lens,this.look.lens); gl.uniform3fv(u.wa,weights.slice(0,3)); gl.uniform3fv(u.wb,weights.slice(3)); gl.uniform1f(u.aspect,this.aspect); gl.uniform1f(u.size,size); gl.uniform1f(u.zoom,zoom); gl.uniform1f(u.alpha,alpha); gl.uniform3fv(u.base,base); gl.uniform3fv(u.hot,hot);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.POINTS,0,this.dots.n); gl.disable(gl.BLEND); for(const i of [1,2,3]) gl.disableVertexAttribArray(i); }
}
