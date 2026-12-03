from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models


class UserManager(BaseUserManager):
    """Manager con email como identificador (no existe ``username``)."""

    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("El correo electrónico es obligatorio.")
        email = self.normalize_email(email).lower()
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if extra_fields.get("is_staff") is not True:
            raise ValueError("Un superusuario debe tener is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Un superusuario debe tener is_superuser=True.")
        return self._create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Todos los usuarios registrados son vendedores.

    Los compradores navegan y contactan sin cuenta, por lo que no existe el
    rol "comprador". El personal del SaaS se distingue con ``is_staff``.
    """

    username = None
    email = models.EmailField("correo electrónico", unique=True)
    full_name = models.CharField("nombre completo", max_length=150)
    phone = models.CharField("teléfono", max_length=30, blank=True)
    whatsapp = models.CharField("WhatsApp", max_length=30, blank=True)
    is_seller = models.BooleanField(default=True)
    is_verified = models.BooleanField(
        "verificado",
        default=False,
        help_text="Insignia de vendedor verificado otorgada por el administrador.",
    )
    email_verified = models.BooleanField("correo verificado", default=False)
    admin_notes = models.TextField(
        "notas del administrador",
        blank=True,
        help_text="Información interna sobre el vendedor. Nunca se muestra en el sitio público.",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        verbose_name = "usuario"
        verbose_name_plural = "usuarios"
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.full_name or self.email} <{self.email}>"

    @property
    def display_name(self) -> str:
        return self.full_name or self.email.split("@")[0]
