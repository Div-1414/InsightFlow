import re

# 1. Update sales/permissions.py
file_path = r'backend/sales/permissions.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_perm = r'''        # 2. Employee RBAC Check
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission('manage_sales')
        return request.user.has_permission('view_sales')'''

new_perm = r'''        # 2. Employee RBAC Check
        req_perms = getattr(view, 'explicit_permissions', {'view': 'view_sales', 'manage': 'manage_sales'})
        
        if request.method in ['POST', 'PUT', 'PATCH', 'DELETE']:
            return request.user.has_permission(req_perms['manage'])
        return request.user.has_permission(req_perms['view'])'''

content = content.replace(old_perm, new_perm)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

# 2. Update sales/views.py
file_path2 = r'backend/sales/views.py'
with open(file_path2, 'r', encoding='utf-8') as f:
    content2 = f.read()

def add_explicit_perms2(viewset_name, view_perm, manage_perm):
    global content2
    old_def = f"class {viewset_name}("
    lines = content2.split('\n')
    for i, line in enumerate(lines):
        if line.startswith(old_def):
            lines.insert(i + 1, f"    explicit_permissions = {{'view': '{view_perm}', 'manage': '{manage_perm}'}}")
            break
    content2 = '\n'.join(lines)

add_explicit_perms2('CustomerViewSet', 'view_customers', 'manage_customers')

with open(file_path2, 'w', encoding='utf-8') as f:
    f.write(content2)

print("Sales permissions updated")
