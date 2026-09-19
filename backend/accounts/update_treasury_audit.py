import re
import os

for file_name in ['treasury_views.py', 'suite_treasury_views.py']:
    file_path = f'backend/accounts/{file_name}'
    if not os.path.exists(file_path):
        continue
    
    with open(file_path, 'r', encoding='utf-8') as f:
        content = f.read()

    # create
    create_pattern = r'(    def perform_create\(self, serializer\):\n        instance = serializer\.save\(\)\n)'
    new_create = r'''\1        action_str = "Deposit" if getattr(instance, 'transaction_type', getattr(instance, 'type', '')) == 'in' else "Withdrawal"
        amount = getattr(instance, 'amount', 0)
        AuditLog.objects.create(
            user=self.request.user,
            company=instance.company,
            action='create',
            entity_type='treasury_transaction',
            entity_id=str(instance.id),
            description=f'Treasury {action_str} ({amount})'
        )
'''
    content = re.sub(create_pattern, new_create, content)

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
