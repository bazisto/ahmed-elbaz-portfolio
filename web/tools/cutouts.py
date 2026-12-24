"""Lift the owner's banner and cover objects off their black ground.

The supplied files are flat pictures on pure black, without transparency.
The ground is found from the borders, so dark parts inside an object stay
solid. Along the edge the colour is divided by its coverage. Over black the
result is the original picture, and over a moving background it has no fringe.

    python -P web/tools/cutouts.py <supplied folder> <output folder> [name ...]
"""
import sys, pathlib
import numpy as np
from PIL import Image
from scipy import ndimage as nd

Image.MAX_IMAGE_PIXELS = None

# name: file, box in the source, how the black inside the object is read.
#   open   closed black areas larger than this many pixels are see-through
#   wire   from this share of the width on, light itself is the coverage
#   corner the object runs off the right and bottom; gaps this narrow stay solid
OBJECTS = {
    'logo-design': ('01-Brand-Design/01-Logo-Design', (2304, 0, 1536, 1024), dict(open=1500, thin=1)),
    'visual-identity': ('01-Brand-Design/02-Visual-Identity', (2382, 147, 1340, 906), {}),
    'brand-guidelines': ('01-Brand-Design/03-Brand-Guidelines', (2505, 133, 1250, 934), {}),
    'stationery': ('01-Brand-Design/04-Stationery', (2370, 92, 1340, 1016), {}),
    'art-direction': ('02-Social-Media/01-Art-Direction', (2412, 85, 1320, 1030), {}),
    'campaigns': ('02-Social-Media/02-Campaigns', (2354, 80, 1352, 1040), {}),
    'social-posts': ('02-Social-Media/03-Social-Posts', (2488, 75, 1164, 1050), {}),
    'carousels': ('02-Social-Media/04-Carousels', (2280, 144, 1460, 913), {}),
    'stories': ('02-Social-Media/05-Stories', (2446, 50, 989, 1100), {}),
    'video-editing': ('03-Video-and-3D/01-Video-Editing', (2395, 103, 1445, 994), dict(open=9000)),
    'motion-graphics': ('03-Video-and-3D/02-Motion-Graphics', (2495, 125, 1270, 950), dict(open=900, thin=1)),
    '3d-design': ('03-Video-and-3D/03-3D-Design', (2310, 70, 1420, 1060), dict(open=60)),
    '3d-animation': ('03-Video-and-3D/04-3D-Animation', (2360, 138, 1420, 924), dict(wire=.545)),
    'booth-design': ('03-Video-and-3D/05-Booth-Design', (2345, 136, 1400, 928), {}),
    'packaging': ('04-Print-Design/01-Packaging', (2453, 65, 1154, 1070), {}),
    'gift-boxes': ('04-Print-Design/02-Gift-Boxes', (2328, 70, 1394, 1060), {}),
    'die-cuts': ('04-Print-Design/03-Die-Cuts', (2306, 75, 1389, 1050), dict(open=9000)),
    'stickers': ('04-Print-Design/04-Stickers', (2301, 70, 1358, 1060), {}),
    'paper-bags': ('04-Print-Design/05-Paper-Bags', (2407, 65, 1247, 1070), dict(open=5000)),
    'cover-brand': ('Branding-Section-4K.png', (1740, 60, 2100, 2040), dict(open=9000)),
    'cover-social': ('Social-Media-Section-4K.png', (1740, 0, 2100, 2160), dict(corner=7)),
    'cover-print': ('Print-Design-Section-4K.png', (1740, 60, 2100, 2100), dict(open=14000)),
}

def matte(rgb, open=0, wire=0, thin=0, corner=0):
    a = rgb.astype(np.float32)
    peak = a.max(2)
    lab, _ = nd.label(peak <= 9)
    sides = [lab[0], lab[:, 0]] + ([] if corner else [lab[-1], lab[:, -1]])
    edge = np.unique(np.concatenate(sides))
    keep = {int(i) for i in edge if i}
    if open:
        size = np.bincount(lab.ravel())
        mean = nd.mean(peak, lab, np.arange(size.size))
        keep |= {i for i in range(1, size.size) if size[i] > open and mean[i] < 2.2}
    out = np.isin(lab, list(keep))
    if corner:
        core = nd.binary_erosion(out, iterations=corner, border_value=1)
        lab, _ = nd.label(core)
        core = np.isin(lab, [i for i in np.unique(np.concatenate([lab[0], lab[:, 0]])) if i])
        out &= nd.binary_dilation(core, iterations=corner + 2)
    elif not thin:
        out = nd.binary_opening(out)
    dist = nd.distance_transform_edt(~out)
    local = nd.maximum_filter(peak, 9)
    cover = np.clip(peak / np.maximum(local, 26), 0, 1)
    alpha = np.where(out, 0, np.maximum(cover * np.clip(dist, 0, 1), np.clip((dist - .5) / 3, 0, 1)))
    if wire:
        light = np.clip(peak / 150, 0, 1)
        x = np.linspace(0, 1, a.shape[1])[None]
        alpha = np.where((x > wire) & (nd.uniform_filter(peak, 41) < 64), np.minimum(alpha, light), alpha)
    colour = np.clip(a / np.maximum(alpha, 1/255)[..., None], 0, 255)
    colour[alpha <= 0] = 0
    return np.dstack([colour, alpha * 255]).round().astype(np.uint8)

def work(src, out, name):
    path, (x, y, w, h), how = OBJECTS[name]
    file = src / path if path.endswith('.png') else src / path / f'{path.split("/")[-1]}-4K.png'
    im = Image.open(file).convert('RGB').crop((x, y, min(3840, x + w), y + h))
    rgba = Image.fromarray(matte(np.asarray(im), **how), 'RGBA')
    rgba = rgba.crop(rgba.getchannel('A').point(lambda v: 255 if v > 14 else 0).getbbox())
    width = 1800 if name.startswith('cover') else 1400
    if rgba.width > width:
        rgba = rgba.resize((width, round(rgba.height * width / rgba.width)), Image.LANCZOS)
    rgba.save(out / f'{name}.png', compress_level=3)
    return name, rgba.size

if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    src, out = map(pathlib.Path, sys.argv[1:3])
    out.mkdir(parents=True, exist_ok=True)
    with ProcessPoolExecutor(6) as pool:
        for f in [pool.submit(work, src, out, n) for n in sys.argv[3:] or OBJECTS]:
            print(*f.result())
