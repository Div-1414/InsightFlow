import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

if 'from .services import EmployeeLimitService' not in content:
    content = content.replace('from .models import (', 'from .services import EmployeeLimitService\nfrom .models import (')

# We want to replace the def perform_create(self, serializer): inside class UserViewSet.
# UserViewSet is at the end of the file or near it.
# Let's find class UserViewSet(viewsets.ModelViewSet): and then the perform_create method.

import ast
tree = ast.parse(content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
