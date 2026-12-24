// Printed sheets on the GPU. Adapted from the approved Phase 4A surface:
// links, focus and layout stay in the page, this only draws what they show.
// Coordinates are CSS pixels. Sheet coordinates run from -0.5 to 0.5 on a print.

const vertex = `#version 300 es
in vec2 point;
uniform vec2 screen;
uniform vec4 box;   // centre, size
uniform vec4 pose;  // roll, yaw, pitch, curve
uniform vec3 wind;  // pressure, wave phase, twist
out vec2 uv;
out float light;
void main(){
  vec2 p=point;
  uv=p+.5;
  float q=wind.y+4.75*p.x+1.24*p.y;
  float arc=1.-4.*p.x*p.x;
  float gust=wind.x*sin(q);
  float lift=pose.w*arc+gust*.066+wind.z*p.x*p.y;
  p.y+=wind.x*(.043*cos(q)+.033*arc)+pose.w*(.19*arc+.13*p.x);
  p.x+=.018*wind.x*sin(q+3.*p.y);
  light=clamp(-8.*pose.w*point.x+.3135*wind.x*cos(q)+wind.z*point.y,-1.,1.);
  vec3 v=vec3(p*box.zw,lift*box.z);
  float c=cos(pose.y),s=sin(pose.y);
  v.xz=mat2(c,-s,s,c)*v.xz;
  c=cos(pose.z);s=sin(pose.z);
  v.yz=mat2(c,s,-s,c)*v.yz;
  c=cos(pose.x);s=sin(pose.x);
  vec2 xy=mat2(c,s,-s,c)*v.xy/(1.-v.z/(max(box.z,box.w)*2.6));
  gl_Position=vec4(((box.xy+xy)/screen*2.-1.)*vec2(1.,-1.),0.,1.);
}`
const fragment = `#version 300 es
precision highp float;
uniform sampler2D plate;
uniform float hitId;
uniform vec4 finish;  // opacity, light position, energy, colour split
uniform vec2 rim;     // edge brightness, dimming
in vec2 uv;
in float light;
out vec4 color;
void main(){
  vec2 d=abs(uv-.5)-.5;
  float margin=max(d.x,d.y);
  if(hitId>0.){
    if(margin>.004||finish.x<.25)discard;
    color=vec4(hitId/255.,0.,0.,1.);
    return;
  }
  float line=max(fwidth(margin)*.6,.0003);
  float edge=1.-smoothstep(-line,line,margin-.005);
  vec2 away=max(abs(uv-vec2(.507,.527))-.49,0.);
  float shadow=.5*exp(-23.*length(away))*(1.-smoothstep(.07,.116,length(away)));
  if(edge<.001){color=vec4(0.,0.,0.,shadow*finish.x);return;}
  vec2 at=clamp(uv,0.,1.);
  vec3 ink=texture(plate,at).rgb;
  if(finish.w>.0001){
    vec2 split=(at-.5)*finish.w;
    ink.r=texture(plate,at+split).r;
    ink.b=texture(plate,at-split).b;
  }
  float spec=uv.x+uv.y*.19+light*.31-finish.y;
  float sheen=exp(-18.*spec*spec)*finish.z;
  ink=ink*(1.-.2*light)*rim.y+vec3(1.,.96,.86)*(.115*sheen+.17*pow(max(light,0.),3.));
  vec3 paper=mix(ink,vec3(.99,.97,.92)*rim.x,smoothstep(-line,line,margin));
  color=vec4(paper,mix(shadow,1.,edge)*finish.x);
}`

const { sin, cos, PI: pi } = Math
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const unit = x => clamp(x, 0, 1)
export const ease = x => unit(x) ** 2 * (3 - 2 * unit(x))

export function renderer(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true })
  if (!gl) return
  const program = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, src)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
  gl.useProgram(program)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const coords = [], triangles = [], nx = 36, ny = 18
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
    coords.push(1.24 * (i / nx - .5), 1.24 * (j / ny - .5))
    if (i < nx && j < ny) { const a = j * (nx + 1) + i, b = a + nx + 1; triangles.push(a, a + 1, b, b, a + 1, b + 1) }
  }
  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b }
  const vertices = buffer(gl.ARRAY_BUFFER, new Float32Array(coords)), indices = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles))
  const point = gl.getAttribLocation(program, 'point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0)
  const [screen, box, pose, wind, finish, rim, hitId] = ['screen', 'box', 'pose', 'wind', 'finish', 'rim', 'hitId'].map(n => gl.getUniformLocation(program, n))
  const textures = new Map()

  // A small staging canvas sizes the picture; mipmaps keep it calm while it turns.
  function upload(img, width) {
    if (!img?.complete || !img.naturalWidth || textures.has(img)) return
    const sample = document.createElement('canvas')
    sample.width = Math.min(width, img.naturalWidth)
    sample.height = Math.round(sample.width * img.naturalHeight / img.naturalWidth)
    const ctx = sample.getContext('2d', { willReadFrequently: true })
    ctx.fillStyle = '#000'
    ctx.fillRect(0, 0, sample.width, sample.height)
    ctx.drawImage(img, 0, 0, sample.width, sample.height)
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ctx.getImageData(0, 0, sample.width, sample.height))
    gl.generateMipmap(gl.TEXTURE_2D)
    textures.set(img, tex)
    return tex
  }
  function draw({ tex, x, y, w, h, roll = 0, yaw = 0, pitch = 0, curve = 0, gust = 0, phase = 0, twist = 0, sheen = 0, energy = 0, split = 0, alpha = 1, edge = 1, dim = 1 }) {
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.uniform4f(box, x, y, w, h)
    gl.uniform4f(pose, roll, yaw, pitch, curve)
    gl.uniform3f(wind, gust, phase, twist)
    gl.uniform4f(finish, alpha, sheen, energy, split)
    gl.uniform2f(rim, edge, dim)
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0)
  }
  function clear(w, h) {
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(2400000 / (w * h)))
    const width = Math.round(w * dpr), height = Math.round(h * dpr)
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    gl.viewport(0, 0, width, height)
    gl.uniform2f(screen, w, h)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  // Which print is under this point? One pixel, drawn in the visible order.
  function hit(prints, u, v) {
    const x = clamp(Math.floor(u * canvas.width), 0, canvas.width - 1), y = clamp(Math.floor((1 - v) * canvas.height), 0, canvas.height - 1)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(x, y, 1, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    prints.forEach((p, i) => { gl.uniform1f(hitId, i + 1); draw(p) })
    const pixel = new Uint8Array(4)
    gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    gl.uniform1f(hitId, 0)
    gl.disable(gl.SCISSOR_TEST)
    return prints[pixel[0] - 1]
  }
  function dispose() {
    for (const tex of textures.values()) gl.deleteTexture(tex)
    gl.deleteBuffer(vertices)
    gl.deleteBuffer(indices)
    gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return { upload, texture: img => textures.get(img), draw, clear, hit, dispose }
}

// The opening: prints turn slowly around the name, in colour order. Time carries
// them; scroll widens the circle and hands the prints to the two ribbons.
export function wheel(t, w, h, pocket, prints, clock, look) {
  if (t >= .46 || !prints.length) return []
  const rings = 2, arms = Math.max(3, Math.floor(prints.length / rings)), exit = ease(t / .46), out = []
  for (let j = 0; j < Math.min(arms * rings, prints.length); j++) {
    const ring = Math.floor(j / arms), arm = j % arms, p = prints[(arm * rings + ring) % prints.length]
    const age = (clock / 17 + ring / rings + arm * .031) % 1
    const a = (arm + ring * .5) * 2 * pi / arms + age * 1.35 + clock * .11 + exit * .62
    const d = (pocket ? .34 : .27) + age * .4 + exit * .53
    const x = w * (.5 + d * cos(a) * (pocket ? 1.16 : 1) + look * .018 * age), y = h * ((pocket ? .43 : .42) + d * sin(a) * (pocket ? 1.02 : 1.16))
    const opacity = ease(age / .2) * (1 - ease((age - .84) / .16)) * (1 - exit)
    if (opacity < .005) continue
    const long = Math.min(w * (pocket ? .36 : .17), h * (pocket ? .2 : .3)) * (.42 + age * .9) * (1 + exit * .45), size = p.r > 1 ? long : long * Math.sqrt(p.r)
    const wave = clock * .82 + j * 1.86
    if (x < -size || x > w + size || y < -size * 1.6 || y > h + size * 1.6) continue
    out.push({ p, x, y, w: size, h: size / p.r, depth: age, alpha: opacity, roll: sin(a * 2 + age) * .2 + sin(wave) * .06, yaw: cos(a + age) * .42 + .2 * sin(wave), pitch: sin(a) * .36,
      curve: .05 * sin(wave), gust: .34, phase: wave, twist: .22 * cos(wave), sheen: .52 + sin(wave), energy: .8, split: age * .012, dim: .62 + .38 * ease(age / .45) })
  }
  return out.sort((a, b) => a.depth - b.depth)
}

// Two ribbons of prints sweep across while the covers fan out.
export function flight(t, w, h, pocket, prints, rtl) {
  const bloom = ease((t - .07) / .46) * (1 - ease((t - .93) / .49)), out = []
  if (!bloom || !prints.length) return out
  const dir = rtl ? -1 : 1, count = pocket ? 6 : 9, spin = (t - .72) * 2.55
  for (const row of [-1, 1]) for (let i = 0; i < count; i++) {
    const v = (i + .5) / count - .5, a = v * 2.84 + spin * row, depth = cos(a), open = ease((t - .48) / .65), wave = sin(4.4 * v + spin * 2.1)
    const p = prints[(i + (row === 1 ? Math.floor(prints.length / 2) : 0)) % prints.length]
    const x = w * (.5 + dir * (pocket ? .62 : .54) * bloom * (sin(a) * (1 - open) + v * 2.65 * open))
    const y = h * (.52 + row * bloom * (.1 + .21 * depth + .053 * wave) + .13 * (1 - bloom))
    const long = Math.min(w * (pocket ? .4 : .2), h * .34) * bloom * (.71 + depth * .34), size = p.r > 1 ? long : long * Math.sqrt(p.r), phase = i * .63 + row + t * 5.8
    if (size < 4) continue
    out.push({ p, x, y, w: size, h: size / p.r, depth, roll: dir * row * (-.4 * wave - .12 + spin * .24), yaw: dir * ((1 - open) * .9 + a * .57) * row, pitch: -row * (.33 + .6 * open) * sin(2.85 * v + spin),
      curve: .1 * sin(phase), gust: .6, phase, twist: .26 * cos(phase), sheen: .52 + sin(phase), energy: .9, split: .004, dim: .55 + .45 * ease((depth + 1) / 2) })
  }
  return out.sort((a, b) => a.depth - b.depth)
}
