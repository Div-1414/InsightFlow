import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r'''class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsPlatformOwnerPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['action', 'description', 'user__email']
    ordering_fields = ['created_at']

    def get_queryset(self):
        return AuditLog.objects.select_related('user', 'company').order_by('-created_at')'''

new_code = r'''class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['action', 'description', 'user__email']
    ordering_fields = ['created_at']

    def get_queryset(self):
        user = self.request.user
        qs = AuditLog.objects.select_related('user', 'company').order_by('-created_at')
        if user.is_platform_owner:
            return qs
        if user.is_company_admin:
            return qs.filter(company=user.company)
        return qs.none()'''

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("AuditLogViewSet patched")
