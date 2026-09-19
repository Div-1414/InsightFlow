import re

file_path = r'backend/accounts/serializers.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

old_fields = r'''    password = serializers.CharField(write_only=True, min_length=8)
    permissions = serializers.JSONField(write_only=True, required=False)
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'role', 'company', 'phone', 'password', 'permissions']'''

new_fields = r'''    password = serializers.CharField(write_only=True, min_length=8, required=False)
    permissions = serializers.JSONField(write_only=True, required=False)
    
    class Meta:
        model = User
        fields = ['email', 'first_name', 'last_name', 'role', 'company', 'phone', 'password', 'permissions']
        extra_kwargs = {
            'company': {'read_only': True}
        }'''

content = content.replace(old_fields, new_fields)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("UserCreateSerializer updated")
