import re

# 1. Update suite_treasury_views.py
file_path = r'backend/accounts/suite_treasury_views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_perm = r'''    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        if not getattr(request.user, 'company', None):
            return False
        if hasattr(request.user.company, 'subscription'):
            sub = request.user.company.subscription
            return bool(sub.can_access_business_advisor)
        return False'''

new_perm = r'''    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        if not getattr(request.user, 'company', None):
            return False
            
        try:
            sub = request.user.company.subscription
            if not bool(sub.can_access_business_advisor):
                return False
                
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_treasury', 'manage': 'manual_treasury'})
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False'''

content = content.replace(old_perm, new_perm)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Suite Treasury updated")
