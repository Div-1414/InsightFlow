import json
from django.core.management.base import BaseCommand
from rest_framework.test import APIClient
from accounts.models import User

class Command(BaseCommand):
    help = 'Audit API outputs'

    def handle(self, *args, **options):
        client = APIClient()

        self.stdout.write("================ COMPANY DASHBOARD API ================")
        admin = User.objects.filter(role='company_admin', is_active=True).first()
        if admin:
            self.stdout.write(f"Testing as {admin.email} (Company: {admin.company.name if admin.company else 'None'})")
            client.force_authenticate(user=admin)
            res = client.get('/api/accounts/company-dashboard/')
            self.stdout.write(f"Status: {res.status_code}")
            if res.status_code == 200:
                self.stdout.write(json.dumps(res.json(), indent=2))
            else:
                self.stdout.write(res.content.decode())
        else:
            self.stdout.write("No company_admin found.")

        self.stdout.write("\n================ SUPER ADMIN DASHBOARD API ================")
        superadmin = User.objects.filter(role='platform_owner', is_active=True).first()
        if superadmin:
            self.stdout.write(f"Testing as {superadmin.email}")
            client.force_authenticate(user=superadmin)
            res = client.get('/api/accounts/dashboard/')
            self.stdout.write(f"Status: {res.status_code}")
            if res.status_code == 200:
                self.stdout.write(json.dumps(res.json(), indent=2))
            else:
                self.stdout.write(res.content.decode())
        else:
            self.stdout.write("No platform_owner found.")
