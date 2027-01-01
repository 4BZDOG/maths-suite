"""Draw the site's icons and share card into static/ (dev only, not part of the build).

    python3 tools/seo-images.py

Re-run after changing the brand colour or wording, then commit the PNGs.
Needs Pillow and the Inter font (falls back to DejaVu Sans).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / 'static'
TEAL = (13, 110, 110)        # --primary-fill, #0d6e6e
TEAL_DARK = (9, 77, 77)
WHITE = (255, 255, 255)
MINT = (191, 235, 230)

# The favicon's radical sign, on a 32-unit grid (same path as static/favicon.svg).
RADICAL = [(7.5, 16.5), (11, 21.5), (15, 9.5), (25, 9.5)]


def font(weight, size):
    for p in (f'/usr/share/fonts/opentype/inter/Inter-{weight}.otf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
              '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'):
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def mark(size, pad=0, radius=7 / 32):
    """The app icon: rounded teal square with the white radical sign."""
    s = 4  # supersample, then shrink for smooth edges
    big = size * s
    img = Image.new('RGBA', (big, big), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    inner = big - 2 * pad * s
    off = pad * s
    d.rounded_rectangle([off, off, off + inner - 1, off + inner - 1],
                        radius=int(inner * radius), fill=TEAL)
    k = inner / 32
    pts = [(off + x * k, off + y * k) for x, y in RADICAL]
    w = int(2.4 * k)
    d.line(pts, fill=WHITE, width=w, joint='curve')
    for x, y in (pts[0], pts[-1]):
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=WHITE)
    return img.resize((size, size), Image.LANCZOS)


def icons():
    mark(48).save(OUT / 'favicon-48.png')
    mark(192).save(OUT / 'icon-192.png')
    mark(512).save(OUT / 'icon-512.png')
    # Apple touch icon: full-bleed square (iOS rounds the corners itself).
    apple = mark(180, radius=0)
    bg = Image.new('RGB', (180, 180), TEAL)
    bg.paste(apple, (0, 0), apple)
    bg.save(OUT / 'apple-touch-icon.png')


def share_card():
    W, H = 1200, 630
    img = Image.new('RGB', (W, H), TEAL)
    d = ImageDraw.Draw(img)
    # Soft band at the bottom for the feature line.
    d.rectangle([0, H - 120, W, H], fill=TEAL_DARK)

    # White tile behind the mark so it reads on the teal ground.
    d.rounded_rectangle([80, 92, 80 + 132, 92 + 132], radius=30, fill=WHITE)
    inner = mark(116)
    img.paste(inner, (88, 100), inner)

    d.text((250, 100), 'Maths Suite', font=font('Bold', 92), fill=WHITE)
    d.text((254, 206), 'Free maths worksheet generator', font=font('Medium', 40), fill=MINT)

    lines = ['NSW Years 1 to 12, including Extension 1 and 2',
             'Easy, Medium and Hard question sets',
             'Answer keys, worked answers and NESA outcomes']
    y = 300
    for ln in lines:
        assert 122 + d.textlength(ln, font=font('Medium', 38)) < 1160, f'too long for the card: {ln}'
        d.ellipse([86, y + 17, 100, y + 31], fill=MINT)
        d.text((122, y), ln, font=font('SemiBold', 38), fill=WHITE)
        y += 62

    d.text((80, H - 84), 'Print-ready PDF worksheets for Australian maths teachers',
           font=font('Medium', 34), fill=MINT)
    img.save(OUT / 'og-image.png', optimize=True)


if __name__ == '__main__':
    OUT.mkdir(exist_ok=True)
    icons()
    share_card()
    print('wrote', ', '.join(sorted(p.name for p in OUT.glob('*.png'))))
