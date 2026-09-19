import re

file_path = r'backend/accounts/treasury_views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_perm = r'''class IsTreasurySubscriberPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        if not getattr(request.user, 'company', None):
            return False
        # Basic treasury is available for both plans
        return True'''

new_perm = r'''class IsTreasurySubscriberPermission(permissions.BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        if not getattr(request.user, 'company', None):
            return False
            
        req_perms = getattr(view, 'explicit_permissions', {'view': 'view_treasury', 'manage': 'manual_treasury'})
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission(req_perms['manage'])
        return request.user.has_permission(req_perms['view'])'''

content = content.replace(old_perm, new_perm)
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Treasury 2 updated")
