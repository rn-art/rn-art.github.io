# Remakes com IA

## Status (11/12/2026)
- Aprovados no chat: envio das peças e lote de 6 imagens (≈390 créditos).
- Enviadas ao Magnific (projeto Personal, ocultas da biblioteca): decatlon/box.jpg, monopoly/6.png, starbucks/starbucks3.jpg, starnucks2.jpg, starnucks3.jpg.
- **Gerados:** #2 Monopoly (2) e #3 Starbucks (2). Custo confirmado com referência: 65/imagem. **Consumido: 260 créditos** (saldo 576.979 → 576.719). Originais em `_producao/ia/`, no site em `media/monopoly/ia-*.webp` e `media/starbucks-dc/ia-*.webp`, com selos "Simulação" e "Releitura autoral".
- **#1 Decathlon:** prompt corrigido (kit de natação, não basquete), aprovado à parte e gerado (2 imagens, **130 créditos**). No site em `media/decathlon/ia-*.webp`, selo "Simulação".
- **Total consumido no lote: 390 créditos** (576.979 → 576.589).

---

Proposta original: Cada remake exige enviar a peça original ao Magnific (serviço externo) e consome créditos.
Pelas suas regras, só executo depois de você aprovar **o envio do arquivo** e **o orçamento** abaixo.

Orçamento consultado em 11/12/2026 (consulta gratuita):
- Modelo: Google Nano Banana 3 · 16:9 · 2K → **65 créditos por imagem** (valor exato sem referência; com imagem de referência o custo pode mudar e será reconsultado antes de rodar).
- Saldo do plano no momento: 576.979 créditos.

| # | Peça | Problema | Intervenção | Rótulo no site | Qtde | Créditos (estim.) |
|---|------|----------|-------------|----------------|------|-------------------|
| 1 | Decathlon — kit de adoção (`R portifa/decatlon/box.jpg`) | Ideia forte, mockup fraco e sem contexto | Fotografia de produto do kit sendo aberto numa casa real, luz natural de manhã | Simulação | 2 | 130 |
| 2 | Monopoly — ativação (`R portifa/monopoly/6.png`, `5.png`) | Só existe render 3D; falta escala humana | Ambientação fotográfica da instalação num corredor de shopping, com público | Simulação | 2 | 130 |
| 3 | Starbucks × DC — trio (`R portifa/starbucks/*`, Keynote `image64-151.jpeg`) | KV de 2D chapado, datado | Still de produto dos três copos num balcão de café, cada um com luz do seu herói | Releitura autoral | 2 | 130 |

**Total do lote proposto: 6 imagens ≈ 390 créditos.**

Regras de execução: arquivos oficiais para logo, copo e embalagem (a IA não redesenha marca — logos são reaplicados por cima, a partir das peças originais); confiro de perto cada resultado; nada é repetido automaticamente.

## Prompts (vinculados ao arquivo de origem)

### 1 · Decathlon — kit de adoção · ref: `decatlon/box.jpg` — prompt corrigido, gerado
> Fotografia de produto, manhã, luz natural lateral entrando por janela. Sobre uma mesa de madeira clara numa sala real, a caixa branca Decathlon da referência aberta, com o kit de natação acomodado dentro: touca azul, óculos de natação, toalha azul e a carta de adoção ao lado. Lente 50 mm, profundidade de campo curta, tons naturais, sem texto adicional. Preservar exatamente o layout, os textos e o logo da caixa da referência.

(versão anterior, descartada por não bater com a peça: bola de basquete numa caixa azul.)

### 2 · Monopoly — A história começa aqui · ref: `monopoly/6.png`
> Fotografia documental de uma ativação num corredor de shopping de São Paulo: instalação cenográfica do Monopoly com paredes douradas, molduras e tapete em tabuleiro, reproduzindo fielmente o projeto 3D da referência. Famílias e crianças circulando, um menino tirando foto. Luz de shopping, lente 24 mm, altura dos olhos, sem logos inventados.

### 3 · Starbucks × DC — releitura · ref: `starbucks/starbucks3.jpg`, `starnucks2.jpg`, `starnucks3.jpg`
> Still de produto, balcão de café escuro, três copos colecionáveis lado a lado exatamente como na referência (Batman, Flash, Superman). Cada copo recebe um recorte de luz da cor do herói — azul-noite, vermelho, azul-cobalto. Vapor saindo do copo central. Lente 85 mm, fundo em penumbra. Manter arte dos copos fiel à referência; não gerar logos.

## Variações do KV Decathlon (11/12/2026)
- Aprovado no chat: 4 imagens, Nano Banana 3, 16:9, 2K, 65 créditos cada = 260. Referência: KV original já enviado antes (nenhum envio novo).
- Ideias: skate na coleira; bolinhas de tênis na caminha de cachorro; banho na bola de futebol; bike esperando na porta com tigela de água.
- Gerado: 4 de 4, uma tentativa cada, sem refação. **Consumido: 260 créditos** (575.484 → 575.224).
- Arquivos: `_producao/ia/deca-var-*.jpg` (alta) e `media/decathlon/var-*.webp`. No case: bloco `kv`, selo “Releitura autoral”, título composto em código.

## KVs Decathlon refeitos, com título na peça (13/12/2026)
- Aprovado no chat: 10 imagens, Google Nano Banana 3, 16:9, 2K, 65 créditos cada = 650. Referências: KVs originais e as 4 variações, importados do site publicado.
- Gerado: 10 de 10, uma tentativa cada, sem refação. **Consumido: 650 créditos** (575.224 → 574.574).
- Títulos: Quando você adota um esporte, você ganha um amigo · Ele é tranquilo, mas adora uma piscina · Todo dia ele pede pra sair · Ele te espera todo dia · Ele vai virar parte da família · Ele já sabe a hora do passeio · Tem um esporte esperando por você · Amor à primeira quicada · Atendimento especializado pro seu novo amigo · Um amigo que adora água.
- Arquivos: `_producao/ia/deca-kv2-*.jpg` (alta) e `media/decathlon/kv2-*.webp`. Substituem as variações `var-*` e o bloco `kv` com título em código (removido do build e do CSS).
