// A small neutral site with every kind of part. No real work or names in tests.
const T = (en, ar) => ({ en, ar })
export function fixture() {
  const images = {}, pic = (id, w, h, more = {}) => { images[id] = { w, h, alt: T(`Picture ${id}`, `صورة ${id}`), sizes: w > 900 ? [480, 960, w] : [w], tone: '#777777', ...more }; return id }
  const thing = pic('object-one', 1100, 900, { clear: true }), other = pic('object-two', 1100, 900, { clear: true, bleed: 1 })
  const pics = Array.from({ length: 9 }, (_, i) => pic(`pic-${i + 1}`, [1600, 1080, 1080][i % 3], [900, 1350, 1080][i % 3]))
  const cover = (id, tall) => ({ en: pic(`${id}-en`, tall ? 1080 : 1920, tall ? 1350 : 1080), ar: pic(`${id}-ar`, tall ? 1080 : 1920, tall ? 1350 : 1080) })
  const films = {
    one: { src: 'film-one.mp4', loop: 'film-one-loop.mp4', w: 1280, h: 720, len: 75, poster: pics[0], title: T('Film one', 'الفيلم الأول'), size: 3 },
    link: { url: 'https://youtu.be/abcdefghijk', w: 1280, h: 720, poster: pics[3], title: T('Film from a link', 'فيلم من لينك') },
  }
  const project = (title, blocks = [], more = {}) => ({ title: T(title, `مشروع ${title}`), line: T(`A line about ${title}.`, `سطر عن ${title}.`), cover: pics[0], facts: [{ label: T('Scope', 'النطاق'), value: T('Everything', 'كل حاجة') }], blocks, ...more })
  const projects = {
    alpha: project('Alpha', [
      { t: 'text', title: T('The idea', 'الفكرة'), text: T('Words about it.', 'كلام عنه.'), images: [pics[1]] },
      { t: 'gallery', id: 'rows', look: 'rows', title: T('Pictures', 'صور'), images: [{ i: pics[0], title: T('One', 'واحد'), text: T('Its text', 'كلامه') }, { i: pics[1] }, { i: pics[2], lead: true }] },
      { t: 'gallery', look: 'carousel', title: T('Slides', 'شرايح'), images: pics.slice(1, 7).map(i => ({ i })) },
      { t: 'gallery', look: 'stories', title: T('Stories', 'ستوري'), images: pics.slice(0, 3).map(i => ({ i })) },
      { t: 'gallery', look: 'marks', title: T('Marks', 'علامات'), images: [{ i: thing, id: 'mark-one', title: T('Mark', 'علامة') }, { i: other }] },
      { t: 'steps', title: T('Steps', 'خطوات'), items: [{ title: T('First', 'الأولى'), text: T('Do it.', 'اعملها.'), image: pics[4] }, { title: T('Second', 'التانية'), text: T('Again.', 'تاني.'), image: pics[5] }] },
      { t: 'compare', title: T('Before and after', 'قبل وبعد'), before: pics[2], after: pics[5] },
      { t: 'notes', title: T('Notes', 'ملاحظات'), items: [{ title: T('Note', 'ملاحظة'), text: T('Text', 'كلام') }] },
      { t: 'kit', title: T('Kit', 'كيت'), colors: [{ hex: '#112233', name: T('Dark', 'غامق') }, { hex: '#EEDDCC', name: T('Light', 'فاتح') }], items: [{ title: T('Type', 'خط'), text: T('Sans', 'سادة') }], images: [pics[6]] },
      { t: 'text', title: T('Hidden words', 'كلام مخفي'), text: T('HIDDENBLOCK', 'HIDDENBLOCK'), hidden: true },
      { t: 'film', title: T('Films', 'أفلام'), films: ['one', 'link'] },
    ]),
    beta: project('Beta'),
    gamma: project('HIDDENPROJECT', [], { hidden: true }),
  }
  const section = (id, scene, title, object, branches, more) => ({ id, accent: '#AF77FF', deep: '#5000C8', scene, title, sub: T('This + That', 'ده + ده'), line: T('A line.', 'سطر.'), object, cover: cover(id + '-wide'), tall: cover(id + '-tall', true), branches, ...more })
  const branch = (id, items, more) => ({ id, title: T(`Branch ${id}`, `فرع ${id}`), line: T('Its line.', 'سطره.'), object: other, items, ...more })
  const sections = [
    section('first', 'curves', T('First Section', 'القسم الأول'), thing, [
      branch('whole', [{ p: 'alpha' }, { p: 'beta' }, { p: 'gamma' }]), branch('parts', [{ p: 'alpha', at: 'rows', image: pics[2], title: T('A part', 'جزء') }, { p: 'alpha', film: 'one', image: pics[0] }]),
      branch('logos', [{ p: 'alpha', at: 'mark-one', image: thing, title: T('Mark', 'علامة') }], { look: 'marks' }), branch('secret', [{ p: 'beta' }], { hidden: true, title: T('HIDDENBRANCH', 'HIDDENBRANCH') }), branch('empty', []),
    ]),
    section('second', 'sparks', T('Second', 'التاني'), other, [branch('only', [{ p: 'beta' }])]),
    section('third', 'chips', T('HIDDENSECTION', 'HIDDENSECTION'), other, [branch('none', [{ p: 'beta' }])], { hidden: true }),
  ]
  return {
    version: 1, v: 'test0000',
    site: { name: T('Test Name', 'اسم للتجربة'), role: T('Designer', 'مصمم'), place: T('City', 'مدينة'), url: 'https://example.test/site/', portrait: pic('portrait', 1200, 1600, { clear: true }), email: 'name@example.test', phone: '+20 000 000 0000', whatsapp: '200000000000', links: [{ name: 'Network', url: 'https://example.test/me' }], effects: 1, repo: 'someone/site', branch: 'main' },
    home: { wheel: pics.slice(0, 8).map((i, k) => ({ p: k % 2 ? 'beta' : 'alpha', i })) },
    about: { line: T('A line.', 'سطر.'), text: T('A text.', 'كلام.'), jobs: [{ years: T('2020 – 2021', 'من 2020 لـ 2021'), place: T('Studio', 'استوديو'), role: T('Designer', 'مصمم') }], tools: ['Pencil'] },
    contact: { title: T('Say hello.', 'سلّم.'), line: T('Write to me.', 'اكتب لي.') },
    words: {}, sections, projects, images, films, share: { home: 'share-home-0000000.jpg', first: 'share-first-0000000.jpg', 'p-alpha': 'share-alpha-0000000.jpg' },
  }
}
export const mediaOf = s => new Set([...Object.entries(s.images).flatMap(([id, i]) => i.sizes.map(w => `${id}-${w}.${i.ext || 'webp'}`)), ...Object.values(s.films).flatMap(f => [f.src, f.loop]), ...Object.values(s.share || {})].filter(Boolean))
