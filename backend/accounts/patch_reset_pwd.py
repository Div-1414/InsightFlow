import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r"        if not request.user.is_company_admin and not request.user.is_platform_owner:"
new_code = r"        if not request.user.is_company_admin and not request.user.is_platform_owner and not request.user.has_permission('manage_team'):"

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("reset_password patched")
