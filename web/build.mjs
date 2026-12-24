// Writes the finished site. Pages come from src/render.js, words and order from content/site.json.
//   node web/build.mjs [--out DIR]   into web/dist, from web/content when it is here, else from the published content
//   node web/build.mjs --live        the published site itself, at the root of the repository. The admin writes there
//                                    too, so content/ and media/ stay as they are and only pages and app files change.
import { createHash } from 'node:crypto'
import { cpSync, existsSync, linkSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { everything } from './src/render.js'

const web = dirname(fileURLToPath(import.meta.url)), root = dirname(web), arg = k => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : null }
export const OWN = ['index.html', '404.html', 'sitemap.xml', '.nojekyll', 'en', 'ar', 'admin', 'app', 'content', 'media']
// Where words and media are: the import on the owner's computer, or the published site.
export const home = existsSync(join(web, 'content/site.json')) ? web : root

export function build(out = join(web, 'dist'), from = home) {
  const site = JSON.parse(readFileSync(join(from, 'content/site.json'), 'utf8')), src = join(web, 'src'), live = out === from
  const app = readdirSync(src, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => relative(src, join(f.parentPath, f.name)).replaceAll('\\', '/')).filter(f => f !== 'admin/index.html')
  const hash = createHash('sha256')
  for (const f of app.sort()) hash.update(f).update(readFileSync(join(src, f)))
  site.v = hash.digest('hex').slice(0, 8)
  mkdirSync(out, { recursive: true })
  for (const name of OWN) if (!live || !['content', 'media'].includes(name)) rmSync(join(out, name), { recursive: true, force: true })
  const write = (path, text) => { mkdirSync(dirname(join(out, path)), { recursive: true }); writeFileSync(join(out, path), text) }
  const pages = everything(site)
  for (const [path, text] of Object.entries(pages)) write(path, text)
  for (const f of app) { mkdirSync(dirname(join(out, 'app', f)), { recursive: true }); copyFileSync(join(src, f), join(out, 'app', f)) }
  write('.nojekyll', '')
  if (existsSync(join(src, 'admin/index.html'))) write('admin/index.html', readFileSync(join(src, 'admin/index.html'), 'utf8').replaceAll('{{v}}', site.v))
  // Media is linked, not copied: a build takes a second and no extra disk.
  const media = new Set(site.share ? Object.values(site.share) : [])
  for (const [id, i] of Object.entries(site.images)) for (const w of i.sizes) media.add(`${id}-${w}.${i.ext || 'webp'}`)
  for (const f of Object.values(site.films)) for (const k of ['src', 'loop']) if (f[k]) media.add(f[k])
  mkdirSync(join(out, 'media'), { recursive: true })
  let bytes = 0
  for (const name of media) {
    const file = join(from, 'media', name), to = join(out, 'media', name)
    bytes += statSync(file).size
    if (live) continue
    try { linkSync(file, to) } catch { cpSync(file, to) }
  }
  // Last, so a server that watches this file never reads half a build.
  write('content/site.json', JSON.stringify(site, null, 1))
  return { pages: Object.keys(pages).length, media: media.size, megabytes: Math.round(bytes / 1048576), v: site.v }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(process.argv.includes('--live') ? build(root, root) : build(arg('out') ? resolve(arg('out')) : undefined))
