import json
from rest_framework.test import APIClient
from accounts.models import User

admin = User.objects.filter(email='javiyadivy4@gmail.com').first()
if admin:
    client = APIClient()
    client.force_authenticate(user=admin)
    res = client.get('/api/accounts/company-dashboard/')
    if res.status_code == 200:
        print(json.dumps(res.json(), indent=2))
    else:
        print(res.status_code, res.content.decode())
else:
    print("No admin found")
