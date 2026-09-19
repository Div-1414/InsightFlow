import re

file_path = r'frontend/src/components/CompanySidebar.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r"        { path: '/company/users', icon: 'fa-users', label: 'Team', visible: isCompanyAdmin() },"
new_code = r"        { path: '/company/users', icon: 'fa-users', label: 'Team', visible: isCompanyAdmin() }," + "\n        { path: '/company/audit-logs', icon: 'fa-shield-halved', label: 'Activity Logs', visible: isCompanyAdmin() },"

content = content.replace(old_code, new_code)

# Wait, the frontend permissions array said hasPermission('view_team') for Team!
# And earlier I noticed UserViewSet was locked behind view_team.
# So I should also fix the Team visible condition!
old_team = r"{ path: '/company/users', icon: 'fa-users', label: 'Team', visible: isCompanyAdmin() }"
new_team = r"{ path: '/company/users', icon: 'fa-users', label: 'Team', visible: isCompanyAdmin() || hasPermission('view_team') }"
content = content.replace(old_team, new_team)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Company Sidebar updated")
