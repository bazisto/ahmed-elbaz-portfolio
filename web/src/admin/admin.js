// The owner's editor: login, the map of the site, the live page and its fields.
import { Repo } from './github.js'
import { bar, draw, fit, later, mark, mountFrame, partOf, reveal } from './frame.js'
import { BLOCKS, addBlock, allPanels, panelFor, remove } from './panels.js'
import { changesOf, newMedia, openPublish, readLive, take, versionsPanel } from './publish.js'
import { HOME, S, addPictures, change, copy, filmHome, get, insert, move, on, put, restoreMedia, say, step, tell } from './state.js'
import * as store from './store.js'
import * as vault from './vault.js'
import { $, $$, ask, button, el, icon, toast, tool } from './ui.js'

const app = $('#app'), SUN = `<svg class="sun" viewBox="-12 -12 24 24" aria-hidden="true"><circle r="2.7"/>${Array.from({ length: 12 }, (_, i) => `<rect x="-1.2" y="-12" width="2.4" height="6.7" transform="rotate(${i * 30})"/>`).join('')}</svg>`
S.local = ['127.0.0.1', 'localhost'].includes(location.hostname)
allPanels('versions', () => 'النسخ السابقة', versionsPanel)

// ---- login -----------------------------------------------------------------------------------------
async function facts() { return (await (await fetch(HOME + 'content/site.json', { cache: 'no-store' })).json()).site }
const repoOf = (site, token) => new Repo({ name: site.repo, branch: site.branch, token, api: S.local ? location.origin + '/__github' : undefined })
function keyPage(site) {
  const [owner, name] = site.repo.split('/')
  return { name, url: 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: `${name} admin`.slice(0, 40), description: 'Lets the admin page of my portfolio publish my edits.', target_name: owner, expires_in: 366, contents: 'write' }) }
}
async function login(message) {
  document.body.className = 'out'
  // A login page inside someone else's page could be used to trick the owner.
  if (window.top !== window.self) return app.replaceChildren(el('p', { class: 'gate' }, 'افتح لوحة التحكم في صفحة لوحدها.'))
  let site
  try { site = await facts() } catch { return app.replaceChildren(el('p', { class: 'gate' }, 'محتوى الموقع مش بيتقري دلوقتي. حدّث الصفحة.')) }
  const box = vault.known(), bad = el('p', { class: 'hint bad', role: 'alert' }, message || ''), { name, url } = keyPage(site)
  const secret = (label, id, more = {}) => el('label', { class: 'field' }, el('span', {}, label), el('input', { type: 'password', id, dir: 'ltr', required: true, ...more }))
  const head = [el('div', { class: 'gate-sign' }), el('h1', {}, 'لوحة التحكم')], user = el('input', { type: 'text', autocomplete: 'username', value: 'admin', hidden: true, 'aria-hidden': 'true', tabindex: '-1' })
  const enter = async (token, form) => {
    const repo = repoOf(site, token)
    await repo.check()
    S.repo = repo
    form.remove()
    await start()
  }
  const busy = (form, work) => async e => {
    e.preventDefault()
    const go = $('button[type=submit]', form)
    go.disabled = true
    bad.textContent = ''
    try { await work() } catch (err) { bad.textContent = err.message; go.disabled = false }
  }
  let form
  if (box) {
    form = el('form', { class: 'gate' }, ...head, user, secret('الباسورد', 'pass', { autocomplete: 'current-password' }), bad, el('button', { type: 'submit', class: 'btn main' }, 'ادخل'), button('نسيت الباسورد', async () => {
      if (await ask('تبدأ من جديد على الجهاز ده؟', 'الباسورد محفوظ على جهازك بس، فمحدش يقدر يرجّعه. هنمسح المفتاح القديم، وتحط مفتاح جديد وباسورد جديد. الموقع وتعديلاتك مش هيحصلهم حاجة.', 'ابدأ من جديد')) { vault.forget(); login() }
    }, { class: 'btn quiet' }))
    form.addEventListener('submit', busy(form, async () => { const token = await vault.unlock($('#pass').value); if (!token) throw Error('الباسورد مش صح.'); await enter(token, form) }))
  } else {
    const fresh = secret(S.local ? 'باسورد جديد، 8 حروف أو أكتر' : 'اختار باسورد للجهاز ده، 8 حروف أو أكتر', 'pass', { autocomplete: 'new-password', minlength: 8 })
    form = el('form', { class: 'gate' }, ...head, S.local
      ? el('p', { class: 'say' }, 'نسخة تجريبية على جهازك. جرّب كل حاجة براحتك: النشر هنا بيتسجّل على الجهاز بس، والموقع المنشور مش بيتغيّر.')
      : [el('p', { class: 'say' }, 'أول مرة على الجهاز ده؟ محتاج مفتاح من جيت هاب مرة واحدة، وبعدها بتدخل بالباسورد بس.'),
        el('ol', { class: 'how' }, el('li', {}, el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, 'افتح صفحة المفتاح'), el('p', {}, 'هتفتح والخانات متعبّية. اختار ', el('bdi', {}, 'Only select repositories'), ' وبعدها ', el('bdi', {}, name), '، وانزل تحت ودوس ', el('bdi', {}, 'Generate token'), '.')), el('li', {}, secret('الصق المفتاح هنا', 'token', { autocomplete: 'off', placeholder: 'github_pat_…', pattern: '(github_pat_|ghp_|gho_)\\w+' })), el('li', {}, fresh))],
    user, S.local && fresh, bad, el('button', { type: 'submit', class: 'btn main' }, 'ادخل'), !S.local && el('p', { class: 'hint' }, 'المفتاح بيتقفل بالباسورد ويفضل على الجهاز ده بس. مبيتبعتش لأي مكان غير جيت هاب.'))
    form.addEventListener('submit', busy(form, async () => {
      const token = S.local ? 'trial-key' : $('#token').value.trim()
      await repoOf(site, token).check()
      await vault.lock(token, $('#pass').value, { repo: site.repo })
      await enter(token, form)
    }))
  }
  $('.gate-sign', form).innerHTML = SUN
  app.replaceChildren(form)
  $('input:not([hidden])', form).focus()
}

async function start() {
  app.replaceChildren(el('p', { class: 'gate' }, 'بفتح الموقع…'))
  let live, draft
  try {
    ;[live, draft] = await Promise.all([readLive(), store.load().catch(() => null)])
    await restoreMedia().catch(() => {})
  } catch (e) { return login(e.message) }
  take(live)
  S.site = copy(live.site)
  if (draft && JSON.stringify(draft.site) !== JSON.stringify(live.site)) {
    const keepIt = draft.from === live.from || await ask('عندك تعديلات متنشرتش', 'على الجهاز ده تعديلات بدأتها قبل آخر نشر للموقع. تكمّل عليها، ولا تبدأ من اللي على الموقع دلوقتي؟', 'كمّل تعديلاتي', { no: 'ابدأ من الموقع' })
    if (keepIt) { S.site = { ...draft.site, v: live.site.v }; toast('رجّعت تعديلاتك اللي متنشرتش.') } else await store.clear()
  }
  Object.assign(S, { undo: [], redo: [], path: 'home', view: { kind: 'home' } })
  shell()
}

// ---- the shell --------------------------------------------------------------------------------------------
const seg = (label, options, now, pick) => el('div', { class: 'seg', role: 'group', 'aria-label': label }, Object.entries(options).map(([v, [name, pic]]) => el('button', { type: 'button', 'aria-pressed': String(v === now()), 'data-v': v, 'aria-label': pic ? name : null, title: name, onclick: e => { pick(v); $$('button', e.currentTarget.parentElement).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === now()))) } }, pic ? icon(pic) : name)))
function shell() {
  document.body.className = 'in show-page'
  const stage = el('div', { id: 'stage' }, el('div', { class: 'paper' }), el('div', { id: 'strip', role: 'toolbar', 'aria-label': 'أدوات الجزء المختار' }))
  const undo = tool('undo', 'تراجع', () => tell('undo'), { id: 'undo' }), redo = tool('redo', 'إعادة', () => step(S.redo, S.undo), { id: 'redo' })
  app.replaceChildren(
    el('header', { class: 'bar' }, el('span', { class: 'mark' }), el('b', { class: 'name' }, 'لوحة التحكم'), el('span', { id: 'saved', role: 'status' }), undo, redo,
      el('span', { class: 'push' }), seg('مقاس المعاينة', { desk: ['كمبيوتر', 'desk'], tablet: ['تابلت', 'tablet'], phone: ['موبايل', 'phone'] }, () => S.size, v => { S.size = v; fit(); draw() }), seg('لغة المعاينة', { ar: ['ع'], en: ['EN'] }, () => S.lang, v => { S.lang = v; draw() }),
      button('جرّب الموقع', walk, { id: 'walk', icon: 'full' }), button('انشر', openPublish, { class: 'btn main', id: 'publish' }), tool('lock', 'اقفل اللوحة', () => { S.repo = null; login() })),
    el('nav', { id: 'map', class: 'scroll', 'aria-label': 'أجزاء الموقع' }), stage, el('section', { id: 'fields', class: 'scroll', 'aria-label': 'التعديل' }),
    el('nav', { class: 'tabs', 'aria-label': 'الشاشات' }, [['map', 'الموقع'], ['page', 'المعاينة'], ['fields', 'التعديل']].map(([v, t]) => el('button', { type: 'button', onclick: () => show(v) }, t))))
  $('.mark').innerHTML = SUN
  mountFrame(stage)
  map()
  fields()
  tools()
  state()
  draw({ top: 0 })
  watch()
}
const show = v => { document.body.className = 'in show-' + v + (S.mode === 'walk' ? ' walk' : ''); if (v === 'page') requestAnimationFrame(fit) }
function walk() {
  S.mode = S.mode === 'edit' ? 'walk' : 'edit'
  document.body.classList.toggle('walk', S.mode === 'walk')
  $('#walk').lastChild.textContent = S.mode === 'walk' ? 'رجوع للتعديل' : 'جرّب الموقع'
  requestAnimationFrame(() => { fit(); draw() })
}
function map() {
  const box = $('#map')
  if (!box) return
  const go = (path, label, props = {}) => el('button', { type: 'button', class: 'way ' + (props.class || ''), 'aria-current': S.path === path || (props.wide && S.path.startsWith(path + '.')) ? 'true' : null, onclick: () => tell('open', path) }, props.dot && el('i', { class: 'dot', style: `background:${props.dot}` }), label)
  const top = box.scrollTop
  box.replaceChildren(...[go('home', 'الرئيسية', { wide: true }),
    el('div', { class: 'heading' }, go('sections', 'الأقسام')), S.site.sections.map((s, k) => el('div', { class: 'set' + (s.hidden ? ' off' : '') }, go(`sections.${k}`, say(s.title), { dot: s.accent }), S.path.startsWith('sections.' + k + '.') || S.path === 'sections.' + k ? el('div', { class: 'in' }, s.branches.map((b, i) => go(`sections.${k}.branches.${i}`, say(b.title), { wide: true, class: b.hidden ? 'off' : '' }))) : null)),
    el('div', { class: 'heading' }, go('projects', `المشاريع (${Object.keys(S.site.projects).length})`, { wide: true })), go('about', 'نبذة عنك', { wide: true }), go('contact', 'التواصل واللينكات', { wide: true }),
    el('hr'), go('look', 'الألوان والحركة'), go('words', 'كلمات الواجهة'), go('library', 'الصور والأفلام'), go('versions', 'النسخ السابقة')].flat())
  box.scrollTop = top
}
// One step up: a picture to its block, a block to its project, a project to the list.
function above(path) {
  const [kind, id] = path.split('.')
  if (/\.(branches|items|blocks|images|colors|films|wheel|jobs)\.\d+$/.test(path)) return path.replace(/\.[a-z]+\.\d+$/, '')
  if (kind === 'images') return 'library'
  if (kind === 'films') return filmHome(id) ? 'projects.' + filmHome(id) : 'library'
  return id === undefined ? path : kind
}
let field = null
function fields() {
  const box = $('#fields')
  if (!box) return
  const found = panelFor(S.path), top = box.dataset.path === found.path ? box.scrollTop : 0
  S.path = found.path
  const up = above(found.path)
  box.replaceChildren(el('div', { class: 'title' }, up !== found.path && tool('back', 'رجوع: ' + panelFor(up).title, () => tell('open', up)), el('h2', {}, found.title)), el('div', { class: 'body' }, found.body()))
  box.dataset.path = found.path
  box.scrollTop = top
  if (field) { const n = $(`[data-path="${CSS.escape(field)}"]${/^(site|words)|\.(title|line|text|sub|name|role|place|years|label|value|note)$/.test(field) ? `[data-lang="${S.lang}"]` : ''}`, box) || $(`[data-path="${CSS.escape(field)}"]`, box); if (n) { n.scrollIntoView({ block: 'center' }); n.classList.add('here'); setTimeout(() => n.classList.remove('here'), 1600); if (field !== S.typing) n.focus?.({ preventScroll: true }) } field = null }
}
// Tools on the chosen part: order, hide, copy, add after, remove.
function tools() {
  const strip = $('#strip'), m = /^(.*)\.(branches|items|blocks|images|colors|wheel)\.(\d+)$/.exec(S.path)
  if (!strip) return
  strip.replaceChildren()
  if (m) {
    const [, home, kind, n] = m, path = `${home}.${kind}`, i = +n, list = get(path), one = list?.[i], label = panelFor(S.path).title, after = f => () => { f(); tell('panel'); mark() }
    strip.append(...[
      i > 0 && tool('up', 'قدّمه', after(() => move(path, i, i - 1))), i < list.length - 1 && tool('down', 'أخّره', after(() => move(path, i, i + 1))),
      ['blocks', 'branches', 'items'].includes(kind) && typeof one === 'object' && !(kind === 'items' && home.startsWith('projects')) && tool('eye', 'إخفاء', after(() => { change('hide ' + S.path, () => put(S.path + '.hidden', true)); toast('اتخفى. تقدر ترجّعه من القايمة اللي جنب المعاينة.', { label: 'رجّعه', act: () => tell('undo') }) })),
      kind === 'blocks' && tool('plus', 'ضيف جزء بعده', () => addBlock(home.split('.')[1], i + 1)), ['blocks', 'colors'].includes(kind) && tool('copy', 'نسخة منه', after(() => insert(path, i + 1, copy(one)))),
      tool('edit', 'عدّل', () => show('fields'), { class: 'tool small-only' }), kind !== 'branches' && tool('bin', 'شيله', () => remove(path, i, label)),
    ].filter(Boolean))
  } else if (partOf(S.path)) strip.append(tool('edit', 'عدّل', () => show('fields'), { class: 'tool small-only' }))
  bar()
}
function state() {
  if (!$('#undo')) return
  $('#undo').disabled = !S.undo.length
  $('#redo').disabled = !S.redo.length
  const n = changesOf(S.published, S.site).length || (newMedia().length ? 1 : 0)
  $('#publish').lastChild.textContent = n ? `انشر (${n})` : 'انشر'
}
const viewFor = path => {
  const [a, b] = path.split('.')
  if (a === 'sections' && S.site.sections[b]) return path.includes('.cover') ? { kind: 'home' } : { kind: 'section', id: S.site.sections[b].id }
  if (a === 'projects' && S.site.projects[b]) return { kind: 'project', id: b }
  if (a === 'films') { const id = filmHome(b); return id && { kind: 'project', id } }
  if (a === 'look') return S.view.kind === 'section' ? null : { kind: 'section', id: S.site.sections[0].id }
  return a === 'about' ? { kind: 'about' } : a === 'home' ? { kind: 'home' } : null
}

// ---- what happens when --------------------------------------------------------------------------------------------
on('open', path => {
  const found = panelFor(path), next = viewFor(path)
  field = path !== found.path ? path : null
  S.path = found.path
  const moved = next && (next.kind !== S.view.kind || next.id !== S.view.id)
  if (moved) S.view = next
  fields(); map(); tools()
  if (moved) { reveal(S.path); draw({ top: 0 }) } else { reveal(S.path); mark() }
  if (innerWidth < 900) show(['home', 'sections', 'projects', 'library', 'versions', 'look', 'words'].includes(S.path) || /\.\d+$/.test(S.path) ? 'fields' : 'page')
})
on('pick', (path, typed) => {
  field = typed || path
  S.typing = typed
  S.path = panelFor(path).path
  fields(); map(); tools(); mark()
})
on('typed', (path, lang, words) => { const n = $(`#fields [data-path="${CSS.escape(path)}"][data-lang="${lang}"]`); if (n) n.value = words })
on('files', async (path, list) => {
  const found = panelFor(path), m = /^(projects\.[^.]+\.blocks\.\d+)(?:\.images\.(\d+))?$/.exec(found.path), title = found.path.startsWith('projects.') ? get(found.path.split('.').slice(0, 2).join('.')).title : null
  const ids = await addPictures(list, title && { ar: say(title), en: title.en || say(title) })
  if (!ids.length) return
  if (m && get(m[1]).t === 'gallery' && (m[2] === undefined || ids.length > 1)) change('drop pictures', () => get(m[1]).images.splice(m[2] === undefined ? 1e6 : +m[2] + 1, 0, ...ids.map(i => ({ i }))))
  else {
    const spot = /\.(object|cover|hero|portrait)$/.test(path) ? path.replace(/\.hero$/, '.cover') : m?.[2] !== undefined ? found.path + (typeof get(found.path) === 'string' ? '' : '.i') : /\.items\.\d+$/.test(found.path) ? found.path + '.image' : /^films\./.test(found.path) ? found.path + '.poster' : /^projects\.[^.]+$/.test(found.path) ? found.path + '.cover' : null
    if (!spot) return toast('الصورة اتضافت للمكتبة. اختار مكانها من «غيّر الصورة».')
    change('drop picture', () => { if (/^sections\.\d+\.cover$/.test(spot)) put(`${spot}.${S.lang}`, ids[0]); else put(spot, ids[0]) })
  }
  tell('panel')
})
on('see', view => { if (view.kind !== S.view.kind || view.id !== S.view.id) { S.view = view; draw({ top: 0 }) } })
on('panel', () => { fields(); map(); tools(); state() })
on('change', state)
on('undo', () => step(S.undo, S.redo))
on('back', path => { S.path = panelFor(path).path; const v = viewFor(S.path); if (v) S.view = v; if (S.view.id && S.view.kind === 'project' && !S.site.projects[S.view.id]) S.view = { kind: 'home' }; fields(); map(); tools(); state() })
on('walk', () => { $$('.seg [data-v]').forEach(b => { if (['ar', 'en'].includes(b.dataset.v)) b.setAttribute('aria-pressed', String(b.dataset.v === S.lang)) }) })
on('drawn', tools)
on('saving', () => { const n = $('#saved'); if (n) n.textContent = 'بحفظ…' })
on('saved', () => { const n = $('#saved'); if (n) n.textContent = 'محفوظ على الجهاز' })
on('published', () => { $('#saved').textContent = 'منشور'; S.undo.length = S.redo.length = 0; tell('panel'); later(0) })
const keys = e => {
  if (!S.repo || $('dialog[open]')) return
  const typing = e.target.matches?.('input,textarea,[contenteditable]')
  if (!(e.ctrlKey || e.metaKey)) return
  if (e.key.toLowerCase() === 's') { e.preventDefault(); toast('كل حاجة محفوظة على الجهاز أول بأول. «انشر» بيوصّلها للموقع.') }
  if (!typing && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? step(S.redo, S.undo) : step(S.undo, S.redo) }
  if (!typing && e.key.toLowerCase() === 'y') { e.preventDefault(); step(S.redo, S.undo) }
}
addEventListener('keydown', keys)
on('key', keys)

// Left alone for 45 minutes, the panel locks itself. The draft stays.
let rest
function watch() {
  const again = () => { clearTimeout(rest); rest = setTimeout(() => { if (S.repo) { S.repo = null; login('اللوحة اتقفلت لوحدها بعد 45 دقيقة. تعديلاتك محفوظة.') } }, 45 * 60000) }
  for (const type of ['pointerdown', 'keydown']) addEventListener(type, again, { passive: true })
  on('change', again)
  on('pick', again)
  again()
}
export const kinds = BLOCKS
login()
