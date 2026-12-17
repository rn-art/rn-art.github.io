#!/usr/bin/env python3
"""Gera toda a mídia do site a partir do acervo original (que nunca é alterado).

Uso:  python3 _producao/media.py          (pula o que já existe)
      python3 _producao/media.py --force  (refaz tudo)

Requer ffmpeg e cwebp (Homebrew). Saída em media/<case>/.
Para incluir uma campanha nova: acrescente linhas em FILMS/LOOPS/STILLS/IMAGES.
"""
import os, subprocess, sys, zipfile
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(os.path.dirname(ROOT), "R portifa")          # acervo original
KEY = os.path.join(A, "R", "R_.key")                           # Keynote com mídia escondida
K = os.path.join(ROOT, "_producao", "_extraido")               # mídia tirada do Keynote (gitignored)
OUT = os.path.join(ROOT, "media")
FORCE = "--force" in sys.argv

def a(p): return os.path.join(A, p)
def ADO(p): return os.path.join(ROOT, "_producao", "adobe", p)   # imagens baixadas de rnclabel.myportfolio.com (lista.txt)
def TRI(p): return os.path.join(ROOT, "_producao", "tridente", p)   # vídeos baixados de tridente.ag
def k(p):
    dst = os.path.join(K, p)
    if not os.path.exists(dst):
        os.makedirs(K, exist_ok=True)
        with zipfile.ZipFile(KEY) as z, z.open("Data/" + p) as s, open(dst, "wb") as d:
            while chunk := s.read(1 << 20): d.write(chunk)
    return dst

# (case, id, fonte, crf)
IAV = os.path.expanduser("~/Desktop/Manual Tridente/Musica Tridente/ASSETS_NA_BOCA_DO_BRASIL/05_VIDEOS_ORIGINAIS/")
IA1 = os.path.expanduser("~/Desktop/VIDEO 1.mp4")
IA2 = IAV + "CVW_DOGS/WhatsApp Video 2026-10-30 at 17.32.03.mp4"
IA3 = IAV + "AUDI/WhatsApp Video 2026-12-11 at 09.52.04.mp4"
FILMS = [
    ("embracon-melhor-lance", "oscar", a("embraocn/tridente_portfolio_oscar_melhor_lance.mp4"), 21),
    ("embracon-cafu", "cafu", a("embraocn/Consórcio Embracon.mp4"), 21),
    ("embracon-cafu", "cafu-15", k("Video 2 Cafu-706.mp4"), 21),
    ("accor-rugby", "piscina", k("media2-17.mp4"), 20),          # master de 294 MB escondido no Keynote
    ("accor-rugby", "cama", a("accor/Cama_v2_004.mp4"), 20),
    ("tele-sena", "super-porquinho", k("media9-54.mp4"), 23),
    ("tele-sena-larissa", "larissa-clipe", a("LARISSA/01_CLIPE_LARISSA_60_V1.mp4"), 23),
    ("tele-sena-larissa", "larissa-grafite", a("LARISSA/06_GRAFITE_30_V2.mp4"), 23),
    ("tele-sena-larissa", "larissa-porquinho", a("LARISSA/05_PORQUINHO_TURISTA_30_V1.mp4"), 23),
    ("tele-sena-larissa", "larissa-garagem", a("LARISSA/11_PORTA_DE_GARAGEM_30_V1.mp4"), 23),
    ("tele-sena", "natal", k("media8-51.mp4"), 23),
    ("embracon-sonhar", "filme", a("Step 10 - Campanha Institucional.mp4"), 20),
    ("epson-one-experience", "highlights", a("EPSON/EPSON - ONE EXPERIENCE Highlights.mp4"), 24),
    ("epson-one-experience", "projeto-3d", a("EPSON/Projeto 3D One Experience.mp4"), 26),
    ("giraffas", "nem-big-nem-king", a("GIRAFFAS 2/media7.mp4"), 22),
    ("thinkseg-maio-amarelo", "maio-amarelo", a("thinkseg/Thinkseg no Maio Amarelo.mp4"), 23),
    ("thinkseg-maio-amarelo", "pedal-seguro", a("thinkseg/Pedal Seguro - Maio Amarelo.mp4"), 23),
    ("thinkseg-maio-amarelo", "segunda-semana", a("thinkseg/Maio Amarelo   2ª Semana.mp4"), 23),
    # arquivo
    ("banco-daycoval", "relacionamento", a("bd/tridente_portfolio_daycoval_relacionamento.mp4"), 23),
    ("banco-daycoval", "invest", k("media10-67.mp4"), 23),
    ("qsaude", "quem-tem-ta-bem", a("qsaude/tridente_portfolio_qsaude_quem_tem_ta_bem.mp4"), 23),
    ("drogasil", "manifesto", a("drogasil/Manifesto Drogasil.mp4"), 24),
    ("acucar-guarani", "jingle", a("guarani/Clipe Jingle - Guarani Mais que Açucar.mp4"), 24),
    ("sky-day", "sky-day", a("sky/SKY DAY.mp4"), 24),
    ("sky-day", "projeto-3d", a("sky/Projeto SKY 3D.mp4"), 26),
    ("monopoly", "projeto-3d", a("monopoly/Projeto 3D Monopoly.mp4"), 25),
    ("marba", "fake-news", a("MARBA/media3.mov"), 23),
    ("marba", "lobisomem", a("MARBA/media4.mp4"), 24),
    ("marba", "marbachef", a("MARBA/media5.mp4"), 24),
    ("marba", "diferenca", a("MARBA/media6.mp4"), 24),
    ("embracao", "filme", a("embracao/Embracão.mp4"), 23),
    ("burguer-week", "filme", a("burguer week/Burguer Week.mp4"), 24),
    ("kiabi", "filme", a("kiabi/KIABI Brasil.mp4"), 23),
    ("droga-raia", "aproveite", a("PORT/video3.mp4"), 24),
    ("droga-raia", "beleza", a("PORT/video2.mp4"), 24),
    ("byjus", "roblox", k("media12-97.mp4"), 24),
    ("byjus", "astronauta", k("media14-118.mp4"), 24),
    # vídeos baixados de tridente.ag (_producao/tridente/lista.txt) e do Keynote R_
    ("sata", "teaser", TRI("sata/tridente_portfolio_sata_teaser.mp4"), 26),
    ("sata", "episodio-1", TRI("sata/tridente_portfolio_sata_o_grande_desafio_episodio_1.mp4"), 27),
    ("sata", "episodio-2", TRI("sata/tridente_portfolio_sata_o_grande_desafio_episodio_2.mp4"), 27),
    ("banco-daycoval", "ta-na-mao", TRI("daycoval-ta-na-mao/tridente_portfolio_daycoval_ta_na_mao_COMPAC.mp4"), 25),
    ("electrolux", "instalacao", k("media16-142.mp4"), 24),
    ("super-geeks", "level-up", k("media15-127.mp4"), 24),
    ("tele-sena", "natal", k("media8-51.mp4"), 24),
    ("jsl", "filme", os.path.expanduser("~/Desktop/LOGISTICAMENTE FALANDO V4_NOVA TRILHA.mov"), 28, 13),  # fora do acervo: entregue pelo Renan em 2026-12-15
    # seção "Feito com IA": indicados pelo Renan em 2026-12-17; só existem em 480p (cópias de WhatsApp)
    ("ia", "embracon-cachorro", IA1, 20, 45.6),
    ("ia", "cvw-pug", IA2, 20, 7.5),
    ("ia", "audi-robo", IA3, 20, 21.5),
]

# (case, id, fonte, início, duração) -> loop mudo para home/case
LOOPS = [
    ("ia", "embracon-cachorro-loop", IA1, 44.2, 5.2), ("ia", "cvw-pug-loop", IA2, 6.2, 5.6), ("ia", "audi-robo-loop", IA3, 15.0, 8.6),
    ("embracon-melhor-lance", "loop", a("embraocn/tridente_portfolio_oscar_melhor_lance.mp4"), 8.6, 6.2),
    ("embracon-cafu", "loop", a("embraocn/Consórcio Embracon.mp4"), 0.3, 6.0),
    ("accor-rugby", "loop", k("media2-17.mp4"), 0.0, 5.6),
    ("tele-sena", "loop", k("media9-54.mp4"), 4.0, 5.0),
    ("embracon-sonhar", "loop", a("Step 10 - Campanha Institucional.mp4"), 24.0, 6.0),
    ("epson-one-experience", "loop", a("EPSON/Projeto 3D One Experience.mp4"), 44.0, 9.0),
    ("giraffas", "loop", a("GIRAFFAS 2/Comp 2.mov"), 0.0, 1.5),
    ("giraffas", "nem-big-loop", a("GIRAFFAS 2/media7.mp4"), 0.0, 8.2),  # peça principal na home; para antes da tela laranja
    ("thinkseg-maio-amarelo", "loop", a("thinkseg/Pedal Seguro - Maio Amarelo.mp4"), 21.0, 6.0),
    ("banco-daycoval", "loop", k("media10-67.mp4"), 0.0, 5.0),
    ("marba", "loop", a("MARBA/media3.mov"), 4.0, 5.0),
    ("sata", "loop", TRI("sata/tridente_portfolio_sata_o_grande_desafio_episodio_1.mp4"), 97, 5),
    ("electrolux", "loop", k("media16-142.mp4"), 1, 5),
]

OSC = a("embraocn/tridente_portfolio_oscar_melhor_lance.mp4"); CAF = a("embraocn/Consórcio Embracon.mp4")
PIS = k("media2-17.mp4"); CAM = a("accor/Cama_v2_004.mp4"); POR = k("media9-54.mp4")
S10 = a("Step 10 - Campanha Institucional.mp4"); E3D = a("EPSON/Projeto 3D One Experience.mp4")
TKM = a("thinkseg/Thinkseg no Maio Amarelo.mp4"); TKP = a("thinkseg/Pedal Seguro - Maio Amarelo.mp4")
LAR = a("LARISSA/01_CLIPE_LARISSA_60_V1.mp4")

# (case, id, vídeo, segundo) -> frame escolhido
STILLS = [
    ("embracon-melhor-lance", "camisa-14", OSC, 0.4), ("embracon-melhor-lance", "medalhas", OSC, 5.4),
    ("embracon-melhor-lance", "arquivo-oscar", OSC, 6.6), ("embracon-melhor-lance", "olhar", OSC, 10.3),
    ("embracon-melhor-lance", "lenda", OSC, 2.6), ("embracon-melhor-lance", "lance-oscar", OSC, 24.0),
    ("embracon-melhor-lance", "aremesso", OSC, 11.4), ("embracon-melhor-lance", "cesta", OSC, 14.3),
    ("embracon-cafu", "taca", CAF, 23.6), ("embracon-cafu", "arquivo-cafu", CAF, 13.2),
    ("embracon-cafu", "varzea", CAF, 1.0), ("embracon-cafu", "cafu", CAF, 5.6),
    ("embracon-cafu", "lance-cafu", CAF, 25.6), ("embracon-cafu", "cem-por-cento", CAF, 22.2),
    ("accor-rugby", "scrum", PIS, 1.2), ("accor-rugby", "try", PIS, 4.2), ("accor-rugby", "campo", PIS, 6.6),
    ("accor-rugby", "piscina-camisa", PIS, 10.6), ("accor-rugby", "piscina-rosto", PIS, 13.0),
    ("accor-rugby", "cama-salto", CAM, 8.2), ("accor-rugby", "cama-manga", CAM, 9.2), ("accor-rugby", "cama-rosto", CAM, 11.6),
    ("tele-sena", "titulo", POR, 1.6), ("tele-sena", "aluguel", POR, 16.5), ("tele-sena", "condominio", POR, 48.5),
    ("tele-sena", "luz", POR, 72.5), ("tele-sena", "gasolina", POR, 84.5), ("tele-sena", "heroi", POR, 112.5),
    ("tele-sena", "jaula", POR, 132.5), ("tele-sena", "voo", POR, 148.5), ("tele-sena", "cartela", POR, 153.0),
    ("tele-sena", "namorada", POR, 44.5), ("tele-sena", "larissa", LAR, 26.0), ("tele-sena-larissa", "larissa-danca", LAR, 6.0),
    ("embracon-sonhar", "casamento", S10, 3.0), ("embracon-sonhar", "sorriso", S10, 16.5), ("embracon-sonhar", "luz", S10, 33.2),
    ("embracon-sonhar", "vhs", S10, 42.6), ("embracon-sonhar", "agua", S10, 45.2), ("embracon-sonhar", "abraco", S10, 51.5),
    ("embracon-sonhar", "barraca", S10, 30.2), ("embracon-sonhar", "gravata", S10, 37.0),
    ("epson-one-experience", "render-esferas", E3D, 50.0), ("epson-one-experience", "render-carro", E3D, 60.0),
    ("epson-one-experience", "render-lounge", E3D, 40.0), ("epson-one-experience", "render-cinema", E3D, 130.0),
    ("thinkseg-maio-amarelo", "2114", TKM, 0.6), ("thinkseg-maio-amarelo", "ponte", TKM, 84.5),
    ("thinkseg-maio-amarelo", "sorriso", TKM, 72.5), ("thinkseg-maio-amarelo", "aereo", TKM, 87.5),
    ("thinkseg-maio-amarelo", "noite", TKM, 93.5), ("thinkseg-maio-amarelo", "baloes", TKP, 22.5),
    ("thinkseg-maio-amarelo", "pedal", TKP, 14.5), ("thinkseg-maio-amarelo", "pare", TKP, 52.5),
    ("banco-daycoval", "tv", k("media10-67.mp4"), 1.0), ("qsaude", "capa", a("qsaude/tridente_portfolio_qsaude_quem_tem_ta_bem.mp4"), 2.0),
    ("drogasil", "capa", a("drogasil/Manifesto Drogasil.mp4"), 22.0), ("acucar-guarani", "capa", a("guarani/Clipe Jingle - Guarani Mais que Açucar.mp4"), 40.0),
    ("sky-day", "capa", a("sky/SKY DAY.mp4"), 20.0), ("marba", "capa", a("MARBA/media3.mov"), 30.5),
    ("burguer-week", "capa", a("burguer week/Burguer Week.mp4"), 70.0), ("embracao", "capa", a("embracao/Embracão.mp4"), 3.0),
    ("monopoly", "capa", a("monopoly/Projeto 3D Monopoly.mp4"), 20.0), ("kiabi", "capa", a("kiabi/KIABI Brasil.mp4"), 9.0),
    # SATA: frames do episódio 1 (vídeo baixado de tridente.ag)
    *[("sata", n, TRI("sata/tridente_portfolio_sata_o_grande_desafio_episodio_1.mp4"), t) for n, t in (("oficina", 99), ("host", 127), ("equipe", 155), ("interior", 184), ("porta-malas", 212), ("seu-batista", 297), ("colagem", 42))],
]

R = "ROKU/image"
IMAGES = [
    *[("roku", f"roku-{n}", a(f"{R}{n}.png")) for n in (129, 134, 131, 143, 142, 140, 98, 70, 81, 79, 92, 91, 104, 86, 95, 96, 78, 90, 88)],
    *[("roku", f"roku-{n}", a(f"{R}{n}.jpeg")) for n in (107, 89, 85, 94)],
    ("roku", "roku-97", a("ROKU/image97.png")),
    ("giraffas", "e-o-bixo", a("GIRAFFAS 2/image10.png")), ("giraffas", "comer-no-giraffas", a("GIRAFFAS 2/image11.png")),
    ("giraffas", "pescocar", a("GIRAFFAS 2/Untitled-1.gif")), ("giraffas", "nem-big", k("image8-30.png")),
    ("giraffas", "vamos-combinar", k("image9-33.png")),
    ("starbucks-dc", "trio", k("image64-151.jpeg")), ("starbucks-dc", "batman", a("starbucks/starbucks3.jpg")),
    ("starbucks-dc", "flash", a("starbucks/starnucks2.jpg")), ("starbucks-dc", "superman", a("starbucks/starnucks3.jpg")),
    ("starbucks-dc", "sim-cafe", a("STARBUCK/FLASH/envato-labs-image-edit.png")),
    ("starbucks-dc", "sim-laptop", a("STARBUCK/FLASH/envato-labs-image-edit (3).png")),
    *[("epson-one-experience", n, a(f"EPSON/{f}")) for n, f in (("real-esferas", "194_IMG_1171.jpg"), ("real-carro", "110_2Y5A0173.jpg"),
        ("real-lounge", "101_2Y5A0160.jpg"), ("real-cinema", "181_IMG_1150.jpg"), ("real-palco", "246_IMG_1229.jpg"),
        ("real-ilhas", "189_IMG_1166.jpg"), ("plenaria", "12_JPG.webp"))],
    ("thinkseg-maio-amarelo", "equipe-ouro", a("thinkseg/014622db-equipemarketing2-768x432-1.jpg")),
    *[("monopoly", n, a(f"monopoly/{n}.png")) for n in ("2", "5", "6", "10", "11", "12", "13")],
    *[("sky-day", n, a(f"sky/{f}")) for n, f in (("kv", "KVSKYDAY-1.jpg"), ("tunel", "tunel-2.jpg"), ("palco", "vista-palco02.jpg"), ("lounge", "top.jpg"))],
    *[("decathlon", n, a(f"decatlon/{f}")) for n, f in (("kv-a", "KV_Decathlon_a.jpg"), ("kv-b", "KV_Decathlon_b.jpg"), ("caixa", "box.jpg"))],
    *[("drogasil", n, a(f"drogasil/{f}")) for n, f in (("kv", "KV-FINAL.jpg"), ("capa-kv", "capa_Drogasil_1.jpg"), ("social", "Facebook-Drogasil_2.jpg"))],
    *[("droga-raia", n, a(f"PORT/{f}")) for n, f in (("sazonal", "KV_Sazonal.jpg"), ("momento", "Momento-8.jpg"), ("health", "KV_Heath.jpg"),
        ("beauty", "KV_Beauty_Estações.jpg"), ("daycare", "KV_Daycare_Dia.jpg"), ("wobbler", "Wobller.png"))],
    ("acucar-guarani", "livro-receitas", a("drogasil/Book.jpg")),  # no acervo está na pasta da Drogasil, mas é peça da Guarani
    *[("acucar-guarani", n, a(f"guarani/{f}")) for n, f in (("bike", "Novo_KV_2018_FILME.jpg"), ("amigas", "Novo_KV_2018_1-1 (1).jpg"),
        ("alimentar", "Novo_KV_2018_6.jpg"), ("amigos", "1-1.jpg"), ("dai", "DAI_É-1024x576.jpg"))],
    *[("accor-apenas-relaxe", n, a(f"accor/2/ACCOR-HOTELS-LAZER-{i}.jpg")) for n, i in (("assinatura", 2), ("leitura", 3), ("familia", 4),
        ("energias", 5), ("aventura", 6), ("praia", 13))],
    *[("kiabi", f"kv-{i}", a(f"kiabi/image{i}.jpeg")) for i in (12, 13, 14, 15, 16)],
    *[("ekko", f"kv-{i}", a(f"Ekko/image{i}.jpeg")) for i in (10, 21, 23, 24, 30, 35)],
    *[("deel", n, a(f"DEEL/{f}")) for n, f in (("kv1", "KV-DEEL1.jpg"), ("kv3", "KV-DEEL3.jpg"), ("kv4", "KV-DEEL4.jpg"), ("kv5", "KV-DEEL5.jpg"))],
    ("deel", "unroll", k("image56-134.jpeg")),
    *[("banco-daycoval", n, k(f)) for n, f in (("arvore", "image21-59.jpeg"), ("render-sala", "image22-61.jpeg"), ("render-terno", "image23-63.jpeg"),
        ("ta-na-mao", "image26-70.jpeg"), ("invest-bike", "image29-76.jpeg"), ("daypay", "image73-169.png"), ("daypay-2", "image75-173.png"))],
    *[("banco-daycoval", n, a(f"bd/{f}")) for n, f in (("foguete", "image4.png"), ("numeros", "image8.jpeg"), ("descubra", "image2.png"))],
    *[("banco-daycoval", n, a(f"conta global/{f}")) for n, f in (("conta-global", "2.png"), ("conta-global-2", "3.png"))],
    *[("byjus", n, k(f)) for n, f in (("kv-menina", "image34-87.png"), ("kv-menino", "image35-89.png"), ("app", "image46-112.png"),
        ("app-2", "image47-114.png"), ("social", "image49-119.png"), ("astronauta", "image45-110.png"), ("skate", "image44-108.png"))],
    *[("embracao", n, a(f"embracao/{f}")) for n, f in (("embracao", "Untitled-1.png"), ("expressoes", "Untitled-12.png"))],
    ("embracao", "parque", a("UCT1AxPfvMhzvcfgFXcKIwIwJE.webp")),
    *[("consorcio-vw", n, k(f)) for n, f in (("amarok", "image120-496.jpeg"), ("estrada", "image123-499.jpeg"), ("id4-rio", "image151-503.jpeg"),
        ("id4", "image141-509.jpeg"), ("virtus", "image98-439.jpeg"), ("nivus", "image101-442.jpeg"), ("tera", "image146-484.jpeg"), ("recarga", "image144-515.jpeg"))],
    *[("marba", n, k(f)) for n, f in (("diferenca", "image7-27.png"),)],
    ("qsaude", "ator", a("qsaude/Untitled-1.gif")),
    # imagens que estavam só no Adobe Portfolio
    ("qsaude", "kv-ator", ADO("qsaude/01.jpg")),
    ("qsaude", "kv-mulher", ADO("qsaude/02.jpeg")),
    ("qsaude", "kv-homem", ADO("qsaude/07.jpeg")),
    ("qsaude", "post-futebol", ADO("qsaude/06.jpg")),
    ("qsaude", "post-taca", ADO("qsaude/05.jpg")),
    ("qsaude", "post-hexa", ADO("qsaude/03.jpg")),
    ("qsaude", "post-torcedor", ADO("qsaude/04.jpg")),
    ("giraffas", "pescocar-kv", ADO("giraffas-pescocudos/01.jpg")),
    ("giraffas", "pescocar-cartaz", ADO("giraffas-pescocudos/05.jpg")),
    ("giraffas", "pescocar-stories", ADO("giraffas-pescocudos/03.jpg")),
    ("giraffas", "pescocar-stories-2", ADO("giraffas-pescocudos/02.jpg")),
    ("giraffas", "prato-cheio", ADO("giraffas/02.jpg")),
    ("giraffas", "prato-cheio-2", ADO("giraffas/01.jpg")),
    ("giraffas", "prato-cheio-3", ADO("giraffas/03.jpg")),
    ("banco-daycoval", "relacionamento-kv", ADO("daycoval-relacionamento/01.jpg")),
    ("banco-daycoval", "relacionamento-kv-2", ADO("daycoval-relacionamento/02.jpg")),
    ("banco-daycoval", "conta-global-kv", ADO("conta-global/01.jpeg")),
    ("drogasil", "carrossel", ADO("drogasil/03.jpg")),
    ("droga-raia", "kv-raia", ADO("droga-raia/01.jpg")),
    ("accor-apenas-relaxe", "banners", ADO("accor-apenas-relaxe/08.jpg")),
    ("accor-apenas-relaxe", "folder", ADO("accor-apenas-relaxe/05.jpg")),
    ("accor-apenas-relaxe", "book", ADO("accor-apenas-relaxe/07.jpg")),
    ("accor-apenas-relaxe", "book-mercure", ADO("accor-apenas-relaxe/06.jpg")),
    ("byjus", "celulares", ADO("byjus/02.png")),
    ("roku", "celulares", ADO("roku/08.png")),
    ("sata", "kv", ADO("sata/01.jpg")),
    ("acucar-guarani", "post-bike", ADO("acucar-guarani/04.jpg")),
    ("acucar-guarani", "post-social", ADO("acucar-guarani/05.jpg")),
    ("epson-one-experience", "logo", ADO("epson/02.jpg")),
    ("epson-one-experience", "premio-caio", ADO("epson/01.jpg")),
    # Keynote R_: trabalhos que faltavam no site
    ("electrolux", "kv", k("image58-138.jpeg")), ("electrolux", "assinatura", k("image59-140.png")), ("super-geeks", "kv", k("image51-123.jpeg")),
    ("embracon-upgrade", "suv", k("image65-153.jpeg")), ("embracon-upgrade", "casa", k("image66-155.jpeg")), ("embracon-upgrade", "red-friday", k("image69-161.jpeg")),
    ("certisign", "kv-1", k("image70-163.jpeg")), ("certisign", "kv-2", k("image71-165.jpeg")), ("certisign", "kv-3", k("image72-167.jpeg")), ("tele-sena", "natal", k("image17-49.png")),
]

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: print("ERRO", " ".join(cmd)[:200], r.stderr[-400:])

def out(case, name):
    d = os.path.join(OUT, case); os.makedirs(d, exist_ok=True); return os.path.join(d, name)

def skip(p): return os.path.exists(p) and not FORCE

def film(case, id, src, crf, capa=1.5):  # capa: segundo do filme usado como pôster
    o = out(case, f"{id}.mp4")
    if not skip(o):  # mantém a proporção original; limita a 1920 de largura; som preservado
        run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", src, "-vf", "scale='min(1920,iw)':-2,format=yuv420p",
             "-c:v", "libx264", "-preset", "slow", "-crf", str(crf), "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", o])
    p = out(case, f"{id}-poster.jpg")
    if not skip(p):
        run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-ss", str(capa), "-i", src, "-frames:v", "1", "-vf", "scale='min(1600,iw)':-2", "-q:v", "4", p])

def loop(case, id, src, ss, dur):
    for w, suf in ((1280, ""), (720, "-sm")):
        o = out(case, f"{id}{suf}.mp4")
        if skip(o): continue
        run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-ss", str(ss), "-t", str(dur), "-i", src, "-an",
             "-vf", f"scale='min({w},iw)':-2,format=yuv420p", "-c:v", "libx264", "-preset", "slow", "-crf", "27",
             "-movflags", "+faststart", o])

def still(case, id, src, t):
    o = out(case, f"{id}.webp")
    if skip(o): return
    tmp = o + ".png"
    run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-ss", str(t), "-i", src, "-frames:v", "1", tmp])
    run(["cwebp", "-quiet", "-q", "82", "-resize", "1920", "0", tmp, "-o", o]) if _w(tmp) > 1920 else run(["cwebp", "-quiet", "-q", "82", tmp, "-o", o])
    os.remove(tmp)

def _w(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width", "-of", "csv=p=0", p], capture_output=True, text=True)
    return int(r.stdout.strip() or 0)

def image(case, id, src):
    o = out(case, f"{id}.webp")
    if skip(o): return
    tmp = o + ".png"
    run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-i", src, "-frames:v", "1", "-vf", "scale='min(2000,iw)':-2", tmp])
    run(["cwebp", "-quiet", "-q", "84", tmp, "-o", o]); os.remove(tmp)

def hero():
    """Abertura: cortes no movimento – tudo que sobe, arremessa ou voa no acervo."""
    # ordem "ritmo de linguagens": abre no rugby da Accor, como a seleção da home
    cuts = [(PIS, 1.6, 1.2), (PIS, 3.8, 1.3), (OSC, 0.0, 1.6), (OSC, 10.0, 1.0), (OSC, 11.0, 1.2), (POR, 4.6, 1.3),
            (CAF, 23.0, 1.7), (S10, 33.0, 1.4), (OSC, 14.0, 1.1)]
    for name, w, h in (("hero", 1280, 720), ("hero-vertical", 540, 960)):
        o = out("abertura", f"{name}.mp4")
        if skip(o): continue
        ins, fil = [], []
        for i, (src, ss, d) in enumerate(cuts):
            ins += ["-ss", str(ss), "-t", str(d), "-i", src]
            fil.append(f"[{i}:v]scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},setsar=1,fps=25,format=yuv420p[v{i}]")
        fil.append("".join(f"[v{i}]" for i in range(len(cuts))) + f"concat=n={len(cuts)}:v=1:a=0[v]")
        run(["ffmpeg", "-v", "error", "-nostdin", "-y", *ins, "-filter_complex", ";".join(fil), "-map", "[v]", "-an",
             "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-movflags", "+faststart", o])
    p = out("abertura", "hero-poster.jpg")
    if not skip(p): run(["ffmpeg", "-v", "error", "-nostdin", "-y", "-ss", "1.7", "-i", PIS, "-frames:v", "1", "-q:v", "3", p])

if __name__ == "__main__":
    jobs = [(film, f) for f in FILMS] + [(loop, l) for l in LOOPS] + [(still, s) for s in STILLS] + [(image, i) for i in IMAGES]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda j: j[0](*j[1]), jobs))
    hero()
    print("ok", len(jobs) + 1, "itens")
