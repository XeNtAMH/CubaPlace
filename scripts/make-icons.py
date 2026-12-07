"""Genera todos los iconos de CubaPlace a partir de icon-source.png.

Salidas:
  - Web/PWA en frontend/public/
  - Launcher de Android en frontend/android/app/src/main/res/mipmap-*/
  - Splash de Android en frontend/android/app/src/main/res/drawable*/
  - Icono de Play Store en play-store/icon-512.png
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[1]
PUBLIC = ROOT / "frontend" / "public"
RES = ROOT / "frontend" / "android" / "app" / "src" / "main" / "res"
PLAY = ROOT / "play-store"

SRC = ROOT / "scripts" / "icon-source.png"
FOREST = (15, 76, 67)
CREAM = (247, 243, 234)
WHITE = (255, 255, 255)

BOLD_SERIF = "C:/Windows/Fonts/georgiab.ttf"


def load_icon():
    img = Image.open(SRC).convert("RGBA")
    # Recorta el espacio transparente sobrante y deja un margen mínimo.
    bbox = img.getbbox()
    if bbox:
        img = img.crop(bbox)
    return img


def fit(img, box, ratio=1.0):
    """Escala el icono para que quepa en box*ratio, conservando proporción."""
    target = max(1, int(box * ratio))
    scale = min(target / img.width, target / img.height)
    size = (max(1, round(img.width * scale)), max(1, round(img.height * scale)))
    out = img.resize(size, Image.Resampling.LANCZOS)
    # Un poco de nitidez para compensar la ampliación desde 64 px.
    if out.width > 96:
        out = out.filter(ImageFilter.UnsharpMask(radius=1.1, percent=55, threshold=2))
    return out


def rounded_mask(size, radius=0, circle=False):
    scale = 4
    big = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(big)
    if circle:
        draw.ellipse([0, 0, size * scale - 1, size * scale - 1], fill=255)
    else:
        draw.rounded_rectangle(
            [0, 0, size * scale - 1, size * scale - 1],
            radius=radius * scale,
            fill=255,
        )
    return big.resize((size, size), Image.Resampling.LANCZOS)


def white_card(size, icon_ratio, radius=0, circle=False):
    icon = load_icon()
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    mask = rounded_mask(size, radius, circle) if (radius or circle) else None
    white = Image.new("RGBA", (size, size), WHITE + (255,))
    if mask:
        canvas.paste(white, (0, 0), mask)
    else:
        canvas.alpha_composite(white)
    scaled = fit(icon, size, icon_ratio)
    canvas.alpha_composite(
        scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2)
    )
    return canvas


def transparent_icon(size, icon_ratio):
    icon = load_icon()
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    scaled = fit(icon, size, icon_ratio)
    canvas.alpha_composite(
        scaled, ((size - scaled.width) // 2, (size - scaled.height) // 2)
    )
    return canvas


def centered_font(size):
    return ImageFont.truetype(BOLD_SERIF, size)


def make_splash(size, icon_ratio=0.26):
    w, h = size
    canvas = Image.new("RGB", (w, h), FOREST)
    draw = ImageDraw.Draw(canvas)
    short = min(w, h)
    card = int(short * icon_ratio)
    radius = int(card * 0.24)
    card_img = white_card(card, 0.84, radius=radius)
    x = (w - card) // 2
    y = int(h * 0.42) - card // 2
    canvas.paste(card_img, (x, y), card_img)

    text = "CubaPlace"
    font = centered_font(max(18, int(short * 0.075)))
    bbox = draw.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text(
        ((w - tw) // 2, y + card + int(short * 0.06) - bbox[1]),
        text,
        font=font,
        fill=CREAM,
    )
    return canvas


def save_png(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "PNG", optimize=True)
    print("PNG", path.relative_to(ROOT), image.size)


def main():
    icon = load_icon()
    print("icono recortado:", icon.size)

    # ---------------- Web / PWA ----------------
    favicons = {}
    for size in (16, 32, 48, 64):
        favicons[size] = transparent_icon(size, 0.98)
        save_png(favicons[size], PUBLIC / f"favicon-{size}.png")
    favicons[64].save(
        PUBLIC / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64)],
    )
    print("ICO", PUBLIC / "favicon.ico")

    save_png(white_card(180, 0.82), PUBLIC / "apple-touch-icon.png")
    save_png(white_card(192, 0.88), PUBLIC / "icon-192.png")
    save_png(white_card(512, 0.88), PUBLIC / "icon-512.png")
    save_png(white_card(512, 0.60), PUBLIC / "icon-maskable-512.png")

    # favicon.svg de compatibilidad con el icono nuevo embebido
    import base64

    buf = PUBLIC / "favicon-64.png"
    b64 = base64.b64encode(buf.read_bytes()).decode("ascii")
    svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">'
        f'<image width="64" height="64" href="data:image/png;base64,{b64}"/>'
        "</svg>"
    )
    (PUBLIC / "favicon.svg").write_text(svg, encoding="utf-8")
    print("SVG", PUBLIC / "favicon.svg")

    # ---------------- Android launcher ----------------
    density = {
        "mdpi": (48, 108),
        "hdpi": (72, 162),
        "xhdpi": (96, 216),
        "xxhdpi": (144, 324),
        "xxxhdpi": (192, 432),
    }
    for name, (legacy, foreground) in density.items():
        folder = RES / f"mipmap-{name}"
        save_png(white_card(legacy, 0.82, radius=int(legacy * 0.22)), folder / "ic_launcher.png")
        save_png(white_card(legacy, 0.76, circle=True), folder / "ic_launcher_round.png")
        save_png(transparent_icon(foreground, 0.58), folder / "ic_launcher_foreground.png")

    # Fondo del icono adaptativo: blanco
    (RES / "values" / "ic_launcher_background.xml").write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<resources>\n'
        '    <color name="ic_launcher_background">#FFFFFF</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )
    print("XML", RES / "values" / "ic_launcher_background.xml")

    # ---------------- Splash Android ----------------
    splashes = {
        "drawable/splash.png": (480, 320),
        "drawable-land-mdpi/splash.png": (480, 320),
        "drawable-land-hdpi/splash.png": (800, 480),
        "drawable-land-xhdpi/splash.png": (1280, 720),
        "drawable-land-xxhdpi/splash.png": (1600, 960),
        "drawable-land-xxxhdpi/splash.png": (1920, 1280),
        "drawable-port-mdpi/splash.png": (320, 480),
        "drawable-port-hdpi/splash.png": (480, 800),
        "drawable-port-xhdpi/splash.png": (720, 1280),
        "drawable-port-xxhdpi/splash.png": (960, 1600),
        "drawable-port-xxxhdpi/splash.png": (1280, 1920),
    }
    for rel, size in splashes.items():
        save_png(make_splash(size), RES / rel)

    # ---------------- Play Store ----------------
    save_png(white_card(512, 0.82), PLAY / "icon-512.png")
    print("Listo.")


if __name__ == "__main__":
    main()
