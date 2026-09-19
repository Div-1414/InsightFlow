import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_code = r'''            'pending_upgrade_requests': UpgradeRequest.objects.filter(status='pending').count(),
            'pending_trial_requests': TrialRequest.objects.filter(status='pending').count(),'''

new_code = r'''            'pending_upgrade_requests': UpgradeRequest.objects.filter(status='pending').count(),
            'pending_trial_requests': TrialRequest.objects.filter(status='pending').count(),
            'pending_seat_requests': EmployeeSeatRequest.objects.filter(status='pending').count(),'''

content = content.replace(old_code, new_code)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Dashboard updated")
