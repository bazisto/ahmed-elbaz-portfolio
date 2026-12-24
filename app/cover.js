// Draws section covers and share pictures from live words, in the layout of the
// owner's own covers. The import tool and the admin both call it, so a section
// that gets a new title or object also gets a new cover in both languages.
import { WORDS, twoLines } from './render.js'

const CREAM = '#FFF7E8'
export const SHAPES = { wide: [1920, 1080], tall: [1080, 1350], share: [1200, 630] }

export const ready = () => Promise.all([['400 40px Anton', 'A'], ['800 40px Changa', 'أ'], ['500 40px Plex', 'A'], ['500 40px PlexArabic', 'أ'], ['500 40px PlexMono', 'A']].map(([font, text]) => document.fonts.load(font, text)))
export function sheet([w, h]) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, w, h)
  ctx.imageSmoothingQuality = 'high'
  return ctx
}
function sun(ctx, x, y, r, color) {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(0, 0, r * .225, 0, 7)
  ctx.fill()
  for (let i = 0; i < 12; i++) { ctx.fillRect(-r * .1, -r, r * .2, r * .56); ctx.rotate(Math.PI / 6) }
  ctx.restore()
}
// Two lines sized together to the width and height they have.
function title(ctx, lines, { x, top, bottom, width, ar, center }) {
  const face = ar ? '800 100px Changa, PlexArabic' : '400 100px Anton', text = ar ? lines : lines.map(l => l.toUpperCase())
  ctx.font = face
  ctx.textAlign = center ? 'center' : ar ? 'right' : 'left'
  ctx.direction = ar ? 'rtl' : 'ltr'
  ctx.fillStyle = CREAM
  const m = text.map(l => ctx.measureText(l)), rise = ar ? Math.max(...m.map(k => k.actualBoundingBoxAscent)) : ctx.measureText('H').actualBoundingBoxAscent
  const drop = ar ? m.at(-1).actualBoundingBoxDescent : 0, pitch = ar ? 108 : rise * 1.068, tall = rise + pitch * (text.length - 1) + drop
  const k = Math.min(width / Math.max(...m.map(v => v.width)), (bottom - top) / tall)
  ctx.font = face.replace('100px', 100 * k + 'px')
  let y = top + (bottom - top - tall * k) / 2 + rise * k
  for (const line of text) { ctx.fillText(line, x, y); y += pitch * k }
  return k
}
function place(ctx, img, [x, y, w, h], { bleed, flip, side }) {
  const r = img.width / img.height, W = Math.min(w, h * r), H = W / r
  const left = side === 'right' ? x + w - W : side === 'left' ? x : x + (w - W) / 2, up = bleed === 'xy' ? y + h - H : y + (h - H) / 2
  ctx.save()
  if (flip) { ctx.translate(left * 2 + W, 0); ctx.scale(-1, 1) }
  ctx.drawImage(img, left, up, W, H)
  ctx.restore()
}

// shape: wide 16:9, tall 4:5 for upright screens, share 1200 x 630.
export function drawCover(shape, { lang, section, thing, bleed, tag }) {
  const ctx = sheet(SHAPES[shape]), { width: W, height: H } = ctx.canvas, ar = lang === 'ar', tall = shape === 'tall'
  const g = tall ? 66 : W * .05, X = ar ? W - g : g, dir = ar ? -1 : 1, u = tall ? 1080 : H * 16 / 9
  if (thing) {
    const flip = ar && !!bleed, side = tall && !bleed ? 'middle' : ar ? 'left' : 'right'
    if (tall && bleed === 'xy') {
      const w = W * 1.04, h = w * thing.height / thing.width
      place(ctx, thing, [ar ? 0 : W - w, H * .052, w, h], { bleed, flip, side })
      // Dark enough behind the title for its letters, clear above it.
      const shade = ctx.createLinearGradient(0, H * .5, 0, H * .86)
      for (const [at, dark] of [[0, 0], [.22, .34], [.42, .74], [1, 1]]) shade.addColorStop(at, `rgba(0,0,0,${dark})`)
      ctx.fillStyle = shade
      ctx.fillRect(0, H * .5, W, H * .5)
    } else if (tall) place(ctx, thing, [bleed ? (ar ? 0 : g) : g * .7, H * .085, bleed ? W - g : W - g * 1.4, H * .49], { bleed, flip, side })
    else { const x = W * .468, w = bleed ? W - x : W * .505, y = bleed === 'xy' ? 0 : H * .055, h = bleed === 'xy' ? H : H * .89; place(ctx, thing, [ar ? W - x - w : x, y, w, h], { bleed, flip, side }) }
  }
  const r = tall ? 33 : u * .021, y = tall ? 84 : H * .121
  sun(ctx, X + dir * r, y, r, section.accent)
  ctx.fillStyle = CREAM
  ctx.textAlign = ar ? 'right' : 'left'
  ctx.direction = ar ? 'rtl' : 'ltr'
  ctx.textBaseline = 'middle'
  ctx.font = ar ? `500 ${u * (tall ? .034 : .0195)}px PlexArabic` : `500 ${u * (tall ? .03 : .0176)}px PlexMono`
  ctx.letterSpacing = ar ? '0px' : '.17em'
  ctx.fillText(ar ? tag : tag.toUpperCase(), X + dir * r * 2.75, y + 2)
  ctx.letterSpacing = '0px'
  ctx.textBaseline = 'alphabetic'
  const lines = twoLines(section.title[lang] || section.title.en)
  if (tall) title(ctx, lines, { x: X, top: H * .597, bottom: H * .945, width: W - g * 2, ar })
  else {
    title(ctx, lines, { x: X, top: H * .222, bottom: H * .79, width: W * .4, ar })
    ctx.font = `500 ${u * .0208}px ${ar ? 'PlexArabic, Plex' : 'Plex'}`
    ctx.fillStyle = section.accent
    ctx.textAlign = ar ? 'right' : 'left'
    const sub = section.sub[lang] || section.sub.en || ''
    ctx.fillText(ar ? sub : sub.toUpperCase(), X, H * .913)
  }
  return ctx.canvas
}
// The home card for WhatsApp and social previews: the name over the four objects.
export function drawHome({ name, role, things }) {
  const ctx = sheet(SHAPES.share), { width: W, height: H } = ctx.canvas
  title(ctx, [name], { x: W / 2, top: 74, bottom: 262, width: W - 150, center: true })
  ctx.font = '500 31px Plex'
  ctx.textAlign = 'center'
  ctx.fillText(role, W / 2, 322)
  things.forEach((img, i) => place(ctx, img, [60 + i * 275, 368, 255, 214], {}))
  return ctx.canvas
}
// A project card shows the whole work, uncropped, on black.
export function drawWork(img) {
  const ctx = sheet(SHAPES.share)
  place(ctx, img, [0, 0, 1200, 630], {})
  return ctx.canvas
}
export const blobOf = (canvas, type, quality) => new Promise((done, fail) => canvas.toBlob(b => b ? done(b) : fail(Error('No picture')), type, quality))
export function scaled(canvas, width) {
  const ctx = sheet([width, Math.round(width * canvas.height / canvas.width)])
  ctx.drawImage(canvas, 0, 0, ctx.canvas.width, ctx.canvas.height)
  return ctx.canvas
}
export const WIDTHS = { wide: [960, 1440, 1920], tall: [540, 1080] }
// A dense texture weighs three times as much and hides compression, so it is pressed harder.
async function lean(canvas) {
  const first = await blobOf(canvas, 'image/webp', .86)
  return first.size < canvas.width * canvas.height * .09 ? first : blobOf(canvas, 'image/webp', .64)
}

// Every picture a section needs. `load(id)` returns the largest file of a picture.
export async function coversOf(s, section, load, shapes = [['wide', 'en'], ['wide', 'ar'], ['tall', 'en'], ['tall', 'ar'], ['share', 'en']]) {
  await ready()
  const thing = section.object ? await load(section.object) : null, bleed = s.images[section.object]?.bleed, out = []
  for (const [shape, lang] of shapes) {
    const tag = s.words?.selected?.[lang] || WORDS.selected[lang === 'ar' ? 1 : 0], canvas = drawCover(shape, { lang, section, thing, bleed, tag })
    const files = shape === 'share' ? [[1200, await blobOf(canvas, 'image/jpeg', .84)]] : await Promise.all(WIDTHS[shape].map(async w => [w, await lean(w === canvas.width ? canvas : scaled(canvas, w))]))
    out.push({ shape, lang, w: canvas.width, h: canvas.height, files })
  }
  return out
}
