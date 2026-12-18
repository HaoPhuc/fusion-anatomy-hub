# Turns the screenshots in shots/ into the guide's pictures in img/: whole shots as JPEG 2000 px wide, the phone
# shots as they are, and crops. A crop is (shot, x0, y0, x1, y1) in CSS px of a shot taken at 2x; the marker and
# label positions in guide.html are in the same CSS px, so a crop that moves takes them with it.
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
S, O = os.path.join(HERE, 'shots'), os.path.join(HERE, 'img')
os.makedirs(O, exist_ok=True)

FULL = ['first', 'run', 'inspect', 'apart', 'sheets', 'showme', 'explode', 'greyscale', 'blueprint', 'hologram', 'voice-ai', 'hand', 'install']
PHONE = ['phone', 'phone-inspect', 'phone-more']
CROPS = {
    'bar': ('apart', 16, 71, 897, 190),         # the part's tools on the tool bar, without the step's caption
    'menu': ('views', 572, 68, 898, 376),       # the view tools and the Views menu
    'tooltip': ('hover', 420, 500, 790, 640),
    'term': ('term', 916, 108, 1272, 245),
    'controls': ('controls', 916, 108, 1272, 640),
    'sources': ('sources', 916, 106, 1272, 345),
    'triad': ('first', 808, 130, 900, 222),
    'hero': ('first', 140, 185, 750, 752),      # the cover: the model with its three names, on the view's ground
    'select': ('select', 140, 215, 750, 455),    # the selected coils on the assembled machine, named
    'selection-tools': ('select', 916, 505, 1272, 595),  # the selected part's card, opened out
    'example': ('example', 916, 340, 1272, 498),  # the worked viewport example in the components list
    'joint': ('joint', 0, 195, 914, 800),        # the view only, under the tools
}
PHOTO = {'select', 'joint'}               # crops with much of the model in them go as JPEG

def shot(n):
    return Image.open(os.path.join(S, f'{n}.png')).convert('RGB')

for n in FULL:
    im = shot(n)
    im.resize((2000, round(im.height * 2000 / im.width)), Image.LANCZOS).save(os.path.join(O, f'{n}.jpg'), quality=86)
for n in PHONE:
    shot(n).save(os.path.join(O, f'{n}.jpg'), quality=88)
for n, (s, x0, y0, x1, y1) in CROPS.items():
    im = shot(s).crop((x0 * 2, y0 * 2, x1 * 2, y1 * 2))
    if n in PHOTO:
        im.save(os.path.join(O, f'{n}-crop.jpg'), quality=86)
    else:
        im.save(os.path.join(O, f'{n}.png'))
print(len(os.listdir(O)), 'pictures in', O)
