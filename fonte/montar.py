# Monta os assets da apresentação a partir do projeto 3D (~/havaianas-dia-das-maes-2027):
# renders finais, conceitos e artes planificadas de cada peça -> assets/pecas/<id>/*.webp e assets/pecas.js (window.PECAS).
#   python3 fonte/montar.py
import json, os, re, glob
from PIL import Image
RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P3D = os.path.expanduser('~/havaianas-dia-das-maes-2027')
cat = json.load(open(f'{P3D}/fonte/catalogo.json'))
iou = json.load(open(f'{P3D}/renders/iou.json')) if os.path.exists(f'{P3D}/renders/iou.json') else {}


def webp(src, dst, larg, q=82):
    im = Image.open(src)
    im = im.convert('RGBA' if 'A' in im.mode else 'RGB')
    if im.mode == 'RGBA':   # transparência sobre o cinza do estúdio
        fundo = Image.new('RGB', im.size, (232, 233, 235)); fundo.paste(im, mask=im.split()[3]); im = fundo
    if im.width > larg: im = im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS)
    os.makedirs(os.path.dirname(dst), exist_ok=True); im.save(dst, quality=q)
    return f'assets/{os.path.relpath(dst, os.path.join(RAIZ, "assets"))}'


pecas = []
for c in cat:
    i, cod = c['id'], c['codigo']; d = os.path.join(RAIZ, 'assets', 'pecas', i)
    v1 = f'{P3D}/renders/{cod}-v1.png'; v2 = f'{P3D}/renders/{cod}-v2.png'
    if not os.path.exists(v1): print('sem render', cod); continue
    p = {k: c[k] for k in ('id', 'codigo', 'nome', 'canal', 'medidas')}
    p['materiais'] = c.get('materiais', ''); p['funcao'] = c.get('funcao', ''); p['pontos'] = c.get('pontos', [])
    p['v1'] = webp(v1, f'{d}/v1.webp', 1800)
    if os.path.exists(f'{P3D}/renders/{cod}-heroi.png'): p['heroi'] = webp(f'{P3D}/renders/{cod}-heroi.png', f'{d}/heroi.webp', 2200)
    if os.path.exists(v2): p['v2'] = webp(v2, f'{d}/v2.webp', 1800)
    p['conceito'] = webp(f'{P3D}/conceitos/{cod}-conceito.png', f'{d}/conceito.webp', 1600)
    # miniatura sem recorte: a vista inteira encaixada num quadro 4:3 com o cinza do estúdio
    im = Image.open(v1).convert('RGB'); im.thumbnail((640, 480), Image.LANCZOS)
    q = Image.new('RGB', (640, 480), im.getpixel((2, 2))); q.paste(im, ((640 - im.width) // 2, (480 - im.height) // 2))
    q.save(f'{d}/mini.webp', quality=80); p['mini'] = f'assets/pecas/{i}/mini.webp'
    artes = []
    todas = sorted(glob.glob(f'{P3D}/texturas/{cod}_*_chatgpt.png'))
    # mesma face com medidas diferentes (arte refeita): fica só a mais recente
    rec = {}
    for x in todas:
        k = re.sub(r'(-ger)?_\d+x\d+mm_chatgpt\.png$', '', os.path.basename(x))
        if k not in rec or os.path.getmtime(x) > os.path.getmtime(rec[k]): rec[k] = x
    todas = sorted(rec.values())
    nomes = {re.sub(r'_\d+x\d+mm_chatgpt\.png$', '', os.path.basename(x)) for x in todas}
    for f in todas:
        m = re.match(rf'{cod}_(.+?)_(\d+)x(\d+)mm_chatgpt\.png$', os.path.basename(f))
        if not m: continue
        if m.group(1).endswith('-ger') and f'{cod}_{m.group(1)[:-4]}' in nomes: continue   # versão de geração repetida
        face = m.group(1).replace('-ger', '').replace('-', ' ')
        # o verde de recorte do ChatGPT (fundo e vazados) vira transparência: aparece como recorte sobre o cinza
        import numpy as np
        im = Image.open(f).convert('RGBA'); im.thumbnail((1400, 1400)); arr = np.array(im).astype(int)
        verde = (arr[..., 1] > 140) & (arr[..., 1] - arr[..., 0] > 70) & (arr[..., 1] - arr[..., 2] > 70)
        arr[verde, 3] = 0; im = Image.fromarray(arr.astype('uint8'), 'RGBA')
        tmp = f'{d}/_tmp_arte.png'; os.makedirs(d, exist_ok=True); im.save(tmp)
        artes.append({'src': webp(tmp, f'{d}/arte-{m.group(1)}.webp', 1000, 80), 'face': face, 'medida': f'{m.group(2)} × {m.group(3)} mm'})
        os.remove(tmp)
    p['artes'] = artes
    if cod in iou: p['iou'] = iou[cod]
    pecas.append(p)
open(os.path.join(RAIZ, 'assets', 'pecas.js'), 'w').write('window.PECAS=' + json.dumps(pecas, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('peças', len(pecas), [p['codigo'] for p in pecas])
