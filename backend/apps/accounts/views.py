import logging

from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.token_blacklist.models import (
    BlacklistedToken,
    OutstandingToken,
)
from rest_framework_simplejwt.views import TokenObtainPairView

from .emails import send_password_reset_email, send_verification_email
from .serializers import (
    ChangePasswordSerializer,
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)
from .tokens import email_verification_token

logger = logging.getLogger(__name__)
User = get_user_model()


def _decode_user(uid: str):
    try:
        user_id = force_str(urlsafe_base64_decode(uid))
        return User.objects.get(pk=user_id)
    except (TypeError, ValueError, OverflowError, User.DoesNotExist):
        return None


def _blacklist_user_tokens(user):
    """Invalida todos los refresh tokens emitidos para el usuario.

    Se usa al cambiar o restablecer la contraseña: si un token se filtró, deja
    de poder renovar el acceso.
    """
    for token in OutstandingToken.objects.filter(user=user):
        BlacklistedToken.objects.get_or_create(token=token)


class RegisterView(generics.CreateAPIView):
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        email_sent = True
        try:
            send_verification_email(user)
        except Exception:  # noqa: BLE001 - el registro no debe fallar por el correo
            email_sent = False
            logger.exception("No se pudo enviar el correo de verificación a %s", user.email)

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "verification_email_sent": email_sent,
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if not refresh:
            return Response(
                {"detail": "Falta el token de refresco."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            RefreshToken(refresh).blacklist()
        except Exception:
            return Response(
                {"detail": "Token inválido."}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response(status=status.HTTP_205_RESET_CONTENT)


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)

    def patch(self, request):
        serializer = ProfileUpdateSerializer(
            request.user, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(UserSerializer(request.user).data)


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data["new_password"])
        request.user.save(update_fields=["password"])
        _blacklist_user_tokens(request.user)
        return Response({"detail": "Contraseña actualizada."})


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        uid = str(request.data.get("uid", "")).strip()
        token = str(request.data.get("token", "")).strip()
        if not uid or not token:
            return Response(
                {"detail": "El enlace de verificación está incompleto."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = _decode_user(uid)
        if user is None or not email_verification_token.check_token(user, token):
            return Response(
                {
                    "detail": (
                        "El enlace de verificación no es válido o ya expiró. "
                        "Solicita uno nuevo desde tu panel."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not user.email_verified:
            user.email_verified = True
            user.save(update_fields=["email_verified"])

        return Response({"detail": "Tu correo quedó verificado correctamente."})


class ResendVerificationView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        if request.user.email_verified:
            return Response(
                {"detail": "Tu correo ya está verificado."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            send_verification_email(request.user)
        except Exception:  # noqa: BLE001
            logger.exception(
                "No se pudo reenviar el correo de verificación a %s",
                request.user.email,
            )
            return Response(
                {
                    "detail": (
                        "No pudimos enviar el correo en este momento. "
                        "Inténtalo de nuevo más tarde."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        return Response(
            {"detail": "Te enviamos un nuevo enlace de verificación a tu correo."}
        )


class PasswordResetRequestView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data["email"]
        user = User.objects.filter(email__iexact=email, is_active=True).first()

        if user:
            try:
                send_password_reset_email(user)
            except Exception:  # noqa: BLE001
                logger.exception(
                    "No se pudo enviar el correo de recuperación a %s", user.email
                )

        # Respuesta genérica para no revelar si el correo existe.
        return Response(
            {
                "detail": (
                    "Si existe una cuenta con ese correo, te enviamos un enlace "
                    "para restablecer la contraseña."
                )
            }
        )


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"

    def post(self, request):
        uid = str(request.data.get("uid", "")).strip()
        token = str(request.data.get("token", "")).strip()
        user = _decode_user(uid) if uid else None

        if user is None or not default_token_generator.check_token(user, token):
            return Response(
                {
                    "detail": (
                        "El enlace de recuperación no es válido o ya expiró. "
                        "Solicita uno nuevo."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = PasswordResetConfirmSerializer(
            data=request.data, context={"user": user}
        )
        serializer.is_valid(raise_exception=True)
        user.set_password(serializer.validated_data["password"])
        # El enlace llegó al correo, así que damos por confirmada la dirección.
        user.email_verified = True
        user.save(update_fields=["password", "email_verified"])
        _blacklist_user_tokens(user)
        return Response({"detail": "Tu contraseña se actualizó correctamente."})
