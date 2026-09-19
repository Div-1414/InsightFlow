import re

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_pattern = r'from \.models import \('
content = content.replace(import_pattern, 'from .services import EmployeeLimitService\nfrom .models import (')

# perform_create
old_create = '''    def perform_create(self, serializer):
        # We need the plain password before it gets hashed
        plain_password = self.request.data.get('password')
        
        if not self.request.user.is_platform_owner:
            user = serializer.save(company=self.request.user.company)
        else:
            user = serializer.save()
            
        # Send welcome email
        try:
            from emails.services import EmailService
            EmailService.send_email(
                company=user.company,
                recipient=user.email,
                email_type='user_invitation',
                context={
                    'company_name': user.company.name if user.company else 'InsightFlow',
                    'employee_name': user.get_full_name(),
                    'temporary_password': plain_password,
                    'login_url': 'http://localhost:3000/login',
                }
            )
        except Exception:
            pass
        
        # Notify company admins of new employee
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=user.company,
                receiver_user=None,
                notification_type='announcement',
                category='system',
                priority='normal',
                source_module='accounts',
                title='New Employee Added',
                message=f'{user.get_full_name()} has joined your team as {user.employee_role or "Staff"}.'
            )
        except Exception:
            pass'''

new_create = '''    def perform_create(self, serializer):
        from django.db import transaction
        from rest_framework.exceptions import PermissionDenied
        from .services import EmployeeLimitService
        
        company = self.request.user.company if not self.request.user.is_platform_owner else None
        
        with transaction.atomic():
            if company:
                from .models import Subscription
                Subscription.objects.select_for_update().filter(company=company).first()
                available_seats = EmployeeLimitService.get_available_seats(company)
                if available_seats <= 0:
                    raise PermissionDenied({'error': 'employee_limit_reached', 'detail': 'Your current plan does not have an available employee seat.'})
            
            plain_password = self.request.data.get('password')
            
            if not self.request.user.is_platform_owner:
                user = serializer.save(company=self.request.user.company)
            else:
                user = serializer.save()
                
            from .models import AuditLog
            AuditLog.objects.create(
                user=self.request.user,
                company=user.company,
                action='create',
                entity_type='user',
                entity_id=str(user.id),
                description=f'Employee Created: {user.email}'
            )
            
            try:
                from emails.services import EmailService
                EmailService.send_email(
                    company=user.company,
                    recipient=user.email,
                    email_type='user_invitation',
                    context={
                        'company_name': user.company.name if user.company else 'InsightFlow',
                        'employee_name': user.get_full_name(),
                        'temporary_password': plain_password,
                        'login_url': 'http://localhost:3000/login',
                    }
                )
            except Exception:
                pass
            
            try:
                from notifications.services import NotificationService
                NotificationService.send_notification(
                    company=user.company,
                    receiver_user=None,
                    notification_type='announcement',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='New Employee Added',
                    message=f'{user.get_full_name()} has joined your team.'
                )
            except Exception:
                pass'''
content = content.replace(old_create, new_create)

old_activate = '''    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        user = self.get_object()
        user.activate(performed_by=request.user)
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=user.company,
                receiver_user=user,
                notification_type='system',
                category='system',
                priority='normal',
                source_module='accounts',
                title='Account Activated',
                message=f'Your account has been activated by {request.user.get_full_name() or request.user.email}.'
            )
        except Exception:
            pass
        return Response({'status': 'User activated'})'''

new_activate = '''    @action(detail=True, methods=['post'])
    def activate(self, request, pk=None):
        from django.db import transaction
        from rest_framework.exceptions import PermissionDenied
        from .services import EmployeeLimitService
        
        user = self.get_object()
        
        with transaction.atomic():
            if user.company:
                from .models import Subscription
                Subscription.objects.select_for_update().filter(company=user.company).first()
                available_seats = EmployeeLimitService.get_available_seats(user.company)
                if available_seats <= 0:
                    raise PermissionDenied({'error': 'employee_limit_reached', 'detail': 'Your current plan does not have an available employee seat.'})
                    
            user.activate(performed_by=request.user)
            
            from .models import AuditLog
            AuditLog.objects.create(
                user=request.user,
                company=user.company,
                action='activate',
                entity_type='user',
                entity_id=str(user.id),
                description=f'Employee Activated: {user.email}'
            )
            
            try:
                from notifications.services import NotificationService
                NotificationService.send_notification(
                    company=user.company,
                    receiver_user=user,
                    notification_type='system',
                    category='system',
                    priority='normal',
                    source_module='accounts',
                    title='Account Activated',
                    message=f'Your account has been activated by {request.user.get_full_name() or request.user.email}.'
                )
            except Exception:
                pass
        return Response({'status': 'User activated'})'''
content = content.replace(old_activate, new_activate)


old_deactivate = '''    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        user.deactivate(performed_by=request.user)
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=user.company,
                receiver_user=None,
                notification_type='system',
                category='alert',
                priority='high',
                source_module='accounts',
                title='Employee Deactivated',
                message=f'{user.get_full_name()} has been deactivated by {request.user.get_full_name() or request.user.email}.'
            )
        except Exception:
            pass
        return Response({'status': 'User deactivated'})'''

new_deactivate = '''    @action(detail=True, methods=['post'])
    def deactivate(self, request, pk=None):
        user = self.get_object()
        user.deactivate(performed_by=request.user)
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=user.company,
            action='deactivate',
            entity_type='user',
            entity_id=str(user.id),
            description=f'Employee Deactivated: {user.email}'
        )
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=user.company,
                receiver_user=None,
                notification_type='system',
                category='alert',
                priority='high',
                source_module='accounts',
                title='Employee Deactivated',
                message=f'{user.get_full_name()} has been deactivated by {request.user.get_full_name() or request.user.email}.'
            )
        except Exception:
            pass
        return Response({'status': 'User deactivated'})'''
content = content.replace(old_deactivate, new_deactivate)


update_str = '''    def perform_update(self, serializer):
        user = self.get_object()
        old_permissions = {}
        try:
            if hasattr(user, 'employee_profile'):
                old_permissions = dict(user.employee_profile.permissions or {})
        except Exception:
            pass
            
        instance = serializer.save()
        
        instance.refresh_from_db()
        new_permissions = {}
        try:
            if hasattr(instance, 'employee_profile'):
                new_permissions = dict(instance.employee_profile.permissions or {})
        except Exception:
            pass
            
        if old_permissions != new_permissions:
            diff = []
            all_keys = set(old_permissions.keys()) | set(new_permissions.keys())
            for k in all_keys:
                o = old_permissions.get(k, False)
                n = new_permissions.get(k, False)
                if o != n:
                    diff.append(f"{k}: {o}->{n}")
                    
            if diff:
                from .models import AuditLog
                AuditLog.objects.create(
                    user=self.request.user,
                    company=instance.company,
                    action='update_permissions',
                    entity_type='user',
                    entity_id=str(instance.id),
                    description=f"Employee Permissions Updated for {instance.email}: " + ", ".join(diff)
                )'''

if 'def perform_update' not in content:
    me_method = '''    @action(detail=False, methods=['get'])
    def me(self, request):'''
    content = content.replace(me_method, update_str + "\n\n" + me_method)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
