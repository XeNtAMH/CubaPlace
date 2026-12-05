"""Genera la imagen Open Graph 1200x630 de CubaPlace."""

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
FOREST = (15, 76, 67)
FOREST_DARK = (8, 44, 40)
SAND = (230, 183, 90)
WHITE = (255, 255, 255)
MINT = (207, 227, 222)

FONT_BOLD = "C:/Windows/Fonts/segoeuib.ttf"
FONT_SEMI = "C:/Windows/Fonts/seguisb.ttf"
FONT_REG = "C:/Windows/Fonts/segoeui.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def gradient(top, bottom):
    image = Image.new("RGB", (W, H), top)
    draw = ImageDraw.Draw(image)
    for y in range(H):
        t = y / (H - 1)
        color = tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        draw.line([(0, y), (W, y)], fill=color)
    return image


def spaced_text(draw, xy, text, fnt, fill, spacing=3):
    x, y = xy
    for char in text:
        draw.text((x, y), char, font=fnt, fill=fill)
        x += draw.textlength(char, font=fnt) + spacing
    return x


def rounded(draw, box, radius, fill):
    draw.rounded_rectangle(box, radius=radius, fill=fill)


base = gradient(FOREST, FOREST_DARK).convert("RGBA")

overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay)
od.ellipse([850, -220, 1380, 310], fill=(230, 183, 90, 26))
od.ellipse([-260, 430, 380, 900], fill=(255, 255, 255, 12))
od.ellipse([940, 360, 1230, 650], fill=(255, 255, 255, 10))
base = Image.alpha_composite(base, overlay)

draw = ImageDraw.Draw(base)

# Texto principal
spaced_text(
    draw,
    (84, 104),
    "INMUEBLES EN CUBA",
    font(FONT_SEMI, 28),
    SAND,
    spacing=5,
)

titulo = font(FONT_BOLD, 66)
draw.text((80, 150), "Compra, vende y", font=titulo, fill=WHITE)
draw.text((80, 228), "alquila inmuebles", font=titulo, fill=WHITE)
draw.text((80, 306), "en Cuba", font=titulo, fill=WHITE)

draw.rounded_rectangle([84, 402, 188, 410], radius=4, fill=SAND)

subtitulo = font(FONT_REG, 33)
draw.text(
    (84, 434),
    "Explora el catálogo sin registrarte y",
    font=subtitulo,
    fill=MINT,
)
draw.text(
    (84, 480),
    "contacta directo al vendedor.",
    font=subtitulo,
    fill=MINT,
)

# Marca y URL
draw.text((84, 552), "CubaPlace", font=font(FONT_BOLD, 30), fill=WHITE)
draw.text(
    (262, 561),
    "cubaplace.pedroglzzz08.workers.dev",
    font=font(FONT_REG, 24),
    fill=(170, 199, 192),
)

# Tarjeta de inmueble a la derecha
card = Image.new("RGBA", (W, H), (0, 0, 0, 0))
cd = ImageDraw.Draw(card)
cx0, cy0, cx1, cy1 = 806, 128, 1146, 512
cd.rounded_rectangle([cx0, cy0, cx1, cy1], radius=30, fill=(255, 255, 255, 236))

# Zona de foto
cd.rounded_rectangle([cx0 + 18, cy0 + 18, cx1 - 18, cy0 + 232], radius=22, fill=(226, 238, 234))

# Casa
house = (976, 196)
cd.polygon(
    [(house[0] - 54, house[1] + 46), (house[0], house[1] - 8), (house[0] + 54, house[1] + 46)],
    fill=FOREST,
)
cd.rounded_rectangle([house[0] - 38, house[1] + 44, house[0] + 38, house[1] + 108], radius=6, fill=FOREST)
cd.rounded_rectangle([house[0] - 10, house[1] + 70, house[0] + 10, house[1] + 108], radius=4, fill=(230, 183, 90))

# Líneas de texto de la tarjeta
cd.rounded_rectangle([cx0 + 24, cy0 + 262, cx1 - 90, cy0 + 280], radius=9, fill=(23, 51, 46))
cd.rounded_rectangle([cx0 + 24, cy0 + 296, cx1 - 40, cy0 + 310], radius=7, fill=(190, 203, 199))

# Precio
cd.rounded_rectangle([cx0 + 24, cy0 + 336, cx0 + 176, cy0 + 372], radius=12, fill=(230, 183, 90))
cd.text((cx0 + 40, cy0 + 343), "USD 45,000", font=font(FONT_BOLD, 20), fill=(58, 42, 6))

# Etiqueta
cd.rounded_rectangle([cx0 + 194, cy0 + 336, cx1 - 24, cy0 + 372], radius=12, fill=(226, 238, 234))
cd.text((cx0 + 214, cy0 + 343), "La Habana", font=font(FONT_SEMI, 18), fill=FOREST)

base = Image.alpha_composite(base, card)

base.convert("RGB").save("og-image.png", "PNG", optimize=True)
print("OG generado: og-image.png", base.size)
