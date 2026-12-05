import logging

from django.contrib.auth import get_user_model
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

from .serializers import (
    ChangePasswordSerializer,
    DeleteAccountSerializer,
    LoginSerializer,
    ProfileUpdateSerializer,
    RegisterSerializer,
    UserSerializer,
)

User = get_user_model()

logger = logging.getLogger(__name__)


def _delete_user_media(user):
    """Elimina del almacenamiento las fotos de los anuncios del usuario.

    El borrado en cascada de la base de datos no toca los archivos de Supabase
    Storage, así que los quitamos explícitamente. Si un archivo falla, se
    registra el aviso y la cuenta se elimina igualmente.
    """
    files = []
    for property_obj in user.properties.all():
        if property_obj.cover_image:
            files.append(property_obj.cover_image)
        for image in property_obj.images.all():
            if image.image:
                files.append(image.image)

    for field_file in files:
        try:
            field_file.delete(save=False)
        except Exception:  # noqa: BLE001 - no bloqueamos el borrado de la cuenta
            logger.warning(
                "No se pudo eliminar el archivo %s de la cuenta %s",
                field_file.name,
                user.pk,
                exc_info=True,
            )



def _blacklist_user_tokens(user):
    """Invalida todos los refresh tokens emitidos para el usuario.

    Se usa al cambiar la contraseña: si un token se filtró, deja de poder
    renovar el acceso.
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

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "user": UserSerializer(user).data,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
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


class DeleteAccountView(APIView):
    """Elimina la cuenta del propio usuario y todos sus datos asociados.

    Requerido por Google Play para apps que permiten crear cuentas. El admin
    no puede eliminarse desde aquí para no dejar la plataforma sin acceso.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.is_staff or request.user.is_superuser:
            return Response(
                {"detail": "La cuenta de administrador no se puede eliminar."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = DeleteAccountSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        user = request.user
        _blacklist_user_tokens(user)
        _delete_user_media(user)
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
