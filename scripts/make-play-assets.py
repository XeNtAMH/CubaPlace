"""Genera los recursos de Google Play de CubaPlace.

Salida (carpeta play-store/):
  - icon-512.png                  Icono de la ficha (512x512)
  - feature-graphic-1024x500.png  Gráfico destacado (1024x500)
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "play-store"
OUT.mkdir(exist_ok=True)

FOREST = (15, 76, 67)
FOREST_DARK = (8, 44, 40)
CREAM = (247, 243, 234)
TERRACOTTA = (215, 106, 63)
SAND = (230, 183, 90)
WHITE = (255, 255, 255)
MINT = (207, 227, 222)

BOLD = "C:/Windows/Fonts/segoeuib.ttf"
SEMI = "C:/Windows/Fonts/seguisb.ttf"
REG = "C:/Windows/Fonts/segoeui.ttf"


def gradient(size, top, bottom):
    w, h = size
    image = Image.new("RGB", size, top)
    draw = ImageDraw.Draw(image)
    for y in range(h):
        t = y / (h - 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (w, y)], fill=color)
    return image


def draw_house(draw, cx, cy, scale):
    """Casa centrada en (cx, cy) usando la geometría del favicon (viewBox 64)."""
    def p(x, y):
        return (cx + (x - 32) * scale, cy + (y - 32) * scale)

    roof = [p(15, 34), p(32, 17), p(49, 34)]
    draw.polygon(roof, fill=CREAM)
    draw.rounded_rectangle(
        [p(16, 33)[0], p(16, 33)[1], p(48, 52)[0], p(48, 52)[1]],
        radius=max(2, int(3 * scale)),
        fill=CREAM,
    )
    draw.rounded_rectangle(
        [p(27, 38)[0], p(27, 38)[1], p(37, 52)[0], p(37, 52)[1]],
        radius=max(1, int(1.4 * scale)),
        fill=TERRACOTTA,
    )


# ---------------------------------------------------------------- icono 512
size = 512
icon = gradient((size, size), FOREST, FOREST_DARK)
overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay)
od.ellipse([-180, -180, 260, 260], fill=(230, 183, 90, 26))
od.ellipse([300, 330, 700, 730], fill=(255, 255, 255, 12))
icon = Image.alpha_composite(icon.convert("RGBA"), overlay)
draw = ImageDraw.Draw(icon)
draw_house(draw, size / 2, size / 2 - 8, 11.5)
icon.convert("RGB").save(OUT / "icon-512.png", "PNG", optimize=True)

# ------------------------------------------------------ gráfico 1024x500
w, h = 1024, 500
feature = gradient((w, h), FOREST, FOREST_DARK)
overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay)
od.ellipse([720, -180, 1200, 300], fill=(230, 183, 90, 30))
od.ellipse([-200, 320, 300, 820], fill=(255, 255, 255, 12))
feature = Image.alpha_composite(feature.convert("RGBA"), overlay)
draw = ImageDraw.Draw(feature)


def spaced(draw, xy, text, fnt, fill, spacing=4):
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=fnt, fill=fill)
        x += draw.textlength(char, font=fnt) + spacing


spaced(draw, (64, 70), "INMUEBLES EN CUBA", ImageFont.truetype(SEMI, 24), SAND, 4)
draw.text((60, 116), "CubaPlace", font=ImageFont.truetype(BOLD, 96), fill=WHITE)
draw.text(
    (64, 244),
    "Compra, vende y alquila",
    font=ImageFont.truetype(REG, 38),
    fill=MINT,
)
draw.text(
    (64, 294),
    "inmuebles en Cuba.",
    font=ImageFont.truetype(REG, 38),
    fill=MINT,
)
draw.rounded_rectangle([64, 372, 168, 380], radius=4, fill=SAND)

# Casa a la derecha
draw_house(draw, 812, 250, 6.2)

feature.convert("RGB").save(OUT / "feature-graphic-1024x500.png", "PNG", optimize=True)

print("Generados:", OUT / "icon-512.png", OUT / "feature-graphic-1024x500.png")
