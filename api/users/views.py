import logging

from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.mail import send_mail
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from utils.qrcode_svg import generate_qr_svg_data_uri
from utils.totp import build_otpauth_uri, generate_totp_secret, verify_totp_code

from .models import AuditLog
from .permissions import IsOwnerOrStaff, IsStaff
from .serializers import (
    AuditLogSerializer,
    CustomTokenObtainPairSerializer,
    UserProfileSerializer,
    UserSerializer,
)

logger = logging.getLogger(__name__)
User = get_user_model()


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all().order_by("name", "email")
    serializer_class = UserSerializer
    filter_backends = [filters.SearchFilter]
    search_fields = ["name", "email", "role"]

    def get_permissions(self):
        if self.action in ["password_reset", "password_reset_confirm"]:
            self.permission_classes = [AllowAny]
        elif self.action in [
            "create",
            "list",
            "destroy",
            "two_factor_setup",
            "two_factor_verify",
            "two_factor_disable",
        ]:
            self.permission_classes = [IsStaff]
        elif self.action in ["update", "partial_update", "retrieve"]:
            self.permission_classes = [IsOwnerOrStaff]
        else:
            self.permission_classes = [IsAuthenticated]
        return super().get_permissions()

    def get_queryset(self):
        qs = super().get_queryset()
        role = self.request.query_params.get("role")
        if role:
            qs = qs.filter(role=role)
        return qs

    def perform_update(self, serializer):
        instance = serializer.instance
        if instance.is_superuser and not self.request.user.is_superuser:
            raise PermissionDenied("Only superusers can modify a superuser account.")
        serializer.save()

    def perform_destroy(self, instance):
        if instance.pk == self.request.user.pk:
            raise PermissionDenied("You cannot delete your own account.")
        if instance.is_superuser and not self.request.user.is_superuser:
            raise PermissionDenied("Only superusers can delete a superuser account.")
        instance.delete()

    @action(detail=False, methods=["get"], url_path="me")
    def me(self, request):
        serializer = UserProfileSerializer(request.user, context={"request": request})
        return Response(serializer.data)

    @action(detail=False, methods=["post"], url_path="change-password")
    def change_password(self, request):
        current_password = request.data.get("current_password", "")
        new_password = request.data.get("new_password", "")

        if not current_password or not new_password:
            return Response(
                {"error": "Both current_password and new_password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.check_password(current_password):
            return Response(
                {"error": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user=request.user)
        except DjangoValidationError as exc:
            return Response(
                {"error": " ".join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        request.user.set_password(new_password)
        request.user.save(update_fields=["password"])
        return Response({"status": "Password updated successfully."})

    @action(detail=False, methods=["post"], url_path="password-reset")
    def password_reset(self, request):
        email = str(request.data.get("email", "")).strip().lower()
        if not email:
            return Response(
                {"error": "Email address is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000").rstrip("/")
            reset_link = f"{frontend_url}/reset-password?uid={uid}&token={token}"
            send_mail(
                subject="School Secretary - Password Reset Request",
                message=(
                    f"Hello {user.name},\n\n"
                    f"Use the link below to reset your password:\n{reset_link}\n\n"
                    "If you did not request this, you can safely ignore this message."
                ),
                from_email=getattr(
                    settings, "DEFAULT_FROM_EMAIL", "no-reply@colegioexemplo.edu.br"
                ),
                recipient_list=[user.email],
                fail_silently=False,
            )
            if settings.DEBUG:
                logger.info("Password reset link generated for %s: %s", user.email, reset_link)

        return Response(
            {
                "status": (
                    "If an account with that email exists, password reset "
                    "instructions have been sent."
                )
            }
        )

    @action(detail=False, methods=["post"], url_path="password-reset/confirm")
    def password_reset_confirm(self, request):
        uid = str(request.data.get("uid", "")).strip()
        token = str(request.data.get("token", "")).strip()
        new_password = request.data.get("new_password", "")

        if not uid or not token or not new_password:
            return Response(
                {"error": "uid, token, and new_password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id, is_active=True)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"error": "Invalid or expired password reset link."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not default_token_generator.check_token(user, token):
            return Response(
                {"error": "Invalid or expired password reset token."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_password(new_password, user=user)
        except DjangoValidationError as exc:
            return Response(
                {"error": " ".join(exc.messages)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(new_password)
        user.save(update_fields=["password"])
        return Response({"status": "Password has been reset successfully."})

    @action(detail=False, methods=["post"], url_path="2fa/setup")
    def two_factor_setup(self, request):
        if request.user.two_factor_enabled:
            return Response(
                {"error": "Disable existing two-factor authentication before reconfiguring."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        secret = generate_totp_secret()
        request.user.two_factor_secret = secret
        request.user.save(update_fields=["two_factor_secret"])
        uri = build_otpauth_uri(secret, request.user.email)
        qr_data_uri = generate_qr_svg_data_uri(uri)
        return Response(
            {
                "secret": secret,
                "otpauth_uri": uri,
                "qr_data_uri": qr_data_uri,
                "two_factor_enabled": request.user.two_factor_enabled,
            }
        )

    @action(detail=False, methods=["post"], url_path="2fa/verify")
    def two_factor_verify(self, request):
        code = str(request.data.get("code", "")).strip()
        if not request.user.two_factor_secret:
            return Response(
                {"error": "Two-factor setup has not been initiated."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not verify_totp_code(request.user.two_factor_secret, code):
            return Response(
                {"error": "Invalid verification code."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        request.user.two_factor_enabled = True
        request.user.save(update_fields=["two_factor_enabled"])
        return Response({"status": "Two-factor authentication enabled.", "two_factor_enabled": True})

    @action(detail=False, methods=["post"], url_path="2fa/disable")
    def two_factor_disable(self, request):
        current_password = request.data.get("current_password", "")
        if not current_password or not request.user.check_password(current_password):
            return Response(
                {"error": "Current password is required to disable 2FA."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        request.user.two_factor_enabled = False
        request.user.two_factor_secret = ""
        request.user.save(update_fields=["two_factor_enabled", "two_factor_secret"])
        return Response(
            {"status": "Two-factor authentication disabled.", "two_factor_enabled": False}
        )


class CustomTokenObtainPairView(TokenObtainPairView):
    permission_classes = [AllowAny]
    serializer_class = CustomTokenObtainPairSerializer


class CustomTokenRefreshView(TokenRefreshView):
    permission_classes = [AllowAny]


class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related("actor").all().order_by("-created_at")
    serializer_class = AuditLogSerializer
    permission_classes = [IsStaff]
    filter_backends = [filters.SearchFilter]
    search_fields = ["actor_name", "model_name", "object_id", "summary", "action"]

    def get_queryset(self):
        qs = super().get_queryset()
        action_param = self.request.query_params.get("action")
        model_param = self.request.query_params.get("model_name")
        if action_param:
            qs = qs.filter(action=action_param.upper())
        if model_param:
            qs = qs.filter(model_name__iexact=model_param)
        return qs
