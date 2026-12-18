// 模拟 GitHub Pages 子路径部署：/repo/ -> dist/
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'

const DIST = 'dist'
const PREFIX = '/fitness-app'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
}

createServer(async (req, res) => {
  let path = req.url.split('?')[0]
  if (!path.startsWith(PREFIX)) {
    res.writeHead(404)
    res.end('not under prefix')
    return
  }
  path = path.slice(PREFIX.length) || '/'
  if (path === '/') path = '/index.html'
  const file = normalize(join(DIST, path))
  if (!file.startsWith(DIST)) {
    res.writeHead(403)
    res.end()
    return
  }
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('not found')
  }
}).listen(4173, () => console.log('subpath server: http://localhost:4173/fitness-app/'))
