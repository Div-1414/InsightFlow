import os
import sys
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from django.test import Client
from accounts.models import User, Company

# Find a company admin
admin = User.objects.filter(role='admin', is_active=True).exclude(company__isnull=True).first()
if admin:
    print(f"Testing CompanyDashboard as {admin.email} (Company: {admin.company.name})")
    client = Client()
    client.force_login(admin)
    res = client.get('/accounts/company-dashboard/')
    print("Company Dash Status:", res.status_code)
    try:
        data = res.json()
        print("Company Dash Data Keys:", list(data.keys()))
        if data.get('inventory'):
            print("Inventory Keys:", list(data['inventory'].keys()))
            print("Revenue Chart:", len(data['inventory'].get('revenue_chart', [])))
        else:
            print("Inventory data is null")
    except Exception as e:
        print("Error parsing json:", e)
else:
    print("No company admin found.")

print("\n---")
# Find a superadmin
superadmin = User.objects.filter(is_superuser=True, is_active=True).first()
if superadmin:
    print(f"Testing SuperAdminDashboard as {superadmin.email}")
    client = Client()
    client.force_login(superadmin)
    res = client.get('/accounts/superadmin-dashboard/')
    print("Superadmin Dash Status:", res.status_code)
    try:
        data = res.json()
        print("Superadmin Dash Data Keys:", list(data.keys()))
    except Exception as e:
        print("Error parsing json:", e)
else:
    print("No superadmin found.")
