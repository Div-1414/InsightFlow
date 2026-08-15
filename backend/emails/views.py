from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import EmailLog
from .serializers import EmailLogSerializer

class IsPlatformOwner(IsAuthenticated):
    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.is_platform_owner

class EmailLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = EmailLogSerializer
    permission_classes = [IsPlatformOwner]

    def get_queryset(self):
        return EmailLog.objects.all()
