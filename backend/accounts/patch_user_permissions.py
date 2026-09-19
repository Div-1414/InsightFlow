import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add IsTeamManagerPermission
perm_code = r'''class IsTeamManagerPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner or request.user.is_company_admin:
            return True
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission('manage_team')
        return request.user.has_permission('view_team')
'''

# Insert it before UserViewSet
import_marker = "class UserViewSet(viewsets.ModelViewSet):"
content = content.replace(import_marker, perm_code + "\n" + import_marker)

# Update UserViewSet permission_classes
old_perm = "    permission_classes = [IsAuthenticated]"
new_perm = "    permission_classes = [IsTeamManagerPermission]"
# Only replace the one inside UserViewSet
# We will do a targeted replace
idx = content.find(import_marker)
if idx != -1:
    idx2 = content.find(old_perm, idx)
    if idx2 != -1:
        content = content[:idx2] + new_perm + content[idx2+len(old_perm):]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("UserViewSet permissions updated")
