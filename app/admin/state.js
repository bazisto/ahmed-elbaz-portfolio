// What is being edited: one copy of content/site.json, the pictures that are not
// published yet, and the way back.
import { LANGS, WORDS } from '../render.js'
import * as store from './store.js'
import { film as readFilm, frame as frameOf, picture as readPicture } from './media.js'
import { toast } from './ui.js'

export const HOME = new URL('../', location.href).href
export const S = { site: null, published: null, base: null, repo: null, media: new Map(), sent: new Set(), urls: new Map(), undo: [], redo: [], path: 'home', view: { kind: 'home' }, lang: 'ar', size: 'desk', mode: 'edit' }
const heard = {}
export const on = (name, f) => { (heard[name] ??= []).push(f) }
export const tell = (name, ...rest) => heard[name]?.forEach(f => f(...rest))

export const get = (path, from = S.site) => path.split('.').reduce((o, k) => o?.[k], from)
export function put(path, value, from = S.site) {
  const keys = path.split('.'), last = keys.pop()
  let o = from
  for (const k of keys) o = o[k] ??= {}
  if (value === undefined) delete o[last]
  else o[last] = value
}
// Interface words show their built-in text until the owner writes another.
export const pairAt = path => {
  const own = get(path)
  if (!path.startsWith('words.')) return own || {}
  const base = WORDS[path.slice(6)] || ['', '']
  return { en: own?.en || base[0], ar: own?.ar || base[1] }
}
export function putWord(path, lang, value) {
  if (path.startsWith('words.') && (!value.trim() || value === WORDS[path.slice(6)]?.[LANGS.indexOf(lang)])) {
    const own = { ...get(path) }
    delete own[lang]
    return put(path, Object.keys(own).length ? own : undefined)
  }
  put(`${path}.${lang}`, value)
}

let last = { key: '', at: 0 }, saving
export function change(key, work, how = 'page') {
  const now = Date.now()
  if (key !== last.key || now - last.at > 1500) {
    S.undo.push([JSON.stringify(S.site), S.path])
    if (S.undo.length > 60) S.undo.shift()
    S.redo.length = 0
  }
  last = { key, at: now }
  work(S.site)
  keepDraft()
  tell('change', how)
}
export function step(from, to) {
  const was = from.pop()
  if (!was) return
  to.push([JSON.stringify(S.site), S.path])
  S.site = JSON.parse(was[0])
  last.key = ''
  keepDraft()
  tell('back', was[1])
}
export function keepDraft() {
  clearTimeout(saving)
  tell('saving')
  saving = setTimeout(() => store.save({ site: S.site, from: S.from, at: Date.now() }).then(() => tell('saved'), () => toast('المتصفح رافض يحفظ على الجهاز. انشر تعديلاتك قبل ما تقفل الصفحة.', { bad: true })), 400)
}

// ---- lists -------------------------------------------------------------------------------
export const blank = (ar = '', en = '') => ({ en, ar })
export function move(path, from, to) {
  change('move ' + path, () => { const list = get(path); list.splice(to, 0, ...list.splice(from, 1)) })
  if (S.path === `${path}.${from}` || S.path.startsWith(`${path}.${from}.`)) S.path = `${path}.${to}` + S.path.slice(`${path}.${from}`.length)
}
export function drop(path, i) { change('drop ' + path + Date.now(), () => get(path).splice(i, 1)) }
export function insert(path, i, value) { change('insert ' + path + Date.now(), () => { if (!get(path)) put(path, []); get(path).splice(i, 0, value) }) }
export const copy = value => JSON.parse(JSON.stringify(value))

// ---- names and places -------------------------------------------------------------------------
export const say = pair => pair?.ar || pair?.en || ''
export const project = id => S.site.projects[id]
export const nameOf = id => say(project(id)?.title) || id
export function thumb(id, width = 480) {
  const i = S.site.images[id]
  if (!i) return ''
  const name = `${id}-${i.sizes.find(s => s >= width) || i.sizes.at(-1)}.${i.ext || 'webp'}`
  return S.urls.get(name) || HOME + 'media/' + name
}
export const fileUrl = name => S.urls.get(name) || HOME + 'media/' + name
export const heroOf = p => p.hero && S.site.films[p.hero] ? S.site.films[p.hero].poster : p.cover
export function spotsOf(id) {
  const out = []
  S.site.sections.forEach((s, k) => s.branches.forEach((b, i) => b.items.forEach((item, n) => { if (item.p === id) out.push({ path: `sections.${k}.branches.${i}.items.${n}`, branch: `sections.${k}.branches.${i}`, text: `${say(s.title)}، ${say(b.title)}` }) })))
  return out
}
// Every place a picture is used, so it is never removed by surprise.
export function usage() {
  const seen = new Map(), add = (id, text, path) => { if (id) { if (!seen.has(id)) seen.set(id, []); seen.get(id).push({ text, path }) } }, s = S.site
  add(s.site.portrait, 'صورتك', 'about')
  s.home.wheel.forEach((w, n) => add(w.i, 'خلفية الرئيسية', `home.wheel.${n}`))
  s.sections.forEach((x, k) => {
    for (const id of [x.object, ...Object.values(x.cover || {}), ...Object.values(x.tall || {})]) add(id, `قسم ${say(x.title)}`, `sections.${k}`)
    x.branches.forEach((b, i) => { add(b.object, `فرع ${say(b.title)}`, `sections.${k}.branches.${i}`); b.items.forEach((t, n) => add(t.image, `فرع ${say(b.title)}`, `sections.${k}.branches.${i}.items.${n}`)) })
  })
  for (const [id, p] of Object.entries(s.projects)) {
    add(p.cover, say(p.title), `projects.${id}`)
    p.blocks.forEach((b, k) => { for (const i of [...(b.images || []).map(i => i.i || i), ...(b.items || []).map(i => i.image), b.before, b.after]) add(i, say(p.title), `projects.${id}.blocks.${k}`) })
  }
  for (const [key, f] of Object.entries(s.films)) add(f.poster, `فيلم ${say(f.title)}`, `films.${key}`)
  return seen
}
export function filmHome(key) {
  for (const [id, p] of Object.entries(S.site.projects)) if (p.hero === key || p.blocks.some(b => b.films?.includes(key))) return id
}

// ---- new pictures and films -------------------------------------------------------------------------
async function hold(list) {
  for (const [name, blob] of list) {
    S.media.set(name, blob)
    S.urls.get(name) || S.urls.set(name, URL.createObjectURL(blob))
    await store.keep(name, blob)
  }
}
export async function restoreMedia() { for (const [name, blob] of await store.media()) { S.media.set(name, blob); S.urls.set(name, URL.createObjectURL(blob)) } }
export async function addPictures(list, alt, top) {
  const ids = []
  let before = 0, after = 0
  const note = toast('بجهّز الصور…', { long: true })
  for (const file of list) {
    note.firstChild.textContent = list.length > 1 ? `بجهّز صورة ${ids.length + 1} من ${list.length}…` : 'بجهّز الصورة…'
    try {
      const p = await readPicture(file, file.name, top)
      await hold(p.files)
      S.site.images[p.id] ??= { ...p.record, alt: { ...blank(), ...alt } }
      ids.push(p.id)
      before += p.before
      after += p.after
    } catch (e) { note.remove(); toast(e.message, { bad: true }) }
  }
  note.remove()
  if (ids.length) { keepDraft(); if (before > after * 1.3) toast(`اتصغّرت من ${(before / 1048576).toFixed(1)} ميجا لـ ${(after / 1048576).toFixed(2)} ميجا، والشكل زي ما هو.`) }
  return ids
}
export async function addFilm(file, title) {
  const note = toast('بجهّز الفيديو…', { long: true })
  try {
    const f = await readFilm(file)
    const [poster] = await addPictures([new File([await frameOf(f.video, Math.min(f.video.duration * .25, 6))], f.key + '.png', { type: 'image/png' })], title)
    await hold(f.files)
    S.site.films[f.key] = { ...f.record, poster, title: { ...blank(), ...title } }
    keepDraft()
    note.remove()
    if (f.risky) toast('الفيديو اتضاف، بس ترميزه مش H.264 وممكن ميشتغلش على كل الأجهزة. الأحسن تصدّره MP4 بترميز H.264.', { bad: true })
    return f.key
  } catch (e) { note.remove(); toast(e.message, { bad: true }) }
}
export const makeDrawn = hold
