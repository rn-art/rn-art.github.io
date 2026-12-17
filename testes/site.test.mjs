// Testes do site gerado, no Chrome de verdade.
// Uso: node testes/site.test.mjs   (rode o build antes). Sai com código 1 se algo falhar.
// Só Chromium: WebKit (Safari) e Firefox não são cobertos aqui.
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abre } from './cdp.mjs'
import { sobe } from './servidor.mjs'

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const slugs = readdirSync(join(RAIZ, 'trabalhos')).filter(s => existsSync(join(RAIZ, 'trabalhos', s, 'index.html'))).sort()
const paginas = ['index.html', ...slugs.map(s => `trabalhos/${s}/index.html`)]
const html = Object.fromEntries(paginas.map(p => [p, readFileSync(join(RAIZ, p), 'utf8')]))
let certos = 0; const falhou = []
const igual = (a, b, msg) => { if (a !== b) throw new Error(`${msg}: esperado ${JSON.stringify(b)}, veio ${JSON.stringify(a)}`) }
const certo = (v, msg) => { if (!v) throw new Error(msg) }
const teste = async (nome, fn) => { try { await fn(); certos++; console.log('  ok   ' + nome) } catch (e) { falhou.push(nome); console.log('  FALHA ' + nome + '\n        ' + String(e.message).split('\n')[0]) } }

console.log('Arquivos gerados')
await teste(`46 páginas de case e a home existem`, () => igual(slugs.length, 46, 'cases'))
await teste('todo link, imagem, vídeo e folha de estilo interna aponta para um arquivo que existe', () => {
  const quebrados = []
  for (const [p, h] of Object.entries(html)) for (const [, attr, alvo] of h.matchAll(/\s(href|src|poster|srcset|data-loop|data-loop-sm|data-src|data-src-sm|data-src-v|data-play|data-previa)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|#|data:)/.test(alvo)) continue
    const limpo = alvo.split(/[?#]/)[0]; if (!limpo) continue
    let arq = resolve(RAIZ, dirname(p), limpo); if (limpo.endsWith('/')) arq = join(arq, 'index.html')
    if (!existsSync(arq)) quebrados.push(`${p}: ${attr}=${alvo}`)
  }
  certo(!quebrados.length, `${quebrados.length} quebrados, ex.: ${quebrados.slice(0, 3).join(' | ')}`)
})
await teste('toda âncora interna (#) tem destino na própria página', () => {
  const soltas = []
  for (const [p, h] of Object.entries(html)) for (const [, id] of h.matchAll(/href="#([^"]+)"/g)) if (!h.includes(`id="${id}"`)) soltas.push(`${p}#${id}`)
  certo(!soltas.length, soltas.slice(0, 4).join(' | '))
})
await teste('títulos e descrições únicos, canonical, imagem de compartilhamento e JSON-LD em todas as páginas', () => {
  const titulos = new Set(), descs = new Set()
  for (const [p, h] of Object.entries(html)) {
    const t = h.match(/<title>([^<]+)/)?.[1], d = h.match(/name="description" content="([^"]+)/)?.[1]
    certo(t && d, `${p} sem título ou descrição`); certo(!titulos.has(t), `título repetido: ${t}`); certo(!descs.has(d), `descrição repetida em ${p}`); titulos.add(t); descs.add(d)
    certo(/rel="canonical" href="https:\/\/[^"]+"/.test(h), `${p} sem canonical`)
    const og = h.match(/property="og:image" content="https:\/\/[^/]+\/([^"]+)"/)?.[1]
    certo(og && existsSync(join(RAIZ, og)), `${p}: imagem de compartilhamento não existe (${og})`)
    JSON.parse(h.match(/<script type="application\/ld\+json">([\s\S]+?)<\/script>/)[1])
  }
})
await teste('sitemap.xml lista todas as páginas e robots.txt aponta para ele', () => {
  igual((readFileSync(join(RAIZ, 'sitemap.xml'), 'utf8').match(/<loc>/g) || []).length, slugs.length + 1, 'URLs no sitemap')
  certo(/Sitemap: https:\/\//.test(readFileSync(join(RAIZ, 'robots.txt'), 'utf8')), 'robots.txt sem Sitemap')
})
await teste('toda imagem tem alt e dimensões; nenhum travessão nos textos do site', () => {
  for (const [p, h] of Object.entries(html)) {
    for (const [tag] of h.matchAll(/<img\b[^>]*>/g)) { certo(/\salt="/.test(tag), `${p}: <img> sem alt`); certo(/\swidth="\d+"/.test(tag), `${p}: <img> sem dimensões: ${tag.slice(0, 90)}`) }
    certo(!h.replace(/<script[\s\S]*?<\/script>/g, '').includes('—'), `${p} tem travessão`)
  }
})
await teste('a build publicada não é a de prévia local (nenhum link para index.html)', () => certo(!/href="[^"]*index\.html/.test(html['index.html']), 'há links para index.html: rode o build sem LOCAL=1'))

const srv = await sobe(), nav = await abre(), pg = await nav.pagina()
const U = srv.url
const conta = () => pg.js(`+document.querySelector('[data-conta]').textContent`)
const visiveis = () => pg.js(`[...document.querySelectorAll('[data-itens] > li')].filter(li => !li.hidden).length`)
try {
  await pg.cdp('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'] }).catch(() => {})
  console.log('Home (1440×900)')
  await pg.tamanho(1440, 900); await pg.vai(U, { ocioso: 1200 })
  await teste('carrega com título, h1 e sem erro de JavaScript ou de rede', async () => {
    igual(await pg.js(`document.querySelector('h1').textContent`), 'Renan Nunes', 'h1')
    igual(pg.erros.length + pg.falhas.length, 0, 'erros: ' + [...pg.erros, ...pg.falhas].slice(0, 2).join(' | '))
  })
  await teste('o vídeo da abertura toca mudo e o botão pausa e retoma', async () => {
    certo(await pg.js(`(v => v.muted && !v.paused && v.readyState > 1)(document.querySelector('.abre__video'))`), 'não está tocando')
    await pg.clica('[data-pausa]'); certo(await pg.js(`document.querySelector('.abre__video').paused`), 'não pausou')
    await pg.clica('[data-pausa]'); await pg.espera(300); certo(await pg.js(`!document.querySelector('.abre__video').paused`), 'não retomou')
  })
  await teste('"Ver projetos" leva direto ao primeiro projeto', async () => {
    await pg.clica('.abre .botao'); await pg.espera(1300)
    certo(Math.abs(await pg.js(`document.querySelector('.proj').getBoundingClientRect().top`)) < 4, 'o primeiro projeto não ficou no topo da tela')
  })
  await teste('a seleção tem 8 projetos numerados em ordem, cada um com um link para o case', async () => {
    igual(await pg.js(`[...document.querySelectorAll('.proj .num')].map(n => n.textContent).join()`), [1, 2, 3, 4, 5, 6, 7, 8].map(n => `0${n} / 08`).join(), 'numeração')
    igual(await pg.js(`document.querySelectorAll('.proj h2 a[href^="trabalhos/"]').length`), 8, 'links')
  })
  await teste('clicar na imagem de um projeto abre o case (a área visual inteira é link)', async () => {
    const alvo = await pg.js(`document.querySelector('.proj .proj__peca--0').closest('.cena').id`)
    await pg.clica('.proj .proj__peca--0'); await pg.espera(900)
    certo((await pg.js('location.pathname')).endsWith(`/trabalhos/${alvo}/`), 'não abriu o case: ' + await pg.js('location.pathname'))
    await pg.vai(U, { ocioso: 600 })
  })

  console.log('Feito com IA')
  await teste('a seção fica entre Roku e EQI', async () => {
    igual(await pg.js(`[...document.querySelectorAll('.cena[id], .ia')].map(e => e.id).slice(1, 4).join()`), 'roku,ia,eqi', 'ordem')
  })
  await teste('os três filmes rodam mudos na tela, têm a mesma altura, e o clique abre um por vez com som', async () => {
    await pg.js(`document.getElementById('ia').scrollIntoView({ behavior: 'instant' })`); await pg.espera(1800)
    const r = await pg.js(`[...document.querySelectorAll('.ia__filmes .filme')].map(f => [Math.round(f.querySelector('.filme__tela').offsetHeight), f.querySelector('video').muted && !f.querySelector('video').paused])`)
    igual(r.length, 3, 'filmes'); certo(r.every(x => x[1]), 'prévia parada: ' + JSON.stringify(r)); certo(Math.max(...r.map(x => x[0])) - Math.min(...r.map(x => x[0])) <= 2, 'alturas diferentes: ' + JSON.stringify(r))
    for (const n of [1, 2, 3]) { await pg.clica(`.ia__filmes .filme:nth-child(${n}) [data-play]`); await pg.espera(900) }
    const som = await pg.js(`[...document.querySelectorAll('.ia__filmes .filme__tela > video')].map(v => !v.paused && !v.muted)`)
    igual(JSON.stringify(som), '[false,false,true]', 'quem toca com som')
    await pg.vai(U, { ocioso: 600 })
  })
  await teste('série do Consórcio VW: fileiras de três com a mesma altura, e no celular sem buraco na grade', async () => {
    const mede = `[...document.querySelectorAll('.ia__serie .filme')].map(f => { const r = f.querySelector('.filme__tela').getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height) } })`
    const fileiras = l => Object.values(Object.groupBy(l, t => Math.round(t.y / 8)))
    const d = await pg.js(mede); igual(d.length, 6, 'filmes'); igual(fileiras(d).map(f => f.length).join(), '3,3', 'fileiras no desktop')
    for (const f of fileiras(d)) certo(Math.max(...f.map(t => t.h)) - Math.min(...f.map(t => t.h)) <= 3, 'alturas diferentes: ' + JSON.stringify(f))
    await pg.tamanho(390, 844); await pg.vai(U, { ocioso: 600 })
    igual(fileiras(await pg.js(mede)).map(f => f.length).join(), '1,2,1,2', 'fileiras no celular')
    await pg.tamanho(1440, 900); await pg.vai(U, { ocioso: 600 })
  })
  await teste('"Ver IA em outros projetos" abre o índice já filtrado', async () => {
    await pg.vai(U + '?f=ia#indice', { ocioso: 600 }); certo(await visiveis() > 0 && await visiveis() < 46, 'filtro não aplicado')
    igual(await pg.js(`document.querySelector('[data-f="ia"]').getAttribute('aria-pressed')`), 'true', 'filtro IA'); await pg.vai(U, { ocioso: 600 })
  })

  console.log('Índice')
  await teste('lista os 46 projetos e cada filtro mostra a quantidade que anuncia', async () => {
    igual(await visiveis(), 46, 'itens'); igual(await conta(), 46, 'contador')
    for (const f of await pg.js(`[...document.querySelectorAll('[data-f]')].map(b => [b.dataset.f, +b.querySelector('.num').textContent])`)) {
      await pg.clica(`[data-f="${f[0]}"]`); await pg.espera(500)
      igual(await visiveis(), f[1], `filtro ${f[0] || 'todos'}`); certo(f[1] > 0, `filtro vazio: ${f[0]}`)
    }
  })
  await teste('a busca encontra por marca, por campanha e sem depender de acento', async () => {
    await pg.clica('[data-f=""]'); await pg.espera(500)
    for (const [q, min] of [['cafu', 1], ['volkswagen', 1], ['pescocar', 1], ['epson', 1]]) {
      await pg.js(`(i => { i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input', { bubbles: true })) })(document.querySelector('[data-ctrl] input'))`)
      certo(await visiveis() >= min, `nada para "${q}"`); igual(await conta(), await visiveis(), 'contador')
    }
  })
  await teste('busca sem resultado mostra o aviso, e "Limpar filtros" devolve os 46', async () => {
    await pg.js(`(i => { i.value = 'zzzz'; i.dispatchEvent(new Event('input', { bubbles: true })) })(document.querySelector('[data-ctrl] input'))`)
    igual(await visiveis(), 0, 'itens'); certo(await pg.js(`!document.querySelector('[data-vazio]').hidden`), 'aviso de vazio escondido')
    await pg.clica('[data-vazio] [data-limpa]'); await pg.espera(500); igual(await visiveis(), 46, 'após limpar')
  })
  await teste('alterna entre grade e lista e guarda o estado no endereço', async () => {
    await pg.clica('[data-v="lista"]'); await pg.espera(500)
    igual(await pg.js(`document.querySelector('[data-itens]').dataset.vista`), 'lista', 'vista'); certo((await pg.js('location.search')).includes('v=lista'), 'endereço sem v=lista')
    await pg.clica('[data-v="grade"]'); await pg.espera(500); igual(await pg.js(`document.querySelector('[data-itens]').dataset.vista`), 'grade', 'vista')
  })
  await teste('voltar de um case devolve o filtro e a posição da rolagem', async () => {
    await pg.clica('[data-f="filme"]'); await pg.espera(500)
    await pg.js(`document.querySelectorAll('[data-itens] > li:not([hidden])')[6].scrollIntoView({ block: 'center', behavior: 'instant' })`); await pg.espera(300)
    const antes = await pg.js('scrollY'), n = await visiveis()
    await pg.js(`document.querySelectorAll('[data-itens] > li:not([hidden])')[6].querySelector('a').click()`); await pg.espera(1200)
    certo((await pg.js('location.pathname')).includes('/trabalhos/'), 'não abriu o case')
    await pg.js('history.back()'); await pg.espera(1500)
    certo((await pg.js('location.search')).includes('f=filme'), 'filtro sumiu do endereço'); igual(await visiveis(), n, 'itens filtrados')
    certo(Math.abs(await pg.js('scrollY') - antes) < 120, `rolagem: estava em ${antes}, voltou em ${await pg.js('scrollY')}`)
    await pg.clica('[data-f=""]')
  })
  await teste('prévia em vídeo: no máximo um vídeo carregando no índice', async () => {
    await pg.js(`document.querySelectorAll('a[data-previa]').forEach(a => a.dispatchEvent(new PointerEvent('pointerenter')))`); await pg.espera(600)
    certo(await pg.js(`document.querySelectorAll('[data-itens] video').length`) <= 1, 'mais de um vídeo de prévia ao mesmo tempo')
    await pg.js(`document.querySelectorAll('a[data-previa]').forEach(a => a.dispatchEvent(new PointerEvent('pointerleave')))`)
  })

  console.log('Contato e navegação')
  await teste('e-mail, WhatsApp e LinkedIn com os endereços certos (nenhuma mensagem é enviada)', async () => {
    const l = await pg.js(`[...document.querySelectorAll('.contato__lista a')].map(a => a.getAttribute('href'))`)
    certo(/^mailto:[^@\s]+@[^@\s]+\.\w+$/.test(l[0]), 'e-mail: ' + l[0]); certo(/^https:\/\/wa\.me\/55\d{10,11}$/.test(l[1]), 'WhatsApp: ' + l[1]); certo(/^https:\/\/www\.linkedin\.com\/in\/[\w-]+\/?$/.test(l[2]), 'LinkedIn: ' + l[2])
    certo(await pg.js(`[...document.querySelectorAll('a[target="_blank"]')].every(a => a.rel.includes('noopener'))`), 'link externo sem rel=noopener')
  })
  await teste('copiar e-mail dá retorno visível e para leitor de tela', async () => {
    await pg.clica('[data-copia]'); await pg.espera(200)
    igual(await pg.js(`document.querySelector('[data-copia-txt]').textContent`), 'Copiado', 'rótulo do botão'); certo((await pg.js(`document.querySelector('[data-copia-status]').textContent`)).length > 0, 'sem aviso')
  })
  await teste('o menu marca a seção atual', async () => {
    for (const [id, nav] of [['roku', 'projetos'], ['ia', 'ia'], ['eqi', 'projetos'], ['indice', 'indice'], ['sobre', 'sobre']]) {
      await pg.js(`document.getElementById('${id}').scrollIntoView({ behavior: 'instant' })`); await pg.espera(300)
      igual(await pg.js(`document.querySelector('.topo__nav [aria-current]')?.dataset.nav`), nav, 'seção marcada em ' + id)
    }
  })
  await teste('teclado: o primeiro Tab cai no atalho "Pular para o conteúdo" e depois percorre o menu', async () => {
    await pg.vai(U, { ocioso: 400 }); await pg.tecla('Tab')
    igual(await pg.js(`document.activeElement.className`), 'pula', 'primeiro foco')
    const ordem = []; for (let i = 0; i < 6; i++) { await pg.tecla('Tab'); ordem.push(await pg.js(`document.activeElement.textContent.trim()`)) }
    igual(ordem.join(), 'Renan Nunes,Projetos,IA,Índice,Sobre,Contato', 'ordem do foco')
  })

  console.log('Páginas de case')
  await teste('as 46 páginas abrem com h1, sem erro de JavaScript e sem requisição quebrada', async () => {
    const ruins = []
    for (const s of slugs) {
      pg.limpa(); await pg.vai(`${U}trabalhos/${s}/`, { ocioso: 120 })
      if (!(await pg.js(`document.querySelector('h1')?.textContent.length > 0`)) || pg.erros.length || pg.falhas.length) ruins.push(`${s}: ${[...pg.erros, ...pg.falhas][0] || 'sem h1'}`)
    }
    certo(!ruins.length, `${ruins.length} com problema, ex.: ${ruins.slice(0, 2).join(' | ')}`)
  })
  await teste('anterior e próximo percorrem os 46 em círculo, sem repetir nem pular', async () => {
    const vistos = new Set(); let s = 'roku'
    for (let i = 0; i < 46; i++) { vistos.add(s); s = html[`trabalhos/${s}/index.html`].match(/href="\.\.\/\.\.\/trabalhos\/([^/]+)\/" rel="next"/)[1] }
    igual(vistos.size, 46, 'cases alcançados pelo "próximo"'); igual(s, 'roku', 'fecha o círculo')
  })
  await teste('próximo por clique, anterior pela seta do teclado e o botão voltar do navegador', async () => {
    await pg.vai(`${U}trabalhos/roku/`); await pg.clica('.vizinhos [rel="next"]'); await pg.espera(900)
    certo((await pg.js('location.pathname')).endsWith('/eqi/'), 'próximo: ' + await pg.js('location.pathname'))
    await pg.tecla('ArrowLeft'); await pg.espera(900); certo((await pg.js('location.pathname')).endsWith('/roku/'), 'seta esquerda: ' + await pg.js('location.pathname'))
    await pg.js('history.back()'); await pg.espera(900); certo((await pg.js('location.pathname')).endsWith('/eqi/'), 'voltar: ' + await pg.js('location.pathname'))
  })
  await teste('o case leva de volta à seleção, ao índice e ao contato', async () => {
    const l = await pg.js(`[...document.querySelectorAll('.topo__nav a, .vizinhos__todos, .contato__volta a')].map(a => a.getAttribute('href'))`)
    for (const alvo of ['../../#projetos', '../../#indice', '#contato', '#topo']) certo(l.includes(alvo), 'falta o link ' + alvo)
  })
  await teste('galeria: abre no clique, anda pelas setas, fecha no Esc e devolve o foco', async () => {
    await pg.vai(`${U}trabalhos/roku/`); await pg.clica('a[data-amplia]'); await pg.espera(300)
    certo(await pg.js(`document.querySelector('[data-luz]').open`), 'não abriu')
    const total = await pg.js(`document.querySelectorAll('a[data-amplia]').length`)
    igual(await pg.js(`document.querySelector('[data-luz-conta]').textContent`), `1 / ${total}`, 'contador')
    await pg.tecla('ArrowRight'); igual(await pg.js(`document.querySelector('[data-luz-conta]').textContent`), `2 / ${total}`, 'depois da seta')
    certo(await pg.js(`document.querySelector('[data-luz]').contains(document.activeElement)`), 'o foco saiu da galeria')
    await pg.tecla('Escape'); await pg.espera(200)
    certo(!(await pg.js(`document.querySelector('[data-luz]').open`)), 'não fechou no Esc'); certo(await pg.js(`document.activeElement.matches('a[data-amplia]')`), 'o foco não voltou para a peça')
    certo((await pg.js('location.pathname')).endsWith('/roku/'), 'a seta da galeria trocou de página')
  })
  await teste('filmes: só carregam no clique e só um toca com som por vez', async () => {
    pg.limpa(); await pg.vai(`${U}trabalhos/consorcio-vw/`)
    igual(await pg.js(`document.querySelectorAll('.filme video').length`), 0, 'vídeos antes do clique')
    await pg.clica('.filme:nth-of-type(1) [data-play]'); await pg.espera(900)
    certo(await pg.js(`(v => v && !v.paused && v.controls)(document.querySelector('.filme:nth-of-type(1) video'))`), 'o primeiro filme não tocou')
    await pg.clica('.filme:nth-of-type(2) [data-play]'); await pg.espera(900)
    certo(await pg.js(`document.querySelector('.filme:nth-of-type(1) video').paused && !document.querySelector('.filme:nth-of-type(2) video').paused`), 'dois filmes tocando juntos')
    await pg.js(`document.querySelector('.contato').scrollIntoView({ behavior: 'instant' })`); await pg.espera(500)
    certo(await pg.js(`[...document.querySelectorAll('.filme video')].every(v => v.paused)`), 'filme seguiu tocando fora da tela')
  })
  await teste('rádio: a onda toca, acende, pausa o filme, aceita teclado e posição, e para fora da tela', async () => {
    await pg.vai(`${U}trabalhos/consorcio-vw/`)
    const som = e => pg.js(`(s => { const a = s.querySelector('audio'), b = s.querySelector('button'), f = s.querySelector('input'); return ${e} })(document.querySelector('[data-som]'))`)
    igual(await som(`a.networkState === 0 || a.readyState === 0`), true, 'o áudio carregou antes do clique')
    igual(await som(`s.querySelectorAll('.som__barras i').length`), 96, 'barras')
    await pg.clica('.filme:nth-of-type(1) [data-play]'); await pg.espera(700)
    await pg.clica('.som__play'); await pg.espera(1600)
    certo(await som(`!a.paused && a.currentTime > .5 && s.classList.contains('toca') && b.getAttribute('aria-label').startsWith('Pausar') && s.querySelectorAll('.foi').length > 0`), 'o áudio não tocou')
    certo(await pg.js(`document.querySelector('.filme:nth-of-type(1) video').paused`), 'o filme seguiu tocando junto com o rádio')
    await som(`(f.value = 15, f.dispatchEvent(new Event('input', { bubbles: true })))`); await pg.espera(500)
    certo(await som(`a.currentTime >= 15 && a.currentTime < 17 && Math.abs(s.querySelectorAll('.foi').length - 48) < 8 && f.getAttribute('aria-valuetext').startsWith('0:1')`), 'a posição não mudou')
    await som('b.focus()'); await pg.tecla(' '); await pg.espera(300)
    certo(await som(`a.paused && !s.classList.contains('toca')`), 'a barra de espaço não pausou')
    await pg.clica('.som__play'); await pg.espera(400)
    await pg.js(`document.querySelector('.contato').scrollIntoView({ behavior: 'instant' })`); await pg.espera(500)
    certo(await som('a.paused'), 'o rádio seguiu tocando fora da tela')
    await som(`(a.src = 'nao-existe.m4a', b.click())`); await pg.espera(900)
    certo(await som(`!!s.querySelector('.som__erro a') && !s.classList.contains('toca')`), 'sem aviso de erro no áudio'); pg.limpa()
  })
  await teste('filme que não carrega mostra aviso e link direto, sem quebrar a página', async () => {
    await pg.vai(`${U}trabalhos/consorcio-vw/`)
    await pg.js(`document.querySelector('[data-play]').dataset.play = 'nao-existe.mp4'`); await pg.clica('[data-play]'); await pg.espera(900)
    certo(await pg.js(`!!document.querySelector('.filme__erro a')`), 'sem aviso de erro'); pg.limpa()
  })

  console.log('Celular (390×844) e demais larguras')
  await teste('sem rolagem horizontal em nenhuma largura de referência', async () => {
    const ruins = []
    for (const [w, h] of [[360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]) {
      await pg.tamanho(w, h)
      for (const c of ['', 'trabalhos/roku/', 'trabalhos/giraffas/', 'trabalhos/consorcio-vw/', 'trabalhos/epson-one-experience/']) {
        await pg.vai(U + c, { ocioso: 150 })
        const sobra = await pg.js(`document.documentElement.scrollWidth - document.documentElement.clientWidth`)
        if (sobra > 0) ruins.push(`${w}px ${c || 'home'}: +${sobra}px`)
      }
    }
    certo(!ruins.length, ruins.slice(0, 4).join(' | '))
  })
  await pg.tamanho(390, 844); await pg.vai(U, { ocioso: 800 })
  await teste('menu no celular: os cinco links visíveis, dentro da tela mesmo em 320 px, sem depender de hover', async () => {
    const r = await pg.js(`[...document.querySelectorAll('.topo__nav a')].map(a => { const r = a.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.height)] })`)
    igual(r.length, 5, 'links'); certo(r.every(([e, d, h]) => e >= 0 && d <= 390 && h >= 44), 'link fora da tela ou baixo demais: ' + JSON.stringify(r))
    await pg.tamanho(320, 640); const fim = await pg.js(`document.querySelector('.topo__nav a:last-child').getBoundingClientRect().right`); await pg.tamanho(390, 844)
    certo(fim <= 320, `em 320 px o menu vai até ${fim}`)
  })
  await teste('áreas de toque com pelo menos 44×44 px', async () => {
    const pequenos = await pg.js(`[...document.querySelectorAll('button:not([hidden]), .botao, .topo a, .contato a, .elo')].filter(e => e.offsetParent && !e.closest('[hidden]')).map(e => { const r = e.getBoundingClientRect(); return [e.className || e.tagName, Math.round(r.width), Math.round(r.height)] }).filter(([, w, h]) => w < 44 || h < 44)`)
    certo(!pequenos.length, JSON.stringify(pequenos.slice(0, 4)))
  })
  await teste('nenhum texto cortado na horizontal dentro dos projetos da seleção', async () => {
    const cortes = await pg.js(`[...document.querySelectorAll('.proj h2, .proj__frase, .abre h1')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1).map(e => e.textContent.slice(0, 30))`)
    certo(!cortes.length, cortes.join(' | '))
  })

  await teste('pilha: o projeto fica parado enquanto o seguinte o cobre, e a âncora de cada projeto cai no topo', async () => {
    await pg.tamanho(1440, 900); await pg.vai(U, { ocioso: 400 })
    const r = await pg.js(`(async () => {
      const cena = document.getElementById('roku'), art = cena.firstElementChild, y0 = cena.getBoundingClientRect().top + scrollY
      scrollTo({ top: y0 + 450, behavior: 'instant' }); await new Promise(r => setTimeout(r, 300))
      const parado = Math.round(art.getBoundingClientRect().top), prox = Math.round(document.getElementById('ia').getBoundingClientRect().top), c = +art.style.getPropertyValue('--c')
      const tops = []
      const parou = async () => { let a = -1; while (a !== scrollY) { a = scrollY; await new Promise(r => setTimeout(r, 250)) } }  // a rolagem suave acabou
      for (const id of ['embracon-cafu', 'roku', 'giraffas']) { location.hash = id; await new Promise(r => setTimeout(r, 200)); await parou(); tops.push(Math.round(document.getElementById(id).firstElementChild.getBoundingClientRect().top)) }
      return { parado, prox, c, tops }
    })()`)
    certo(Math.abs(r.parado) < 30, 'o projeto não ficou parado: ' + r.parado); igual(r.prox, 450, 'o seguinte devia estar cobrindo'); certo(r.c > .4 && r.c < .6, 'progresso da cobertura: ' + r.c)
    certo(r.tops.every(t => Math.abs(t) < 4), 'âncoras fora do topo: ' + r.tops.join())
    await pg.vai(U, { ocioso: 300 })
  })

  console.log('Movimento reduzido e sem JavaScript')
  await teste('com movimento reduzido nada toca sozinho e todo o conteúdo está visível', async () => {
    await pg.tamanho(1440, 900); await pg.midia({ 'prefers-reduced-motion': 'reduce' }); await pg.vai(U, { ocioso: 900 })
    certo(await pg.js(`[...document.querySelectorAll('video')].every(v => v.paused)`), 'há vídeo tocando')
    certo(await pg.js(`[...document.querySelectorAll('.proj__texto > *, .proj__peca')].every(e => getComputedStyle(e).opacity === '1')`), 'há conteúdo escondido')
    certo(await pg.js(`!document.querySelector('[data-pausa]').hidden`), 'sem botão para iniciar o vídeo')
    await pg.midia({ 'prefers-reduced-motion': 'no-preference' })
  })
  await teste('mouse: a letra afina sem mexer no título, a peça sob o cursor vem à frente e tudo volta quando o mouse sai', async () => {
    await pg.tamanho(1440, 900); await pg.vai(U, { ocioso: 1600 })
    const anda = async (x, y) => { await pg.cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await pg.espera(700) }
    const caixas = s => pg.js(`[...document.querySelectorAll('${s} .pl')].flatMap(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height] })`)
    const meio = s => pg.js(`(r => [r.left + r.width / 2, r.top + r.height / 2])(document.querySelector('${s}').getBoundingClientRect())`)
    const antes = await caixas('.abre h1'); await anda(...await meio('.abre h1'))
    const depois = await caixas('.abre h1'), l = await pg.js(`({ finas: [...document.querySelectorAll('.abre .lt')].filter(e => e.style.fontWeight && e.style.fontWeight < 700).length, nome: document.querySelector('.abre h1').getAttribute('aria-label') })`)
    certo(l.finas > 0, 'nenhuma letra afinou'); igual(l.nome, 'Renan Nunes', 'nome lido pelo leitor de tela')
    certo(antes.every((v, i) => Math.abs(v - depois[i]) < .5), 'o título mudou de lugar ou de tamanho')
    await pg.js(`document.documentElement.style.scrollBehavior = 'auto'; document.getElementById('roku').scrollIntoView()`); await pg.espera(1700)
    await anda(...await meio('#roku .proj__peca--1')); igual(await pg.js(`[...document.querySelectorAll('.foco')].map(e => e.className).join()`), 'proj__peca proj__peca--1 foco', 'peça em foco')
    await anda(...await meio('#roku .proj__frase')); igual(await pg.js(`document.querySelectorAll('.foco').length`), 0, 'a peça ficou em foco depois de o mouse sair')
    await pg.vai(U, { ocioso: 300 })
  })
  await teste('com movimento ligado, toda entrada termina visível (home e um case longo, desktop e celular)', async () => {
    for (const [w, h] of [[1440, 900], [390, 844]]) for (const c of ['', 'trabalhos/roku/', 'trabalhos/jsl/']) {
      await pg.tamanho(w, h); await pg.vai(U + c, { ocioso: 300 })
      await pg.js(`(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * .8) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 90)) } })()`)
      await pg.espera(1700)
      const presos = await pg.js(`[...document.querySelectorAll('.proj__texto > *, .proj__peca, [data-surge], .b-grid > .amplia, [data-itens] li:not([hidden]), .contato__lista li')].filter(e => getComputedStyle(e).opacity !== '1').length
        + [...document.querySelectorAll('.proj--meia .proj__pecas, .compara, .sobre__foto')].filter(e => getComputedStyle(e).clipPath !== 'inset(0px)').length
        + [...document.querySelectorAll('.proj--cor .proj__peca, .proj--trio .proj__peca')].filter(e => !['none', 'inset(-64px)'].includes(getComputedStyle(e).clipPath)).length
        + [...document.querySelectorAll('.pl > span')].filter(e => !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(getComputedStyle(e).transform)).length`)
      igual(presos, 0, `${w}px ${c || 'home'}: blocos que ficaram escondidos`)
    }
    await pg.tamanho(1440, 900)
  })
  await teste('sem JavaScript a home entrega projetos, índice, sobre e contato', async () => {
    await pg.cdp('Emulation.setScriptExecutionDisabled', { value: true }); await pg.vai(U, { ocioso: 300 })
    await pg.cdp('Emulation.setScriptExecutionDisabled', { value: false })
    const r = await pg.js(`({ links: document.querySelectorAll('[data-itens] a').length, escondidos: [...document.querySelectorAll('.proj__texto > *, h1, .sobre__bio')].filter(e => getComputedStyle(e).opacity !== '1').length, ctrl: document.querySelector('[data-ctrl]').hidden })`)
    igual(r.links, 46, 'links do índice'); igual(r.escondidos, 0, 'blocos invisíveis'); certo(r.ctrl, 'controles do índice aparecem sem função')
  })
  await teste('nenhum erro de JavaScript ou de rede acumulado durante os testes', () => igual(pg.erros.length + pg.falhas.length, 0, [...pg.erros, ...pg.falhas].slice(0, 3).join(' | ')))
} finally { await nav.fecha(); await srv.fecha() }

console.log(`\n${certos} passaram, ${falhou.length} falharam${falhou.length ? ':\n  - ' + falhou.join('\n  - ') : ''}`)
process.exit(falhou.length ? 1 : 0)
