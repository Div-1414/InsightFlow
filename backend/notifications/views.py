from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from .models import Notification
from .serializers import NotificationSerializer
from .services import NotificationService

class NotificationViewSet(viewsets.ModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        from .models import RecipientType
        
        if user.is_platform_owner:
            queryset = Notification.objects.filter(
                Q(recipient_type=RecipientType.PLATFORM_OWNER) | 
                Q(recipient_type=RecipientType.SPECIFIC_USER, user=user) |
                Q(recipient_type=RecipientType.ALL_COMPANIES)
            )
        else:
            plan_type = None
            if user.company:
                try:
                    if hasattr(user.company, 'subscription') and user.company.subscription and user.company.subscription.plan:
                        slug = user.company.subscription.plan.slug
                        if slug == 'inventory':
                            plan_type = RecipientType.INVENTORY_PLAN
                        elif slug == 'analytics':
                            plan_type = RecipientType.ANALYTICS_PLAN
                        elif slug == 'business_suite':
                            plan_type = RecipientType.BUSINESS_SUITE
                except Exception:
                    pass

            queryset = Notification.objects.filter(
                Q(recipient_type=RecipientType.SPECIFIC_USER, user=user) | 
                Q(recipient_type=RecipientType.SPECIFIC_COMPANY, company=user.company) |
                Q(recipient_type=RecipientType.ALL_COMPANIES) |
                Q(recipient_type=plan_type)
            )
            
        category = self.request.query_params.get('category')
        priority = self.request.query_params.get('priority')
        is_read = self.request.query_params.get('is_read')
        is_archived = self.request.query_params.get('is_archived', 'false').lower() == 'true'
        
        queryset = queryset.filter(is_archived=is_archived)

        if category:
            queryset = queryset.filter(category=category)
        if priority:
            queryset = queryset.filter(priority=priority)
        if is_read is not None:
            is_read_bool = is_read.lower() == 'true'
            queryset = queryset.filter(is_read=is_read_bool)
            
        return queryset

    @action(detail=True, methods=['post'])
    def mark_read(self, request, pk=None):
        notification = self.get_object()
        notification.is_read = True
        notification.save()
        return Response(NotificationSerializer(notification).data)

    @action(detail=False, methods=['post'])
    def mark_all_read(self, request):
        notifications = self.get_queryset().filter(is_read=False)
        count = notifications.update(is_read=True)
        return Response({'marked_read': count})

    @action(detail=True, methods=['post'])
    def archive(self, request, pk=None):
        notification = self.get_object()
        notification.is_archived = True
        notification.save()
        return Response(NotificationSerializer(notification).data)

    @action(detail=False, methods=['get'])
    def unread_count(self, request):
        count = self.get_queryset().filter(is_read=False, is_archived=False).count()
        return Response({'unread_count': count})
        
    def create(self, request, *args, **kwargs):
        """
        API to allow Company Admins / Platform Owners to broadcast a notification/announcement.
        """
        user = request.user
        data = request.data
        from .models import RecipientType
        
        # Determine the target and recipient_type
        target_company = None
        recipient_type = data.get('recipient_type')
        
        if user.is_platform_owner:
            if not recipient_type:
                company_id = data.get('company_id')
                if company_id:
                    from accounts.models import Company
                    try:
                        target_company = Company.objects.get(id=company_id)
                        recipient_type = RecipientType.SPECIFIC_COMPANY
                    except Company.DoesNotExist:
                        return Response({'error': 'Company not found'}, status=status.HTTP_404_NOT_FOUND)
                else:
                    recipient_type = RecipientType.ALL_COMPANIES
            elif recipient_type == RecipientType.SPECIFIC_COMPANY:
                company_id = data.get('company_id')
                if company_id:
                    from accounts.models import Company
                    try:
                        target_company = Company.objects.get(id=company_id)
                    except Company.DoesNotExist:
                        return Response({'error': 'Company not found'}, status=status.HTTP_404_NOT_FOUND)
        else:
            if not user.has_permission('manage_employees'):
                return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
            target_company = user.company
            recipient_type = RecipientType.SPECIFIC_COMPANY
            
        notif = NotificationService.send_notification(
            title=data.get('title'),
            message=data.get('message'),
            company=target_company,
            receiver_user=None, # Broadcast to that recipient_type
            notification_type='announcement',
            category=data.get('category', 'announcement'),
            priority=data.get('priority', 'normal'),
            source_module=data.get('source_module', 'platform'),
            created_by=user,
            action_url=data.get('action_url'),
            recipient_type=recipient_type
        )
        
        return Response(NotificationSerializer(notif).data, status=status.HTTP_201_CREATED)
