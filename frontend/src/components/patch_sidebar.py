import re

file_path = r'frontend/src/components/PlatformSidebar.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r"      { path: '/platform/upgrade-requests', icon: 'fa-arrow-up', label: 'Upgrade Requests' },"
new_code = r"      { path: '/platform/upgrade-requests', icon: 'fa-arrow-up', label: 'Upgrade Requests' }," + "\n      { path: '/platform/seat-requests', icon: 'fa-user-plus', label: 'Seat Requests' },"

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Sidebar updated")
