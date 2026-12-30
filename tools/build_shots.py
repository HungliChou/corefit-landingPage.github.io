#!/usr/bin/env python3
"""從 App 模擬器原圖（1320×2868）產生官網的介面圖。
用法：python tools/build_shots.py <原圖資料夾> [zh|en ...]      需要 Pillow。
原圖資料夾：{zh,en}_*.png 與 tour_{zh,en}/*.png（拍法見 README「媒體素材」）。
產出 public/media/ui-*、public/media/app-*、public/coach/media/c*，並印出 ui 圖 1x 高度（要和 components/Story.tsx 的 UI_H 一致）。
"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont

RAW = pathlib.Path(sys.argv[1]).expanduser()
LANGS = sys.argv[2:] or ['zh', 'en']
PUB = pathlib.Path(__file__).resolve().parent.parent / 'public'
FONT = str(pathlib.Path.home() / 'uip/wt-store/fonts/MonaSans-600.ttf')

# 首頁功能卡：名稱 → (原圖, 裁切框)。值是 dict 時中英文分開。
UI = {
    'plan': ('{l}_evolving', (0, 360, 1320, 1130)),
    'setup': ('{l}_setup', {'zh': (38, 1065, 1282, 1815), 'en': (38, 1220, 1282, 1970)}),
    'checkin': ('{l}_checkin', {'zh': (38, 1335, 1282, 2235), 'en': (38, 1560, 1282, 2460)}),
    'smartfill': ('{l}_smart_list', (46, 1190, 1310, 2300)),
    'logging': ('{l}_live', (20, 940, 1300, 1810)),
    'swap': ('{l}_swap', {'zh': (38, 1020, 1282, 2140), 'en': (38, 1078, 1282, 2198)}),
    'fatigue': ('tour_{l}/rd_personal', (46, 1600, 1274, 2540)),
    'demo': ('{l}_detail_CH00000012_0', (0, 332, 1320, 1226)),
    'metrics': ('{l}_metrics_chart0', (0, 1860, 1320, 2868)),
}
# 分享圖（tools/og.html）用：整個手機畫面
APP = {'plan': '{l}_evolving', 'demo': '{l}_detail_CH00000012_0'}
# 教練頁：卡片編號 → (原圖, 從原圖的哪個高度開始露出)
COACH = {
    1: ('tour_{l}/tm_team_list', 190),
    2: ('tour_{l}/as_config_team', 190),
    3: ('tour_{l}/tp_matrix', 1090),
    4: ('tour_{l}/tp_overview', 1290),
    5: ('tour_{l}/tp_analytics', 190),
    6: ('tour_{l}/tp_calendar', 190),
    7: ('tour_{l}/as_team_edit__pick', 920),
    8: ('tour_{l}/sp_analytics', 190),
    9: ('tour_{l}/st_packages', 190),
}


def has(p, l):
    ok = (RAW / (p.format(l=l) + '.png')).exists()
    if not ok:
        print('缺原圖，跳過：', p.format(l=l))
    return ok


def src(p, l):
    return Image.open(RAW / (p.format(l=l) + '.png')).convert('RGB')


def status_bar(im):
    """模擬器原圖沒有狀態列：補上動態島、9:41、訊號、Wi-Fi、電池。"""
    s = 2
    ov = Image.new('RGBA', (1320 * s, 186 * s), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    w = (255, 255, 255, 255)
    d.rounded_rectangle([471 * s, 42 * s, 849 * s, 153 * s], 56 * s, fill=(0, 0, 0, 255))
    d.text((238 * s, 97 * s), '9:41', font=ImageFont.truetype(FONT, 54 * s), fill=w, anchor='mm')
    for i in range(4):
        d.rounded_rectangle([(985 + i * 15) * s, (100 - i * 8) * s, (995 + i * 15) * s, 116 * s], 3 * s, fill=w)
    cx, cy = 1085 * s, 116 * s
    for r, t in ((38, 8), (25, 8)):
        d.arc([cx - r * s, cy - r * s, cx + r * s, cy + r * s], 226, 314, fill=w, width=t * s)
    d.pieslice([cx - 13 * s, cy - 13 * s, cx + 13 * s, cy + 13 * s], 226, 314, fill=w)
    d.rounded_rectangle([1136 * s, 80 * s, 1206 * s, 116 * s], 11 * s, outline=(255, 255, 255, 120), width=3 * s)
    d.rounded_rectangle([1141 * s, 85 * s, 1201 * s, 111 * s], 7 * s, fill=w)
    ov = ov.resize((1320, 186), Image.LANCZOS)
    im.paste(ov, (0, 0), ov)
    return im


def fit(im, w):
    return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)


def coach_card(im, top):
    """深灰底、手機畫面從下緣露出去；不傾斜、不加彩色背景。"""
    s, W, H = 2, 720, 949
    pw, x, y = 612, 54, 48
    shot = fit(im.crop((0, top, 1320, 2868)), pw * s)
    card = Image.new('RGB', (W * s, H * s), (27, 27, 30))
    mask = Image.new('L', (pw * s, (H + 80) * s), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, pw * s - 1, (H + 80) * s], 34 * s, fill=255)
    layer = Image.new('RGB', mask.size, (0, 0, 0))
    layer.paste(shot, (0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([0, 0, pw * s - 1, (H + 80) * s], 34 * s, outline=(62, 62, 66), width=2 * s)
    card.paste(layer, (x * s, y * s), mask)
    return card.resize((W, H), Image.LANCZOS)


for l in LANGS:
    heights = {}
    for name, (p, box) in UI.items():
        if not has(p, l): continue
        box = box[l] if isinstance(box, dict) else box
        big = fit(src(p, l).crop(box), 800)
        big = big.crop((0, 0, 800, big.height // 2 * 2))
        big.save(PUB / f'media/ui-{l}-{name}@2x.webp', quality=84, method=6)
        fit(big, 400).save(PUB / f'media/ui-{l}-{name}.webp', quality=84, method=6)
        heights[name] = big.height // 2
    for name, p in APP.items():
        if not has(p, l): continue
        fit(status_bar(src(p, l)), 640).save(PUB / f'media/app-{l}-{name}.webp', quality=86, method=6)
    for n, (p, top) in COACH.items():
        if not has(p, l): continue
        top = top[l] if isinstance(top, dict) else top
        coach_card(src(p, l), top).save(PUB / f'coach/media/c{n}-{l}.webp', quality=86, method=6)
    print(l, heights)
