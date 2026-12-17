from rest_framework import routers

from .views import (
    AbsenceJustificationViewSet,
    ContractViewSet,
    EnrollmentDocumentViewSet,
    EnrollmentViewSet,
    GradeViewSet,
    GuardianViewSet,
    IssuedDeclarationViewSet,
    PresenceViewSet,
    StudentViewSet,
    SuspensionViewSet,
    TuitionViewSet,
    WarningViewSet,
)

router = routers.DefaultRouter()
router.register(r"grades", GradeViewSet, basename="grades")
router.register(r"guardians", GuardianViewSet, basename="guardians")
router.register(r"contracts", ContractViewSet, basename="contracts")
router.register(r"presences", PresenceViewSet, basename="presences")
router.register(r"warnings", WarningViewSet, basename="warnings")
router.register(r"suspensions", SuspensionViewSet, basename="suspensions")
router.register(r"tuitions", TuitionViewSet, basename="tuitions")
router.register(r"enrollments", EnrollmentViewSet, basename="enrollments")
router.register(
    r"enrollment-documents",
    EnrollmentDocumentViewSet,
    basename="enrollment-documents",
)
router.register(
    r"absence-justifications",
    AbsenceJustificationViewSet,
    basename="absence-justifications",
)
router.register(
    r"declarations",
    IssuedDeclarationViewSet,
    basename="declarations",
)
router.register(r"", StudentViewSet, basename="students")

urlpatterns = router.urls
