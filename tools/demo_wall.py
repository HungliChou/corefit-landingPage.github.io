"""動作牆（官網「動作示範」區塊下方兩排縮圖）：把一批動作的 3D 縮圖拼成兩條長圖。
用法：python tools/demo_wall.py <App repo 或同結構資料夾> <動作 id 清單.txt> <暫存資料夾>     （需要 Pillow、cwebp、Google Chrome）
清單一行一個「動作 id  位置(0–1)」；前半排第一排，後半排第二排。輸出 public/media/demo-wall-{1,2}.webp。"""
import concurrent.futures as cf, os, subprocess, sys
from PIL import Image, ImageDraw
app, lst, tmp = sys.argv[1:4]
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = HERE + '/../public/media'
S, GAP, R = 264, 20, 28   # 每格邊長、間距、圓角（2x；畫面上 132px）
items = [l.split() for l in open(lst) if l.strip()]
def shot(it):
    f = f'{tmp}/{it[0]}/f0000.png'
    if not os.path.exists(f):
        subprocess.run(['node', HERE + '/record_3d.mjs', app, it[0], f'{tmp}/{it[0]}', 'still'], check=True, stdout=subprocess.DEVNULL, env={**os.environ, 'PAD': '10', 'START_X': it[1]}, timeout=60)
    return Image.open(f).convert('RGB').resize((S, S), Image.LANCZOS)
with cf.ThreadPoolExecutor(4) as ex: pics = list(ex.map(shot, items))
big = Image.new('L', (S * 4, S * 4), 0); ImageDraw.Draw(big).rounded_rectangle((0, 0, S * 4 - 1, S * 4 - 1), R * 4, fill=255); mask = big.resize((S, S), Image.LANCZOS)
half = len(pics) // 2
for n, row in enumerate((pics[:half], pics[half:]), 1):
    im = Image.new('RGBA', (len(row) * (S + GAP) - GAP, S), (0, 0, 0, 0))
    for i, p in enumerate(row): im.paste(p, (i * (S + GAP), 0), mask)
    im.save(f'{tmp}/wall{n}.png'); subprocess.run(['cwebp', '-quiet', '-q', '72', '-m', '6', f'{tmp}/wall{n}.png', '-o', f'{OUT}/demo-wall-{n}.webp'], check=True)
    print(im.size, os.path.getsize(f'{OUT}/demo-wall-{n}.webp'))
