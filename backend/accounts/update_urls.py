import re

file_path = r'backend/accounts/urls.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_pattern = r'from \.views import \((.*?)\)'
def add_import(match):
    imports = match.group(1)
    if 'EmployeeSeatRequestViewSet' not in imports:
        return 'from .views import (' + imports + ', EmployeeSeatRequestViewSet)'
    return match.group(0)

content = re.sub(import_pattern, add_import, content, flags=re.DOTALL)

if 'router.register(\'employee-seat-requests\'' not in content:
    content = content.replace(
        "router.register('system-settings', SystemSettingsViewSet, basename='system-settings')",
        "router.register('system-settings', SystemSettingsViewSet, basename='system-settings')\nrouter.register('employee-seat-requests', EmployeeSeatRequestViewSet, basename='employee-seat-request')"
    )

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
