from rest_framework import permissions

class IsSalesSubscriberPermission(permissions.BasePermission):
    """
    Allows access only if the user's company subscription can access sales/inventory.
    """
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
            
        if request.user.is_platform_owner:
            return True
            
        if not request.user.company:
            return False
            
        # 1. Subscription Check
        if not request.user.company.subscription.can_access_inventory:
            return False
            
        # 2. Employee RBAC Check
        req_perms = getattr(view, 'explicit_permissions', {'view': 'view_sales', 'manage': 'manage_sales'})
        
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission(req_perms['manage'])
        return request.user.has_permission(req_perms['view'])
