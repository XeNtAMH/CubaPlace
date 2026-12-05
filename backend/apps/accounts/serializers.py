from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from apps.billing.services import get_effective_subscription

User = get_user_model()


class SubscriptionSummarySerializer(serializers.Serializer):
    plan_name = serializers.CharField(read_only=True)
    status = serializers.CharField(read_only=True)
    effective_status = serializers.CharField(read_only=True)
    has_access = serializers.BooleanField(read_only=True)
    is_permanent = serializers.BooleanField(read_only=True)
    days_left = serializers.IntegerField(read_only=True)
    current_period_end = serializers.DateField(read_only=True)


class UserSerializer(serializers.ModelSerializer):
    display_name = serializers.CharField(read_only=True)
    subscription = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id",
            "email",
            "full_name",
            "display_name",
            "phone",
            "whatsapp",
            "is_staff",
            "is_verified",
            "created_at",
            "subscription",
        )
        read_only_fields = (
            "id",
            "email",
            "is_staff",
            "is_verified",
            "created_at",
            "subscription",
        )

    def get_subscription(self, obj):
        subscription = get_effective_subscription(obj)
        if not subscription:
            return None
        return {
            "plan_name": subscription.plan.name,
            "status": subscription.status,
            "effective_status": subscription.effective_status,
            "has_access": subscription.has_access,
            "is_permanent": subscription.is_permanent,
            "days_left": subscription.days_left,
            "current_period_end": subscription.current_period_end,
        }


class ProfileUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("full_name", "phone", "whatsapp")


class RegisterSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=10)
    full_name = serializers.CharField(max_length=150)
    phone = serializers.CharField(max_length=30, required=False, allow_blank=True)
    whatsapp = serializers.CharField(max_length=30, required=False, allow_blank=True)

    def validate_email(self, value):
        value = value.strip().lower()
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Ya existe una cuenta con este correo.")
        return value

    def validate_password(self, value):
        try:
            validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            full_name=validated_data["full_name"].strip(),
            phone=validated_data.get("phone", "").strip(),
            whatsapp=validated_data.get("whatsapp", "").strip(),
        )
        # Sin plan ni suscripción: el administrador activa la cuenta cuando
        # confirma el pago por Transfermóvil.
        return user


class LoginSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        token["full_name"] = user.full_name
        token["is_staff"] = user.is_staff
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=10)

    def validate_current_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("La contraseña actual no es correcta.")
        return value

    def validate_new_password(self, value):
        try:
            validate_password(value, self.context["request"].user)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages)) from exc
        return value


class DeleteAccountSerializer(serializers.Serializer):
    """Confirma la eliminación de la propia cuenta.

    Se exige la contraseña actual y la palabra ELIMINAR para evitar borrados
    accidentales. Google Play exige que cualquier app con cuentas permita
    eliminarlas desde dentro de la propia app.
    """

    password = serializers.CharField(write_only=True)
    confirm = serializers.CharField(write_only=True)

    def validate_password(self, value):
        if not self.context["request"].user.check_password(value):
            raise serializers.ValidationError("La contraseña no es correcta.")
        return value

    def validate_confirm(self, value):
        if value.strip().upper() != "ELIMINAR":
            raise serializers.ValidationError("Escribe ELIMINAR para confirmar.")
        return value
