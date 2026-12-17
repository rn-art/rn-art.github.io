// Gera o site estático: index.html, trabalhos/<slug>/index.html, sitemap.xml e robots.txt.
// Uso: SITE_URL=https://rn-art.github.io node build.mjs
// Tudo o que aparece no site sai de content/projetos.mjs. Não edite os HTML gerados: o próximo build apaga a mudança.
import { writeFileSync, mkdirSync, existsSync, readFileSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { pessoa as P, abertura, destaques, arquivo, selecao, sobem, ia, iaDepoisDe, iaSerie } from './content/projetos.mjs'

const SITE = (process.env.SITE_URL || '').replace(/\/$/, '')   // endereço público, para canonical, sitemap e imagens de compartilhamento
const IDX = process.env.LOCAL ? 'index.html' : ''              // prévia por file:// precisa do arquivo explícito. Não publique essa versão.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const pad = n => String(n).padStart(2, '0')
// título palavra a palavra: cada palavra fica numa máscara e sobe na entrada (assets/site.css). O texto lido e copiado não muda.
const pal = (txt, i0 = 0) => String(txt).split(' ').map((w, i) => `<span class="pl"><span style="--i:${i0 + i}">${esc(w)}</span></span>`).join(' ')
const m = (c, f) => `media/${c.slug}/${f}`
// versão no endereço do CSS/JS: HTML novo nunca encontra folha antiga no cache do visitante
const ver = f => `${f}?v=${createHash('md5').update(readFileSync(f)).digest('hex').slice(0, 8)}`
const CSS = ver('assets/site.css'), JS = ver('assets/site.js')

// ---------- projetos: uma lista só, na ordem de navegação ----------
const porSlug = Object.fromEntries([...destaques, ...arquivo].map(c => [c.slug, c]))
const sel = selecao.map(s => { if (!porSlug[s.slug]) throw new Error(`selecao aponta para um case que não existe: ${s.slug}`); return { ...s, c: porSlug[s.slug] } })
// seleção editorial primeiro (com os de `sobem` encaixados), depois os outros destaques, depois o arquivo: é a ordem do índice e do anterior/próximo
const todos = [...new Set([...sel.flatMap(s => s.slug === sobem.depoisDe ? [s.c, ...sobem.slugs.map(x => porSlug[x])] : [s.c]), ...destaques, ...arquivo])]
if (todos.includes(undefined) || todos.length !== Object.keys(porSlug).length) throw new Error('sobem aponta para um case que não existe')

// ---------- mídia ----------
const probeCache = existsSync('_producao/probe.json') ? JSON.parse(readFileSync('_producao/probe.json', 'utf8')) : {}
function probe(path) {
  if (probeCache[path]) return probeCache[path]
  if (!existsSync(path)) { console.warn('faltando', path); return { w: 16, h: 9, d: 0 } }
  const o = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path]))
  return (probeCache[path] = { w: o.streams[0].width, h: o.streams[0].height, d: Math.round(+o.format.duration) })
}
// áudio: duração e o desenho da onda (volume de cada fatia do arquivo, 0 a 1), medidos do próprio som; o expoente levanta a voz, mais baixa que a trilha
function onda(path, n = 96) {
  const chave = `${path}#${n}`
  if (probeCache[chave]) return probeCache[chave]
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', path, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 64e6 })
  const total = pcm.length >> 1, fatia = total / n
  const vol = Array.from({ length: n }, (_, k) => {
    const a = Math.floor(k * fatia), b = Math.floor((k + 1) * fatia)
    let soma = 0
    for (let j = a; j < b; j++) soma += pcm.readInt16LE(j * 2) ** 2
    return Math.sqrt(soma / (b - a))
  })
  const teto = Math.max(...vol)
  return (probeCache[chave] = { d: Math.round(total / 8000), vol: vol.map(v => +Math.max(.04, (v / teto) ** .6).toFixed(2)) })
}
const dur = s => `${Math.floor(s / 60)}:${pad(s % 60)}`
const checa = p => { if (!existsSync(p)) console.warn('faltando', p); return p }
const dim = p => { const d = probe(p); return d.w ? ` width="${d.w}" height="${d.h}"` : '' }
// imagens derivadas (miniatura do índice, imagem de compartilhamento): refeitas só quando a origem muda
function deriva(origem, destino, filtro, q) {
  if (!existsSync(origem)) { console.warn('faltando', origem); return destino }
  // mais velha que o conteúdo também conta: trocar a `capa` de um case por um arquivo antigo precisa refazer a miniatura
  if (!existsSync(destino) || statSync(destino).mtimeMs < Math.max(statSync(origem).mtimeMs, statSync('content/projetos.mjs').mtimeMs)) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', origem, '-vf', filtro, '-frames:v', '1', '-q:v', String(q), destino])
    delete probeCache[destino]
  }
  return destino
}
const semBarras = c => c.barras ? `crop=iw:trunc(ih/${c.barras}/2)*2,` : ''   // c.barras: a mídia tem tarjas pretas embutidas; o número é quanto ampliar para elas saírem
const mini = c => deriva(m(c, c.capa), m(c, 'mini.jpg'), `${semBarras(c)}scale='min(720,iw)':-2`, 4)
// 1200×630: a peça inteira sobre a cor da campanha, sem cortar texto nem logo
const og = c => deriva(m(c, c.capa), m(c, 'og.jpg'), `${semBarras(c)}scale=1200:630:force_original_aspect_ratio=decrease,pad=1200:630:(ow-iw)/2:(oh-ih)/2:color=0x${c.cor.slice(1)}`, 3)

// ---------- ícones: um traço só, desenhados aqui ----------
const ICO = {
  seta: '<path d="M4 12h15M13 6l6 6-6 6"/>', baixo: '<path d="M12 4v15M6 13l6 6 6-6"/>', cima: '<path d="M12 20V5M6 11l6-6 6 6"/>', volta: '<path d="M20 12H5M11 6l-6 6 6 6"/>',
  fora: '<path d="M7 17 17 7M9 7h8v8"/>', play: '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', pausa: '<path d="M8.5 5v14M15.5 5v14"/>',
  fecha: '<path d="M6 6l12 12M18 6 6 18"/>', grade: '<path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z"/>', lista: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  busca: '<circle cx="10.5" cy="10.5" r="6"/><path d="m20 20-5-5"/>', copia: '<path d="M9 9h11v11H9zM5 15V4h11"/>', ok: '<path d="m5 12.5 4.5 4.5L19 7"/>', mais: '<path d="M12 5v14M5 12h14"/>',
}
const ico = n => `<svg class="ico ico--${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true" focusable="false">${ICO[n]}</svg>`
// monograma R (redesenhado em vetor a partir da capa do R_.key); inline para herdar a cor do texto e poder ser traçado na entrada
const LOGO = readFileSync('assets/logo-r.svg', 'utf8').replace('<svg ', '<svg class="logo" aria-hidden="true" focusable="false" ').replace('<path ', '<path pathLength="1" ')

// contraste WCAG entre duas cores em hexadecimal (#rgb ou #rrggbb)
const hex6 = h => h.length === 4 ? '#' + [...h.slice(1)].map(x => x + x).join('') : h
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex6(h).slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b }
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }
// cor de texto legível sobre a cor da campanha quando o case não define `tinta`
const tintaDe = c => c.tinta || (contraste('#fff', c.cor) >= 4.5 ? '#fff' : '#000')
// fundo para texto pequeno: a cor da campanha, escurecida (ou clareada) só o necessário para o texto passar de 4,5:1
const fundoDe = c => {
  const tinta = tintaDe(c), alvo = lum(tinta) > .5 ? 0 : 255
  let cor = hex6(c.cor)
  for (let k = 0; k < 25 && contraste(tinta, cor) < 4.6; k++) cor = '#' + [1, 3, 5].map(i => Math.round(parseInt(cor.slice(i, i + 2), 16) * .96 + alvo * .04).toString(16).padStart(2, '0')).join('')
  return cor
}
// categorias do índice, lidas do campo `formato`. Categoria sem projeto não aparece.
const CATS = [
  ['campanha', 'Campanhas', /campanha|lançamento|causa|patrocínio/i],
  ['filme', 'Filmes', /filme|websérie|animação|manifesto|jingle|rádio/i],
  ['kv', 'Key visual', /key visual|anúncios|mídia impressa|editorial|ilustração|kit|ponto de venda|produto/i],
  ['digital', 'Social e digital', /social|digital|motion/i],
  ['personagem', 'Personagens', /personagem|animação/i],
  ['live', 'Live marketing', /live|evento|ação de rua|shopping/i],
  ['ia', 'IA', /\bIA\b/],
].map(([k, n, re]) => [k, n, re, todos.filter(c => re.test(c.formato)).length]).filter(x => x[3])
const tags = c => CATS.filter(([, , re]) => re.test(c.formato)).map(([k]) => k).join(' ')
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
// trabalho que não foi ao ar diz isso no card e no case
const status = c => /proposta/i.test(c.formato) ? 'Proposta' : /concorrência/i.test(c.formato + JSON.stringify(c.ficha)) ? 'Concorrência' : ''

// ---------- partes comuns ----------
const casa = b => `${b || './'}${IDX}`
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
const pessoaLd = { '@type': 'Person', name: P.nome, jobTitle: P.funcao, url: SITE ? SITE + '/' : undefined, email: 'mailto:' + P.email, sameAs: [P.linkedin], address: { '@type': 'PostalAddress', addressLocality: P.cidade, addressCountry: 'BR' } }
const head = (b, { titulo, desc, img, url, dados, pre = '', fora = false }) => `<!doctype html>
<html lang="pt-BR"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
${fora ? '<meta name="robots" content="noindex">' : SITE ? `<link rel="canonical" href="${SITE}/${url}">` : ''}
<meta property="og:type" content="${url ? 'article' : 'website'}"><meta property="og:site_name" content="${esc(P.nome)}"><meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE ? SITE + '/' : b}${img}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
${SITE ? `<meta property="og:url" content="${SITE}/${url}">` : ''}
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(titulo)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE ? SITE + '/' : b}${img}">
<meta name="theme-color" content="#0a0a0a">
<link rel="icon" href="${b}assets/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${b}assets/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,300..900&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
${pre}<link rel="stylesheet" href="${b}${CSS}">
<script>/* 'anima' liga as entradas; se o site.js não chegar em 3 s, sai, e nada fica escondido */
(d => { d.classList.add('js', 'anima'); try { sessionStorage.r || (d.classList.add('estreia'), sessionStorage.r = 1) } catch {} setTimeout(() => window.SITE_OK || d.classList.remove('anima'), 3000) })(document.documentElement)
addEventListener('pagereveal', e => e.viewTransition?.ready.catch(() => {}))</script>
${ld({ '@context': 'https://schema.org', ...dados })}
</head>`

const topo = (b, noCase, semContato) => `<a class="pula" href="#conteudo">Pular para o conteúdo</a>
<header class="topo" data-topo>
  <a class="topo__marca" href="${casa(b)}" aria-label="${esc(P.nome)}, início">${LOGO}<span>${esc(P.nome)}</span></a>
  <nav class="topo__nav" aria-label="Principal">
    <a href="${noCase ? casa(b) : ''}#projetos" data-nav="projetos">Projetos</a>
    <a href="${noCase ? casa(b) : ''}#ia" data-nav="ia" aria-label="Feito com IA">IA</a>
    <a href="${noCase ? casa(b) : ''}#indice" data-nav="indice">Índice</a>
    <a href="${noCase ? casa(b) : ''}#sobre" data-nav="sobre">Sobre</a>
    <a href="${semContato ? casa(b) : ''}#contato" data-nav="contato">Contato</a>
  </nav>
  <i class="topo__progresso" aria-hidden="true"></i>
</header>`

const contato = (b, noCase) => `<section class="contato" id="contato" aria-labelledby="contato-t">
  <h2 id="contato-t" data-ve>${pal('Vamos tirar uma ideia')} <em>${pal('do papel?', 4)}</em></h2>
  <ul class="contato__lista" data-ve>
    <li><span class="rot">E-mail</span><a href="mailto:${P.email}">${P.email}</a><button class="copia" type="button" data-copia="${P.email}">${ico('copia')}<span data-copia-txt>Copiar</span></button></li>
    <li><span class="rot">WhatsApp</span><a href="https://wa.me/${P.whatsapp}" target="_blank" rel="noopener">${P.whatsappTexto}${ico('fora')}<span class="sr"> (abre em nova aba)</span></a></li>
    <li><span class="rot">LinkedIn</span><a href="${P.linkedin}" target="_blank" rel="noopener">Perfil no LinkedIn${ico('fora')}<span class="sr"> (abre em nova aba)</span></a></li>
  </ul>
  <p class="sr" role="status" data-copia-status></p>
  <p class="contato__volta"><a class="elo" href="${noCase ? casa(b) : ''}#projetos">${ico('volta')}Voltar aos projetos</a><a class="elo" href="${noCase ? casa(b) : ''}#indice">Índice completo</a><a class="elo" href="#topo">Voltar ao topo${ico('cima')}</a></p>
  <p class="rodape">${LOGO}<span>${esc(P.nomeCompleto)} · ${esc(P.cidade)}</span></p>
</section>`

const fim = b => `<script src="${b}${JS}" defer></script></body></html>`
// galeria ampliada das páginas de case: <dialog> nativo prende o foco, fecha no Esc e devolve o foco a quem abriu
const LUZ = `<dialog class="luz" aria-label="Imagem ampliada" data-luz>
  <div class="luz__barra"><p class="num" data-luz-conta aria-live="polite"></p><div>
    <button class="luz__bt" type="button" data-luz-ant aria-label="Imagem anterior">${ico('volta')}</button><button class="luz__bt" type="button" data-luz-prox aria-label="Próxima imagem">${ico('seta')}</button>
    <button class="luz__bt" type="button" data-luz-zoom aria-pressed="false">${ico('busca')}<span>Tamanho real</span></button><button class="luz__bt" type="button" data-luz-fecha aria-label="Fechar">${ico('fecha')}</button>
  </div></div>
  <div class="luz__palco" data-luz-palco></div>
</dialog>`

// vídeo mudo em laço: só ganha endereço quando chega perto da tela (assets/site.js)
const video = (b, src, cls = '', poster = '') => {
  const sm = src.replace(/\.mp4$/, '-sm.mp4')
  return `<video class="${cls}" muted loop playsinline preload="none" data-loop="${b}${checa(src)}" data-loop-sm="${b}${existsSync(sm) ? sm : src}"${poster ? ` poster="${b}${checa(poster)}"` : ''} aria-hidden="true" tabindex="-1"></video>`
}
// comparador arrastável (render × evento): a régua é um <input type="range">, então funciona por toque, mouse e teclado
const comparador = (b, c, a, r, ra = 'Render 3D', rb = 'Evento') => `<div class="compara" style="--x:50%" data-compara>
  <img src="${b}${checa(m(c, r))}"${dim(m(c, r))} alt="${esc(rb)}" loading="lazy" decoding="async"><img class="compara__a" src="${b}${checa(m(c, a))}"${dim(m(c, a))} alt="${esc(ra)}" loading="lazy" decoding="async">
  <span class="compara__ra">${esc(ra)}</span><span class="compara__rb">${esc(rb)}</span><i class="compara__linha"></i>
  <input type="range" min="0" max="100" value="50" aria-label="Comparar ${esc(ra.toLowerCase())} e ${esc(rb.toLowerCase())}">
</div>`

// ---------- home ----------
// Cada projeto da seleção: o título é o link, esticado sobre o bloco inteiro (a área visual também abre o case).
function projeto(s, i) {
  const c = s.c, href = `trabalhos/${c.slug}/${IDX}`, principal = s.midia || c.capa
  const img = (f, cls, alt = '') => `<img class="${cls}" src="${checa(m(c, f))}"${dim(m(c, f))} alt="${esc(alt)}" loading="lazy" decoding="async">`
  const loop = cls => video('', m(c, (typeof s.filme === 'string' ? s.filme : c.loop) + '.mp4'), cls, m(c, principal))
  const rotulo = `${c.cliente}: ${c.titulo}`
  let midia
  if (s.comp === 'cine') midia = `<div class="proj__fundo">${c.loop ? loop('') : img(principal, '', rotulo)}</div>`
  else if (s.comp === 'compara') midia = `<div class="proj__pecas">${comparador('', c, c.compara[0][0], c.compara[0][1])}</div>`
  else midia = `<div class="proj__pecas">${s.filme && c.loop ? loop('proj__peca proj__peca--0') : img(principal, 'proj__peca proj__peca--0', rotulo)}${(s.pecas || []).map((f, k) => img(f, `proj__peca proj__peca--${k + 1}`)).join('')}</div>`
  return `<div class="cena" id="${c.slug}"><article class="proj proj--${s.comp}${s.espelha ? ' proj--par' : ''}" style="--cor:${c.cor};--tinta:${tintaDe(c)}${c.barras ? `;--barras:${c.barras}` : ''}" data-proj>
  <p class="proj__meta"><span class="num">${pad(i + 1)} / ${pad(sel.length)}</span><b>${esc(c.cliente)}</b><span>${esc(c.formato)}</span></p>
  ${midia}
  <div class="proj__texto">
    <h2><a href="${href}">${pal(s.curto || c.titulo)}</a></h2>
    <p class="proj__frase">${esc(c.frase)}</p>
    ${s.selo ? `<p class="proj__selo">${esc(s.selo)}</p>` : ''}
    <div class="proj__pe">${c.papel ? `<p class="proj__papel"><span class="rot">Meu papel</span> ${esc(c.papel)}</p>` : ''}
    <span class="botao" aria-hidden="true">Ver o case${c.filmes?.length ? ' e os filmes' : ''}${ico('seta')}</span></div>
  </div>
</article></div>`
}

function itemIndice(c, n) {
  const capa = mini(c), d = probe(capa), loop = c.loop ? m(c, c.loop + '-sm.mp4') : ''
  const busca = semAcento([c.cliente, c.titulo, c.formato, c.frase || '', c.ideia.slice(0, 160)].join(' '))
  return `<li data-tags="${tags(c)}" data-busca="${esc(busca)}" style="--k:${(n - 1) % 12}"><a href="trabalhos/${c.slug}/${IDX}" style="--cor:${c.cor}${c.foco ? `;--foco:${c.foco}` : ''}"${loop && existsSync(loop) ? ` data-previa="${loop}"` : ''}>
    <span class="it__img"><img src="${capa}" width="${d.w}" height="${d.h}" alt="" loading="lazy" decoding="async"></span>
    <strong>${esc(c.cliente)}</strong><span class="num it__n">${pad(n)}</span><em>${esc(c.titulo)}</em><span class="it__fmt">${esc(c.formato)}${status(c) ? ` · <b>${status(c)}</b>` : ''}</span></a></li>`
}

function home() {
  const cortes = existsSync('media/abertura/showreel.json') ? JSON.parse(readFileSync('media/abertura/showreel.json', 'utf8')) : null
  const A = cortes
    ? { v: 'media/abertura/showreel.mp4', sm: 'media/abertura/showreel-sm.mp4', vert: 'media/abertura/showreel-v.mp4', poster: 'media/abertura/showreel-poster.jpg', posterV: 'media/abertura/showreel-poster-v.jpg', cortes }
    : { v: 'media/abertura/hero.mp4', sm: 'media/abertura/hero.mp4', vert: 'media/abertura/hero-vertical.mp4', poster: 'media/abertura/hero-poster.jpg', posterV: 'media/abertura/hero-poster.jpg', cortes: abertura }
  A.cortes = A.cortes.map(k => ({ ate: k.ate, rotulo: k.rotulo.replace(' — ', ' · '), href: `trabalhos/${k.case}/${IDX}` })).filter(k => porSlug[k.href.split('/')[1]])
  ;[A.v, A.sm, A.vert, A.poster, A.posterV].forEach(checa)
  const ogHome = deriva(A.poster, 'media/abertura/og.jpg', 'scale=1200:630:force_original_aspect_ratio=increase,crop=1200:630', 3)

  const hero = `<div class="cena"><section class="abre" data-abre>
  <div class="abre__filme">
    <picture><source media="(max-aspect-ratio: 16/25)" srcset="${A.posterV}"><img class="abre__poster" src="${A.poster}"${dim(A.poster)} alt="" fetchpriority="high" decoding="async"></picture>
    <video class="abre__video" muted loop playsinline preload="none" data-src="${A.v}" data-src-sm="${A.sm}" data-src-v="${A.vert}" data-cortes="${esc(JSON.stringify(A.cortes))}" aria-hidden="true" tabindex="-1"></video>
  </div>
  <div class="abre__texto">
    <h1>${pal(P.nome)}</h1>
    <p class="abre__funcao">${esc(P.funcao)}.</p>
    <p class="abre__linha">${esc(P.linha)}</p>
    <p class="abre__acoes"><a class="botao botao--cheio" href="#projetos">Ver projetos${ico('baixo')}</a><a class="elo" href="#indice">Índice dos ${todos.length} projetos</a></p>
  </div>
  <p class="abre__barra"><a class="abre__corte" href="${A.cortes[0].href}" data-corte><span class="sr">No vídeo agora: </span><span data-corte-txt>${esc(A.cortes[0].rotulo)}</span></a><button class="abre__pausa" type="button" data-pausa hidden>${ico('pausa')}${ico('play')}<span class="sr" data-pausa-txt>Pausar o vídeo da abertura</span></button></p>
</section></div>`

  const marcas = P.marcas.split(/, | e /), meio = Math.ceil(marcas.length / 2)
  const projetos = sel.map(projeto), corte = sel.findIndex(s => s.slug === iaDepoisDe) + 1
  if (!corte) throw new Error(`iaDepoisDe aponta para um projeto fora da seleção: ${iaDepoisDe}`)
  const faixa = `<a class="faixa" href="#indice" data-faixa>
    ${[marcas.slice(0, meio), marcas.slice(meio)].map(l => `<span class="faixa__linha" aria-hidden="true">${l.map(x => `<span>${esc(x)}</span>`).join('<i>·</i>')}</span>`).join('')}
    <span class="faixa__pe"><span class="botao botao--cheio">Ver os ${todos.length} projetos${ico('baixo')}</span></span>
  </a>`

  const filmeIa = cliente => (f, i) => {
    const src = f.film ?? `media/ia/${f.id}.mp4`, p = probe(checa(src)), c = f.cliente ?? cliente
    return `<article class="filme" data-ve style="--k:${i % 3}">
    <div class="filme__tela" style="aspect-ratio:${p.w}/${p.h}"><button class="filme__play" type="button" data-play="${src}" data-titulo="${esc(f.titulo)}" aria-label="Assistir com som: ${esc(c)}, ${esc(f.titulo)} (${dur(p.d)})">${video('', `media/ia/${f.id}-loop.mp4`, '', `media/ia/${f.id}-poster.jpg`)}<span class="filme__icone">${ico('play')}</span></button></div>
    <div class="filme__info">${f.cliente ? `<p class="rot">${esc(f.cliente)}</p>` : ''}<h3>${esc(f.titulo)} <span class="num">${dur(p.d)}</span></h3><p>${esc(f.nota)}</p></div>
  </article>`
  }
  const iaHtml = `<section class="ia" id="ia" aria-labelledby="ia-t">
  <div class="ia__topo" data-ve><h2 id="ia-t">${pal('Feito')} <em>${pal('com IA', 1)}</em></h2><p>Filmes para consórcio com imagem criada com inteligência artificial. Aperte o play para assistir com som.</p></div>
  <div class="ia__filmes">${ia.map(filmeIa()).join('')}</div>
  <div class="ia__sub" data-ve><h3>${esc(iaSerie.titulo)}</h3><p>${esc(iaSerie.nota)}</p></div>
  <div class="ia__serie">${iaSerie.filmes.map(filmeIa(iaSerie.titulo)).join('')}</div>
  <p class="ia__pe"><a class="elo" href="?f=ia#indice">Ver IA em outros projetos${ico('seta')}</a></p>
</section>`

  const indice = `<section class="indice" id="indice" aria-labelledby="indice-t">
  <div class="indice__topo" data-ve><h2 id="indice-t">${pal('Índice')}</h2><p class="indice__conta num" aria-live="polite"><span data-conta>${todos.length}</span> de ${todos.length} projetos</p></div>
  <form class="indice__ctrl" role="search" data-ctrl hidden>
    <label class="busca">${ico('busca')}<span class="sr">Buscar por marca, campanha ou palavra-chave</span><input type="search" name="q" placeholder="Marca ou campanha" autocomplete="off" enterkeyhint="search"></label>
    <div class="filtros" role="group" aria-label="Filtrar por tipo de trabalho"><button class="filtro" type="button" aria-pressed="true" data-f="">Todos <span class="num">${todos.length}</span></button>${CATS.map(([k, n, , q]) => `<button class="filtro" type="button" aria-pressed="false" data-f="${k}">${n} <span class="num">${q}</span></button>`).join('')}</div>
    <div class="vista" role="group" aria-label="Modo de exibição"><button type="button" aria-pressed="true" data-v="grade">${ico('grade')}<span>Grade</span></button><button type="button" aria-pressed="false" data-v="lista">${ico('lista')}<span>Lista</span></button></div>
    <button class="limpa elo" type="button" data-limpa hidden>Limpar filtros${ico('fecha')}</button>
  </form>
  <ol class="indice__itens" data-itens data-vista="grade" data-ve>${todos.map((c, i) => itemIndice(c, i + 1)).join('')}</ol>
  <p class="indice__vazio" data-vazio hidden>Nenhum projeto com esse filtro. <button class="elo" type="button" data-limpa>Limpar filtros</button></p>
</section>`

  const sobre = `<section class="sobre" id="sobre" aria-labelledby="sobre-t">
  <h2 class="sobre__lema" id="sobre-t" data-ve>${pal(P.assinatura[0])} <em>${pal(P.assinatura[1], 4)}</em></h2>
  <div class="sobre__grade">
    <figure class="sobre__foto" data-ve><img src="media/sobre/retrato.webp" alt="Retrato de ${esc(P.nome)}" loading="lazy" decoding="async" width="747" height="751"></figure>
    <div class="sobre__bio" data-surge>${P.bio.map(p => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="sobre__col" data-surge><h3>Trajetória</h3><ol class="trilha">${P.trajetoria.map(([onde, oque]) => `<li><b>${esc(onde)}</b>${oque ? `<span>${esc(oque)}</span>` : ''}</li>`).join('')}</ol></div>
    <div class="sobre__col" data-surge><h3>Reconhecimentos</h3><ul class="premios">${P.premios.map(([premio, feito, proj, slug]) => `<li>${slug ? `<a href="trabalhos/${slug}/${IDX}">` : '<span>'}<b>${esc(feito)}</b><span>${esc(premio)}${proj ? ` · ${esc(proj)}` : ''}</span>${slug ? `${ico('seta')}</a>` : '</span>'}</li>`).join('')}</ul></div>
    <div class="sobre__col" data-surge><h3>O que eu faço</h3><ul class="faz">${P.competencias.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
    <p class="sobre__marcas" data-surge><span class="rot">Marcas</span> ${esc(P.marcas)}.</p>
  </div>
</section>`

  const html = head('', { titulo: `${P.nome} · ${P.funcao}`, desc: `${P.funcao}. ${P.linha} ${todos.length} projetos para marcas como Roku, Volkswagen, Giraffas, Embracon e Starbucks.`, img: ogHome, url: '',
    pre: `<link rel="preload" as="image" href="${A.poster}" media="(min-aspect-ratio: 16/25)" fetchpriority="high"><link rel="preload" as="image" href="${A.posterV}" media="(max-aspect-ratio: 16/25)" fetchpriority="high">\n`,
    dados: { '@type': 'ProfilePage', mainEntity: pessoaLd, hasPart: sel.map(s => ({ '@type': 'CreativeWork', name: `${s.c.cliente}: ${s.c.titulo}`, url: SITE ? `${SITE}/trabalhos/${s.c.slug}/` : undefined })) } }) +
    `<body class="pg-casa" id="topo">${topo('', false)}<main id="conteudo">${hero}<section class="selecao" id="projetos" aria-label="Projetos selecionados">${projetos.slice(0, corte).join('\n')}
</section>${iaHtml}<section class="selecao" data-secao="projetos" aria-label="Mais projetos selecionados">${projetos.slice(corte).join('\n')}
</section>${faixa}${indice}${sobre}${contato('', false)}</main>${fim('')}`
  writeFileSync('index.html', html)
}

// ---------- página de case ----------
function bloco(b, c, k, cont) {
  // cada peça é um link para a imagem inteira; com JavaScript ele abre a galeria ampliada (assets/site.js)
  const img = (f, i) => {
    const alt = `${c.cliente}: ${k.legenda || c.titulo}`
    return `<a class="amplia" href="${b}${m(c, f)}" data-amplia${i != null ? ` style="--k:${i}"` : ''} aria-label="Ampliar imagem ${++cont.n}: ${esc(alt)}"><img src="${b}${checa(m(c, f))}"${dim(m(c, f))} alt="${esc(alt)}" loading="lazy" decoding="async"></a>`
  }
  const leg = k.legenda ? `<figcaption>${k.label ? `<span class="selo">${esc(k.label)}</span> ` : ''}${esc(k.legenda)}</figcaption>` : ''
  if (k.t === 'full') return `<figure class="b-full" data-surge>${img(k.src)}${leg}</figure>`
  if (k.t === 'grid') return `<figure class="b-grid" style="--cols:${k.cols}" data-surge>${k.items.map((f, i) => img(f, i)).join('')}${leg}</figure>`
  // posts de social dentro de um celular: a peça vista no formato em que circulou
  if (k.t === 'celular') return `<figure class="b-celular" data-surge><div class="b-celular__fila" tabindex="0" role="group" aria-label="Posts, role para o lado">${k.items.map(f => `<div class="celular"><div class="celular__tela celular__tela--feed"><p class="celular__perfil"><i style="background:${c.cor}"></i>${esc(c.cliente)}</p>${img(f)}<p class="celular__legenda"><i></i><i></i></p></div></div>`).join('')}</div>${leg}</figure>`
  if (k.t === 'strip') return `<figure class="b-strip" data-strip><div class="b-strip__trilho">${k.items.map(f => img(f)).join('')}</div>${leg}</figure>`
  if (k.t === 'compare') return `<figure class="b-compare" data-surge>${comparador(b, c, k.a, k.b, k.ra, k.rb)}${leg}</figure>`
  return ''
}

function filmes(b, c) {
  if (!c.filmes?.length) return ''
  return `<section class="filmes" aria-labelledby="filmes-t"><h2 class="rot" id="filmes-t">${c.filmes.length > 1 ? 'Filmes' : 'Filme'}${c.filmes.some(f => f.audio) ? ' e rádio' : ''}</h2>${c.filmes.map(f => {
    const info = d => `<div class="filme__info"><h3>${esc(f.titulo)} <span class="num">${dur(d)}</span></h3>${f.nota ? `<p>${esc(f.nota)}</p>` : ''}</div>`
    if (f.audio) {
      const src = checa(m(c, f.id + '.m4a')), o = onda(src)
      return `<article class="filme filme--audio" data-ve>
    <div class="som" data-som>
      <button class="som__play" type="button" aria-label="Ouvir: ${esc(f.titulo)} (${dur(o.d)})" data-titulo="${esc(f.titulo)}">${ico('play')}${ico('pausa')}</button>
      <div class="som__onda"><div class="som__barras" aria-hidden="true">${o.vol.map((v, k) => `<i style="--v:${v};--k:${k}"></i>`).join('')}</div>
        <input type="range" min="0" max="${o.d}" step="0.1" value="0" aria-label="Posição no áudio" aria-valuetext="0:00 de ${dur(o.d)}"></div>
      <p class="som__tempo num" aria-hidden="true"><span>0:00</span><span>${dur(o.d)}</span></p>
      <audio preload="none" src="${b}${src}"></audio>
      <noscript><a class="elo" href="${b}${src}">Abrir o áudio</a></noscript>
    </div>
    ${info(o.d)}
  </article>`
    }
    const src = m(c, f.id + '.mp4'), p = probe(checa(src)), poster = m(c, f.id + '-poster.jpg')
    const vert = p.h > p.w  // story/reels: mostra dentro do celular
    return `<article class="filme${vert ? ' filme--vertical' : ''}">${vert ? '<div class="celular"><div class="celular__tela">' : ''}
    <div class="filme__tela" style="aspect-ratio:${p.w}/${p.h}">
      <button class="filme__play" type="button" data-play="${b}${src}" data-titulo="${esc(f.titulo)}" aria-label="Assistir com som: ${esc(f.titulo)} (${dur(p.d)})">
        <img src="${b}${checa(poster)}"${dim(poster)} alt="" loading="lazy" decoding="async"><span class="filme__icone">${ico('play')}</span>
      </button>
    </div>${vert ? '</div></div>' : ''}
    ${info(p.d)}
  </article>`
  }).join('')}</section>`
}

function pagina(c, i) {
  const b = '../../'
  const prox = todos[(i + 1) % todos.length], ant = todos[(i - 1 + todos.length) % todos.length]
  const capa = m(c, c.capa), st = status(c)
  // capa com texto próprio (KV): mostra a peça original inteira e põe o título embaixo, nunca por cima
  const kv = !!c.capaTexto
  const topoCase = `<section class="case-topo${kv ? ' case-topo--kv' : ''}">
  <div class="case-topo__midia">${c.loop && !c.capaLimpa ? video(b, m(c, c.loop + '.mp4'), 'case-topo__video', capa) : `<img class="case-topo__video" src="${b}${capa}"${dim(capa)} fetchpriority="high" decoding="async" alt="${kv ? esc(c.cliente + ': ' + c.titulo) : ''}">`}</div>
  <div class="case-topo__texto"><h1>${pal(c.titulo)}</h1><p class="case-topo__meta"><b>${esc(c.cliente)}</b><span>${esc(c.formato)}</span>${st ? `<span class="selo">${st}</span>` : ''}</p></div>
</section>`
  const parte = (rot, txt, cls = '') => txt ? `<div class="case-parte"><h2 class="rot">${rot}</h2><p${cls ? ` class="${cls}"` : ''}>${esc(txt)}</p></div>` : ''
  const texto = `<section class="case-texto">
  <div class="case-ideia"><h2 class="rot">A ideia</h2><p>${esc(c.ideia)}</p></div>
  ${parte('A execução', c.execucao)}${parte('Meu papel', c.papel)}${parte('Resultado', c.resultado, 'case-resultado')}
</section>`
  const cont = { n: 0 }
  // o KV do topo não se repete como primeira peça
  const blocos = c.blocos.filter((k, n) => !(kv && n === 0 && k.t === 'full' && k.src === c.capa)).map(k => bloco(b, c, k, cont)).join('')
  const ficha = `<section class="ficha" aria-labelledby="ficha-t"><h2 class="rot" id="ficha-t">Ficha técnica</h2><dl>${c.ficha.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></section>`
  const vizinhos = `<nav class="vizinhos" aria-label="Outros projetos">
    <a href="${b}trabalhos/${ant.slug}/${IDX}" rel="prev" data-tecla="ArrowLeft">${ico('volta')}<span><small>Anterior</small>${esc(ant.cliente)}</span></a>
    <a class="vizinhos__todos" href="${casa(b)}#indice">${ico('grade')}<span>Todos os projetos</span></a>
    <a href="${b}trabalhos/${prox.slug}/${IDX}" rel="next" data-tecla="ArrowRight"><span><small>Próximo</small>${esc(prox.cliente)}</span>${ico('seta')}</a>
  </nav>`
  const seguinte = `<a class="proximo" data-ve href="${b}trabalhos/${prox.slug}/${IDX}" style="--cor:${fundoDe(prox)};--tinta:${tintaDe(prox)}"><span class="proximo__txt"><span class="rot">Próximo projeto</span><strong>${pal(prox.titulo)}</strong><em>${esc(prox.cliente)}</em></span><span class="proximo__img"><img src="${b}${mini(prox)}"${dim(mini(prox))} alt="" loading="lazy" decoding="async"></span></a>`
  const desc = (c.frase ? c.frase + ' ' : '') + c.ideia
  const html = head(b, { titulo: `${c.cliente}: ${c.titulo} | ${P.nome}`, desc: desc.length > 158 ? desc.slice(0, 157).replace(/\s+\S*$/, '') + '…' : desc, img: og(c), url: `trabalhos/${c.slug}/`,
    dados: { '@type': 'CreativeWork', name: `${c.cliente}: ${c.titulo}`, headline: c.titulo, description: c.ideia, genre: c.formato, inLanguage: 'pt-BR', image: SITE ? `${SITE}/${m(c, 'og.jpg')}` : undefined, url: SITE ? `${SITE}/trabalhos/${c.slug}/` : undefined,
      creator: { '@type': 'Person', name: P.nome, url: SITE ? SITE + '/' : undefined }, sourceOrganization: { '@type': 'Organization', name: c.cliente } } }) +
    `<body class="pg-case" id="topo" style="--cor:${c.cor};--tinta:${tintaDe(c)}${c.barras ? `;--barras:${c.barras}` : ''}">${topo(b, true)}<main id="conteudo">${topoCase}${texto}${filmes(b, c)}${blocos ? `<section class="blocos" aria-label="Peças">${blocos}</section>` : ''}${ficha}${vizinhos}${seguinte}${contato(b, true)}</main>${cont.n ? LUZ : ''}${fim(b)}`
  mkdirSync(`trabalhos/${c.slug}`, { recursive: true })
  writeFileSync(`trabalhos/${c.slug}/index.html`, html)
}

// ---------- SEO: mapa do site e robôs ----------
function seo() {
  if (!SITE) { console.warn('sem SITE_URL: sitemap.xml e robots.txt não foram gerados (canonical e imagens de compartilhamento ficam relativas)'); return }
  const hoje = new Date().toISOString().slice(0, 10)
  const urls = ['', ...todos.map(c => `trabalhos/${c.slug}/`)]
  writeFileSync('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u, i) => `<url><loc>${SITE}/${u}</loc><lastmod>${hoje}</lastmod><priority>${i ? (i <= sel.length ? '0.9' : '0.6') : '1.0'}</priority></url>`).join('\n')}\n</urlset>\n`)
  writeFileSync('robots.txt', `User-agent: *\nAllow: /\nDisallow: /_producao/\nDisallow: /testes/\n\nSitemap: ${SITE}/sitemap.xml\n`)
}

// endereço que não existe mais (case retirado, link antigo): o GitHub Pages serve este arquivo em qualquer profundidade, por isso os caminhos são absolutos
function naoAchou() {
  if (!SITE) return
  const b = new URL(SITE + '/').pathname
  writeFileSync('404.html', head(b, { titulo: `Página não encontrada | ${P.nome}`, desc: 'Este endereço não existe mais. Veja os projetos de Renan Nunes.', img: 'media/abertura/og.jpg', url: '', fora: true, dados: { '@type': 'WebPage', name: 'Página não encontrada' } }) +
    `<body class="pg-404" id="topo">${topo(b, true, true)}<main id="conteudo" class="perdido"><h1>Esta página <em>saiu de cartaz.</em></h1><p>O endereço mudou ou o projeto não está mais no portfólio.</p><p class="perdido__acoes"><a class="botao botao--cheio" href="${b}#projetos">Ver projetos${ico('seta')}</a><a class="elo" href="${b}#indice">Índice dos ${todos.length} projetos</a></p></main>${fim(b)}`)
}

home()
todos.forEach(pagina)
naoAchou()
seo()
writeFileSync('_producao/probe.json', JSON.stringify(probeCache, null, 1))
// pendências de conteúdo: aparecem aqui e em nenhum lugar do site
const pend = [...P.confirmar.map(x => `pessoal: ${x}`), ...todos.flatMap(c => (c.confirmar || []).map(x => `${c.slug}: ${x}`))]
writeFileSync('_producao/pendencias.txt', pend.join('\n') + '\n')
console.log(`ok: ${1 + todos.length} páginas · ${sel.length} na seleção · ${CATS.map(x => `${x[1]} ${x[3]}`).join(', ')} · ${pend.length} pendências em _producao/pendencias.txt`)
