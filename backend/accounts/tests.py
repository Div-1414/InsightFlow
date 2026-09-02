from django.test import TestCase, override_settings
from django.core import mail
from rest_framework.test import APIClient
from rest_framework import status
from accounts.models import Company, User, CompanySettings
from emails.models import EmailLog


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend', EMAIL_USE_CELERY=False)
class PasswordResetSecurityTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        
        # Test Company A
        self.company_a = Company.objects.create(name="Company A", email="ownera@example.com")
        self.owner_a = User.objects.create_user(
            email="ownera@example.com",
            password="Password123!",
            first_name="Owner",
            last_name="A",
            role="company_admin",
            company=self.company_a
        )
        self.employee_a = User.objects.create_user(
            email="employeea@example.com",
            password="Password123!",
            first_name="Employee",
            last_name="A",
            role="company_employee",
            company=self.company_a
        )
        
        # Test Company B
        self.company_b = Company.objects.create(name="Company B", email="ownerb@example.com")
        self.owner_b = User.objects.create_user(
            email="ownerb@example.com",
            password="Password123!",
            first_name="Owner",
            last_name="B",
            role="company_admin",
            company=self.company_b
        )
        self.employee_b = User.objects.create_user(
            email="employeeb@example.com",
            password="Password123!",
            first_name="Employee",
            last_name="B",
            role="company_employee",
            company=self.company_b
        )
        
        # Clear outbox and email logs before each test
        mail.outbox = []
        EmailLog.objects.all().delete()

    def test_owner_reset_sends_only_to_owner(self):
        """1. Owner reset -> owner only. 6. EmailLog validation 7. SMTP validation 8. CC/BCC validation"""
        response = self.client.post('/api/auth/password-reset/', {'email': self.owner_a.email}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # EmailLog assertions
        logs = EmailLog.objects.filter(email_type='password_reset')
        self.assertEqual(logs.count(), 1)
        
        log = logs.first()
        self.assertEqual(log.recipient, self.owner_a.email)
        self.assertEqual(log.company, self.company_a)
        
        # SMTP assertions
        self.assertEqual(len(mail.outbox), 1)
        msg = mail.outbox[0]
        
        self.assertEqual(msg.to, [self.owner_a.email])
        self.assertEqual(msg.cc, [])
        self.assertEqual(msg.bcc, [])
        self.assertNotIn(self.employee_a.email, msg.to)
        
    def test_employee_attempt_rejected(self):
        """2. Owner + EA -> EA receives nothing. 4. Employee email submitted -> no owner credentials sent."""
        response = self.client.post('/api/auth/password-reset/', {'email': self.employee_a.email}, format='json')
        
        # Should be forbidden for non-admins
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        
        # Ensure absolutely NO emails were sent or logged
        self.assertEqual(EmailLog.objects.filter(email_type='password_reset').count(), 0)
        self.assertEqual(len(mail.outbox), 0)

    def test_tenant_isolation(self):
        """5. Multiple companies -> strict isolation."""
        response = self.client.post('/api/auth/password-reset/', {'email': self.owner_a.email}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        
        # Validate that Company B owner/employee received nothing
        self.assertEqual(len(mail.outbox), 1)
        msg = mail.outbox[0]
        
        self.assertNotIn(self.owner_b.email, msg.to)
        self.assertNotIn(self.employee_b.email, msg.to)
        
    def test_duplicate_request_behavior(self):
        """9. Duplicate request behavior."""
        response1 = self.client.post('/api/auth/password-reset/', {'email': self.owner_a.email}, format='json')
        response2 = self.client.post('/api/auth/password-reset/', {'email': self.owner_a.email}, format='json')
        
        self.assertEqual(response1.status_code, status.HTTP_200_OK)
        self.assertEqual(response2.status_code, status.HTTP_200_OK)
        
        # Should create 2 distinct emails to the owner
        self.assertEqual(EmailLog.objects.filter(email_type='password_reset').count(), 2)
        self.assertEqual(len(mail.outbox), 2)
        
        for msg in mail.outbox:
            self.assertEqual(msg.to, [self.owner_a.email])
            self.assertEqual(msg.cc, [])
            self.assertEqual(msg.bcc, [])

