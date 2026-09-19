import re

file_path = r'backend/inventory/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace IsInventorySubscriberPermission logic
old_perm = r'''class IsInventorySubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner:
            return True
        try:
            if not request.user.can_access_inventory:
                return False
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission('manage_inventory')
            return request.user.has_permission('view_inventory')
        except Exception:
            return False'''

new_perm = r'''class IsInventorySubscriberPermission(IsAuthenticated):
    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if request.user.is_platform_owner:
            return True
        try:
            if not request.user.can_access_inventory:
                return False
            
            # Allow views to define their specific explicit permissions, default to inventory
            req_perms = getattr(view, 'explicit_permissions', {'view': 'view_inventory', 'manage': 'manage_inventory'})
            
            if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
                return request.user.has_permission(req_perms['manage'])
            return request.user.has_permission(req_perms['view'])
        except Exception:
            return False'''

content = content.replace(old_perm, new_perm)

# Add explicit_permissions to specific ViewSets
def add_explicit_perms(viewset_name, view_perm, manage_perm):
    global content
    old_def = f"class {viewset_name}("
    # find where it's defined
    lines = content.split('\n')
    for i, line in enumerate(lines):
        if line.startswith(old_def):
            # insert after this line
            lines.insert(i + 1, f"    explicit_permissions = {{'view': '{view_perm}', 'manage': '{manage_perm}'}}")
            break
    content = '\n'.join(lines)

add_explicit_perms('SupplierViewSet', 'view_suppliers', 'manage_suppliers')
add_explicit_perms('PurchaseOrderViewSet', 'view_purchases', 'manage_purchases')
add_explicit_perms('WarehouseViewSet', 'view_inventory', 'manage_warehouses')
add_explicit_perms('WarehouseTransferViewSet', 'view_inventory', 'manage_stock')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Inventory permissions updated")
