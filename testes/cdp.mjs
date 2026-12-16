// Controla um Chrome sem interface pelo protocolo DevTools. Sem dependências: só Node 22+ e o Chrome instalado.
// Uso: const nav = await abre(); const pg = await nav.pagina(); await pg.vai(url); ... ; await nav.fecha()
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const espera = ms => new Promise(r => setTimeout(r, ms))

export async function abre() {
  const porta = 9400 + Math.floor(Math.random() * 500)
  const perfil = mkdtempSync(join(process.env.PERFIL_BASE || tmpdir(), 'cdp-'))  // perfil novo a cada execução: nunca herda trava de uma anterior
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${porta}`, `--user-data-dir=${perfil}`, '--hide-scrollbars', '--no-first-run', '--mute-audio', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' })
  let alvo
  for (let i = 0; i < 80 && !alvo; i++) { await espera(250); try { alvo = (await (await fetch(`http://127.0.0.1:${porta}/json`)).json()).find(t => t.type === 'page') } catch {} }
  if (!alvo) { proc.kill(); throw new Error('O Chrome não abriu a porta de depuração. Defina CHROME com o caminho do executável.') }
  return {
    async pagina() { return conecta(alvo.webSocketDebuggerUrl) },
    async fecha() { proc.kill(); await espera(200) },
  }
}

async function conecta(wsUrl) {
  const ws = new WebSocket(wsUrl); await new Promise((ok, erro) => { ws.onopen = ok; ws.onerror = erro })
  let id = 0; const pend = new Map(), ouvintes = new Set()
  ws.onmessage = m => {
    const d = JSON.parse(m.data)
    if (d.id && pend.has(d.id)) { const [ok, erro] = pend.get(d.id); pend.delete(d.id); d.error ? erro(new Error(d.error.message)) : ok(d.result) }
    else if (d.method) ouvintes.forEach(f => f(d))
  }
  const cdp = (method, params = {}) => new Promise((ok, erro) => { pend.set(++id, [ok, erro]); ws.send(JSON.stringify({ id, method, params })) })
  const evento = (nome, ms = 20000) => new Promise((ok, erro) => {
    const t = setTimeout(() => { ouvintes.delete(f); erro(new Error('tempo esgotado esperando ' + nome)) }, ms)
    const f = d => { if (d.method === nome) { clearTimeout(t); ouvintes.delete(f); ok(d.params) } }; ouvintes.add(f)
  })
  const pg = {
    erros: [],     // exceções de JavaScript e console.error
    falhas: [],    // requisições que falharam ou voltaram 4xx/5xx
    cdp,
    limpa() { pg.erros.length = 0; pg.falhas.length = 0 },
    async tamanho(w, h, { toque = w < 768, escala = 1 } = {}) {
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: escala, mobile: toque })
      await cdp('Emulation.setTouchEmulationEnabled', { enabled: toque })
    },
    async midia(recursos) { await cdp('Emulation.setEmulatedMedia', { features: Object.entries(recursos).map(([name, value]) => ({ name, value })) }) },
    async vai(url, { ocioso = 400 } = {}) { const carga = evento('Page.loadEventFired', 45000); await cdp('Page.navigate', { url }); await carga; await espera(ocioso) },
    async js(expr) {
      const r = await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
      return r.result.value
    },
    // clique de verdade (mouse) no centro do elemento: pega botão coberto por outra camada, o que el.click() esconde
    async clica(seletor) {
      const p = await pg.js(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); if (!e) return null; e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 } })()`)
      if (!p) throw new Error('não achei ' + seletor)
      for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 })
      await espera(120)
    },
    async tecla(key, { shift = false } = {}) {
      const mapa = { Tab: 9, Enter: 13, Escape: 27, ArrowLeft: 37, ArrowRight: 39, ' ': 32 }
      const base = { key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode: mapa[key] || key.toUpperCase().charCodeAt(0), modifiers: shift ? 8 : 0 }
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(key === 'Enter' ? { text: '\r' } : key.length === 1 ? { text: key } : {}) })
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', ...base }); await espera(60)
    },
    async digita(texto) { await cdp('Input.insertText', { text: texto }); await espera(80) },
    async foto(arquivo, { inteira = false, qualidade = 82 } = {}) {
      const r = await cdp('Page.captureScreenshot', { format: 'jpeg', quality: qualidade, captureBeyondViewport: inteira, ...(inteira ? { clip: { x: 0, y: 0, scale: 1, ...(await pg.js('({ width: document.documentElement.clientWidth, height: Math.min(document.documentElement.scrollHeight, 16000) })')) } } : {}) })
      writeFileSync(arquivo, Buffer.from(r.data, 'base64'))
    },
    espera,
    // carrega as imagens preguiçosas e espera decodificar: sem isso a foto da página inteira sai com buracos
    async carregaImagens() {
      await pg.js(`Promise.all([...document.images].filter(i => i.getAttribute('src')).map(i => { i.loading = 'eager'; return i.complete ? i.decode().catch(() => {}) : new Promise(r => { i.onload = i.onerror = r; setTimeout(r, 8000) }) }))`)
    },
  }
  ouvintes.add(d => {
    if (d.method === 'Runtime.exceptionThrown') pg.erros.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text)
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') pg.erros.push('console.error: ' + d.params.args.map(a => a.value ?? a.description).join(' '))
    if (d.method === 'Network.responseReceived' && d.params.response.status >= 400) pg.falhas.push(d.params.response.status + ' ' + d.params.response.url)
    if (d.method === 'Network.loadingFailed' && !d.params.canceled && d.params.errorText !== 'net::ERR_ABORTED') pg.falhas.push(d.params.errorText + ' ' + d.params.requestId)
  })
  for (const dominio of ['Page', 'Runtime', 'Network']) await cdp(dominio + '.enable')
  return pg
}
