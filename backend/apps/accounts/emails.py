"""Correos transaccionales de CubaPlace (verificación y recuperación).

Los mensajes se envían por el backend de correo configurado (Brevo SMTP en
producción). En desarrollo, si no hay SMTP configurado, Django imprime el
contenido en la consola.
"""

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import EmailMultiAlternatives
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from .tokens import email_verification_token


def _frontend_url() -> str:
    return settings.FRONTEND_URL.rstrip("/")


def build_token_link(user, path: str, generator=default_token_generator) -> str:
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = generator.make_token(user)
    return f"{_frontend_url()}{path}?uid={uid}&token={token}"


def _send(user, *, subject: str, heading: str, intro: str, link: str, cta: str, footer: str):
    text = f"{heading}\n\n{intro}\n\n{cta}: {link}\n\n{footer}\n"
    html = f"""\
<!doctype html>
<html lang="es">
  <body style="margin:0;padding:24px;background:#f6f3ec;font-family:Arial,sans-serif;color:#24312b;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:16px;padding:32px;">
            <tr>
              <td>
                <p style="margin:0 0 8px;font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#6b7a72;">CubaPlace</p>
                <h1 style="margin:0 0 16px;font-size:22px;line-height:1.3;">{heading}</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#3d4a44;">{intro}</p>
                <p style="margin:0 0 28px;">
                  <a href="{link}" style="display:inline-block;padding:13px 22px;border-radius:10px;background:#1f4d3d;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">{cta}</a>
                </p>
                <p style="margin:0 0 8px;font-size:12px;color:#6b7a72;">Si el botón no funciona, copia este enlace en tu navegador:</p>
                <p style="margin:0 0 24px;font-size:12px;word-break:break-all;color:#1f4d3d;">{link}</p>
                <p style="margin:0;font-size:12px;line-height:1.6;color:#6b7a72;">{footer}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""
    message = EmailMultiAlternatives(
        subject=subject,
        body=text,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[user.email],
    )
    message.attach_alternative(html, "text/html")
    message.send(fail_silently=False)


def send_verification_email(user):
    link = build_token_link(
        user, "/verificar-correo", generator=email_verification_token
    )
    _send(
        user,
        subject="Verifica tu correo en CubaPlace",
        heading=f"Hola, {user.display_name}",
        intro=(
            "Gracias por crear tu cuenta de vendedor en CubaPlace. "
            "Confirma tu correo para poder publicar tus inmuebles en el catálogo."
        ),
        link=link,
        cta="Verificar mi correo",
        footer=(
            "Si no creaste esta cuenta, puedes ignorar este mensaje. "
            "El enlace caduca automáticamente por seguridad."
        ),
    )


def send_password_reset_email(user):
    link = build_token_link(user, "/restablecer-contrasena")
    _send(
        user,
        subject="Restablece tu contraseña de CubaPlace",
        heading="Recupera tu acceso",
        intro=(
            "Recibimos una solicitud para restablecer la contraseña de tu cuenta "
            "en CubaPlace. Si fuiste tú, usa el botón de abajo."
        ),
        link=link,
        cta="Crear nueva contraseña",
        footer=(
            "Si no solicitaste este cambio, ignora este mensaje: tu contraseña "
            "actual seguirá funcionando."
        ),
    )
