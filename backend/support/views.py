from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from accounts.models import User, ActivityLog
from notifications.services import NotificationService
from .models import Ticket, TicketMessage, TicketAttachment, TicketStatus, TicketPriority
from .serializers import (
    TicketListSerializer, 
    TicketDetailSerializer, 
    TicketCreateSerializer, 
    TicketMessageSerializer, 
    TicketAttachmentSerializer
)

class TicketViewSet(viewsets.ModelViewSet):
    def get_serializer_class(self):
        if self.action == 'create':
            return TicketCreateSerializer
        elif self.action == 'retrieve':
            return TicketDetailSerializer
        return TicketListSerializer

    def get_queryset(self):
        user = self.request.user
        if user.is_platform_owner:
            qs = Ticket.objects.all().select_related('company', 'created_by', 'assigned_to')
        else:
            qs = Ticket.objects.filter(company=user.company).select_related('company', 'created_by', 'assigned_to')
            
        status_param = self.request.query_params.get('status')
        priority = self.request.query_params.get('priority')
        category = self.request.query_params.get('category')
        company = self.request.query_params.get('company')
        assigned_to = self.request.query_params.get('assigned_to')
        
        if status_param: qs = qs.filter(status=status_param)
        if priority: qs = qs.filter(priority=priority)
        if category: qs = qs.filter(category=category)
        if company and user.is_platform_owner: qs = qs.filter(company_id=company)
        if assigned_to:
            if assigned_to == 'unassigned': qs = qs.filter(assigned_to__isnull=True)
            else: qs = qs.filter(assigned_to_id=assigned_to)
            
        return qs

    def perform_create(self, serializer):
        user = self.request.user
        company = user.company if not user.is_platform_owner else None
        
        ticket = serializer.save(
            created_by=user,
            company=company
        )

        ActivityLog.objects.create(
            user=user,
            action="ticket_created",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Created support ticket {ticket.ticket_number}"
            },
            company=company
        )

        from notifications.models import RecipientType
        send_email = ticket.priority in [TicketPriority.HIGH, TicketPriority.CRITICAL]
        NotificationService.send_notification(
            title=f"New Ticket: {ticket.ticket_number}",
            message=f"Company {company.name if company else 'Platform'} created a new {ticket.get_priority_display()} priority ticket.",
            company=None,
            receiver_user=None,
            recipient_type=RecipientType.PLATFORM_OWNER,
            notification_type='ticket_created',
            category='system',
            priority=ticket.priority,
            source_module='support',
            created_by=user,
            action_url=f"/platform/support-tickets/{ticket.id}",
            send_email=send_email
        )

    @action(detail=True, methods=['post'])
    def reply(self, request, pk=None):
        ticket = self.get_object()
        user = request.user
        message_text = request.data.get('message')
        is_internal = str(request.data.get('is_internal', 'false')).lower() == 'true'

        if ticket.status == TicketStatus.CLOSED:
            return Response({'error': 'Cannot reply to a closed ticket'}, status=status.HTTP_400_BAD_REQUEST)

        if not message_text:
            return Response({'error': 'Message is required'}, status=status.HTTP_400_BAD_REQUEST)

        if is_internal and not user.is_platform_owner:
            is_internal = False

        message = TicketMessage.objects.create(
            ticket=ticket,
            sender=user,
            message=message_text,
            is_internal=is_internal
        )

        if user.is_platform_owner and not ticket.first_response_at:
            ticket.first_response_at = timezone.now()
            
        if user.is_platform_owner and ticket.status == TicketStatus.OPEN:
            ticket.status = TicketStatus.IN_PROGRESS
            
        ticket.save()

        files = request.FILES.getlist('attachments')
        for f in files:
            TicketAttachment.objects.create(
                ticket=ticket,
                message=message,
                file=f,
                uploaded_by=user
            )

        ActivityLog.objects.create(
            user=user,
            action="ticket_replied",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Replied to ticket {ticket.ticket_number}"
            },
            company=ticket.company
        )

        if not is_internal:
            from notifications.models import RecipientType
            send_email = ticket.priority in [TicketPriority.HIGH, TicketPriority.CRITICAL]
            
            if user.is_platform_owner:
                NotificationService.send_notification(
                    title=f"Ticket Updated: {ticket.ticket_number}",
                    message="The platform team has replied to your support ticket.",
                    company=ticket.company,
                    receiver_user=ticket.created_by,
                    recipient_type=RecipientType.SPECIFIC_USER if ticket.created_by else RecipientType.SPECIFIC_COMPANY,
                    notification_type='ticket_replied',
                    category='system',
                    priority='normal',
                    source_module='support',
                    created_by=user,
                    action_url=f"/dashboard/support/{ticket.id}",
                    send_email=send_email
                )
            else:
                assigned_to = ticket.assigned_to
                NotificationService.send_notification(
                    title=f"Ticket Reply: {ticket.ticket_number}",
                    message=f"Company {ticket.company.name} replied to their support ticket.",
                    company=None,
                    receiver_user=assigned_to,
                    recipient_type=RecipientType.PLATFORM_OWNER,
                    notification_type='ticket_replied',
                    category='system',
                    priority='normal',
                    source_module='support',
                    created_by=user,
                    action_url=f"/platform/support/{ticket.id}",
                    send_email=send_email
                )

        serializer = TicketMessageSerializer(message, context={'request': request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def change_status(self, request, pk=None):
        ticket = self.get_object()
        user = request.user
        new_status = request.data.get('status')
        
        if not new_status or new_status not in dict(TicketStatus.choices):
            return Response({'error': 'Invalid status'}, status=status.HTTP_400_BAD_REQUEST)

        if not user.is_platform_owner and new_status not in [TicketStatus.CLOSED]:
            return Response({'error': 'Companies can only close tickets.'}, status=status.HTTP_403_FORBIDDEN)

        old_status = ticket.status
        ticket.status = new_status
        
        if new_status == TicketStatus.RESOLVED and not ticket.resolved_at:
            ticket.resolved_at = timezone.now()
        if new_status == TicketStatus.CLOSED and not ticket.closed_at:
            ticket.closed_at = timezone.now()
            
        ticket.save()

        ActivityLog.objects.create(
            user=user,
            action="ticket_status_changed",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Changed ticket {ticket.ticket_number} status from {old_status} to {new_status}"
            },
            company=ticket.company
        )

        from notifications.models import RecipientType
        if user.is_platform_owner:
            notif_title = f"Ticket Resolved: {ticket.ticket_number}" if new_status == TicketStatus.RESOLVED else f"Ticket {ticket.ticket_number} Status Updated"
            notif_message = "Your support request has been marked as Resolved. Are you satisfied with the solution?" if new_status == TicketStatus.RESOLVED else f"Your ticket has been marked as {ticket.get_status_display()}."
            
            NotificationService.send_notification(
                title=notif_title,
                message=notif_message,
                company=ticket.company,
                receiver_user=ticket.created_by,
                recipient_type=RecipientType.SPECIFIC_USER if ticket.created_by else RecipientType.SPECIFIC_COMPANY,
                notification_type='ticket_updated',
                category='system',
                priority='normal',
                source_module='support',
                created_by=user,
                action_url=f"/company/support-tickets/{ticket.id}"
            )
        else:
            NotificationService.send_notification(
                title=f"Ticket {ticket.ticket_number} Closed",
                message=f"Company {ticket.company.name} closed the ticket.",
                company=None,
                receiver_user=ticket.assigned_to,
                recipient_type=RecipientType.PLATFORM_OWNER,
                notification_type='ticket_updated',
                category='system',
                priority='normal',
                source_module='support',
                created_by=user,
                action_url=f"/platform/support-tickets/{ticket.id}"
            )

        return Response({'status': new_status})

    @action(detail=True, methods=['post'])
    def accept_resolution(self, request, pk=None):
        ticket = self.get_object()
        user = request.user
        
        if ticket.status != TicketStatus.RESOLVED:
            return Response({'error': 'Ticket is not resolved'}, status=status.HTTP_400_BAD_REQUEST)
            
        ticket.status = TicketStatus.CLOSED
        ticket.closed_at = timezone.now()
        ticket.save()

        ActivityLog.objects.create(
            user=user,
            action="ticket_resolution_accepted",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Company accepted resolution for ticket {ticket.ticket_number}"
            },
            company=ticket.company
        )

        from notifications.models import RecipientType
        NotificationService.send_notification(
            title=f"Ticket Resolution Accepted: {ticket.ticket_number}",
            message=f"Company {ticket.company.name} accepted the resolution and the ticket is now closed.",
            company=None,
            receiver_user=ticket.assigned_to,
            recipient_type=RecipientType.PLATFORM_OWNER,
            notification_type='ticket_updated',
            category='system',
            priority='normal',
            source_module='support',
            created_by=user,
            action_url=f"/platform/support-tickets/{ticket.id}"
        )
        return Response({'status': 'closed'})

    @action(detail=True, methods=['post'])
    def reject_resolution(self, request, pk=None):
        ticket = self.get_object()
        user = request.user
        reason = request.data.get('reason', 'The company indicated the issue is not resolved.')
        
        if ticket.status != TicketStatus.RESOLVED:
            return Response({'error': 'Ticket is not resolved'}, status=status.HTTP_400_BAD_REQUEST)
            
        ticket.status = TicketStatus.OPEN
        ticket.save()

        TicketMessage.objects.create(
            ticket=ticket,
            sender=user,
            message=reason,
            is_internal=False
        )

        ActivityLog.objects.create(
            user=user,
            action="ticket_resolution_rejected",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Company rejected resolution for ticket {ticket.ticket_number}"
            },
            company=ticket.company
        )

        from notifications.models import RecipientType
        NotificationService.send_notification(
            title=f"Ticket Reopened: {ticket.ticket_number}",
            message=f"Company {ticket.company.name} rejected the resolution. Reason: {reason}",
            company=None,
            receiver_user=ticket.assigned_to,
            recipient_type=RecipientType.PLATFORM_OWNER,
            notification_type='ticket_updated',
            category='system',
            priority='high',
            source_module='support',
            created_by=user,
            action_url=f"/platform/support-tickets/{ticket.id}"
        )
        return Response({'status': 'open'})

    @action(detail=True, methods=['post'])
    def assign(self, request, pk=None):
        user = request.user
        if not user.is_platform_owner:
            return Response({'error': 'Forbidden'}, status=status.HTTP_403_FORBIDDEN)

        ticket = self.get_object()
        assignee_id = request.data.get('assigned_to')
        
        assignee = None
        if assignee_id:
            assignee = User.objects.filter(id=assignee_id, role='platform_owner').first()
            if not assignee:
                return Response({'error': 'Assignee not found or not a platform owner'}, status=status.HTTP_404_NOT_FOUND)

        ticket.assigned_to = assignee
        ticket.save()

        ActivityLog.objects.create(
            user=user,
            action="ticket_assigned",
            module="support",
            details={
                "target_type": "Ticket",
                "target_id": str(ticket.id),
                "description": f"Assigned ticket {ticket.ticket_number} to {assignee.email if assignee else 'Unassigned'}"
            },
            company=ticket.company
        )

        return Response({'status': 'assigned'})
