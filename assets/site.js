// Renan Nunes · portfólio (v2). Sem dependências. Cada bloco melhora o que o HTML já entrega sozinho.
window.SITE_OK = true
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches
const conexao = navigator.connection || {}
const economia = !!conexao.saveData || /(^|-)2g$/.test(conexao.effectiveType || '')
const toca = v => v.play().catch(() => {})  // autoplay negado pelo navegador não é erro: fica o pôster

// ---------- topo: some ao descer, volta ao subir; progresso de leitura; seção atual ----------
{
  const topo = $('[data-topo]'), raiz = document.documentElement
  const primeira = $('.abre, .case-topo'), secoes = $$('[data-nav]').flatMap(a => $$(`#${a.dataset.nav}, [data-secao="${a.dataset.nav}"]`).map(s => [a, s]))
    .sort(([, s], [, t]) => s.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)  // na ordem da página: a seleção continua depois da seção de IA
  const fundos = $$('[data-faixa], [data-strip]')
  const cenas = $$('.cena').map(c => [c, c.firstElementChild])
  const entre = v => Math.min(1, Math.max(0, v)).toFixed(3)
  // altura de cada bloco da pilha: quem é mais alto que a tela só para quando a base aparece
  const mede = new ResizeObserver(es => es.forEach(e => e.target.style.setProperty('--h', e.target.offsetHeight + 'px')))
  cenas.forEach(([, a]) => mede.observe(a))
  let antes = scrollY, marcado = false
  const passo = () => {
    marcado = false
    const y = scrollY, alto = innerHeight
    topo.classList.toggle('topo--solido', y > (primeira ? primeira.offsetHeight - topo.offsetHeight : 0))
    if (Math.abs(y - antes) > 6) { topo.classList.toggle('topo--some', y > antes && y > alto * .6); antes = y }
    raiz.style.setProperty('--lido', Math.min(1, y / Math.max(1, raiz.scrollHeight - alto)).toFixed(4))
    let atual = null
    for (const [a, s] of secoes) if (s.getBoundingClientRect().top < alto * .45) atual = a
    for (const [a] of secoes) a === atual ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')
    if (!reduz) for (const f of fundos) {  // --p: quanto do bloco já passou pela tela (0 a 1)
      const r = f.getBoundingClientRect()
      if (r.bottom > 0 && r.top < alto) f.style.setProperty('--p', entre((alto - r.top) / (alto + r.height)))
    }
    if (!reduz) for (const [c, a] of cenas) {  // --e: quanto o bloco já subiu até o topo; --c: quanto o bloco seguinte já o cobriu
      const r = c.getBoundingClientRect()
      if (r.top > alto * 1.2 || r.bottom < -alto * .2) continue
      a.style.setProperty('--e', entre((alto - r.top) / alto))
      a.style.setProperty('--c', entre((-r.top - (a.offsetHeight - alto)) / alto))
    }
    document.dispatchEvent(new Event('rolou'))
  }
  addEventListener('scroll', () => { if (!marcado) { marcado = true; requestAnimationFrame(passo) } }, { passive: true })
  addEventListener('resize', passo)
  passo()
}

// ---------- abertura: escolhe o arquivo, toca mudo, pausa fora da tela, mostra de qual case é o corte ----------
{
  const abre = $('[data-abre]')
  if (abre) {
    const v = $('video', abre), bt = $('[data-pausa]', abre), btTxt = $('[data-pausa-txt]', abre), elo = $('[data-corte]', abre), eloTxt = $('[data-corte-txt]', abre)
    const cortes = JSON.parse(v.dataset.cortes)
    let pausadoPorMim = reduz || economia, naTela = true   // movimento reduzido ou economia de dados: só toca se a pessoa pedir
    const estado = () => { const parado = v.paused; bt.classList.toggle('parado', parado); btTxt.textContent = parado ? 'Reproduzir o vídeo da abertura' : 'Pausar o vídeo da abertura' }
    const carrega = () => {
      if (v.src) return
      v.src = matchMedia('(max-aspect-ratio: 16/25)').matches ? v.dataset.srcV : innerWidth < 900 ? v.dataset.srcSm : v.dataset.src
    }
    v.addEventListener('playing', () => { v.classList.add('toca'); estado() })
    v.addEventListener('pause', estado)
    v.addEventListener('error', () => { bt.hidden = true; v.classList.remove('toca') })  // sem vídeo, o pôster segura a abertura
    v.addEventListener('timeupdate', () => {
      const k = cortes.find(c => v.currentTime < c.ate) || cortes[0]
      if (eloTxt.textContent !== k.rotulo) {
        eloTxt.textContent = k.rotulo; elo.href = k.href
        if (!reduz) eloTxt.animate([{ translate: '0 .9em', opacity: 0 }, {}], { duration: 450, easing: 'cubic-bezier(.16, 1, .3, 1)' })
      }
    })
    bt.hidden = false
    bt.addEventListener('click', () => { if (v.paused) { pausadoPorMim = false; carrega(); toca(v) } else { pausadoPorMim = true; v.pause() } })
    new IntersectionObserver(([e]) => { naTela = e.isIntersecting; if (!naTela) v.pause(); else if (!pausadoPorMim) { carrega(); toca(v) } }, { threshold: .15 }).observe(abre)
    document.addEventListener('visibilitychange', () => { if (document.hidden) v.pause(); else if (naTela && !pausadoPorMim) toca(v) })
    estado()
  }
}

// ---------- vídeos em laço: só ganham endereço perto da tela e pausam quando saem dela ----------
{
  const io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target
    if (!e.isIntersecting) return v.pause()
    if (reduz || economia) return                      // fica o pôster
    if (!v.src) { v.src = innerWidth < 900 ? v.dataset.loopSm : v.dataset.loop; v.addEventListener('error', () => v.removeAttribute('src'), { once: true }) }
    toca(v)
  }), { rootMargin: '25% 0px' })
  $$('video[data-loop]').forEach(v => io.observe(v))
}

// ---------- entradas ----------
{
  const visto = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return
    const el = e.target
    el.classList.add('visto', 'visivel'); visto.unobserve(el)
    const c = !reduz && el.matches('.proj--compara') && $('[data-compara]', el)   // aceno da régua: vai e volta uma vez
    if (c) { c.classList.add('dica'); c.style.setProperty('--x', '34%'); setTimeout(() => c.style.setProperty('--x', '50%'), 750); setTimeout(() => c.classList.remove('dica'), 1500) }
  }), { rootMargin: '0px 0px -14% 0px' })  // sem limiar de área: bloco mais alto que a tela também é revelado
  $$('[data-proj], [data-surge], [data-ve]').forEach(el => visto.observe(el))
}

// ---------- sinais de vida: os movimentos contínuos só rodam com o bloco na tela ----------
if (!reduz) {
  const viva = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('viva', e.isIntersecting)))
  $$('.abre, .proj--cor, .proj--trio, .faixa, .filme__play, .som').forEach(el => viva.observe(el))
}

// ---------- comparador ----------
document.addEventListener('input', e => { const c = e.target.closest?.('[data-compara]'); if (c) { c.classList.remove('dica'); c.style.setProperty('--x', e.target.value + '%') } })

// ---------- índice: filtro, busca e modo de exibição. O estado mora no endereço, então voltar de um case devolve tudo como estava. ----------
{
  const ctrl = $('[data-ctrl]')
  if (ctrl) {
    const lista = $('[data-itens]'), itens = [...lista.children], campo = ctrl.elements.q, conta = $('[data-conta]'), vazio = $('[data-vazio]')
    const filtros = $$('[data-f]', ctrl), vistas = $$('[data-v]', ctrl), limpas = $$('[data-limpa]')
    const plano = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    const url = new URL(location.href)
    let f = filtros.some(b => b.dataset.f === url.searchParams.get('f')) ? url.searchParams.get('f') : ''
    let vista = url.searchParams.get('v') === 'lista' ? 'lista' : 'grade'
    campo.value = url.searchParams.get('q') || ''
    const pinta = () => {
      const termos = plano(campo.value).split(/\s+/).filter(Boolean)
      let n = 0
      for (const li of itens) { const ok = (!f || li.dataset.tags.split(' ').includes(f)) && termos.every(t => li.dataset.busca.includes(t)); li.hidden = !ok; n += ok }
      lista.dataset.vista = vista
      filtros.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f))
      vistas.forEach(b => b.setAttribute('aria-pressed', b.dataset.v === vista))
      conta.textContent = n
      vazio.hidden = n > 0
      const filtrado = !!(f || termos.length)
      limpas.forEach(b => { if (b.closest('[data-ctrl]')) b.hidden = !filtrado })
      const u = new URL(location.href)
      f ? u.searchParams.set('f', f) : u.searchParams.delete('f')
      campo.value.trim() ? u.searchParams.set('q', campo.value.trim()) : u.searchParams.delete('q')
      vista === 'lista' ? u.searchParams.set('v', 'lista') : u.searchParams.delete('v')
      history.replaceState(history.state, '', u)
    }
    // troca com fusão quando o navegador oferece; ao digitar, não (a transição atrasaria cada tecla)
    const troca = () => !reduz && document.startViewTransition ? document.startViewTransition(pinta) : pinta()
    ctrl.hidden = false
    ctrl.addEventListener('submit', e => e.preventDefault())
    campo.addEventListener('input', pinta)
    campo.addEventListener('keydown', e => { if (e.key === 'Escape' && campo.value) { e.preventDefault(); campo.value = ''; pinta() } })
    filtros.forEach(b => b.addEventListener('click', () => { f = b.dataset.f; troca() }))
    vistas.forEach(b => b.addEventListener('click', () => { vista = b.dataset.v; troca() }))
    limpas.forEach(b => b.addEventListener('click', () => { f = ''; campo.value = ''; troca(); campo.focus({ preventScroll: true }) }))
    pinta()

    // prévia em vídeo ao passar o mouse ou focar: um elemento só, reaproveitado, então nunca há dois vídeos carregando
    if (!reduz && !economia && matchMedia('(hover: hover)').matches) {
      const v = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true })
      v.setAttribute('aria-hidden', 'true'); v.tabIndex = -1
      v.addEventListener('playing', () => v.classList.add('toca'))
      let espera
      const sai = () => { clearTimeout(espera); v.pause(); v.classList.remove('toca'); v.remove() }
      const entra = a => { sai(); espera = setTimeout(() => { v.src = a.dataset.previa; $('.it__img', a).append(v); toca(v) }, 140) }
      for (const a of $$('a[data-previa]', lista)) {
        a.addEventListener('pointerenter', () => entra(a)); a.addEventListener('pointerleave', sai)
        a.addEventListener('focus', () => entra(a)); a.addEventListener('blur', sai)
      }
    }
  }
}

// ---------- filmes: carregam só no clique, um com som por vez, pausam fora da tela ----------
{
  const filmes = new Set()
  const foraDaTela = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) (e.target.matches('video') ? e.target : $('audio', e.target)).pause() }))
  document.addEventListener('click', e => {
    const b = e.target.closest?.('[data-play]')
    if (!b) return
    const tela = b.parentElement
    $('.filme__erro', tela)?.remove()
    const v = Object.assign(document.createElement('video'), { controls: true, playsInline: true, preload: 'auto', src: b.dataset.play })
    v.setAttribute('aria-label', b.dataset.titulo)
    v.addEventListener('play', () => filmes.forEach(o => o !== v && o.pause()))
    v.addEventListener('error', () => {
      filmes.delete(v); v.remove(); b.hidden = false
      tela.insertAdjacentHTML('beforeend', `<div class="filme__erro" role="alert"><p>Não foi possível carregar este filme.</p><a class="elo" href="${b.dataset.play}">Abrir o arquivo do vídeo</a></div>`)
    }, { once: true })
    filmes.add(v); foraDaTela.observe(v)
    b.hidden = true; tela.append(v); v.focus({ preventScroll: true }); toca(v)
  })

  // rádio: a onda é o volume real do arquivo; as barras já tocadas acendem e as que estão perto do ponto de leitura pulsam
  const mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`
  $$('[data-som]').forEach(som => {
    const a = $('audio', som), b = $('button', som), fio = $('input', som), barras = $$('i', som), tempo = $('.som__tempo span', som), total = +fio.max
    const desenha = agora => {
      const p = a.currentTime / total * barras.length
      barras.forEach((i, k) => {
        i.classList.toggle('foi', k + .5 <= p)
        if (!reduz) i.style.scale = a.paused ? '' : `1 ${(1 + .1 * Math.sin(agora / 170 + k * .6) + .55 * Math.exp(-((k - p) ** 2) / 24) * (.5 + .5 * Math.sin(agora / 75 + k * 1.3))).toFixed(3)}`
      })
      fio.value = a.currentTime; tempo.textContent = mmss(a.currentTime)
      fio.setAttribute('aria-valuetext', `${mmss(a.currentTime)} de ${mmss(total)}`)
      if (!a.paused) requestAnimationFrame(desenha)
    }
    const estado = () => {
      som.classList.toggle('toca', !a.paused)
      b.setAttribute('aria-label', `${a.paused ? 'Ouvir' : 'Pausar'}: ${b.dataset.titulo}`)
      requestAnimationFrame(desenha)
    }
    a.addEventListener('play', () => { filmes.forEach(o => o !== a && o.pause()); $('.som__erro', som)?.remove(); estado() })
    a.addEventListener('pause', estado)
    a.addEventListener('ended', () => { a.currentTime = 0; estado() })
    a.addEventListener('error', () => {
      a.pause(); estado()
      if (!$('.som__erro', som)) som.insertAdjacentHTML('beforeend', `<p class="som__erro" role="alert">Não foi possível carregar este áudio. <a class="elo" href="${a.src}">Abrir o arquivo</a></p>`)
    })
    b.addEventListener('click', () => a.paused ? toca(a) : a.pause())
    fio.addEventListener('input', () => { a.currentTime = fio.value; if (a.paused) desenha(0) })
    filmes.add(a); foraDaTela.observe(som)
  })
}

// ---------- galeria ampliada ----------
{
  const luz = $('[data-luz]'), pecas = $$('a[data-amplia]')
  if (luz && pecas.length) {
    const contaEl = $('[data-luz-conta]', luz), zoom = $('[data-luz-zoom]', luz), palco = $('[data-luz-palco]', luz)
    const img = palco.appendChild(new Image())  // criada aqui: no HTML seria uma <img> sem endereço
    let i = 0
    const semZoom = () => { luz.classList.remove('luz--zoom'); zoom.setAttribute('aria-pressed', 'false') }
    const mostra = n => {
      i = (n + pecas.length) % pecas.length
      const a = pecas[i]
      img.src = a.href; img.alt = $('img', a).alt
      contaEl.textContent = `${i + 1} / ${pecas.length}`
      semZoom(); palco.scrollTo(0, 0)
    }
    const alterna = () => zoom.setAttribute('aria-pressed', luz.classList.toggle('luz--zoom'))
    pecas.forEach((a, n) => a.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return   // abrir em nova aba continua funcionando
      e.preventDefault(); mostra(n); luz.showModal()
    }))
    $('[data-luz-ant]', luz).addEventListener('click', () => mostra(i - 1))
    $('[data-luz-prox]', luz).addEventListener('click', () => mostra(i + 1))
    $('[data-luz-fecha]', luz).addEventListener('click', () => luz.close())
    zoom.addEventListener('click', alterna)
    img.addEventListener('click', alterna)
    palco.addEventListener('click', e => { if (e.target === palco) luz.close() })
    luz.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') mostra(i - 1); if (e.key === 'ArrowRight') mostra(i + 1) })
    luz.addEventListener('close', () => { img.removeAttribute('src'); pecas[i].scrollIntoView({ block: 'nearest' }) })
    if (pecas.length < 2) { $('[data-luz-ant]', luz).hidden = $('[data-luz-prox]', luz).hidden = true }
  }
}

// ---------- copiar e-mail ----------
document.addEventListener('click', async e => {
  const b = e.target.closest?.('[data-copia]')
  if (!b) return
  const txt = $('[data-copia-txt]', b), aviso = $('[data-copia-status]')
  let ok = true
  try { await navigator.clipboard.writeText(b.dataset.copia) }
  catch {  // sem permissão da área de transferência (http, navegador antigo): caminho clássico
    const t = Object.assign(document.createElement('textarea'), { value: b.dataset.copia })
    document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); b.focus()
  }
  b.classList.toggle('feito', ok)
  txt.textContent = ok ? 'Copiado' : 'Copie manualmente'
  if (aviso) aviso.textContent = ok ? 'E-mail copiado.' : 'Não foi possível copiar. Selecione o endereço e copie manualmente.'
  setTimeout(() => { b.classList.remove('feito'); txt.textContent = 'Copiar'; if (aviso) aviso.textContent = '' }, 2400)
})

// ---------- setas do teclado nas páginas de case: anterior e próximo ----------
document.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || $('dialog[open]') || e.target.closest?.('input, textarea, select, video, [role="group"]')) return
  $(`[data-tecla="${e.key}"]`)?.click()
})

// ---------- passagem entre páginas: a capa clicada cresce até virar o topo do case ----------
{
  let marcada
  const limpa = () => { if (marcada) marcada.style.viewTransitionName = ''; marcada = null; const t = $('.case-topo__midia'); if (t) t.style.viewTransitionName = '' }
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href*="trabalhos/"]')
    if (!a || reduz) return
    limpa()
    const peca = a.closest('.proj') ? $('.proj__fundo, .proj__peca--0, .compara', a.closest('.proj')) : $('.it__img, img', a)
    if (!peca) return
    const t = $('.case-topo__midia'); if (t) t.style.viewTransitionName = 'none'  // o nome "capa" só pode existir uma vez por página
    peca.style.viewTransitionName = 'capa'; marcada = peca
  })
  addEventListener('pageshow', limpa)  // voltou pelo histórico: a miniatura deixa de ser "capa"
}

// ---------- mouse: etiqueta que diz o que o clique faz, luz que segue o cursor, imagem que acompanha e letra que afina ----------
if (!reduz && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const alvos = [['.botao, .elo, button:not(.filme__play, .som__play), input:not([type="range"]), .topo, .abre__corte, .luz', ''], ['[data-compara]', 'Arraste'], ['[data-proj]', 'Ver case'], ['.indice__itens a', 'Abrir'],
    ['.filme__play', 'Assistir'], ['.som:not(.toca) .som__play', 'Ouvir'], ['a.amplia', 'Ampliar'], ['.proximo', 'Próximo case'], ['.faixa', 'Ver índice']]
  const novo = classe => { const d = Object.assign(document.createElement('div'), { className: classe }); d.setAttribute('aria-hidden', 'true'); return d }
  const mira = document.body.appendChild(novo('mira')), txt = mira.appendChild(document.createElement('span')), facho = novo('facho')
  let x = 0, y = 0, tx = 0, ty = 0, rodando = false, dentro = false, palco = null, host = null, foco = null, titulo = null

  // título sob o mouse: cada letra ganha uma caixa com a largura que já tinha, então ela afina sem empurrar a vizinha
  const titulos = $$('.abre h1, .case-topo h1, .proj h2, .ia h2, .indice h2, .sobre__lema, .contato h2').map(el => ({ el }))
  const separa = t => {
    const fs = parseFloat(getComputedStyle(t.el).fontSize), nome = t.el.textContent.trim().replace(/\s+/g, ' '), palavras = $$('.pl > span', t.el).filter(p => !p.closest('em'))
    const medidas = palavras.map(p => {
      const no = p.firstChild, r = document.createRange(), escala = p.getBoundingClientRect().width / p.offsetWidth || 1
      let k = 0
      return [...no.data].map(c => { r.setStart(no, k); r.setEnd(no, k += c.length); return [c, r.getBoundingClientRect().width / (Math.abs(escala - 1) < .01 ? 1 : escala) / fs] })
    })
    t.letras = palavras.flatMap((p, n) => {
      const ls = medidas[n].map(([c, l]) => { const s = document.createElement('span'); s.className = 'lt'; s.textContent = c; s.style.width = l.toFixed(4) + 'em'; return s })
      p.replaceChildren(...ls); p.style.whiteSpace = 'nowrap'
      return ls
    });
    ($('a', t.el) || t.el).setAttribute('aria-label', nome)  // leitor de tela continua ouvindo a palavra, não as letras
  }
  const solta = () => { titulo?.letras.forEach(l => l.style.fontWeight = ''); titulo = null }
  const perto = () => titulos.find(({ el }) => { const r = el.getBoundingClientRect(); return tx > r.left - 90 && tx < r.right + 90 && ty > r.top - 90 && ty < r.bottom + 90 && el.closest('.visto, .visivel, .abre, .case-topo') })
  const afina = () => {
    const raio = Math.max(150, titulo.el.offsetHeight * .7)
    titulo.letras.map(l => { const r = l.getBoundingClientRect(); return Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) })
      .forEach((d, n) => { const f = Math.max(0, 1 - d / raio); titulo.letras[n].style.fontWeight = f ? Math.round(850 - 550 * f * (2 - f)) : '' })
  }

  const anda = () => {
    x += (tx - x) * .2; y += (ty - y) * .2
    mira.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`
    if (palco) { const r = palco.getBoundingClientRect(); facho.style.translate = `${(x - r.left).toFixed(1)}px ${(y - r.top).toFixed(1)}px` }
    if (titulo) afina()
    rodando = Math.abs(tx - x) + Math.abs(ty - y) > .3
    if (rodando) requestAnimationFrame(anda)
  }
  const acorda = () => { if (!rodando) { rodando = true; requestAnimationFrame(anda) } }
  const le = el => {
    el = el?.closest ? el : null
    const r = el ? (alvos.find(([s]) => el.closest(s)) || [])[1] : ''
    if (r && r !== txt.textContent) { txt.textContent = r; if (mira.classList.contains('on')) txt.animate([{ opacity: .3 }, {}], 250) }
    mira.classList.toggle('on', !!r)
    mira.classList.toggle('vira', tx > innerWidth - 190)
    // luz do projetor: um elemento só, que muda de sala com o mouse
    const p = el?.closest('.proj:not(.proj--cine), .ia, .indice, .contato, .proximo') || null
    if (p !== palco) { palco = p; facho.classList.remove('on'); if (p) { p.prepend(facho); facho.offsetWidth; facho.classList.add('on') } }
    // posição do mouse dentro do alvo (-1 a 1)
    const h = el?.closest('.indice__itens a, .amplia, .filme__play, .proximo, .sobre__foto, .proj, .abre') || null
    if (h !== host) { host?.style.removeProperty('--mx'); host?.style.removeProperty('--my'); host = h }
    if (h) { const q = h.getBoundingClientRect(); h.style.setProperty('--mx', ((tx - q.left) / q.width * 2 - 1).toFixed(3)); h.style.setProperty('--my', ((ty - q.top) / q.height * 2 - 1).toFixed(3)) }
    // peça da seleção sob o mouse: o link do título cobre o bloco, então quem responde é a posição, não o :hover
    const f = h?.matches('.proj--cor, .proj--trio') ? document.elementsFromPoint(tx, ty).find(e => e.matches('.proj__peca') && h.contains(e)) || null : null  // h.contains: na pilha, o projeto de baixo também está sob o mouse
    if (f !== foco) { foco?.classList.remove('foco'); f?.classList.add('foco'); foco = f }
    const t = el && !el.closest('.topo, .luz') ? perto() || null : null
    if (t !== titulo) { if (titulo) solta(); if (t && document.fonts.status === 'loaded') { if (!t.letras) separa(t); titulo = t } }
    acorda()
  }
  let lido = false
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return
    if (!dentro) { x = e.clientX; y = e.clientY; dentro = true }  // primeira leitura: nasce onde o mouse está, sem atravessar a tela
    tx = e.clientX; ty = e.clientY
    if (!lido) { lido = true; requestAnimationFrame(() => { lido = false; if (dentro) le(document.elementFromPoint(tx, ty)) }) }  // uma leitura por quadro, por mais rápido que o mouse ande
  }, { passive: true })
  document.addEventListener('rolou', () => dentro && le(document.elementFromPoint(tx, ty)))  // a página andou sob o mouse parado
  document.documentElement.addEventListener('pointerleave', () => { dentro = false; le(null) })
  addEventListener('pointerdown', () => mira.classList.remove('on'))
}
