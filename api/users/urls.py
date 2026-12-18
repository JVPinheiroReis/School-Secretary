from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AuditLogViewSet,
    CustomTokenObtainPairView,
    CustomTokenRefreshView,
    UserViewSet,
)

router = DefaultRouter()
router.register(r"audit-logs", AuditLogViewSet, basename="audit-logs")
router.register(r"", UserViewSet, basename="users")

urlpatterns = [
    path(
        "token/",
        CustomTokenObtainPairView.as_view(),
        name="token_obtain_pair",
    ),
    path(
        "token/refresh/",
        CustomTokenRefreshView.as_view(),
        name="token_refresh",
    ),
    path("", include(router.urls)),
]
