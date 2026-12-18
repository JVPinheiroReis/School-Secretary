"""Strict professor scope helpers for RBAC isolation across groups and subjects."""

from __future__ import annotations

from rest_framework.exceptions import PermissionDenied
from school.models import Lesson


def is_strict_professor(user) -> bool:
    """Return True when the user is a Professor (and not Staff/Superuser)."""
    return bool(
        user
        and user.is_authenticated
        and not (user.is_staff or user.is_superuser)
        and getattr(user, "role", None) == "PROFESSOR"
    )


def get_professor_scope(user) -> tuple[set[int], set[int]]:
    """Return (group_ids, subject_ids) assigned to the professor via lessons/profile."""
    professor = getattr(user, "professor_profile", None)
    if professor is None:
        return set(), set()

    lessons = Lesson.objects.filter(professor=professor).values_list(
        "group_id", "subject_id"
    )
    group_ids: set[int] = set()
    subject_ids: set[int] = set()
    for gid, sid in lessons:
        if gid is not None:
            group_ids.add(gid)
        if sid is not None:
            subject_ids.add(sid)

    if professor.subject_id is not None:
        subject_ids.add(professor.subject_id)

    return group_ids, subject_ids


def assert_professor_scope(
    user,
    *,
    group_id: int | None = None,
    subject_id: int | None = None,
) -> None:
    """Raise PermissionDenied if a professor attempts to access/edit outside their scope."""
    if not is_strict_professor(user):
        return

    group_ids, subject_ids = get_professor_scope(user)
    if group_id is not None and group_id not in group_ids:
        raise PermissionDenied(
            "You can only view or modify records for your assigned groups."
        )
    if subject_id is not None and subject_id not in subject_ids:
        raise PermissionDenied(
            "You can only view or modify records for your assigned subjects."
        )
