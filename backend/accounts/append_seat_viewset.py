import os

file_path = r'backend/accounts/views.py'
with open(file_path, 'r', encoding='utf-8') as f:
    if 'EmployeeSeatRequestViewSet' in f.read():
        exit()

with open(file_path, 'a', encoding='utf-8') as f:
    f.write('''

from .models import EmployeeSeatRequest, SystemSettings
from .serializers import EmployeeSeatRequestSerializer

class EmployeeSeatRequestViewSet(viewsets.ModelViewSet):
    serializer_class = EmployeeSeatRequestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            return EmployeeSeatRequest.objects.all().order_by('-created_at')
        return EmployeeSeatRequest.objects.filter(company=user.company).order_by('-created_at')

    def perform_create(self, serializer):
        user = self.request.user
        
        # Check if there's already a pending request
        if EmployeeSeatRequest.objects.filter(company=user.company, status='pending').exists():
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'A pending request already exists for your company.'})
            
        sys_settings = SystemSettings.objects.first()
        price = sys_settings.additional_employee_seat_price if sys_settings else 500.00
        
        instance = serializer.save(
            company=user.company,
            requested_by=user,
            status='pending',
            price_per_seat=price
        )
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=user,
            company=user.company,
            action='create',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Submitted for {instance.requested_quantity} seats'
        )

    @action(detail=True, methods=['post'])
    def approve(self, request, pk=None):
        if not request.user.is_platform_owner:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Owners can approve seat requests.")
            
        instance = self.get_object()
        if instance.status != 'pending':
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'Only pending requests can be approved.'})
            
        approved_quantity = int(request.data.get('approved_quantity', instance.requested_quantity))
        
        instance.status = 'approved'
        instance.approved_quantity = approved_quantity
        instance.approved_by = request.user
        instance.save()
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=instance.company,
            action='approve',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Approved for {approved_quantity} seats'
        )
        
        try:
            from notifications.services import NotificationService
            NotificationService.send_notification(
                company=instance.company,
                receiver_user=instance.requested_by,
                notification_type='system',
                category='system',
                priority='high',
                source_module='accounts',
                title='Seat Request Approved',
                message=f'Your request for {approved_quantity} additional employee seats has been approved.'
            )
        except Exception:
            pass
            
        from rest_framework.response import Response
        return Response({'status': 'approved', 'approved_quantity': approved_quantity})

    @action(detail=True, methods=['post'])
    def reject(self, request, pk=None):
        if not request.user.is_platform_owner:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only Platform Owners can reject seat requests.")
            
        instance = self.get_object()
        if instance.status != 'pending':
            from rest_framework.exceptions import ValidationError
            raise ValidationError({'detail': 'Only pending requests can be rejected.'})
            
        instance.status = 'rejected'
        instance.save()
        
        from .models import AuditLog
        AuditLog.objects.create(
            user=request.user,
            company=instance.company,
            action='reject',
            entity_type='seat_request',
            entity_id=str(instance.id),
            description=f'Seat Request Rejected'
        )
        
        from rest_framework.response import Response
        return Response({'status': 'rejected'})
''')
