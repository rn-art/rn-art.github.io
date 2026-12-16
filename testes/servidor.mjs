// Servidor estático mínimo para os testes: serve a pasta do site na raiz, como em rn-art.github.io.
import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { join, extname, normalize, resolve } from 'node:path'

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp4': 'video/mp4', '.vtt': 'text/vtt', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }

export function sobe(raiz = resolve(import.meta.dirname, '..'), porta = 0) {
  const srv = createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    let arq = join(raiz, normalize(p))
    if (!arq.startsWith(raiz)) { res.writeHead(403); return res.end() }
    try {
      let st = statSync(arq)
      if (st.isDirectory()) { if (!p.endsWith('/')) { res.writeHead(301, { location: p + '/' }); return res.end() } arq = join(arq, 'index.html'); st = statSync(arq) }
      const tipo = TIPOS[extname(arq)] || 'application/octet-stream', faixa = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '')
      if (faixa) {  // vídeo precisa de Range para o navegador buscar e pular trechos
        const ini = faixa[1] ? +faixa[1] : st.size - +faixa[2], fim = faixa[1] && faixa[2] ? Math.min(+faixa[2], st.size - 1) : st.size - 1
        res.writeHead(206, { 'content-type': tipo, 'content-range': `bytes ${ini}-${fim}/${st.size}`, 'content-length': fim - ini + 1, 'accept-ranges': 'bytes' })
        return createReadStream(arq, { start: ini, end: fim }).pipe(res)
      }
      res.writeHead(200, { 'content-type': tipo, 'content-length': st.size, 'accept-ranges': 'bytes' })
      req.method === 'HEAD' ? res.end() : createReadStream(arq).pipe(res)
    } catch { res.writeHead(404, { 'content-type': 'text/plain' }); res.end('404') }
  })
  return new Promise(ok => srv.listen(porta, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${srv.address().port}/`, fecha: () => new Promise(r => { srv.closeAllConnections(); srv.close(r) }) })))
}
if (process.argv[1] === import.meta.filename) sobe(undefined, +process.env.PORTA || 4173).then(s => console.log('Prévia em', s.url))
