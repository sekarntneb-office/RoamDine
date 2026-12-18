from PIL import Image, ImageDraw, ImageFont
import math, os
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'frontend', 'public', 'img')
EM = ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf', 109)
FB = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
cache = {}
def emoji(ch, size):
    k = (ch, size)
    if k not in cache:
        im = Image.new('RGBA', (140, 130), (0, 0, 0, 0)); ImageDraw.Draw(im).text((0, 0), ch, font=EM, embedded_color=True)
        im = im.crop(im.getbbox()); s = size / max(im.size)
        cache[k] = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    return cache[k]
def grad(w, h, c1, c2):
    m = Image.linear_gradient('L').resize((w, h))
    return Image.composite(Image.new('RGB', (w, h), c2), Image.new('RGB', (w, h), c1), m).convert('RGBA')

def kolam(d, w, h, col):
    s = max(14, w // 30)
    for x in range(s, w, s):
        for y in (s // 2 + 2, h - s // 2 - 2):
            d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=col)
            if (x // s) % 2: d.polygon([(x - s // 2, y), (x, y - 5), (x + s // 2, y), (x, y + 5)], outline=col)
    for y in range(s, h, s):
        for x in (s // 2 + 2, w - s // 2 - 2): d.ellipse((x - 2, y - 2, x + 2, y + 2), fill=col)
def gopuram(d, cx, by, sc, col, dark):
    y = by
    for i in range(7):
        tw = (190 - i * 24) * sc; th = 30 * sc
        d.rectangle((cx - tw / 2, y - th, cx + tw / 2, y), fill=col)
        for j in range(-2, 3):
            if abs(j * 26 * sc) < tw / 2 - 8 * sc: d.rectangle((cx + j * 26 * sc - 5 * sc, y - th + 8 * sc, cx + j * 26 * sc + 5 * sc, y - 8 * sc), fill=dark)
        y -= th
    d.polygon([(cx - 22 * sc, y), (cx, y - 34 * sc), (cx + 22 * sc, y)], fill=col)
    for k in (-1, 0, 1): d.ellipse((cx + k * 14 * sc - 4 * sc, y - 44 * sc, cx + k * 14 * sc + 4 * sc, y - 36 * sc), fill=col)
def mandala(d, cx, cy, r, col):
    for k, rr in enumerate((r, r * .8, r * .55, r * .3)): d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=col, width=2)
    for a in range(0, 360, 20):
        x, y = cx + r * .9 * math.cos(math.radians(a)), cy + r * .9 * math.sin(math.radians(a)); d.ellipse((x - 5, y - 5, x + 5, y + 5), outline=col, width=2)
        d.line((cx + r * .3 * math.cos(math.radians(a)), cy + r * .3 * math.sin(math.radians(a)), x, y), fill=col, width=1)
def lanterns(d, w, t, sc):
    for i, x in enumerate((.12, .3, .7, .88)):
        cx = w * x + math.sin(2 * math.pi * (t + i * .25)) * 5 * sc; ln = (40 + (i % 2) * 30) * sc
        d.line((cx, 0, cx, ln), fill=(255, 215, 120, 255), width=2)
        d.ellipse((cx - 22 * sc, ln, cx + 22 * sc, ln + 36 * sc), fill=(215, 30, 30, 255), outline=(255, 205, 90, 255), width=2)
        d.rectangle((cx - 9 * sc, ln - 4 * sc, cx + 9 * sc, ln + 2 * sc), fill=(255, 205, 90, 255)); d.line((cx, ln + 36 * sc, cx, ln + 56 * sc), fill=(255, 205, 90, 255), width=3)
def checker(d, w, h, sc):
    s = int(34 * sc); y0 = int(h * .66)
    for r in range((h - y0) // s + 1):
        for c in range(w // s + 2):
            if (r + c) % 2 == 0: d.rectangle((c * s, y0 + r * s, c * s + s, y0 + r * s + s), fill=(255, 255, 255, 60))
def stripes(d, w, h):
    for x in range(-h, w, 60): d.polygon([(x, h), (x + 30, h), (x + 30 + h, 0), (x + h, 0)], fill=(255, 255, 255, 40))

T = {
 'tn-meals': dict(pal=[((14, 84, 50), (6, 40, 28)), ((22, 101, 52), (10, 52, 35)), ((30, 110, 70), (10, 55, 40))], cap='SOUTH INDIAN  ·  MADURAI MEALS', deco='gopuram',
   items=[('🍛', .5, .62, 170, 0), ('🥥', .17, .72, 74, .3), ('🍌', .83, .72, 78, .6), ('🥘', .3, .8, 64, .15), ('🌶️', .72, .82, 52, .45)], steam=(.5, .5)),
 'tn-cafe': dict(pal=[((120, 76, 44), (48, 28, 16)), ((150, 100, 60), (66, 40, 24)), ((96, 62, 40), (36, 22, 14))], cap='FILTER KAAPI  ·  TAMIL CAFE', deco='kolam',
   items=[('☕', .5, .6, 170, 0), ('🥤', .2, .7, 84, .3), ('🍩', .8, .72, 76, .6), ('🍪', .34, .84, 56, .2), ('🥐', .68, .84, 62, .5)], steam=(.5, .46)),
 'in-curry': dict(pal=[((186, 74, 22), (92, 26, 16)), ((150, 40, 30), (70, 15, 15)), ((196, 116, 24), (104, 52, 12))], cap='NORTH INDIAN  ·  TANDOOR & CURRY', deco='mandala',
   items=[('🍛', .5, .62, 170, 0), ('🍗', .2, .7, 80, .3), ('🫓', .8, .72, 80, .6), ('🧆', .34, .84, 56, .2), ('🌶️', .68, .84, 54, .5)], steam=(.5, .5)),
 'cn': dict(pal=[((168, 22, 28), (52, 8, 12)), ((130, 14, 20), (30, 6, 8)), ((190, 40, 20), (60, 10, 10))], cap='INDO-CHINESE  ·  WOK & NOODLES', deco='lanterns',
   items=[('🍜', .5, .64, 170, 0), ('🥡', .2, .72, 80, .3), ('🥟', .8, .74, 70, .6), ('🥢', .34, .86, 56, .2), ('🌶️', .68, .86, 52, .5)], steam=(.5, .52)),
 'it': dict(pal=[((200, 94, 52), (112, 42, 26)), ((164, 72, 42), (84, 32, 20)), ((206, 126, 64), (122, 58, 32))], cap='ITALIAN  ·  WITH A DESI TWIST', deco='checker',
   items=[('🍕', .5, .6, 170, 0), ('🍝', .2, .72, 84, .3), ('🧀', .8, .72, 70, .6), ('🍅', .34, .86, 54, .2), ('🌶️', .68, .86, 52, .5)], steam=(.2, .6)),
 'ff': dict(pal=[((252, 192, 30), (212, 62, 30)), ((255, 160, 30), (200, 40, 40)), ((240, 204, 40), (204, 84, 30))], cap='STREET-STYLE FAST FOOD', deco='stripes',
   items=[('🍔', .5, .6, 170, 0), ('🍟', .2, .7, 84, .3), ('🥤', .8, .7, 80, .6), ('🌯', .34, .86, 62, .2), ('🌶️', .68, .86, 50, .5)], steam=None),
}
def scene(name, var, W=640, H=420, t=0.0, caption=True):
    th = T[name]; sc = W / 640; c1, c2 = th['pal'][var % 3]
    im = grad(W, H, c1, c2); ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); gold = (255, 214, 120, 170)
    dc = th['deco']
    if dc == 'gopuram': gopuram(d, W * (.5 if var != 1 else .72), H * .56, 1.25 * sc, (212, 170, 70, 150), (20, 60, 40, 255)); kolam(d, W, H, gold)
    elif dc == 'kolam': kolam(d, W, H, gold); [d.ellipse((W * .5 - r * sc, H * .55 - r * sc, W * .5 + r * sc, H * .55 + r * sc), outline=(255, 214, 120, 60), width=3) for r in (150, 195)]
    elif dc == 'mandala': mandala(d, W * .5, H * .55, 190 * sc, (255, 220, 140, 90)); kolam(d, W, H, gold)
    elif dc == 'lanterns': lanterns(d, W, t, sc)
    elif dc == 'checker': checker(d, W, H, sc)
    elif dc == 'stripes': stripes(d, W, H)
    im = Image.alpha_composite(im, ov)
    items = list(th['items'])
    if var == 2: items = [(e, 1 - x, y, s, p) for e, x, y, s, p in items[:1]] + items[1:]
    if var == 1: items = [items[0]] + [(e, 1 - x, y, s, p) for e, x, y, s, p in items[1:]]
    ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
    cx, cy, cs = items[0][1] * W, items[0][2] * H, items[0][3] * sc
    d.ellipse((cx - cs * .95, cy + cs * .12, cx + cs * .95, cy + cs * .72), fill=(0, 0, 0, 70)); d.ellipse((cx - cs * .9, cy + cs * .02, cx + cs * .9, cy + cs * .62), fill=(255, 250, 240, 235), outline=(255, 214, 120, 255), width=3)
    im = Image.alpha_composite(im, ov)
    for e, x, y, s, p in items:
        e_im = emoji(e, int(s * sc)); bob = math.sin(2 * math.pi * (t + p)) * 7 * sc; im.alpha_composite(e_im, (int(x * W - e_im.width / 2), int(y * H - e_im.height / 2 + bob)))
    if th['steam']:
        ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); sx, sy = th['steam'][0] * W, th['steam'][1] * H
        for k in range(4):
            p = (t + k / 4) % 1; x = sx + (k - 1.5) * 26 * sc + math.sin(p * 7 + k) * 9 * sc; y = sy - p * 110 * sc; r = (9 + p * 16) * sc
            d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, int(150 * (1 - p))))
        im = Image.alpha_composite(im, ov)
    if caption:
        f = ImageFont.truetype(FB, int(19 * sc)); ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(ov); tw = d.textlength(th['cap'], font=f)
        d.rounded_rectangle((16 * sc, H - 50 * sc, 16 * sc + tw + 28 * sc, H - 14 * sc), radius=18 * sc, fill=(20, 14, 8, 170)); d.text((30 * sc, H - 45 * sc), th['cap'], font=f, fill=(255, 232, 170, 255))
        im = Image.alpha_composite(im, ov)
    return im.convert('RGB')
def gif(path, name, var, W, H, caption, n=14):
    fr = [scene(name, var, W, H, i / n, caption) for i in range(n)]; pal = fr[0].quantize(128, dither=Image.Dither.NONE)
    fr = [pal] + [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in fr[1:]]
    fr[0].save(path, save_all=True, append_images=fr[1:], duration=90, loop=0, optimize=True, disposal=2)
for name in T:
    for v in range(3): scene(name, v).save(f'{OUT}/{name}-{v + 1}.jpg', quality=82)
    gif(f'{OUT}/{name}.gif', name, 0, 480, 320, True)
for cat, th in {'indian': 'in-curry', 'chinese': 'cn', 'italian': 'it', 'fastfood': 'ff', 'southindian': 'tn-meals'}.items(): gif(f'{OUT}/cat-{cat}.gif', th, 1, 360, 240, False)
print(sorted(os.listdir(OUT)))
