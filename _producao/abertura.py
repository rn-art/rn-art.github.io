#!/usr/bin/env python3
# Abertura: a montagem original, na ordem original, sem os dois trechos do rugby (pedido do Renan em 2026-12-15).
# A versão com Roku, Oscar, Starbucks e Decathlon (peças paradas com zoom) está no commit f88f3b7.
# uso, na raiz do projeto: python3 _producao/abertura.py h 29 30 && python3 _producao/abertura.py v 30
# grava em media/abertura/ (vídeos e showreel.json); os pôsteres são o primeiro quadro de cada vídeo
# plano: (case, rótulo, arquivo, início s | None = peça parada, quadros a 30 fps, recorte 16:9, recorte 9:16, zoom da peça parada)
import subprocess, sys, json
M, O = 'media/', 'media/abertura/'
VW, GI, EQ, RO = ('consorcio-vw', 'Consórcio Volkswagen — Vire a chave'), ('giraffas', 'Giraffas — Nem Big, nem King'), ('eqi', 'EQI Investimentos — Precisão em cada escolha'), ('roku', 'Roku — Oi, eu sou o Roky')
OS, CA = ('embracon-melhor-lance', 'Embracon — Oscar Schmidt'), ('embracon-cafu', 'Embracon — Cafu, é sempre o melhor lance')
TH, MU, EP, TS = ('thinkseg-maio-amarelo', 'Thinkseg — Maio Amarelo'), ('multi', 'Multi — Multi H 5G'), ('epson-one-experience', 'Epson — One Experience'), ('tele-sena', 'Tele Sena — Super Porquinho')
SB, DE = ('starbucks-dc', 'Starbucks × DC — Um café para cada herói'), ('decathlon', 'Decathlon — Adote um esporte')
P = [
  (TH, 'thinkseg-maio-amarelo/maio-amarelo.mp4', 23.85, 33, '948:534:200:94', '300:534:515:94', 0),
  (TH, 'thinkseg-maio-amarelo/maio-amarelo.mp4', 25.85, 24, '948:534:80:94', '300:534:397:94', 0),
  (MU, 'multi/lancamento.mp4', 1.30, 54, None, '405:720:430:0', 0),
  (CA, 'embracon-cafu/cafu-15.mp4', 3.57, 25, '1627:915:293:165', '514:914:1290:165', 0),
  (CA, 'embracon-cafu/cafu-15.mp4', 4.41, 20, None, '540:960:480:120', 0),
  (EQ, 'eqi/cirque.mp4', 13.60, 51, None, '608:1080:720:0', 0),
  (GI, 'giraffas/nem-big-nem-king.mp4', 0.25, 60, '1680:945:120:132', '608:1080:130:0', 0),
  (EP, 'epson-one-experience/highlights.mp4', 23.80, 34, '1120:630:0:40', '405:720:290:0', 0),
  (EP, 'epson-one-experience/highlights.mp4', 129.05, 35, None, '405:720:358:0', 0),
  (TS, 'tele-sena/super-porquinho.mp4', 148.47, 48, '1080:608:0:150', '608:1080:230:0', 0),
  (VW, 'consorcio-vw/vire-a-chave.mp4', 8.75, 60, '1449:815:236:110', '458:815:385:110', 0),
  (TH, 'thinkseg-maio-amarelo/maio-amarelo.mp4', 86.96, 54, '948:534:166:94', '300:534:560:94', 0),
]
if len(sys.argv) > 4: P = [p for p in P if p[0][0] in sys.argv[4].split(',')]  # só alguns cases, para conferir
modo, crf = sys.argv[1], sys.argv[2]; crfsm = sys.argv[3] if len(sys.argv) > 3 else crf
W, H = (1920, 1080) if modo == 'h' else (720, 1280)
ins, g, lab, total, cortes = [], '', '', 0, []
for i, ((case, rot), arq, t0, n, ch, cv, z) in enumerate(P):
    if isinstance(t0, tuple): t0 = t0[modo == 'v']  # (horizontal, vertical): no celular o letreiro do filme não cabe
    c = ch if modo == 'h' else cv; cf = f'crop={c},' if c else ''
    if t0 is None:
        ins += ['-loop', '1', '-framerate', '30', '-t', str(n / 30 + .3), '-i', M + arq]
        zf = f"1+0.05*on/{n}" if z > 0 else f"1.05-0.05*on/{n}"
        # peça parada: amplia 2x antes do zoom para o movimento não tremer
        g += f"[{i}:v]{cf}scale={W*2}:{H*2}:flags=lanczos,zoompan=z='{zf}':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s={W}x{H}:fps=30,setsar=1,trim=end_frame={n},setpts=PTS-STARTPTS,format=yuv420p[v{i}];"
    else:
        ins += ['-ss', str(t0), '-t', str(n / 30 + .3), '-i', M + arq]
        g += f"[{i}:v]{cf}scale={W}:{H}:flags=lanczos,setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=0.5,trim=end_frame={n},setpts=PTS-STARTPTS,format=yuv420p[v{i}];"
    lab += f'[v{i}]'; total += n
    if cortes and cortes[-1]['case'] == case: cortes[-1]['ate'] = round(total / 30, 2)
    else: cortes.append({'ate': round(total / 30, 2), 'case': case, 'rotulo': rot})
enc = '-c:v libx264 -profile:v high -pix_fmt yuv420p -preset veryslow -r 30 -an -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart'.split()
cmd = ['ffmpeg', '-v', 'error', '-y'] + ins
if modo == 'h':
    g += f"{lab}concat=n={len(P)}:v=1:a=0,split[a][b];[b]scale=960:540:flags=lanczos[s]"
    cmd += ['-filter_complex', g, '-map', '[a]'] + enc + ['-crf', crf, O + 'showreel.mp4', '-map', '[s]'] + enc + ['-crf', crfsm, O + 'showreel-sm.mp4']
else:
    g += f"{lab}concat=n={len(P)}:v=1:a=0[a]"
    cmd += ['-filter_complex', g, '-map', '[a]'] + enc + ['-crf', crf, O + 'showreel-v.mp4']
subprocess.run(cmd, check=True)
v = O + ('showreel.mp4' if modo == 'h' else 'showreel-v.mp4')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', v, '-frames:v', '1', '-q:v', '3', v.replace('.mp4', '').replace('showreel', 'showreel-poster') + '.jpg'], check=True)
cortes[-1]['ate'] = round(total / 30, 2)
open(O + 'showreel.json', 'w').write('[\n' + ',\n'.join('  ' + json.dumps(c, ensure_ascii=False) for c in cortes) + '\n]\n')
print('quadros', total, 'duração', total / 30); print(open(O + 'showreel.json').read())
