"""Audit trail context and signal handlers for sensitive school models."""

from __future__ import annotations

from contextvars import ContextVar

from django.db.models.signals import post_delete, post_save
from rest_framework_simplejwt.authentication import JWTAuthentication

_current_actor: ContextVar = ContextVar("audit_current_actor", default=None)


def set_current_actor(user) -> None:
    if user is not None and getattr(user, "is_authenticated", False):
        _current_actor.set(user)
    else:
        _current_actor.set(None)


def get_current_actor():
    return _current_actor.get()


class AuditJWTAuthentication(JWTAuthentication):
    """JWT authentication that records the authenticated actor for audit logging."""

    def authenticate(self, request):
        result = super().authenticate(request)
        if result is not None:
            set_current_actor(result[0])
        return result


def record_audit_event(
    *,
    action: str,
    model_name: str,
    object_id: str | int,
    summary: str,
    actor=None,
) -> None:
    from users.models import AuditLog

    resolved_actor = actor if actor is not None else get_current_actor()
    actor_user = (
        resolved_actor
        if resolved_actor is not None and getattr(resolved_actor, "is_authenticated", False)
        else None
    )
    AuditLog.objects.create(
        actor=actor_user,
        actor_name=actor_user.name if actor_user else "System",
        action=action,
        model_name=model_name,
        object_id=str(object_id),
        summary=summary[:500],
    )


def connect_audit_signals() -> None:
    from students.models import (
        Contract,
        Enrollment,
        Grade,
        Suspension,
        Tuition,
        Warning,
    )

    tracked_models = (Grade, Contract, Tuition, Warning, Suspension, Enrollment)

    def _on_save(sender, instance, created, **kwargs):
        action = "CREATE" if created else "UPDATE"
        record_audit_event(
            action=action,
            model_name=sender.__name__,
            object_id=instance.pk or "",
            summary=str(instance),
        )

    def _on_delete(sender, instance, **kwargs):
        record_audit_event(
            action="DELETE",
            model_name=sender.__name__,
            object_id=instance.pk or "",
            summary=str(instance),
        )

    for model in tracked_models:
        post_save.connect(
            _on_save,
            sender=model,
            dispatch_uid=f"audit_save_{model.__name__}",
        )
        post_delete.connect(
            _on_delete,
            sender=model,
            dispatch_uid=f"audit_delete_{model.__name__}",
        )
