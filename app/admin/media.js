// Turns what the owner drops into light files: pictures in up to three widths,
// films with a poster. Names carry a hash, so browsers never show an old copy.
const WIDTHS = [480, 960, 1600], QUALITY = { 480: .76, 960: .78, 1600: .8 }
export const LIMIT = 30 // megabytes for one film
const once = (n, type) => new Promise((done, fail) => { n.addEventListener(type, done, { once: true }); n.addEventListener('error', () => fail(Error('unreadable')), { once: true }) })
const hash = async blob => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await blob.arrayBuffer()))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 7)
export const slug = (text, spare) => text.replace(/\.[a-z0-9]+$/i, '').normalize('NFKD').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).replace(/-+$/, '') || spare
const blobOf = (canvas, type, q) => new Promise(done => canvas.toBlob(done, type, q))
function draw(source, w, h) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), ctx = canvas.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, w, h)
  return canvas
}
// Halving on the way down keeps small type in a poster readable.
function shrink(source, W, H, w) {
  while (W / 2 > w * 1.15) { W = Math.round(W / 2); H = Math.round(H / 2); source = draw(source, W, H) }
  return draw(source, w, Math.max(1, Math.round(H * w / W)))
}
async function read(file) {
  if (file.type === 'image/svg+xml' || /\.svg$/i.test(file.name)) {
    const img = new Image()
    img.src = URL.createObjectURL(file.type ? file : new Blob([file], { type: 'image/svg+xml' }))
    await img.decode()
    const k = 1600 / (img.naturalWidth || 1600)
    return draw(img, 1600, Math.round((img.naturalHeight || 1600) * k))
  }
  return createImageBitmap(file, { imageOrientation: 'from-image' })
}
export async function picture(file, name = file.name || 'picture', top = 1600) {
  let source
  try { source = await read(file) } catch { throw Error(`«${name}» مش بيتفتح كصورة. صدّره PNG أو JPG أو WebP وجرّب تاني.`) }
  const { width: w, height: h } = source, limit = Math.min(w, top), sizes = [...WIDTHS.filter(s => s < limit * .93), limit]
  const probe = draw(source, 48, 48).getContext('2d').getImageData(0, 0, 48, 48).data, sum = [0, 0, 0, 0]
  let clear = false
  for (let i = 0; i < probe.length; i += 4) { const a = probe[i + 3]; if (a < 250) clear = true; for (let c = 0; c < 3; c++) sum[c] += probe[i + c] * a; sum[3] += a }
  const tone = '#' + [0, 1, 2].map(c => Math.round(sum[c] / Math.max(1, sum[3])).toString(16).padStart(2, '0')).join('')
  const made = []
  let ext
  for (const s of sizes) {
    const canvas = shrink(source, w, h, s), q = QUALITY[WIDTHS.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a)]
    let blob = ext ? null : await blobOf(canvas, 'image/webp', q)
    // Safari cannot write WebP. JPEG is the light choice there, PNG when the picture is cut out.
    if (blob?.type !== 'image/webp') { ext = clear ? 'png' : 'jpg'; blob = await blobOf(canvas, clear ? 'image/png' : 'image/jpeg', q) }
    made.push([s, blob])
  }
  const id = `${slug(name, 'picture')}-${await hash(made.at(-1)[1])}`
  return { id, record: { w, h, alt: { en: '', ar: '' }, sizes, tone, ...(clear ? { clear: true } : {}), ...(ext ? { ext } : {}) }, files: made.map(([s, blob]) => [`${id}-${s}.${ext || 'webp'}`, blob]), before: file.size, after: made.reduce((n, [, b]) => n + b.size, 0) }
}

export async function openFilm(file) {
  const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto', src: file instanceof Blob ? URL.createObjectURL(file) : file })
  await once(v, 'loadeddata')
  return v
}
export async function frame(v, at) {
  const ready = once(v, 'seeked')
  v.currentTime = Math.min(Math.max(0, at), Math.max(0, v.duration - .1))
  await ready
  return new Promise(done => draw(v, v.videoWidth, v.videoHeight).toBlob(done, 'image/png'))
}
export async function film(file) {
  const mb = file.size / 1048576
  if (mb > LIMIT) throw Error(`«${file.name}» حجمه ${Math.round(mb)} ميجا. الحد ${LIMIT} ميجا عشان الموقع يفضل سريع: صغّره، أو ارفعه يوتيوب أو فيميو وحط اللينك هنا.`)
  let v
  try { v = await openFilm(file) } catch { throw Error(`«${file.name}» مش بيشتغل في المتصفح. صدّره MP4 بترميز H.264.`) }
  if (!v.videoWidth) throw Error(`«${file.name}» مفيهوش صورة.`)
  // Only H.264 plays everywhere. The name of the codec is written in the file's index.
  const ends = new Blob([file.slice(0, 2e6), file.slice(-4e6)]), text = new TextDecoder('latin1').decode(await ends.arrayBuffer())
  const risky = /\.(mp4|m4v|mov)$/i.test(file.name) && !text.includes('avc1')
  const key = `${slug(file.name, 'film')}-${await hash(file)}`, ext = /webm/i.test(file.type) ? 'webm' : 'mp4'
  return { key, video: v, risky, files: [[`${key}.${ext}`, new Blob([file], { type: `video/${ext}` })]], record: { src: `${key}.${ext}`, w: v.videoWidth, h: v.videoHeight, len: Math.round(v.duration), size: Math.round(mb * 10) / 10 } }
}
