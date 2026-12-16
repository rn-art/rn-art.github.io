// Mede em laboratório (Chrome sem interface, sem limitação de rede ou CPU): LCP, CLS, peso transferido e nº de requisições.
// Não é Lighthouse nem dado de usuário real. Uso: node testes/medidas.mjs [caminho ...]
import { abre } from './cdp.mjs'
import { sobe } from './servidor.mjs'
const caminhos = process.argv.slice(2); if (!caminhos.length) caminhos.push('', 'trabalhos/roku/')
const srv = await sobe(), nav = await abre(), pg = await nav.pagina()
try {
  for (const [w, h, rot] of [[1440, 900, 'desktop'], [390, 844, 'celular']]) for (const c of caminhos) {
    await pg.tamanho(w, h); await pg.cdp('Network.setCacheDisabled', { cacheDisabled: true })
    await pg.vai(srv.url + c, { ocioso: 3000 })
    const m = await pg.js(`new Promise(ok => { let lcp = 0, cls = 0
      new PerformanceObserver(l => { for (const e of l.getEntries()) lcp = e.startTime }).observe({ type: 'largest-contentful-paint', buffered: true })
      new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) cls += e.value }).observe({ type: 'layout-shift', buffered: true })
      setTimeout(() => { const r = performance.getEntriesByType('resource'), nav = performance.getEntriesByType('navigation')[0]
        ok({ lcp: Math.round(lcp), cls: +cls.toFixed(3), dcl: Math.round(nav.domContentLoadedEventEnd), requisicoes: r.length + 1, kb: Math.round((r.reduce((s, e) => s + e.transferSize, 0) + nav.transferSize) / 1024), html_kb: Math.round(nav.transferSize / 1024), dom: document.querySelectorAll('*').length }) }, 500) })`)
    console.log(rot.padEnd(8), ('/' + c).padEnd(34), JSON.stringify(m))
  }
} finally { await nav.fecha(); await srv.fecha() }
