"""
Renders the placeholder product photos used by the demo data.

Each product gets two portrait images (4:5, JPEG):
  1. a studio flat lay of the garment, with fabric volume, folds, weave and soft shadow (main image)
  2. a close-up of the same fabric draped in side light (shown when a card is hovered)

Everything is drawn with numpy and Pillow, so no photos or licences are involved.
Replace them with real photos from the admin panel once you have them.

Run:  python3 tools/seed-images/generate.py
Out:  backend/src/Store.Api/wwwroot/seed/
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / "backend/src/Store.Api/wwwroot/seed"
W, H = 800, 1000
SS = 2  # supersampling for clean edges

# slug, garment, fabric, second colour (pattern), pattern
PRODUCTS = [
    ("cloud-plaid-set",      "set",    "#C7B7A3", "#6F5A47", "check"),
    ("sage-check-set",       "set",    "#9FB1A0", "#4D6352", "check"),
    ("midnight-stars-set",   "set",    "#2E3647", "#C9B98F", "dots"),
    ("rosewater-dot-set",    "set",    "#D9B2AA", "#8F5A52", "dots"),
    ("oat-stripe-set",       "set",    "#E3D8C4", "#9C8466", "stripes"),
    ("bear-hug-onesie",      "onesie", "#8E6A4E", "#5C4231", "solid"),
    ("bunny-cloud-onesie",   "onesie", "#E9E3DA", "#B8ADA0", "solid"),
    ("dino-dream-onesie",    "onesie", "#7E9479", "#4E6449", "solid"),
    ("panda-nap-onesie",     "onesie", "#3B3B3E", "#1E1E20", "solid"),
    ("little-star-kids-set", "kids",   "#B4C3D1", "#5F7891", "dots"),
    ("tiny-plaid-kids-set",  "kids",   "#D9A98E", "#8E5A40", "check"),
    ("lemon-dot-kids-set",   "kids",   "#E6D59B", "#9A8238", "stripes"),
    ("fireside-hoodie",      "hoodie", "#9E6458", "#6B3F37", "solid"),
    ("snowfield-hoodie",     "hoodie", "#DEDAD2", "#A9A297", "solid"),
    ("market-tote",          "tote",   "#CDBB9B", "#7E6B4C", "stripes"),
    ("weekend-canvas-bag",   "tote",   "#5E7A74", "#34493F", "solid"),
]

LIGHT = np.array([-0.45, -0.55, 0.70])
LIGHT = LIGHT / np.linalg.norm(LIGHT)


def rgb(hex_color):
    h = hex_color.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255.0


def blur(a, r):
    """Gaussian blur of a float array in [0, 1] using Pillow."""
    img = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255.0


def smooth_noise(h, w, scale, rng):
    """Low-frequency noise: random field blurred heavily."""
    small = rng.random((max(2, h // scale), max(2, w // scale))).astype(np.float32)
    img = Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.asarray(img.filter(ImageFilter.GaussianBlur(scale / 3)), dtype=np.float32) / 255.0


def folds(h, w, rng, count=5, freq=(1.5, 4.0), amp=1.0, angle=0.0, bend_amount=0.8):
    """Height field of soft fabric folds: bent sine waves."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ca, sa = np.cos(angle), np.sin(angle)
    u = (x * ca + y * sa) / w
    v = (-x * sa + y * ca) / h
    field = np.zeros((h, w), np.float32)
    bend = smooth_noise(h, w, 120, rng) - 0.5
    for _ in range(count):
        f = rng.uniform(*freq)
        phase = rng.uniform(0, 2 * np.pi)
        field += rng.uniform(0.4, 1.0) * np.sin(2 * np.pi * (u * f + bend * bend_amount + v * rng.uniform(-0.3, 0.3)) + phase)
    return field * amp / count


def shade(height, strength=1.0):
    """Lambert + a little sheen from a height field."""
    gy, gx = np.gradient(height * strength)
    n = np.dstack([-gx, -gy, np.ones_like(height)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    lam = np.clip((n * LIGHT).sum(axis=2), 0, 1)
    half = LIGHT + np.array([0, 0, 1.0])
    half /= np.linalg.norm(half)
    spec = np.clip((n * half).sum(axis=2), 0, 1) ** 40
    return lam, spec


def weave(h, w, rng, pitch=3.0):
    """Fine cotton weave and slub texture, centred on 1."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    grid = 0.5 + 0.5 * np.sin(x * np.pi / pitch) * np.sin(y * np.pi / pitch)
    slub = smooth_noise(h, w, 8, rng)
    grain = rng.random((h, w)).astype(np.float32)
    return 1 + 0.05 * (grid - 0.5) + 0.06 * (slub - 0.5) + 0.04 * (grain - 0.5)


def pattern(h, w, base, ink, kind, scale=1.0, offset=(0, 0)):
    """Albedo of the fabric print."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    x = x + offset[0]
    y = y + offset[1]
    col = np.ones((h, w, 3), np.float32) * base
    s = 64 * scale
    if kind == "check":
        band = lambda t, width: (np.abs(((t / s) % 1) - 0.5) < width).astype(np.float32)
        m = 0.55 * band(x, 0.13) + 0.55 * band(y, 0.13) + 0.35 * band(x + s * 0.5, 0.025) + 0.35 * band(y + s * 0.5, 0.025)
        m = np.clip(m, 0, 0.9)
        col = col * (1 - m[..., None] * 0.55) + ink * (m[..., None] * 0.55)
    elif kind == "stripes":
        m = (np.abs(((x / (s * 0.45)) % 1) - 0.5) < 0.12).astype(np.float32)
        col = col * (1 - m[..., None] * 0.6) + ink * (m[..., None] * 0.6)
    elif kind == "dots":
        sx = (x / (s * 0.55)) % 1 - 0.5
        sy = (y / (s * 0.55) + np.floor(x / (s * 0.55)) * 0.5) % 1 - 0.5
        m = (sx * sx + sy * sy < 0.022).astype(np.float32)
        col = col * (1 - m[..., None] * 0.85) + ink * (m[..., None] * 0.85)
    return col


# ---------- garment shapes (in an 800 x 1000 frame) ----------

def poly(draw, pts, k=SS):
    draw.polygon([(x * k, y * k) for x, y in pts], fill=255)


def ellipse(draw, cx, cy, rx, ry, k=SS):
    draw.ellipse([(cx - rx) * k, (cy - ry) * k, (cx + rx) * k, (cy + ry) * k], fill=255)


def part(fn):
    img = Image.new("L", (W * SS, H * SS), 0)
    fn(ImageDraw.Draw(img))
    return np.asarray(img.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0


def shirt_parts(scale=1.0, top=130, short=False):
    def tf(pts):
        return [(400 + (x - 400) * scale, top + (y - 130) * scale) for x, y in pts]
    sleeve = [(530, 160), (650, 470), (598, 498), (528, 312)] if not short else [(530, 160), (612, 300), (566, 330), (528, 280)]
    sleeve_l = [(800 - x, y) for x, y in sleeve]
    body = [(352, 132), (400, 160), (448, 132), (530, 160), (534, 600), (266, 600), (270, 160)]
    collar_l = [(352, 132), (400, 160), (397, 232), (326, 196)]
    collar_r = [(800 - x, y) for x, y in collar_l]
    pocket = [(292, 250), (356, 250), (356, 318), (292, 318)]
    return {
        "sleeve_l": part(lambda d: poly(d, tf(sleeve_l))),
        "sleeve_r": part(lambda d: poly(d, tf(sleeve))),
        "body": part(lambda d: poly(d, tf(body))),
        "collar": part(lambda d: (poly(d, tf(collar_l)), poly(d, tf(collar_r)))),
        "pocket": part(lambda d: poly(d, tf(pocket))),
        "buttons": [(400 + 10 * scale, top + (y - 130) * scale) for y in (250, 330, 410, 490)],
        "placket": (400, top + 30 * scale, top + 470 * scale),
    }


def trousers(top=560, scale=1.0, shorts=False):
    bottom = 290 if shorts else 400
    def tf(pts):
        return [(400 + (x - 400) * scale, top + (y) * scale) for x, y in pts]
    pts = [(298, 0), (502, 0), (528 + (0 if shorts else 6), bottom), (418, bottom), (400, 140), (382, bottom), (272, bottom)]
    band = [(298, 0), (502, 0), (504, 26), (296, 26)]
    return part(lambda d: poly(d, tf(pts))), part(lambda d: poly(d, tf(band)))


def garment_layers(kind):
    """List of (mask, height boost, extra) layers from back to front, plus details."""
    layers, details = [], {}
    if kind in ("set", "kids"):
        s = 0.82 if kind == "kids" else 1.0
        legs, band = trousers(top=560 if kind == "set" else 520, scale=s, shorts=kind == "kids")
        layers += [(legs, 1.0), (band, 1.3)]
        sh = shirt_parts(scale=s, top=110 if kind == "set" else 150, short=kind == "kids")
        layers += [(sh["sleeve_l"], 1.0), (sh["sleeve_r"], 1.0), (sh["body"], 1.1), (sh["pocket"], 1.25), (sh["collar"], 1.35)]
        details = {"buttons": sh["buttons"], "placket": sh["placket"]}
    elif kind == "onesie":
        # the hood lies flat behind the shoulders, with its opening showing
        hood = part(lambda d: ellipse(d, 400, 214, 96, 62))
        face = part(lambda d: ellipse(d, 400, 226, 56, 38))
        body = part(lambda d: poly(d, [(318, 240), (482, 240), (612, 520), (566, 548), (484, 360), (478, 640), (500, 960), (416, 960), (400, 700), (384, 960), (300, 960), (322, 640), (316, 360), (234, 548), (188, 520)]))
        layers += [(hood, 1.0), (body, 1.05), (face, 0.5)]
        details = {"zip": (400, 266, 650)}
    elif kind == "hoodie":
        hood = part(lambda d: ellipse(d, 400, 240, 104, 66))
        inner = part(lambda d: ellipse(d, 400, 250, 60, 40))
        body = part(lambda d: poly(d, [(300, 255), (500, 255), (650, 560), (604, 596), (528, 420), (534, 860), (266, 860), (272, 420), (196, 596), (150, 560)]))
        pocket = part(lambda d: poly(d, [(318, 640), (482, 640), (500, 760), (300, 760)]))
        hem = part(lambda d: poly(d, [(266, 826), (534, 826), (534, 866), (266, 866)]))
        layers += [(hood, 1.0), (body, 1.05), (hem, 1.2), (pocket, 1.2), (inner, 0.5)]
        details = {"cords": True}
    else:  # tote
        handle = Image.new("L", (W * SS, H * SS), 0)
        d = ImageDraw.Draw(handle)
        for cx in (340, 460):
            d.arc([(cx - 70) * SS, 200 * SS, (cx + 70) * SS, 520 * SS], 180, 360, fill=255, width=26 * SS)
        handle_m = np.asarray(handle.resize((W, H), Image.LANCZOS), dtype=np.float32) / 255.0
        bag = part(lambda d: poly(d, [(220, 360), (580, 360), (618, 880), (182, 880)]))
        hem = part(lambda d: poly(d, [(220, 360), (580, 360), (583, 404), (217, 404)]))
        layers += [(handle_m, 1.1), (bag, 1.0), (hem, 1.15)]
    return layers, details


def studio_backdrop(rng, tone=(0.955, 0.952, 0.945)):
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    vignette = 1 - 0.06 * (((x - W * 0.45) / W) ** 2 + ((y - H * 0.4) / H) ** 2) * 2.2
    paper = 1 + 0.012 * (smooth_noise(H, W, 30, rng) - 0.5) + 0.01 * (rng.random((H, W)).astype(np.float32) - 0.5)
    return np.dstack([np.full((H, W), t) * vignette * paper for t in tone])


def flat_lay(slug, kind, base_hex, ink_hex, kind_pattern, seed):
    rng = np.random.default_rng(seed)
    base, ink = rgb(base_hex), rgb(ink_hex)
    canvas = studio_backdrop(rng)
    layers, details = garment_layers(kind)

    # one soft shadow under the whole garment
    union = np.clip(sum(m for m, _ in layers), 0, 1)
    shadow = blur(np.roll(np.roll(union, 14, axis=0), 10, axis=1), 18)
    canvas *= (1 - 0.22 * shadow)[..., None]

    tex = weave(H, W, rng)
    albedo = pattern(H, W, base, ink, kind_pattern, scale=0.9)
    fold = folds(H, W, rng, count=6, freq=(2, 6), amp=1.0, angle=rng.uniform(-0.4, 0.4))

    for mask, boost in layers:
        pillow = blur(mask, 16) * boost
        height = pillow * 14 + fold * 2.2 * mask
        lam, spec = shade(height, 1.0)
        light = 0.58 + 0.5 * lam
        col = albedo * light[..., None] * tex[..., None] + 0.05 * spec[..., None]
        # darker seam right at the edge of each piece
        edge = np.clip(mask - blur(mask, 1.5), 0, 1)
        col *= (1 - 0.35 * edge)[..., None]
        canvas = canvas * (1 - mask[..., None]) + np.clip(col, 0, 1) * mask[..., None]

    img = Image.fromarray((np.clip(canvas, 0, 1) * 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    btn = tuple(int(c * 255) for c in np.clip(base * 1.25 + 0.08, 0, 1))
    if "buttons" in details:
        for bx, by in details["buttons"]:
            d.ellipse([bx - 7, by - 7, bx + 7, by + 7], fill=btn, outline=tuple(int(c * 160) for c in base))
            d.ellipse([bx - 3, by - 3, bx - 1, by - 1], fill=tuple(int(c * 140) for c in base))
        x, y0, y1 = details["placket"]
        d.line([(x, y0), (x, y1)], fill=tuple(int(c * 190) for c in base), width=2)
    if "zip" in details:
        x, y0, y1 = details["zip"]
        d.line([(x, y0), (x, y1)], fill=tuple(int(c * 150) for c in base), width=3)
        d.rounded_rectangle([x - 6, y0, x + 6, y0 + 22], 3, fill=(196, 192, 184))
    if "cords" in details:
        for cx in (382, 418):
            d.line([(cx, 292), (cx + (cx - 400) * 0.3, 400)], fill=(236, 232, 224), width=4)
    return img


def fabric_closeup(base_hex, ink_hex, kind_pattern, seed, w=W, h=H, light_bias=0.0):
    """Draped fabric filling the frame, lit from the side."""
    rng = np.random.default_rng(seed)
    base, ink = rgb(base_hex), rgb(ink_hex)
    height = folds(h, w, rng, count=3, freq=(0.8, 1.8), amp=1.0, angle=rng.uniform(-0.6, 0.6), bend_amount=0.3) * 60
    height += folds(h, w, rng, count=4, freq=(3, 6), amp=1.0, bend_amount=0.2) * 5
    gy, gx = np.gradient(height)
    # slide the print along the folds so it looks like it follows the cloth
    albedo = pattern(h, w, base, ink, kind_pattern, scale=2.2, offset=(gx * 6, gy * 6))
    lam, spec = shade(height, 1.0)
    occl = np.clip(0.75 + 0.35 * (height - height.min()) / (np.ptp(height) + 1e-6), 0, 1)
    light = (0.35 + 0.75 * lam) * occl + light_bias
    tex = weave(h, w, rng, pitch=2.2)
    col = albedo * light[..., None] * tex[..., None] + 0.06 * spec[..., None]
    return Image.fromarray((np.clip(col, 0, 1) * 255).astype(np.uint8))


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob("*.svg"):
        old.unlink()
    for i, (slug, kind, base, ink, pat) in enumerate(PRODUCTS):
        flat_lay(slug, kind, base, ink, pat, seed=i + 1).save(OUT / f"{slug}-1.jpg", quality=84, optimize=False)
        fabric_closeup(base, ink, pat, seed=100 + i).save(OUT / f"{slug}-2.jpg", quality=84)
        print("drew", slug)
    print(f"wrote images to {OUT}")
