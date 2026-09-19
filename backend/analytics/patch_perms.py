import re

file_path = r'backend/analytics/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_analytics = r'''class IsAnalyticsSubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        try:
            if not getattr(request.user.company.subscription, 'can_access_analytics', False):
                return False
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission('manage_analytics')
            return request.user.has_permission('view_analytics')
        except Exception:
            return False'''

new_analytics = r'''class IsAnalyticsSubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        try:
            if not getattr(request.user.company.subscription, 'can_access_analytics', False):
                return False
            
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_analytics', 'manage': 'manage_analytics'})
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False'''

old_advisor = r'''class IsBusinessSuiteSubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        try:
            sub = request.user.company.subscription
            if not getattr(sub, 'can_access_business_advisor', False):
                return False
            return request.user.has_permission('view_reports')  # Business Suite Advisor uses view_reports logic
        except Exception:
            return False'''

new_advisor = r'''class IsBusinessSuiteSubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if getattr(request.user, 'is_platform_owner', False):
            return True
        try:
            sub = request.user.company.subscription
            if not getattr(sub, 'can_access_business_advisor', False):
                return False
            
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_business_advisor', 'manage': 'view_business_advisor'})
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False'''

content = content.replace(old_analytics, new_analytics)
content = content.replace(old_advisor, new_advisor)

# Add explicit_permissions to views
def add_explicit_perms(viewset_name, view_perm, manage_perm):
    global content
    old_def = f"class {viewset_name}("
    lines = content.split('\n')
    for i, line in enumerate(lines):
        if line.startswith(old_def):
            lines.insert(i + 1, f"    explicit_permissions = {{'view': '{view_perm}', 'manage': '{manage_perm}'}}")
            break
    content = '\n'.join(lines)

add_explicit_perms('ReportViewSet', 'view_reports', 'view_reports')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Analytics updated")
