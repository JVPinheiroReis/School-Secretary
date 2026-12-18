"""Automatic notification dispatch signals respecting user channel preferences."""

from __future__ import annotations

import logging

from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from school.models import AgendaItem, Notification, NotificationPreference
from students.models import Guardian, Presence, Suspension, Warning

logger = logging.getLogger(__name__)
User = get_user_model()

CATEGORY_PREF_MAP = {
    "GRADE": "notify_grades",
    "ABSENCE": "notify_absences",
    "WARNING": "notify_occurrences",
    "SUSPENSION": "notify_occurrences",
    "ASSIGNMENT": "notify_agenda",
    "EXAM": "notify_agenda",
    "EVENT": "notify_events",
}


def dispatch_multichannel_notification(
    recipient,
    *,
    notification_type: str,
    title: str,
    message: str,
    requires_confirmation: bool = False,
    batch_key: str = "",
) -> Notification | None:
    """Create an in-app notification and record active delivery channels per preference."""
    pref = NotificationPreference.objects.filter(user=recipient).first()
    pref_attr = CATEGORY_PREF_MAP.get(notification_type)
    if pref and pref_attr and not getattr(pref, pref_attr, True):
        return None

    channels = ["IN_APP"]
    if pref is None or pref.email_enabled:
        channels.append("EMAIL")
    if pref is None or pref.web_push_enabled:
        channels.append("WEB_PUSH")
    if pref and pref.whatsapp_enabled and pref.whatsapp_number:
        channels.append("WHATSAPP")

    notification = Notification.objects.create(
        recipient=recipient,
        notification_type=notification_type,
        title=title,
        message=message,
        channels=",".join(channels),
        requires_confirmation=requires_confirmation,
        batch_key=batch_key,
    )

    if "WHATSAPP" in channels:
        logger.info("Queued WhatsApp notification %s for %s", notification.id, recipient.email)

    return notification


def dispatch_bulk_notifications(
    recipients,
    *,
    notification_type: str,
    title: str,
    message: str,
    requires_confirmation: bool = False,
    batch_key: str = "",
) -> list[Notification]:
    """Create notifications in bulk while loading preferences in a single query."""
    unique_recipients = []
    seen_ids: set[int] = set()
    for user in recipients:
        if user is None or user.id in seen_ids:
            continue
        seen_ids.add(user.id)
        unique_recipients.append(user)

    if not unique_recipients:
        return []

    prefs_by_user = {
        pref.user_id: pref
        for pref in NotificationPreference.objects.filter(user_id__in=seen_ids)
    }
    pref_attr = CATEGORY_PREF_MAP.get(notification_type)

    to_create: list[Notification] = []
    whatsapp_emails: list[str] = []
    for recipient in unique_recipients:
        pref = prefs_by_user.get(recipient.id)
        if pref and pref_attr and not getattr(pref, pref_attr, True):
            continue

        channels = ["IN_APP"]
        if pref is None or pref.email_enabled:
            channels.append("EMAIL")
        if pref is None or pref.web_push_enabled:
            channels.append("WEB_PUSH")
        if pref and pref.whatsapp_enabled and pref.whatsapp_number:
            channels.append("WHATSAPP")
            whatsapp_emails.append(recipient.email)

        to_create.append(
            Notification(
                recipient=recipient,
                notification_type=notification_type,
                title=title,
                message=message,
                channels=",".join(channels),
                requires_confirmation=requires_confirmation,
                batch_key=batch_key,
            )
        )

    if not to_create:
        return []

    created = Notification.objects.bulk_create(to_create)
    for email in whatsapp_emails:
        logger.info("Queued WhatsApp notification (%s) for %s", batch_key or "direct", email)
    return created


@receiver(post_save, sender=AgendaItem)
def notify_guardians_on_agenda_item(sender, instance: AgendaItem, created: bool, **kwargs):
    if not created:
        return
    notif_type = (
        "EXAM"
        if instance.category == "EXAM"
        else "ASSIGNMENT"
        if instance.category == "ASSIGNMENT"
        else "EVENT"
    )
    guardians = Guardian.objects.select_related("user").all()
    dispatch_bulk_notifications(
        (g.user for g in guardians),
        notification_type=notif_type,
        title=f"New agenda item: {instance.title}",
        message=f"Scheduled for {instance.date.isoformat()}. {instance.description or ''}".strip(),
    )


@receiver(post_save, sender=Warning)
def notify_on_warning(sender, instance: Warning, created: bool, **kwargs):
    if not created:
        return
    recipients = [instance.student.user]
    recipients.extend(g.user for g in instance.student.guardians.select_related("user").all())
    dispatch_bulk_notifications(
        recipients,
        notification_type="WARNING",
        title=f"Disciplinary warning: {instance.student.full_name}",
        message=f"Date: {instance.date.isoformat()} — {instance.reason}",
        requires_confirmation=True,
    )


@receiver(post_save, sender=Suspension)
def notify_on_suspension(sender, instance: Suspension, created: bool, **kwargs):
    if not created:
        return
    recipients = [instance.student.user]
    recipients.extend(g.user for g in instance.student.guardians.select_related("user").all())
    dispatch_bulk_notifications(
        recipients,
        notification_type="SUSPENSION",
        title=f"Suspension notice: {instance.student.full_name}",
        message=(
            f"Period: {instance.start_date.isoformat()} to {instance.end_date.isoformat()} — "
            f"{instance.reason}"
        ),
        requires_confirmation=True,
    )


@receiver(post_save, sender=Presence)
def notify_on_excessive_absences(sender, instance: Presence, created: bool, **kwargs):
    if not instance.student_id:
        return
    total_days = Presence.objects.filter(student_id=instance.student_id).count()
    if total_days < 4:
        return
    absences = Presence.objects.filter(student_id=instance.student_id, presence=False).count()
    rate = (absences / total_days) * 100
    if rate <= 25:
        return

    today = timezone.localdate()
    title = f"Excessive absence alert (>25%): {instance.student.full_name}"
    already_sent = Notification.objects.filter(
        notification_type="ABSENCE",
        title=title,
        created_at__date=today,
    ).exists()
    if already_sent:
        return

    staff_users = list(User.objects.filter(role__in=[User.Role.STAFF, User.Role.SUPERUSER], is_active=True))
    guardian_users = [g.user for g in instance.student.guardians.select_related("user").all()]
    dispatch_bulk_notifications(
        [*staff_users, *guardian_users],
        notification_type="ABSENCE",
        title=title,
        message=(
            f"{instance.student.full_name} reached {rate:.1f}% absences "
            f"({absences} absences out of {total_days} recorded classes)."
        ),
        requires_confirmation=True,
    )
