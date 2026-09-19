import re

file_path = r'backend/sales/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Add AuditLog import
if 'from accounts.models import AuditLog' not in content:
    content = content.replace('from rest_framework import viewsets, filters, status', 'from rest_framework import viewsets, filters, status\nfrom accounts.models import AuditLog')

# SaleViewSet perform_create
create_pattern = r'(    def perform_create\(self, serializer\):\n        instance = serializer\.save\(\)\n)(        # Calculate)'
new_create = r'''\1        AuditLog.objects.create(
            user=self.request.user,
            company=instance.company,
            action='create',
            entity_type='sale',
            entity_id=str(instance.id),
            description=f'Created Sale (INV-{instance.id})'
        )
\2'''
content = re.sub(create_pattern, new_create, content)

# SaleViewSet perform_update
update_pattern = r'(    def perform_update\(self, serializer\):\n        instance = serializer\.save\(\)\n)(        # Recalculate)'
new_update = r'''\1        AuditLog.objects.create(
            user=self.request.user,
            company=instance.company,
            action='update',
            entity_type='sale',
            entity_id=str(instance.id),
            description=f'Updated Sale (INV-{instance.id})'
        )
\2'''
content = re.sub(update_pattern, new_update, content)

# SaleViewSet perform_destroy
destroy_pattern = r'(    def perform_destroy\(self, instance\):\n)'
new_destroy = r'''\1        AuditLog.objects.create(
            user=self.request.user,
            company=instance.company,
            action='cancel',
            entity_type='sale',
            entity_id=str(instance.id),
            description=f'Cancelled/Deleted Sale (INV-{instance.id})'
        )
'''
content = re.sub(destroy_pattern, new_destroy, content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
