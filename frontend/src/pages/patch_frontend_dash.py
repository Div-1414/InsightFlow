import re

file_path = r'frontend/src/pages/PlatformOwnerDashboard.js'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r'''    { label: 'Upgrade Requests', value: stats?.pending_upgrade_requests ?? 0, icon: 'fa-arrow-up',   color: '#D4A017', route: '/platform/upgrade-requests' },
    { label: 'Trial Requests',   value: stats?.pending_trial_requests ?? 0,   icon: 'fa-clock',      color: '#B87333', route: '/platform/trial-requests' },'''

new_code = r'''    { label: 'Upgrade Requests', value: stats?.pending_upgrade_requests ?? 0, icon: 'fa-arrow-up',   color: '#D4A017', route: '/platform/upgrade-requests' },
    { label: 'Seat Requests',    value: stats?.pending_seat_requests ?? 0,    icon: 'fa-user-plus',  color: '#B87333', route: '/platform/seat-requests' },
    { label: 'Trial Requests',   value: stats?.pending_trial_requests ?? 0,   icon: 'fa-clock',      color: '#B87333', route: '/platform/trial-requests' },'''

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Frontend Dashboard updated")
