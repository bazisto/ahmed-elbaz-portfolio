// Each section has its own air and its own way in.
//   curves  Brand Design    pen curves with live handles     a violet sunburst iris
//   dots    Social Media    a breathing halftone             dots that swell and shrink
//   sparks  Video & 3D      embers and grinder sparks        a film gate with a hot seam
//   chips   Print Design    die-cut chips turning in the air cut paper strips
// All positions are functions of time, so there is nothing to simulate or leak.
const { sin, cos, PI, min, max, floor } = Math
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x) }, out = x => 1 - (1 - clamp(x)) ** 3
const hash = n => { const x = sin(n * 127.1) * 43758.5453; return x - floor(x) }
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

// ---- GPU helpers ---------------------------------------------------------------------
function build(gl, vs, fs) {
  const p = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  const at = {}
  return { use: () => gl.useProgram(p), set(name, ...v) { at[name] ??= gl.getUniformLocation(p, name); gl['uniform' + v.length + 'f'](at[name], ...v) } }
}
const FULL = 'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'
const HASH = 'float h(float n){return fract(sin(n*127.1)*43758.5453);}'
// Bright on the cover, calm from its lower edge on, where the work and its words are.
const AIR = 'uniform float edge,calm;float air(float y,float tall){return mix(1.,calm,smoothstep(edge-.16*tall,edge+.02*tall,y));}'

const EMBER_V = `${HASH}${AIR}
uniform float time,count,unit;uniform vec2 screen;
out vec2 at;flat out vec3 body;flat out vec2 fire;
vec2 rise(float p,float s){
  float x=h(s+1.)*1.16-.08,y=1.05-p*(.5+h(s+2.)*.8);
  x+=sin(p*(5.+h(s+4.)*6.)+h(s+5.)*6.283)*.03*(.4+p)+(h(s+3.)*.24-.07)*p*p;
  return vec2(x,y);
}
vec2 burst(float p,float s,float k){
  vec2 o=vec2(mix(.1,.9,h(k*1.7+.3)),mix(.58,1.02,h(k*2.3+.7)));
  float lean=h(k*3.1+.9)>.5?1.:-1.,a=mix(.25,1.5,h(s+1.)),v=mix(.28,1.25,h(s+2.)*h(s+6.)+.2*h(s+7.));
  vec2 d=vec2(cos(a)*lean*screen.y/screen.x,-sin(a))*v;
  return o+d*p*(1.-.24*p)+vec2(0.,.66*p*p);
}
void main(){
  float i=float(gl_InstanceID),p,s,size,power;
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.,a,b;
  if(i<count*.4){
    float g=mod(i,3.),period=mix(3.6,6.4,h(g+11.)),clock=time/period+h(g+21.),k=floor(clock)*3.+g;
    p=(fract(clock)*period-h(i+k*7.)*.4)/mix(.7,2.1,h(i+31.));
    s=i*3.7+k*19.;
    a=burst(p,s,k);b=burst(p-.03,s,k);
    size=mix(.8,1.9,h(s+8.));
    power=step(0.,p)*step(p,1.)*(1.-p*p)*(.7+.3*sin(time*31.+s));
  }else{
    float life=mix(3.4,9.,h(i+1.7)),clock=time/life+h(i+9.1);
    p=fract(clock);s=i*1.31+mod(floor(clock),911.)*57.;
    a=rise(p,s);b=rise(p-.0045,s);
    size=mix(.7,2.7,pow(h(s+8.),2.4));
    power=smoothstep(0.,.05,p)*(1.-smoothstep(.5,1.,p))*(.5+.5*sin(time*(5.+h(s+12.)*14.)+s));
  }
  vec2 A=a*screen,B=b*screen,d=A-B;
  float l=length(d),r=size*unit,g=r*6.;
  d=l>.01?d/l:vec2(0.,1.);
  vec2 q=(A+B)*.5+d*c.x*(l*.5+g)+vec2(-d.y,d.x)*c.y*g;
  at=c*vec2(l*.5+g,g);body=vec3(l*.5,r,p);fire=vec2(max(power,0.)*air(A.y,screen.y),h(s+14.));
  gl_Position=vec4((q/screen*2.-1.)*vec2(1.,-1.),0.,1.);
}`
const EMBER_F = `uniform float strength;in vec2 at;flat in vec3 body;flat in vec2 fire;out vec4 color;
void main(){
  float d=length(vec2(max(abs(at.x)-body.x,0.),at.y))/body.y;
  float core=smoothstep(1.,.3,d),halo=exp(-d*d*.16)*.34;
  vec3 hot=mix(vec3(1.,.86,.55),vec3(1.,.5,.12),clamp(body.z*1.5,0.,1.)),ember=mix(vec3(1.,.34,.03),vec3(.8,.1,.01),body.z);
  color=vec4((hot*core*1.25+ember*halo)*fire.x*strength,1.);
}`
const HEAT_F = `${HASH}${AIR}
uniform float time,strength;uniform vec2 screen;out vec4 color;
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float a=i.x+i.y*57.;return mix(mix(h(a),h(a+1.),f.x),mix(h(a+57.),h(a+58.),f.x),f.y);}
void main(){
  vec2 u=gl_FragCoord.xy/screen;float low=1.-u.y/.62;
  if(low<=0.)discard;
  vec2 q=vec2(u.x*3.4*screen.x/screen.y,u.y*3.1-time*.21);
  float f=n(q)*.62+n(q*2.3+4.)*.38;
  color=vec4(vec3(.92,.2,.02)*low*low*(.03+.3*f*f)*strength*air(screen.y-gl_FragCoord.y,screen.y)*(.88+.12*sin(time*7.3)*sin(time*2.9)),1.);
}`
const DOTS_F = `${AIR}uniform float time,strength,cell;uniform vec2 screen,hand;uniform vec3 ink,tip;out vec4 color;
void main(){
  vec2 p=vec2(gl_FragCoord.x,screen.y-gl_FragCoord.y);mat2 m=mat2(.9211,-.3894,.3894,.9211);
  vec2 g=m*p/cell,id=floor(g)+.5,u=(id*cell)*m/screen.y;
  float a=.5+.5*sin(u.x*2.9+u.y*2.1-time*.5+1.5*sin(u.y*2.4+time*.27)),b=.5+.5*sin(u.x*1.5-u.y*3.3+time*.36);
  float w=pow(a*b,1.15)*.94+.5*exp(-16.*dot(u-hand,u-hand));
  float r=.46*clamp(w,0.,1.),d=length(g-id),e=1.1/cell;
  float ring=.5+.5*sin(u.x*1.2+u.y*1.9-time*.33);
  color=vec4(mix(ink,tip,smoothstep(.86,.98,a*ring+.1*b))*smoothstep(r+e,r-e,d)*step(.03,r)*strength*air(p.y,screen.y),1.);
}`
const CHIP_V = `${HASH}${AIR}
uniform float time,unit,count;uniform vec2 screen;out vec2 at;flat out vec4 kind;flat out float lit;
void main(){
  float i=float(gl_InstanceID),far=h(i+2.),life=mix(20.,44.,h(i+4.)),clock=time/life+h(i+6.),p=fract(clock),s=i*1.7+floor(clock)*31.;
  vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float size=mix(13.,46.,far*far)*unit,t=time*mix(.25,.75,h(i+8.))+i;
  vec2 o=vec2(h(s+1.)*1.12-.06+.03*sin(t*.7+i),p*1.3-.15)*screen;
  float rx=t*.9+sin(t)*.6,ry=t*.6+h(i)*6.,rz=t*.35+h(i+3.)*6.;
  vec3 v=vec3(c*size,0.);
  v.yz=vec2(v.y*cos(rx),v.y*sin(rx));
  v.xz=vec2(v.x*cos(ry)+v.z*sin(ry),-v.x*sin(ry)+v.z*cos(ry));
  v.xy=mat2(cos(rz),-sin(rz),sin(rz),cos(rz))*v.xy/(1.-v.z/(size*7.));
  at=c;lit=cos(rx)*cos(ry);kind=vec4(floor(h(s+9.)*6.),floor(h(s+11.)*5.),mix(.38,1.,far)*air(o.y,screen.y),0.);
  gl_Position=vec4(((o+v.xy)/screen*2.-1.)*vec2(1.,-1.),0.,1.);
}`
const CHIP_F = `uniform float strength;in vec2 at;flat in vec4 kind;flat in float lit;out vec4 color;
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){
  vec2 p=at;float k=kind.x,d;
  if(k<1.)d=length(p)-.8;
  else if(k<2.)d=max(box(p,vec2(.56,.86),.2),.13-length(p-vec2(0.,.6)));
  else if(k<3.){float a=atan(p.y,p.x)*1.90986,r=length(p);float e=abs(fract(a)-.5)*r*.5236*2.;d=min(r-.24,max(max(r-.92,.42-r),.0+abs(fract(a)-.5)*r*.5236-.085));}
  else if(k<4.)d=box(p,vec2(.88,.34),.34);
  else if(k<5.)d=max(abs(p.y)-.5,abs(p.x)*.9+p.y*.34-.62);
  else d=max(box(p,vec2(.74),.08),-(length(p-vec2(.74,.74))-.42));
  float e=fwidth(d),shape=smoothstep(e,-e,d);
  if(shape<.01)discard;
  vec3 c=kind.y<1.?vec3(1.,.2,.53):kind.y<2.?vec3(.89,0.,.37):kind.y<3.?vec3(0.,.65,.88):kind.y<4.?vec3(1.,.8,.1):vec3(1.,.965,.91);
  if(lit<0.)c=mix(c,vec3(1.,.95,.9),.55);
  color=vec4(c*(.34+.66*abs(lit))*kind.z*strength,1.)*shape;
}`

const VAO = gl => gl.bindVertexArray(gl.createVertexArray())
function sparks(gl, phone) {
  const heat = build(gl, FULL, HEAT_F), ember = build(gl, EMBER_V, EMBER_F), n = phone ? 260 : 560
  VAO(gl)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE)
  return ({ time, strength, w, h, unit, edge, calm }) => {
    heat.use(); heat.set('time', time); heat.set('strength', strength); heat.set('screen', w, h); heat.set('edge', edge); heat.set('calm', calm)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3)
    ember.use(); ember.set('time', time); ember.set('strength', strength); ember.set('screen', w, h); ember.set('unit', unit); ember.set('count', n); ember.set('edge', edge); ember.set('calm', calm)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  }
}
function dots(gl, phone, { accent, deep }) {
  const p = build(gl, FULL, DOTS_F), ink = rgb(deep), tip = rgb(accent)
  VAO(gl)
  return ({ time, strength, w, h, unit, hand, edge, calm }) => {
    p.use(); p.set('edge', edge); p.set('calm', calm); p.set('time', time); p.set('strength', strength * .82); p.set('screen', w, h); p.set('cell', (phone ? 15 : 21) * unit)
    p.set('hand', hand[0] * w / h, hand[1]); p.set('ink', ...ink); p.set('tip', ...tip)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 3)
  }
}
function chips(gl, phone) {
  const p = build(gl, CHIP_V, CHIP_F), n = phone ? 24 : 52
  VAO(gl)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  return ({ time, strength, w, h, unit, edge, calm }) => {
    p.use(); p.set('edge', edge); p.set('calm', calm); p.set('time', time); p.set('strength', strength); p.set('screen', w, h); p.set('unit', unit * (phone ? .8 : 1)); p.set('count', n)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n)
  }
}
// The pen: smooth paths with square anchors and round handles, as in the banner.
function curves(ctx, phone, { accent }) {
  const paths = phone ? 3 : 4, joints = phone ? 4 : 6
  return ({ time, strength, w, h, unit, hand, edge, calm }) => {
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = min(1, strength)
    ctx.lineCap = 'round'
    for (let k = 0; k < paths; k++) {
      const T = time * (.13 + .03 * k) + k * 2.4, base = (k + .5) / paths, dots = []
      for (let j = 0; j < joints; j++) {
        const u = j / (joints - 1), x = w * (u * 1.24 - .12 + .025 * sin(T * 1.3 + j)), y = h * (base + .15 * sin(T + j * 1.9 + k) + .06 * sin(T * 1.7 + j * .8))
        const dx = hand[0] * w - x, dy = hand[1] * h - y, pull = Math.exp(-(dx * dx + dy * dy) / (h * h * .05)) * .16
        const a = .9 * sin(T * 1.2 + j * 1.3 + k * 2), l = w / joints * (.42 + .1 * sin(T + j))
        dots.push({ x: x + dx * pull, y: y + dy * pull, hx: cos(a) * l, hy: sin(a) * l })
      }
      ctx.strokeStyle = accent
      ctx.lineWidth = (k % 2 ? 1.4 : 2.2) * unit
      ctx.beginPath()
      ctx.moveTo(dots[0].x, dots[0].y)
      for (let j = 1; j < joints; j++) { const a = dots[j - 1], b = dots[j]; ctx.bezierCurveTo(a.x + a.hx, a.y + a.hy, b.x - b.hx, b.y - b.hy, b.x, b.y) }
      ctx.stroke()
      if (k % 2 && !phone) continue
      ctx.lineWidth = 1 * unit
      for (const d of dots) {
        const s = .62
        ctx.strokeStyle = ctx.fillStyle = accent
        ctx.beginPath(); ctx.moveTo(d.x - d.hx * s, d.y - d.hy * s); ctx.lineTo(d.x + d.hx * s, d.y + d.hy * s); ctx.stroke()
        for (const v of [-s, s]) { ctx.beginPath(); ctx.arc(d.x + d.hx * v, d.y + d.hy * v, 4 * unit, 0, 7); ctx.fill() }
        const q = 5 * unit
        ctx.fillStyle = '#FFF7E8'; ctx.fillRect(d.x - q, d.y - q, q * 2, q * 2); ctx.strokeRect(d.x - q, d.y - q, q * 2, q * 2)
      }
    }
    ctx.globalAlpha = 1
    const air = ctx.createLinearGradient(0, edge - .16 * h, 0, edge + .02 * h)
    air.addColorStop(0, '#000'); air.addColorStop(1, `rgba(0,0,0,${calm})`)
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fillStyle = air; ctx.fillRect(0, 0, w, h)
    ctx.globalCompositeOperation = 'source-over'
  }
}

export function living(canvas, kind, { accent, deep, paused, onPause, still, level = 1 }) {
  const phone = innerWidth < 800, flat = kind === 'curves'
  const ctx = flat ? canvas.getContext('2d') : canvas.getContext('webgl2', { alpha: false, antialias: kind === 'chips', depth: false, powerPreference: 'low-power' })
  if (!ctx || !level) { canvas.remove(); return }
  let draw
  try { draw = { curves, dots, sparks, chips }[kind](ctx, phone, { accent, deep }) } catch (e) { console.warn('Background off:', e.message); canvas.remove(); return }
  let time = 7 + Math.random() * 40, last = 0, frame = 0, alive = true, W = 0, H = 0, unit = 1
  const hand = [.62, .4], aim = [.62, .4]
  if (still) time = 9.6
  // The brighter the ink of a scene, the further it steps back behind words.
  const calm = { curves: .42, dots: .2, sparks: .42, chips: .28 }[kind], cover = document.querySelector('.cover')
  let foot = 0
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight
    foot = cover ? cover.getBoundingClientRect().bottom + scrollY : 0
    unit = min(devicePixelRatio, 2, Math.sqrt((flat ? 3e6 : phone ? 9e5 : 1.7e6) / max(1, w * h)))
    W = Math.round(w * unit); H = Math.round(h * unit)
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; if (!flat) ctx.viewport(0, 0, W, H) }
    wake()
  }
  function paint(now) {
    frame = 0
    if (!alive || document.hidden || !W) return
    if (last && !still && !paused()) time += min(.05, (now - last) / 1000)
    last = now
    hand[0] += (aim[0] - hand[0]) * .05; hand[1] += (aim[1] - hand[1]) * .05
    if (!flat) { ctx.clearColor(0, 0, 0, 1); ctx.clear(ctx.COLOR_BUFFER_BIT) }
    draw({ time, strength: level, w: W, h: H, unit, hand, edge: (foot - scrollY) * unit, calm })
    if (!still && !paused()) wake()
  }
  function wake() { if (!frame && alive) frame = requestAnimationFrame(paint) }
  const stop = new AbortController(), on = { signal: stop.signal, passive: true }
  addEventListener('scroll', wake, on)
  document.addEventListener('visibilitychange', () => { last = 0; wake() }, on)
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { aim[0] = e.clientX / innerWidth; aim[1] = e.clientY / innerHeight } }, on)
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); alive = false; canvas.remove() }, { signal: stop.signal })
  onPause(() => { last = 0; wake() })
  const watch = new ResizeObserver(size)
  watch.observe(canvas)
  size()
  return () => { alive = false; stop.abort(); watch.disconnect(); cancelAnimationFrame(frame) }
}

// ---- the way in ----------------------------------------------------------------------------
const RAY = (ctx, x, y, r, turn, inner = .44, wide = .1) => {
  ctx.save(); ctx.translate(x, y); ctx.rotate(turn)
  ctx.beginPath(); ctx.arc(0, 0, r * .225, 0, 7); ctx.fill()
  for (let i = 0; i < 12; i++) { ctx.fillRect(-r * wide, -r, r * wide * 2, r * (1 - inner)); ctx.rotate(PI / 6) }
  ctx.restore()
}
const CURTAIN = {
  curves(ctx, W, H, q, opening, at) {
    const R = Math.hypot(W, H) * .62, m = min(W, H)
    if (!opening) {
      const e = ease(q), r = R * 1.75 * e
      ctx.fillStyle = '#5000C8'
      ctx.beginPath(); ctx.arc(at[0], at[1], r, 0, 7); ctx.fill()
      ctx.fillStyle = '#FFF7E8'; RAY(ctx, W / 2, H / 2, m * .17 * out(q * 1.5 - .5), -1.6 * (1 - e))
    } else {
      ctx.fillStyle = '#5000C8'; ctx.fillRect(0, 0, W, H)
      const e = ease(q), r = R * 1.3 * e
      ctx.fillStyle = '#FFF7E8'; RAY(ctx, W / 2, H / 2, m * .17 + r * .9, e * 1.1)
      ctx.globalCompositeOperation = 'destination-out'
      ctx.beginPath(); ctx.arc(W / 2, H / 2, r * .78, 0, 7); ctx.fill()
      RAY(ctx, W / 2, H / 2, r * 1.6, e * 1.1, .6, .09)
      ctx.globalCompositeOperation = 'source-over'
    }
  },
  dots(ctx, W, H, q, opening) {
    const cell = max(W, H) / 15, cols = Math.ceil(W / cell) + 1, rowsN = Math.ceil(H / cell) + 1
    const layer = (color, lag) => {
      ctx.fillStyle = color
      ctx.beginPath()
      for (let y = 0; y < rowsN; y++) for (let x = 0; x < cols; x++) {
        const d = (x / cols * .7 + y / rowsN * .3) + .07 * hash(x * 7 + y * 13), g = clamp(q * (1.75 + lag) - d - lag), r = cell * .76 * (opening ? 1 - ease(g) : ease(g))
        if (r > .4) { const cx = x * cell + (y % 2 ? cell / 2 : 0), cy = y * cell; ctx.moveTo(cx + r, cy); ctx.arc(cx, cy, r, 0, 7) }
      }
      ctx.fill()
    }
    if (opening) { layer('#CEFF00', .16); layer('#0062FA', 0) } else { layer('#CEFF00', 0); layer('#0062FA', .2) }
    if (!opening && q >= 1) { ctx.fillStyle = '#0062FA'; ctx.fillRect(0, 0, W, H) }
  },
  sparks(ctx, W, H, q, opening) {
    const e = opening ? 1 - ease(q) ** 1.25 : ease(q) ** 1.3, half = H / 2 * e + (e >= 1 ? 1 : 0), hole = max(9, H * .017)
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, W, half); ctx.fillRect(0, H - half, W, half)
    ctx.fillStyle = 'rgba(255,122,26,.9)'
    for (let x = -((q * 90) % (hole * 2.4)); x < W; x += hole * 2.4) { ctx.fillRect(x, half - hole * 2, hole * 1.2, hole); ctx.fillRect(x, H - half + hole, hole * 1.2, hole) }
    const heat = opening ? 1 - q : clamp(q * 3 - 2)
    ctx.globalCompositeOperation = 'lighter'
    for (const y of [half, H - half]) {
      const g = ctx.createLinearGradient(0, y - 46, 0, y + 46)
      g.addColorStop(0, 'rgba(255,80,0,0)'); g.addColorStop(.5, `rgba(255,130,30,${.35 + .65 * heat})`); g.addColorStop(1, 'rgba(255,80,0,0)')
      ctx.fillStyle = g; ctx.fillRect(0, y - 46, W, 92)
    }
    const age = opening ? .16 + q * .84 : clamp((q - .82) / .18) * .16
    if (age > 0) {
      ctx.lineCap = 'round'
      for (let i = 0; i < 130; i++) {
        const a = hash(i) * PI * 2, v = (.12 + hash(i + 9) ** 2 * .95) * W * .72, x0 = W * (.5 + (hash(i + 3) - .5) * .7), life = clamp(1.05 - age / (.4 + hash(i + 5) * .75))
        if (!life) continue
        const p = t => [x0 + cos(a) * v * t, H / 2 + sin(a) * v * .62 * t + H * .55 * t * t], [x, y] = p(age), [u, w] = p(max(0, age - .035))
        ctx.strokeStyle = `rgba(255,${150 + 90 * hash(i + 2) | 0},${60 + 60 * life | 0},${life})`
        ctx.lineWidth = (1 + 2.4 * hash(i + 7)) * W / 900 + .6
        ctx.beginPath(); ctx.moveTo(u, w); ctx.lineTo(x, y); ctx.stroke()
      }
    }
    ctx.globalCompositeOperation = 'source-over'
  },
  chips(ctx, W, H, q, opening) {
    const n = 7, band = H / n, inks = ['#FF3388', '#FFF7E8', '#00A6E0', '#FFCC1A', '#FF3388', '#FFF7E8', '#00A6E0'], teeth = max(10, band * .13)
    const strip = (i, u, color, side) => {
      if (u <= 0) return
      const edge = (W + teeth * 2) * u, y = i * band, k = Math.ceil(band / teeth)
      ctx.fillStyle = color
      ctx.beginPath()
      if (side) { ctx.moveTo(-1, y); for (let j = 0; j <= k; j++) ctx.lineTo(edge - teeth + (j % 2 ? teeth * .6 : 0), y + min(band + 1, j * teeth)); ctx.lineTo(-1, y + band + 1) }
      else { ctx.moveTo(W + 1, y); for (let j = 0; j <= k; j++) ctx.lineTo(W - edge + teeth - (j % 2 ? teeth * .6 : 0), y + min(band + 1, j * teeth)); ctx.lineTo(W + 1, y + band + 1) }
      ctx.fill()
    }
    for (let i = 0; i < n; i++) {
      const side = i % 2
      if (!opening) { strip(i, out((q - i * .045) / .5), inks[i], side); strip(i, out((q - .26 - i * .04) / .48), '#E4005E', side) }
      else { strip(i, 1 - ease((q - .2 - i * .045) / .5), inks[i], !side); strip(i, 1 - ease((q - i * .045) / .5), '#E4005E', !side) }
    }
  },
}
export function curtain(kind, opening, at = [innerWidth / 2, innerHeight / 2]) {
  const paint = CURTAIN[kind], canvas = document.createElement('canvas'), k = min(devicePixelRatio, 1.5), W = innerWidth, H = innerHeight
  if (!paint) return { done: Promise.resolve(), canvas }
  canvas.className = 'curtain'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.width = W * k; canvas.height = H * k
  const ctx = canvas.getContext('2d')
  ctx.scale(k, k)
  const show = q => { ctx.clearRect(0, 0, W, H); paint(ctx, W, H, q, opening, at) }
  show(0)
  document.body.append(canvas)
  const length = opening ? 760 : 430
  return { canvas, done: new Promise(done => {
    let start
    const step = now => {
      start ??= now
      const q = clamp((now - start) / length)
      show(q)
      if (q < 1) requestAnimationFrame(step); else { if (opening) canvas.remove(); done() }
    }
    requestAnimationFrame(step)
    // A hidden or throttled tab must never stay behind a curtain.
    setTimeout(() => { if (opening) canvas.remove(); done() }, length + 900)
  }) }
}
