// Fotografa o site nos tamanhos de tela de referência. Uso: node testes/telas.mjs <pasta-de-saída> [rótulo]
// Serve para comparar antes e depois e para a revisão visual: abra as imagens e olhe.
import { mkdirSync } from 'node:fs'
import { abre } from './cdp.mjs'
import { sobe } from './servidor.mjs'
import { selecao } from '../content/projetos.mjs'

const [saida = 'testes/telas', rotulo = 'tela'] = process.argv.slice(2)
mkdirSync(saida, { recursive: true })
const TAMANHOS = [[360, 800], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 720], [1440, 900], [1920, 1080], [2560, 1440]]
const srv = await sobe(), nav = await abre(), pg = await nav.pagina()
const nome = (parte, w, h) => `${saida}/${rotulo}-${parte}-${w}x${h}.jpg`
try {
  // 1. primeira dobra da home em todos os tamanhos (movimento ligado, como o visitante vê)
  for (const [w, h] of TAMANHOS) {
    await pg.tamanho(w, h); await pg.vai(srv.url, { ocioso: 1500 }); await pg.foto(nome('abertura', w, h))
  }
  // 2. com movimento reduzido, para a foto pegar o estado final de cada seção
  await pg.midia({ 'prefers-reduced-motion': 'reduce' })
  const SECOES = selecao.map((s, i) => [`projeto-${i + 1}`, '#' + s.slug]).concat([['ia', '#ia'], ['indice', '#indice'], ['sobre', '#sobre'], ['contato', '#contato']])
  for (const [w, h] of [[1440, 900], [390, 844], [768, 1024], [1024, 768], [1920, 1080]]) {
    await pg.tamanho(w, h); await pg.vai(srv.url); await pg.carregaImagens()
    // cada seção da home, uma tela por vez
    for (const [parte, seletor] of SECOES) {
      await pg.js(`document.querySelector(${JSON.stringify(seletor)}).scrollIntoView({ block: 'start', behavior: 'instant' })`); await pg.espera(350); await pg.foto(nome(parte, w, h), { qualidade: 72 })
    }
    // índice em lista
    await pg.js(`document.querySelector('[data-v="lista"]').click(); document.querySelector('#indice').scrollIntoView({ behavior: 'instant' })`); await pg.espera(350); await pg.foto(nome('indice-lista', w, h), { qualidade: 72 })
    if (w !== 1440 && w !== 390) continue
    // páginas inteiras em desktop e celular
    for (const [parte, caminho] of [['home', ''], ['case-roku', 'trabalhos/roku/'], ['case-thinkseg', 'trabalhos/thinkseg-maio-amarelo/'], ['case-jsl', 'trabalhos/jsl/']]) {
      await pg.vai(srv.url + caminho); await pg.carregaImagens(); await pg.espera(300); await pg.foto(nome(parte + '-inteira', w, h), { inteira: true, qualidade: 70 })
    }
  }
  console.log('telas em', saida, '| erros de JS:', pg.erros.length, '| requisições com falha:', pg.falhas.length)
  ;[...new Set(pg.erros)].slice(0, 8).forEach(e => console.log('  erro:', String(e).slice(0, 200))); [...new Set(pg.falhas)].slice(0, 8).forEach(e => console.log('  falha:', e))
} finally { await nav.fecha(); await srv.fecha() }
