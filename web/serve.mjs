// Serves the finished site at the address it will have on GitHub Pages.
//   node web/serve.mjs [--port 8793] [--dir web/dist] [--build] [--trial]
// --trial also answers the admin in GitHub's place, on this computer only.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, resolve, sep } from 'node:path'
import { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { createGzip } from 'node:zlib'

const web = dirname(fileURLToPath(import.meta.url)), BASE = '/ahmed-elbaz-portfolio/', API = '/__github/repos/'
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' }

// github: the stand-in from trial.mjs, or nothing.
export function serve({ dir = join(web, 'dist'), port = 8793, base = BASE, github } = {}) {
  const root = `http://127.0.0.1:${port}`, isDir = f => existsSync(f) && statSync(f).isDirectory()
  // A file as a path on disk or as bytes. The trial's last published version comes first.
  function find(path) {
    if (github) { const got = github.file(path); if (got || !path.startsWith('admin') && !path.startsWith('app/')) return got || null }
    const file = normalize(join(dir, path))
    return (file === dir || file.startsWith(dir + sep)) && existsSync(file) && statSync(file).isFile() ? file : null
  }
  async function api(req, res, url) {
    const own = [root, `http://localhost:${port}`]
    if (!own.some(o => o.endsWith('//' + req.headers.host)) || (req.method !== 'GET' && !own.includes(req.headers.origin))) return res.writeHead(403).end()
    const parts = []
    for await (const p of req) parts.push(p)
    const path = url.pathname.slice(API.length).split('/').slice(2).join('/')
    const [status, body] = github.answer(req.method, path && '/' + path, url.searchParams, req.headers.authorization, parts.length ? JSON.parse(Buffer.concat(parts)) : null)
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    res.end(Buffer.isBuffer(body) ? body : JSON.stringify(body))
  }
  const server = createServer((req, res) => {
    try { answer(req, res) } catch (e) { console.error(e.message); if (!res.headersSent) res.writeHead(503); res.end() }
  })
  function answer(req, res) {
    const url = new URL(req.url, root)
    if (github && url.pathname.startsWith(API)) return api(req, res, url).catch(e => { console.error(e); res.writeHead(500).end('{}') })
    if (!url.pathname.startsWith(base)) return res.writeHead(302, { location: base }).end()
    let path = decodeURIComponent(url.pathname.slice(base.length)), status = 200
    if (/(^|\/)\./.test(path)) return res.writeHead(404).end()
    if (path && !path.endsWith('/') && isDir(join(dir, path))) return res.writeHead(301, { location: url.pathname + '/' + url.search }).end()
    if (!path || path.endsWith('/')) path += 'index.html'
    let file = find(path)
    if (!file) { status = 404; file = find('404.html'); path = '404.html'; if (!file) return res.writeHead(404).end() }
    const size = typeof file === 'string' ? statSync(file).size : file.length, stream = range => typeof file === 'string' ? createReadStream(file, range) : Readable.from([range ? file.subarray(range.start, range.end + 1) : file])
    const head = { 'content-type': TYPES[extname(path)] || 'application/octet-stream', 'cache-control': path.startsWith('media/') ? 'max-age=600' : 'no-cache', 'accept-ranges': 'bytes', 'x-content-type-options': 'nosniff' }
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
    if (range && status === 200) {
      const start = range[1] ? +range[1] : size - +range[2], end = range[1] && range[2] ? Math.min(+range[2], size - 1) : size - 1
      if (start > end || start >= size) return res.writeHead(416, { 'content-range': `bytes */${size}` }).end()
      res.writeHead(206, { ...head, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 })
      return req.method === 'HEAD' ? res.end() : stream({ start, end }).pipe(res)
    }
    // GitHub Pages compresses text, so sizes measured here are the real ones.
    if (/text|json|xml|svg/.test(head['content-type']) && /gzip/.test(req.headers['accept-encoding'] || '') && req.method === 'GET') {
      res.writeHead(status, { ...head, 'content-encoding': 'gzip', vary: 'Accept-Encoding' })
      return stream().pipe(createGzip()).pipe(res)
    }
    res.writeHead(status, { ...head, 'content-length': size })
    req.method === 'HEAD' ? res.end() : stream().pipe(res)
  }
  return new Promise(done => server.listen(port, '127.0.0.1', () => done({ server, address: root + base })))
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d }
  const dir = arg('dir') ? resolve(arg('dir')) : join(web, 'dist')
  if (process.argv.includes('--build')) console.log((await import('./build.mjs')).build(dir))
  const github = process.argv.includes('--trial') ? (await import('./trial.mjs')).trial({ dist: dir, local: join(web, 'local') }) : null
  const { address } = await serve({ dir, port: +arg('port', 8793), github })
  console.log(address + (github ? '\nAdmin, on this computer only: ' + address + 'admin/' : ''))
}
