"""시험용 사진 만들기 (공개 견본 사진 + 일부러 망친 사진). 실제 개인 사진은 쓰지 않는다."""
import os, sys, datetime as dt, numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy.ndimage import convolve1d
from skimage import data
out = sys.argv[1]; rng = np.random.default_rng(1); now = dt.datetime.now() - dt.timedelta(days=5)
def big(n):
    a = Image.fromarray(getattr(data, n)()).convert('RGB'); k = 600 / max(a.size); a = a.resize((round(a.width*k), round(a.height*k)), Image.LANCZOS) if k < 1 else a
    m = ImageOps.mirror(a); c = Image.new('RGB', (a.width*2, a.height*2))
    c.paste(a, (0, 0)); c.paste(m, (a.width, 0)); c.paste(ImageOps.flip(a), (0, a.height)); c.paste(ImageOps.flip(m), a.size); return c
def save(im, name, sec, d='DCIM/Camera'):
    os.makedirs(f'{out}/{d}', exist_ok=True); e = Image.Exif(); s = (now + dt.timedelta(seconds=sec)).strftime('%Y:%m:%d %H:%M:%S')
    e[306] = s; e.get_ifd(0x8769)[36867] = s; im.save(f'{out}/{d}/{name}.jpg', quality=92, exif=e)
flat = lambda m, s: Image.fromarray((m + rng.normal(0, s, (900, 1200, 3))).clip(0, 255).astype('uint8'))
coffee, cat, coins, rocket, astro = map(big, ['coffee', 'chelsea', 'coins', 'rocket', 'astronaut'])
save(coffee, 'keep_coffee', 0); save(cat, 'keep_cat', 100); save(astro, 'keep_astro', 200)
save(coffee.filter(ImageFilter.GaussianBlur(7)), 'blur_coffee', 300)
save(cat.filter(ImageFilter.GaussianBlur(6)), 'blur_cat', 400)
save(Image.fromarray(convolve1d(np.asarray(coins).astype(float), np.ones(30)/30, axis=1).astype('uint8')), 'blur_shake', 500)
save(flat(130, 2), 'wrong_floor', 600); save(flat(5, 2), 'light_pocket', 700); save(flat(252, 1), 'light_white', 800)
for i in range(3): save(rocket.crop((i*4, i*3, rocket.width-12+i*4, rocket.height-9+i*3)), f'same_{i}', 900+i)
save(astro.resize((1080, 1080)), 'shot_1', 1000, 'DCIM/Screenshots')
