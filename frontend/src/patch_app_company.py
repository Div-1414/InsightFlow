import re

file_path = r'frontend/src/App.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove seat-requests from Company routes. It occurs twice.
# We know the first one is under platform, the second one is under company.
lines = content.split('\n')
new_lines = []
platform_seen = False
for line in lines:
    if "seat-requests" in line:
        if not platform_seen:
            # Keep the first one
            new_lines.append(line)
            platform_seen = True
        else:
            # Skip the second one (Company)
            continue
    else:
        new_lines.append(line)

content = '\n'.join(new_lines)

# 2. Add audit-logs to Company routes.
# Let's put it right after users route:
users_route = r'<Route path="users"          element={withSuspense(UserManagement)} />'
audit_route = r'<Route path="users"          element={withSuspense(UserManagement)} />' + "\n                    <Route path=\"audit-logs\"     element={withSuspense(AuditLogs)} />"
content = content.replace(users_route, audit_route)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("App.js company patched")
