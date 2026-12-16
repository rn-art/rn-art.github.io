// Gera assets/apple-touch-icon.png (180×180) a partir do monograma em assets/logo-r.svg. Uso: node _producao/icone.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { abre } from '../testes/cdp.mjs'
const svg = readFileSync('assets/logo-r.svg', 'utf8')
const nav = await abre(), pg = await nav.pagina()
await pg.tamanho(180, 180, { toque: false })
await pg.vai('data:text/html,' + encodeURIComponent(`<body style="margin:0;background:#0a0a0a;color:#f3f1ec;display:grid;place-items:center;height:100vh"><div style="width:104px">${svg}</div>`))
writeFileSync('assets/apple-touch-icon.png', Buffer.from((await pg.cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64'))
await nav.fecha()
