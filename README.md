# Portfólio Renan Nunes

Site: https://rn-art.github.io/
O endereço antigo (https://mensagen-hub.github.io/portfolio-renan-nunes/) só redireciona para cá. O histórico de antes da mudança está no repositório `mensagen-hub/portfolio-renan-nunes`.

## Ver a prévia
```
cd site-novo && node testes/servidor.mjs
```
Abra http://localhost:4173/.

## Estrutura
- `content/projetos.mjs`: todo o texto. `pessoa` (bio, trajetória, prêmios, contato), `selecao` (os oito da home), `destaques` e `arquivo` (os 46 cases).
- `build.mjs`: gera `index.html`, uma página por case em `trabalhos/<slug>/`, `sitemap.xml`, `robots.txt`, as miniaturas do índice (`media/<slug>/mini.jpg`) e as imagens de compartilhamento (`media/<slug>/og.jpg`).
- `assets/site.css`, `assets/site.js`: design e comportamento. Sem framework e sem dependência.
- `_producao/media.py`: gera filmes, loops e capas a partir do acervo original.
- `_producao/icone.mjs`: gera `assets/apple-touch-icon.png` a partir do monograma.
- `_producao/pendencias.txt`: gerado pelo build. Tudo o que está marcado `confirmar` no conteúdo. Não aparece no site.
- `testes/`: testes automáticos e capturas de tela (ver abaixo).
- `media/abertura/showreel*.mp4|jpg|json`: o vídeo da abertura. O `.json` diz de qual case é cada trecho.

Nunca edite os HTML gerados: o próximo build apaga a mudança.

## Manutenção do conteúdo
Números, ordem e contagens são calculados. Nada é escrito à mão.

- **Trocar ou reordenar a seleção da home:** mova, tire ou acrescente uma linha em `selecao`. Cada linha escolhe a composição (`cine`, `cor`, `meia`, `trio`, `compara`) e as imagens. Evite duas composições iguais em sequência.
- **Incluir um case:** copie as peças para `R portifa/`, acrescente as linhas em `_producao/media.py` e rode `python3 _producao/media.py`; copie um objeto em `destaques` ou `arquivo`; rode o build. O case entra sozinho no índice, nos filtros, no anterior/próximo e no sitemap.
- **Tirar um case:** apague o objeto. O endereço dele deixa de existir, então só faça isso de propósito.
- **Filtros do índice:** saem do campo `formato` (lista `CATS` no `build.mjs`). Categoria sem projeto não aparece.

## Alinhamento e movimento
- **Grade dos projetos da home:** texto e peça são centrados no mesmo eixo. Título, frase, papel e botão formam um bloco só, no meio da altura. Em tela larga e baixa, `--lat` estreita a composição para ela caber inteira numa tela.
- **Pilha:** no computador, a abertura e cada projeto ficam parados no topo enquanto o bloco seguinte sobe por cima (`.cena` + `position: sticky`). A rolagem é a do navegador; nada é travado. Fica desligada no celular, com movimento reduzido e sem JavaScript.
- **Títulos:** `pal()` no `build.mjs` separa o título em palavras; cada uma sobe de trás de uma máscara quando o bloco entra na tela.
- **Entradas:** `data-proj`, `data-surge` e `data-ve` marcam o que é revelado ao entrar na tela. Tudo depende de `<html class="anima">`, que o script põe e tira: sem script, o conteúdo já nasce visível.
- **Faixa de marcas e fundos:** andam com a rolagem (`--p`). A faixa também deriva devagar sozinha e para com o mouse em cima.
- **Resposta ao mouse:** tudo em "resposta ao mouse e sinais de vida", no `assets/site.css`, e no último bloco do `assets/site.js`. Três ideias: a luz que segue o cursor (`.facho`), o fio laranja que corre por baixo do item, e a letra que afina perto do mouse (`.lt`). O movimento acontece dentro da moldura; nada sai da grade.
- **Movimentos contínuos:** só rodam com o bloco na tela (classe `.viva`) e somem com movimento reduzido.
- **Etiqueta do mouse:** só com mouse e sem movimento reduzido; a lista de alvos e textos está no fim do `assets/site.js`.
- **Trabalho que não foi ao ar:** escreva `Proposta` no `formato`. O site mostra o selo no índice e no case.
- **Regra editorial:** só afirmar o que está documentado. O que falta vai em `confirmar` e cai em `_producao/pendencias.txt`.
- **Mídia com tarjas pretas dentro do arquivo:** campo `barras` no case (ver Thinkseg).
- **Trocar o showreel:** edite a lista de planos em `_producao/abertura.py` (ordem, trecho e recorte de cada case) e rode os dois comandos do cabeçalho; ele refaz os cinco arquivos `showreel*` e o `showreel.json`. Sem o `.json`, o build volta para `hero.mp4`.

## Build
```
SITE_URL=https://rn-art.github.io node build.mjs
```
`LOCAL=1 node build.mjs` serve só para abrir por duplo clique (os links passam a apontar para `index.html`). Não publique essa versão: o teste acusa.

## Testes
Precisam só do Node 22+ e do Google Chrome instalado. Rode depois do build.
```
node testes/site.test.mjs              # 39 verificações; sai com erro se alguma falhar
node testes/telas.mjs testes/telas     # capturas nos tamanhos de referência, para revisão visual
node testes/medidas.mjs                # LCP, CLS, peso e requisições em laboratório
```
Cobrem Chromium. Safari e Firefox precisam de conferência manual.

## Publicar com segurança
O trabalho fica na branch local `rn-art`. O `main` do repositório `rn-art/rn-art.github.io` (remoto `origin`) é o que está no ar.
```
node testes/site.test.mjs       # tem de passar inteiro
git push origin rn-art:main      # o GitHub Pages publica em 1 ou 2 minutos
```
Não troque para as branches antigas (`main`, `redesign-premium-v2`) nesta pasta: na volta o Git apagaria do disco os arquivos que só elas guardam.
Depois confira o site no ar: home, dois cases, o índice e um filme.

## Voltar atrás
```
git revert <commit> && git push origin rn-art:main  # desfaz sem apagar histórico
```
As versões de antes da mudança de endereço estão nas tags locais `publicado-2026-12-14` e `pre-redesign-v2` e na branch `redesign-premium-v2`.
Nenhum arquivo original foi apagado: as peças continuam em `media/` e o acervo em `R portifa/`.

## Fora do repositório
Brutos (vídeos baixados, Keynote extraído, originais de IA): as listas de origem estão em `_producao/tridente/lista.txt` e `_producao/adobe/lista.txt`.
Arquivo acima de 100 MB não sobe para o GitHub: comprima antes (o `media.py` já limita filmes a 1920 px).
O pôster `media/epson-one-experience/highlights-poster.jpg` foi refeito à mão (o quadro automático de 1,5 s era uma tela de carregamento): se rodar o `media.py` com `FORCE`, refaça com o quadro de 24 s.
