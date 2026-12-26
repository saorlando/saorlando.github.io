/* Live 2D gas dynamics of a supernova remnant, in WebGL2.
   Euler equations, ideal gas (gamma = 5/3), planar geometry, dimensionless code units.
   MUSCL reconstruction (van Leer limiter), HLLC fluxes with HLL at strong shocks, two-stage Runge-Kutta.
   Not included: magnetic field, radiative cooling, thermal conduction, gravity, nuclear heating.
   This is an illustration, not a research model. */
(function () {
"use strict";
const GAMMA = 5 / 3;
const VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
`;
const STEP = HEAD + `
uniform sampler2D uU,uC,uU0,uC0; uniform float dtdx,stage;
layout(location=0) out vec4 oU; layout(location=1) out vec4 oC;
const float G=${GAMMA.toFixed(8)};
ivec2 N; ivec2 I;
struct W{ vec4 w; vec2 c; };              // w = rho, vx, vy, p ; c = tracer fractions
W get(int i,int j){
  ivec2 q=clamp(I+ivec2(i,j),ivec2(0),N-1);  // zero-gradient (outflow) boundaries
  vec4 u=texelFetch(uU,q,0); vec2 c=texelFetch(uC,q,0).xy;
  float r=max(u.x,1e-4); vec2 v=u.yz/r;
  return W(vec4(r,v,max((G-1.)*(u.w-.5*r*dot(v,v)),1e-6)),c/r);
}
vec4 lim(vec4 a,vec4 b){ vec4 s=a*b; return mix(vec4(0.),2.*s/(a+b+vec4(equal(a+b,vec4(0.)))),step(vec4(1e-30),s)); }
vec2 lim(vec2 a,vec2 b){ return lim(vec4(a,0.,0.),vec4(b,0.,0.)).xy; }
void faces(W a,W b,W c,out W lo,out W hi){  // states at the low and high faces of cell b
  vec4 s=.5*lim(b.w-a.w,c.w-b.w); vec2 t=.5*lim(b.c-a.c,c.c-b.c);
  lo=W(b.w-s,b.c-t); hi=W(b.w+s,b.c+t);
}
vec4 cons(vec4 w){ return vec4(w.x,w.x*w.yz,w.w/(G-1.)+.5*w.x*dot(w.yz,w.yz)); }
vec4 phys(vec4 w,vec4 u){ return vec4(u.y,u.y*w.y+w.w,u.z*w.y,(u.w+w.w)*w.y); }
void flux(W L,W R,bool shock,out vec4 F,out vec2 C){  // normal velocity in w.y
  float cl=sqrt(G*L.w.w/L.w.x),cr=sqrt(G*R.w.w/R.w.x);
  float sl=min(L.w.y-cl,R.w.y-cr),sr=max(L.w.y+cl,R.w.y+cr);
  vec4 ul=cons(L.w),ur=cons(R.w),fl=phys(L.w,ul),fr=phys(R.w,ur);
  if(sl>=0.) F=fl; else if(sr<=0.) F=fr;
  else if(shock) F=(sr*fl-sl*fr+sl*sr*(ur-ul))/(sr-sl);
  else {
    float ml=L.w.x*(sl-L.w.y),mr=R.w.x*(sr-R.w.y);
    float sm=(R.w.w-L.w.w+ml*L.w.y-mr*R.w.y)/(ml-mr);
    if(sm>=0.){ float r=ml/(sl-sm); vec4 us=vec4(r,r*sm,r*L.w.z,r*(ul.w/L.w.x+(sm-L.w.y)*(sm+L.w.w/ml))); F=fl+sl*(us-ul); }
    else { float r=mr/(sr-sm); vec4 us=vec4(r,r*sm,r*R.w.z,r*(ur.w/R.w.x+(sm-R.w.y)*(sm+R.w.w/mr))); F=fr+sr*(us-ur); }
  }
  C=F.x*(F.x>0.?L.c:R.c);
}
W sw(W a){ return W(a.w.xzyw,a.c); }
bool sh(float a,float b,float c,float d,float e,float f){ float lo=min(min(min(a,b),min(c,d)),min(e,f)),hi=max(max(max(a,b),max(c,d)),max(e,f)); return hi>3.*lo; }
void main(){
  N=textureSize(uU,0); I=ivec2(gl_FragCoord.xy);
  W c=get(0,0),w1=get(-1,0),e1=get(1,0),s1=get(0,-1),n1=get(0,1);
  W w2=get(-2,0),e2=get(2,0),s2=get(0,-2),n2=get(0,2);
  float nw=get(-1,1).w.w,ne=get(1,1).w.w,sw_=get(-1,-1).w.w,se=get(1,-1).w.w;
  W cl,ch,al,ah,bl,bh; vec4 F0,F1,G0,G1; vec2 A0,A1,B0,B1;
  faces(w1,c,e1,cl,ch); faces(w2,w1,c,al,ah); faces(c,e1,e2,bl,bh);
  flux(ah,cl,sh(w1.w.w,c.w.w,nw,n1.w.w,sw_,s1.w.w),F0,A0);
  flux(ch,bl,sh(e1.w.w,c.w.w,ne,n1.w.w,se,s1.w.w),F1,A1);
  c=sw(c);
  faces(sw(s1),c,sw(n1),cl,ch); faces(sw(s2),sw(s1),c,al,ah); faces(c,sw(n1),sw(n2),bl,bh);
  flux(ah,cl,sh(s1.w.w,c.w.w,sw_,w1.w.w,se,e1.w.w),G0,B0);
  flux(ch,bl,sh(n1.w.w,c.w.w,nw,w1.w.w,ne,e1.w.w),G1,B1);
  vec4 U=texelFetch(uU,I,0)-dtdx*(F1-F0+(G1-G0).xzyw);
  vec2 C=texelFetch(uC,I,0).xy-dtdx*(A1-A0+B1-B0);
  if(stage>.5){ U=.5*(U+texelFetch(uU0,I,0)); C=.5*(C+texelFetch(uC0,I,0).xy); }
  oU=U; oC=vec4(C,0.,0.);
}`;
const CLOUD = HEAD + `
uniform sampler2D uU,uC; uniform vec3 cloud; uniform float amp;
layout(location=0) out vec4 oU; layout(location=1) out vec4 oC;
void main(){ ivec2 I=ivec2(gl_FragCoord.xy); vec4 u=texelFetch(uU,I,0); vec4 c=texelFetch(uC,I,0);
  float f=amp*exp(-pow(distance(gl_FragCoord.xy,cloud.xy)/cloud.z,4.));   // add gas at the local velocity and pressure
  vec2 v=u.yz/u.x; float d=f; oU=vec4(u.x+d,u.yz+d*v,u.w+.5*d*dot(v,v)); oC=c; }`;
const EMIT = HEAD + `
uniform sampler2D uU,uC; out vec4 o;
void main(){ ivec2 I=ivec2(gl_FragCoord.xy); vec4 u=texelFetch(uU,I,0); vec2 c=clamp(texelFetch(uC,I,0).xy/u.x,0.,1.);
  vec2 v=u.yz/u.x; float p=max(.6666667*(u.w-.5*u.x*dot(v,v)),1e-6), T=p/u.x;
  float hot=smoothstep(.006,.05,T), em=u.x*u.x*sqrt(T)*hot;                // thermal-like emission from shocked gas
  ivec2 n=textureSize(uU,0)-1;
  #define R(i,j) texelFetch(uU,clamp(I+ivec2(i,j),ivec2(0),n),0).x
  float gr=length(vec2(R(1,0)-R(-1,0),R(0,1)-R(0,-1)))/u.x;                // density gradient, to bring out filaments
  float core=smoothstep(.15,.8,c.y/max(c.x,.02)), ej=smoothstep(.04,.45,c.x);
  vec3 csm=mix(vec3(.05,.16,.95),vec3(.15,.75,1.),smoothstep(.5,3.5,u.x)), si=vec3(1.,.56,.10), fe=vec3(1.,.07,.20);
  vec3 col=mix(csm*.42,mix(si,fe,core)*1.05,ej)*pow(em,.55)*(.55+2.2*min(gr,1.4));
  col+=hot*ej*mix(si,fe,core)*.55*min(gr,1.5);
  col+=(1.-hot)*c.x*mix(vec3(.62,.16,.95),vec3(1.,.10,.42),core)*(.30*pow(u.x,.45)*(.35+3.*min(gr,.9)));
  col+=(1.-hot)*(1.-c.x)*vec3(.16,.22,.75)*.34*pow(max(u.x-2.6,0.),.6);
  o=vec4(col,1.); }`;
const BLUR = HEAD + `
uniform sampler2D t; uniform vec2 d; out vec4 o; uniform vec2 res;
void main(){ vec2 x=gl_FragCoord.xy/res; vec3 s=texture(t,x).rgb*.2; float w=.2;
  for(int i=1;i<9;i++){ float g=.2*exp(-float(i*i)/22.); s+=g*(texture(t,x+d*float(i)).rgb+texture(t,x-d*float(i)).rgb); w+=2.*g; }
  o=vec4(s/w,1.); }`;
const SHOW = HEAD + `
uniform sampler2D t,b; uniform vec2 res,star; uniform float flash; out vec4 o;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec3 cub(vec2 x){ vec2 e=1./vec2(textureSize(t,0)); vec3 m=texture(t,x).rgb;
  vec3 a=.25*(texture(t,x+vec2(e.x,0.)).rgb+texture(t,x-vec2(e.x,0.)).rgb+texture(t,x+vec2(0.,e.y)).rgb+texture(t,x-vec2(0.,e.y)).rgb);
  return max(m+.35*(m-a),0.); }
void main(){ vec2 x=gl_FragCoord.xy/res; vec3 c=cub(x)+.8*texture(b,x).rgb;
  float r=distance(gl_FragCoord.xy,star*res)/min(res.x,res.y);
  c+=flash*(vec3(1.,.86,.7)*.012/(r*r+.0015)+vec3(.5,.3,.7)*exp(-r*3.));
  vec2 g=floor(gl_FragCoord.xy/3.); float s=h(g); if(s>.9985) c+=vec3(.75,.8,1.)*pow(h(g+7.),3.)*.5*smoothstep(.5,.0,length(c));
  c=1.-exp(-1.35*c); o=vec4(mix(vec3(.030,.018,.075),vec3(1.),c)+(h(gl_FragCoord.xy)-.5)/255.,1.); }`;

class Remnant {
  constructor(canvas) {
    this.cv = canvas;
    const gl = this.gl = canvas.getContext("webgl2", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl || !gl.getExtension("EXT_color_buffer_float")) throw new Error("WebGL2 float targets not available");
    this.P = {}; for (const [k, s] of Object.entries({ STEP, CLOUD, EMIT, BLUR, SHOW })) this.P[k] = this.prog(s);
    gl.bindVertexArray(gl.createVertexArray());
  }
  prog(fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
    }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  tex(w, h, fmt, filter, data) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, gl.RGBA, gl.FLOAT, data || null);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    return t;
  }
  target(w, h, fmts, filter, data) {
    const gl = this.gl, f = gl.createFramebuffer(), t = fmts.map((m, i) => this.tex(w, h, m, filter, data && data[i]));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    t.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0));
    gl.drawBuffers(t.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    return { f, t, w, h };
  }
  free() { const gl = this.gl; for (const s of [...(this.S || []), this.E, this.B1, this.B2]) if (s) { s.t.forEach(x => gl.deleteTexture(x)); gl.deleteFramebuffer(s.f); } this.S = null; }
  /* init(x, y) returns [rho, vx, vy, p, ejecta fraction, core fraction] in code units */
  setup(nx, ny, dx, smax, init) {
    this.free(); const gl = this.gl, U = new Float32Array(nx * ny * 4), C = new Float32Array(nx * ny * 4);
    for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k += 4) {
      const [r, u, v, p, a, b] = init((i + .5) * dx, (j + .5) * dx);
      U[k] = r; U[k + 1] = r * u; U[k + 2] = r * v; U[k + 3] = p / (GAMMA - 1) + .5 * r * (u * u + v * v); C[k] = r * a; C[k + 1] = r * b;
    }
    const f = [gl.RGBA32F, gl.RGBA32F], n = gl.NEAREST;
    this.S = [this.target(nx, ny, f, n, [U, C]), this.target(nx, ny, f, n), this.target(nx, ny, f, n)];
    this.E = this.target(nx, ny, [gl.RGBA16F], gl.LINEAR);
    const bw = nx >> 2, bh = ny >> 2; this.B1 = this.target(bw, bh, [gl.RGBA16F], gl.LINEAR); this.B2 = this.target(bw, bh, [gl.RGBA16F], gl.LINEAR);
    this.nx = nx; this.ny = ny; this.dx = dx; this.t = 0; this.dt = .4 * dx / smax;   // fixed step: smax bounds |v|+c
  }
  pass(P, dst, tex, uni) {
    const gl = this.gl; gl.useProgram(P.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.f : null);
    gl.viewport(0, 0, dst ? dst.w : this.cv.width, dst ? dst.h : this.cv.height);
    let i = 0; for (const k in tex) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[k]); gl.uniform1i(P.u[k], i++); }
    for (const k in uni) { const v = uni[k]; Array.isArray(v) ? gl["uniform" + v.length + "f"](P.u[k], ...v) : gl.uniform1f(P.u[k], v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  step(n) {
    for (let k = 0; k < n; k++) {
      const [a, b, c] = this.S, r = this.dt / this.dx;
      this.pass(this.P.STEP, b, { uU: a.t[0], uC: a.t[1], uU0: a.t[0], uC0: a.t[1] }, { dtdx: r, stage: 0 });
      this.pass(this.P.STEP, c, { uU: b.t[0], uC: b.t[1], uU0: a.t[0], uC0: a.t[1] }, { dtdx: r, stage: 1 });
      this.S = [c, a, b]; this.t += this.dt;
    }
  }
  cloud(x, y, radius) {   // x, y as canvas fractions, origin at the bottom left; radius in cells
    const [a, b, c] = this.S; this.pass(this.P.CLOUD, b, { uU: a.t[0], uC: a.t[1] }, { cloud: [x * this.nx, y * this.ny, radius], amp: 6 }); this.S = [b, a, c];
  }
  draw(star, flash) {
    const w = this.cv.width, h = this.cv.height, B = this.B1;
    this.pass(this.P.EMIT, this.E, { uU: this.S[0].t[0], uC: this.S[0].t[1] }, {});
    this.pass(this.P.BLUR, this.B1, { t: this.E.t[0] }, { d: [1 / B.w, 0], res: [B.w, B.h] });
    this.pass(this.P.BLUR, this.B2, { t: this.B1.t[0] }, { d: [0, 1 / B.h], res: [B.w, B.h] });
    this.pass(this.P.SHOW, null, { t: this.E.t[0], b: this.B2.t[0] }, { res: [w, h], star, flash });
  }
  read() { const gl = this.gl, o = new Float32Array(this.nx * this.ny * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.S[0].f); gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, this.nx, this.ny, gl.RGBA, gl.FLOAT, o); return o; }
}

/* Smooth value noise, seeded */
function noise(seed) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return s - Math.floor(s); };
  return (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    return (h(i, j) * (1 - f) + h(i + 1, j) * f) * (1 - g) + (h(i, j + 1) * (1 - f) + h(i + 1, j + 1) * f) * g; };
}
/* Expanding clumpy ejecta inside a patchy circumstellar shell */
function supernova(cx, cy, seed) {
  const n = noise(seed), r0 = .11, phi = seed * 2.4, pa = .002;
  return (X, Y) => {
    const x = X - cx, y = Y - cy, r = Math.hypot(x, y), th = Math.atan2(y, x);
    if (r < r0) {
      const s = r / r0, k = 1 + .22 * Math.cos(2 * (th - phi)) + .10 * Math.cos(3 * th + phi);
      const cl = Math.exp(4.2 * (n(x * 120 + 50, y * 120 + 50) - .5) + 2.4 * (n(x * 50 + 90, y * 50 + 90) - .5));
      const rho = 90 * cl * (s < .62 ? 1 : Math.pow(s / .62, -6)), vr = s * k;
      const fe = .5 + .5 * Math.tanh(((.60 + .30 * (n(Math.cos(th) * 3 + 20, Math.sin(th) * 3 + 20) - .5) * 2) - s) * 14);
      return [rho, vr * Math.cos(th), vr * Math.sin(th), pa, 1, fe];
    }
    const a = n(Math.cos(th) * 1.4 + 9, Math.sin(th) * 1.4 + 9), rs = .50 + .13 * (n(Math.cos(th) * 1.1 + 40, Math.sin(th) * 1.1 + 40) - .5) * 2;
    const cl = n(x * 26 + 70, y * 26 + 70), sh = Math.exp(-Math.pow((r - rs) / .035, 2));
    const rho = .45 + .5 * n(x * 9 + 30, y * 9 + 30) + 1.6 * Math.pow(n(x * 21 + 15, y * 21 + 15), 5) + 9 * sh * Math.max(0, a - .28) * (.35 + 1.5 * cl * cl);
    return [rho, 0, 0, pa, 0, 0];
  };
}
const SMAX = 1.9, TEND = 1.45;
window.Remnant = Remnant; window.remnantKit = { supernova, SMAX, TEND };

function mount(hero) {
  const cv = hero.querySelector("canvas"), btn = hero.querySelector("[data-explode]"); let sim, seed = 3, cx, cy, raf = 0, stepsPerFrame = 3, slow = 0, last = 0, visible = true, star;
  try { sim = new Remnant(cv); } catch (e) { hero.classList.add("still", "nogl"); return; }
  function start() {
    const b = hero.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.5), wide = b.width > b.height * 1.05;
    cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d);
    const m = wide ? 460 : 300, k = m / Math.min(b.width, b.height), nx = Math.round(b.width * k), ny = Math.round(b.height * k), dx = 2 / m;
    star = [.5, .5]; cx = star[0] * nx * dx; cy = star[1] * ny * dx;
    sim.setup(nx, ny, dx, SMAX, supernova(cx, cy, seed)); hero.classList.remove("still"); cancelAnimationFrame(raf); last = 0; raf = requestAnimationFrame(frame);
  }
  function frame(now) {
    raf = 0; if (!visible || document.hidden) { last = 0; return; }
    if (last && now - last > 30) { if (++slow > 12 && stepsPerFrame > 1) { stepsPerFrame--; slow = 0; } } else slow = Math.max(0, slow - 1);   // adapt to the visitor's GPU
    last = now;
    const s = sim.t / TEND; sim.step(s > .8 ? 1 : stepsPerFrame); sim.draw(star, Math.exp(-sim.t * 9));
    if (sim.t < TEND) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (visible && !document.hidden && !raf && sim.S && sim.t < TEND && sim.t > 0) { last = 0; raf = requestAnimationFrame(frame); } };
  new IntersectionObserver(e => { visible = e[0].isIntersecting; wake(); }).observe(hero); document.addEventListener("visibilitychange", wake);
  btn.addEventListener("click", () => { seed += 1; start(); });
  let px = -99, py = -99;
  const paint = e => { if (!sim.S || sim.t >= TEND) return; const b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top; if (Math.hypot(x - px, y - py) < 26) return; px = x; py = y; sim.cloud(x / b.width, 1 - y / b.height, 7); };
  cv.addEventListener("pointerdown", e => { px = -99; paint(e); }); cv.addEventListener("pointermove", e => { if (e.buttons || e.pointerType === "mouse" && e.pressure > 0) paint(e); });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); cancelAnimationFrame(raf); hero.classList.add("still", "nogl"); });
  let W = innerWidth; addEventListener("resize", () => { if (innerWidth !== W && sim.S) { W = innerWidth; start(); } });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) hero.classList.add("still"); else start();
}
if (!window.REMNANT_TEST) document.querySelectorAll("[data-remnant]").forEach(mount);
})();
