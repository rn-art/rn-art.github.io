# Capas limpas com IA

## Status (11/12/2026)
- Aprovado no chat: envio dos 17 KVs e lote de 17 capas (1.105 créditos).
- **Gerado:** 17 de 17, uma tentativa por case, sem refação. **Consumido: 1.105 créditos** (576.589 → 575.484).
- Arquivos: originais em alta em `_producao/ia/capas/`; no site em `media/<case>/capa-limpa.webp` (`capaLimpa` em projetos.mjs).
- No site: a capa limpa ocupa o topo do case, com a nota “Capa: releitura sem texto do KV original”. O KV original entra como primeiro bloco do case quando ainda não aparecia.
- Índice, grade do arquivo, link “Próximo” e prévia do WhatsApp seguem usando o KV original.

---

Problema: 17 capas são KVs com texto próprio. No topo do case, o título do site ficava sobre esse texto.
Correção já aplicada (sem custo): nesses cases, o KV aparece inteiro e o título vai embaixo (`capaTexto: true`).

Proposta: uma capa limpa por case. É a mesma imagem, com a mesma paleta e as mesmas pessoas e personagens, sem lettering, logo, selo ou preço.
Com ela, o título volta a ficar sobre a imagem sangrada, como nos cases de filme. O KV original continua no case, intacto.
No site, cada capa limpa leva a nota “Capa: releitura sem texto do KV original”.

Orçamento (simulate_cost, 11/12/2026): Nano Banana 3 · 16:9 · 2K · **65 créditos por imagem** (exato) · 1 imagem por case.
**17 capas = 1.105 créditos.** Envio necessário: os 17 KVs abaixo, ao Magnific.

## Prompt-base (vinculado a cada arquivo de origem)
> Capa de portfólio 16:9 a partir da referência: mesma cena, mesmas pessoas e personagens, mesma paleta e mesma luz. Sem nenhum texto, logo, selo, preço, botão ou tipografia. Onde havia texto, o fundo continua de forma natural. O terço inferior esquerdo fica mais calmo, para receber um título.

| Case | Origem (media/…, vinda do acervo) | Ajuste específico do prompt |
|---|---|---|
| Roku | roku/roku-129 | só o Roky e o fundo roxo com os “+” |
| Banco Daycoval | banco-daycoval/tv | homem com cabeça de TV, enquadramento horizontal |
| Marba | marba/capa | sanduíche de mortadela sobre azul (o KV atual tem faixas cobrindo o texto) |
| Decathlon | decathlon/kv-a | corredora com a bola na coleira, pôr do sol |
| Drogasil | drogasil/capa | textura de chuva, sem a legenda |
| Droga Raia | droga-raia/momento | mulher alongando no gramado, sem o painel lateral |
| Açúcar Guarani | acucar-guarani/bike | menino de bicicleta, sem produtos e título |
| Accor Apenas Relaxe | accor-apenas-relaxe/familia | família pulando na praia ao pôr do sol |
| SKY Day | sky-day/kv | fundo vermelho com rostos, sem logo (capa abstrata) |
| Byju's | byjus/kv-menina | menina com capacete e foguetes, sem textos e logo |
| Consórcio VW | consorcio-vw/amarok | homem e a Amarok, estendido para 16:9 |
| QSaúde | qsaude/capa | apresentador e o “Q” 3D, sem textos |
| Kiabi | kiabi/kv-13 | as duas crianças no banco, sem moldura e sem preço |
| Ekko | ekko/kv-23 | mulher na piscina com os prédios ao fundo |
| Deel | deel/kv1 | braço 3D em espiral sobre o amarelo |
| Giraffas | giraffas/e-o-bixo | girafa, pratos e emojis, sem o lettering |
| Tele Sena | tele-sena/titulo | prédios em quadrinho e o céu, sem o título |
