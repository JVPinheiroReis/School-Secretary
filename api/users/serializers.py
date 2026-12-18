from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from school.serializers import ProfessorSerializer
from students.serializers import GuardianSerializer, StudentSerializer
from utils.totp import verify_totp_code


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    totp_code = serializers.CharField(required=False, allow_blank=True, write_only=True)

    def validate(self, attrs):
        totp_code = attrs.pop("totp_code", "")
        data = super().validate(attrs)
        if getattr(self.user, "two_factor_enabled", False):
            if not totp_code:
                raise serializers.ValidationError(
                    {
                        "totp_code": "Two-factor authentication code is required.",
                        "two_factor_required": True,
                    }
                )
            if not verify_totp_code(self.user.two_factor_secret, totp_code):
                raise serializers.ValidationError(
                    {"totp_code": "Invalid two-factor authentication code."}
                )
        return data


class UserSerializer(serializers.ModelSerializer):
    profile = serializers.JSONField(write_only=True, required=False)

    class Meta:
        model = get_user_model()
        fields = [
            "id",
            "email",
            "name",
            "password",
            "role",
            "is_active",
            "is_staff",
            "is_superuser",
            "two_factor_enabled",
            "profile",
        ]
        read_only_fields = ["is_staff", "is_superuser", "two_factor_enabled"]
        extra_kwargs = {"password": {"write_only": True, "required": False}}

    def validate(self, attrs):
        if self.instance is None and not attrs.get("password"):
            raise serializers.ValidationError(
                {"password": "Password is required when creating a user."}
            )
        return super().validate(attrs)

    def validate_role(self, value):
        request = self.context.get("request")
        if request and hasattr(request, "user") and request.user.is_authenticated:
            user = request.user
            if self.instance:
                if not (user.is_staff or user.is_superuser) and value != self.instance.role:
                    raise serializers.ValidationError(
                        "Only administrators can change a user's role."
                    )
                if (
                    self.instance.role == get_user_model().Role.SUPERUSER
                    and not user.is_superuser
                    and value != self.instance.role
                ):
                    raise serializers.ValidationError(
                        "Only superusers can modify a superuser's role."
                    )
            if value == get_user_model().Role.SUPERUSER and not user.is_superuser:
                raise serializers.ValidationError(
                    "Only superusers can assign the SUPERUSER role."
                )
        return value

    def create(self, validated_data):
        profile_data = validated_data.pop("profile", None)
        with transaction.atomic():
            user = get_user_model().objects.create_user(**validated_data)

            if profile_data is not None:
                if user.role == get_user_model().Role.STUDENT:
                    profile_serializer = StudentSerializer(data=profile_data)
                elif user.role == get_user_model().Role.GUARDIAN:
                    profile_serializer = GuardianSerializer(data=profile_data)
                elif user.role == get_user_model().Role.PROFESSOR:
                    profile_serializer = ProfessorSerializer(data=profile_data)
                else:
                    profile_serializer = None

                if profile_serializer:
                    profile_serializer.is_valid(raise_exception=True)
                    profile_serializer.save(user=user)

        return user

    def update(self, instance, validated_data):
        validated_data.pop("profile", None)
        request = self.context.get("request")
        if request and hasattr(request, "user"):
            if not (request.user.is_staff or request.user.is_superuser):
                validated_data.pop("is_active", None)
        password = validated_data.pop("password", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        if password:
            instance.set_password(password)
        instance.save()
        return instance


class UserProfileSerializer(serializers.ModelSerializer):
    profile_details = serializers.SerializerMethodField()

    class Meta:
        model = get_user_model()
        fields = [
            "id",
            "email",
            "name",
            "role",
            "is_staff",
            "is_superuser",
            "is_active",
            "two_factor_enabled",
            "profile_details",
        ]

    def get_profile_details(self, obj):
        profile = obj.profile
        if profile:
            if obj.role == get_user_model().Role.STUDENT:
                from students.serializers import StudentSerializer

                return StudentSerializer(profile, context=self.context).data
            elif obj.role == get_user_model().Role.GUARDIAN:
                from students.serializers import GuardianSerializer

                return GuardianSerializer(profile, context=self.context).data
            elif obj.role == get_user_model().Role.PROFESSOR:
                from school.serializers import ProfessorSerializer

                return ProfessorSerializer(profile, context=self.context).data
        return None


class AuditLogSerializer(serializers.ModelSerializer):
    actor_email = serializers.CharField(source="actor.email", read_only=True)

    class Meta:
        from .models import AuditLog

        model = AuditLog
        fields = [
            "id",
            "actor",
            "actor_name",
            "actor_email",
            "action",
            "model_name",
            "object_id",
            "summary",
            "created_at",
        ]
