import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Update get_queryset
old_qs = r'''    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return User.objects.select_related('company').order_by('-created_at')
        elif user.is_company_admin:
            return User.objects.select_related('company').filter(company=user.company).order_by('-created_at')
        return User.objects.filter(id=user.id)'''

new_qs = r'''    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return User.objects.select_related('company').order_by('-created_at')
        elif user.is_company_admin or user.has_permission('view_team'):
            return User.objects.select_related('company').filter(company=user.company).order_by('-created_at')
        return User.objects.filter(id=user.id)'''

content = content.replace(old_qs, new_qs)

# 2. Update create (if we have an override in the file, wait we have perform_create but also maybe create?)
# Wait, looking at UserViewSet, is there a create() method?
# The snippet showed perform_create. We just checked perform_create. But let's check create.
# I will use Python to search for 'def create' inside UserViewSet
