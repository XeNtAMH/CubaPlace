from django.contrib.auth.tokens import PasswordResetTokenGenerator


class EmailVerificationTokenGenerator(PasswordResetTokenGenerator):
    """Token de verificación de correo.

    No incluye ``last_login`` para que el enlace siga siendo válido aunque el
    usuario inicie sesión antes de confirmar su correo. Sí incluye el estado
    ``email_verified``, de modo que el token deja de servir tras verificarse.
    """

    def _make_hash_value(self, user, timestamp):
        return (
            f"{user.pk}{user.password}{timestamp}"
            f"{user.email}{user.email_verified}"
        )


email_verification_token = EmailVerificationTokenGenerator()
