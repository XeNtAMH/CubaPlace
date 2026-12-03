"""Utilidades de imagen: validación, compresión y conversión a WebP.

Subir fotos de 8 MB desde un móvil es habitual. Guardar el original encarece
el almacenamiento y hace lenta la galería, así que normalizamos cada imagen
antes de persistirla.

Seguridad: nunca se guarda el archivo original tal cual. Si el contenido no es
una imagen válida (por ejemplo un HTML o un SVG con scripts), se rechaza la
subida en lugar de almacenarla.
"""

from io import BytesIO
import uuid

from django.core.files.base import ContentFile
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework.exceptions import ValidationError

MAX_WIDTH = 1800
MAX_HEIGHT = 1800
QUALITY = 82

# Límites de seguridad para evitar bombas de descompresión y abusos de disco.
MAX_UPLOAD_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_PIXELS = 40_000_000
ALLOWED_FORMATS = {"JPEG", "MPO", "PNG", "WEBP", "GIF", "BMP", "TIFF"}

Image.MAX_IMAGE_PIXELS = MAX_PIXELS


def optimize_image(uploaded_file, *, max_size=(MAX_WIDTH, MAX_HEIGHT), quality=QUALITY):
    """Valida y devuelve un ContentFile WebP optimizado.

    Lanza ``ValidationError`` si el archivo no es una imagen admitida o supera
    los límites de tamaño.
    """
    size = getattr(uploaded_file, "size", 0)
    if size and size > MAX_UPLOAD_BYTES:
        raise ValidationError("La imagen no puede superar los 10 MB.")

    try:
        uploaded_file.seek(0)
        # ``verify`` detecta archivos truncados o que no son imágenes reales.
        probe = Image.open(uploaded_file)
        probe.verify()
        if probe.format not in ALLOWED_FORMATS:
            raise ValidationError("Formato de imagen no admitido.")

        uploaded_file.seek(0)
        image = Image.open(uploaded_file)
        width, height = image.size
        if width <= 0 or height <= 0 or width * height > MAX_PIXELS:
            raise ValidationError("La imagen tiene dimensiones no válidas.")

        image = ImageOps.exif_transpose(image)
        if image.mode not in ("RGB", "L"):
            image = image.convert("RGB")
        image.thumbnail(max_size, Image.Resampling.LANCZOS)

        buffer = BytesIO()
        image.save(buffer, format="WEBP", quality=quality, method=4)
        buffer.seek(0)

        base_name = getattr(uploaded_file, "name", "imagen")
        stem = base_name.rsplit(".", 1)[0][:60] or "imagen"
        safe_stem = "".join(
            char for char in stem if char.isalnum() or char in ("-", "_")
        ) or "imagen"
        new_name = f"{safe_stem}-{uuid.uuid4().hex[:8]}.webp"
        return ContentFile(buffer.read(), name=new_name)
    except ValidationError:
        raise
    except (
        UnidentifiedImageError,
        Image.DecompressionBombError,
        OSError,
        ValueError,
    ) as exc:
        raise ValidationError(
            "El archivo no es una imagen válida. Usa JPG, PNG o WebP."
        ) from exc
