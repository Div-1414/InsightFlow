from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from accounts.models import Company
from .serializers import CompanyBrandingSerializer
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser

class IsCompanyAdminOrSuperAdmin(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        return request.user.is_platform_owner or request.user.is_company_admin

class CompanyBrandingViewSet(viewsets.ModelViewSet):
    serializer_class = CompanyBrandingSerializer
    permission_classes = [IsCompanyAdminOrSuperAdmin]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    
    def get_queryset(self):
        if self.request.user.is_platform_owner:
            return Company.objects.all()
        return Company.objects.filter(id=self.request.user.company_id)

    def perform_create(self, serializer):
        # We don't actually create a new company here, we update the existing one
        pass
