import logging
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from emails.services import EmailService
from .models import (
    Notification,
    NotificationTemplate,
    NotificationPriority,
    NotificationSource
)

logger = logging.getLogger(__name__)

class NotificationService:
    @staticmethod
    def _broadcast_to_channels(notification):
        """
        Push a real-time WebSocket message via Redis/Django Channels.
        This is SYSTEM 2 (Internal Real-Time Notifications).
        Any failure here must NEVER crash the caller — the notification is
        already persisted to the DB which is the source of truth.
        """
        try:
            channel_layer = get_channel_layer()
            if not channel_layer:
                logger.warning("Channel layer not configured — WebSocket push skipped.")
                return

            payload = {
                "type": "notification_message",
                "message": {
                    "id": str(notification.id),
                    "title": notification.title,
                    "message": notification.message,
                    "category": notification.category,
                    "priority": notification.priority,
                    "action_url": notification.action_url,
                    "created_at": notification.created_at.isoformat(),
                }
            }

            from .models import RecipientType
            # Route strictly by recipient_type
            if notification.recipient_type == RecipientType.SPECIFIC_USER and notification.user_id:
                async_to_sync(channel_layer.group_send)(
                    f"user_{notification.user_id}",
                    payload
                )
            elif notification.recipient_type == RecipientType.SPECIFIC_COMPANY and notification.company_id:
                async_to_sync(channel_layer.group_send)(
                    f"company_{notification.company_id}",
                    payload
                )
            elif notification.recipient_type == RecipientType.PLATFORM_OWNER:
                async_to_sync(channel_layer.group_send)(
                    "platform_owners",
                    payload
                )
            elif notification.recipient_type == RecipientType.ALL_COMPANIES:
                from accounts.models import Company
                for company in Company.objects.all():
                    async_to_sync(channel_layer.group_send)(
                        f"company_{company.id}",
                        payload
                    )
            elif notification.recipient_type == RecipientType.INVENTORY_PLAN:
                from accounts.models import Company
                for company in Company.objects.filter(subscription__has_inventory=True):
                    async_to_sync(channel_layer.group_send)(
                        f"company_{company.id}",
                        payload
                    )
            elif notification.recipient_type == RecipientType.ANALYTICS_PLAN:
                from accounts.models import Company
                for company in Company.objects.filter(subscription__has_analytics=True):
                    async_to_sync(channel_layer.group_send)(
                        f"company_{company.id}",
                        payload
                    )
            elif notification.recipient_type == RecipientType.BUSINESS_SUITE:
                from accounts.models import Company
                for company in Company.objects.filter(subscription__plan__slug='business_suite'):
                    async_to_sync(channel_layer.group_send)(
                        f"company_{company.id}",
                        payload
                    )

        except Exception as e:
            # WebSocket/Redis failure is non-fatal.
            # The notification is already saved to the database.
            # SMTP emails are handled by a completely separate system.
            logger.warning(f"WebSocket broadcast failed for notification {notification.id}: {e}")

    @classmethod
    def send_notification(
        cls,
        title: str,
        message: str,
        company=None,
        receiver_user=None,
        notification_type: str = 'system',
        category: str = 'system',
        priority: str = NotificationPriority.NORMAL,
        source_module: str = NotificationSource.OTHER,
        created_by=None,
        action_url: str = None,
        metadata: dict = None,
        send_email: bool = False,
        recipient_type: str = 'specific_company'
    ):
        """
        The centralized event router.
        """
        # 1. Save to Database
        notification = Notification.objects.create(
            company=company,
            user=receiver_user,
            recipient_type=recipient_type,
            notification_type=notification_type,
            category=category,
            priority=priority,
            source_module=source_module,
            title=title,
            message=message,
            created_by=created_by,
            action_url=action_url,
            metadata=metadata or {}
        )
        
        # 2. WebSocket Push
        cls._broadcast_to_channels(notification)
        
        # 3. Optional Email (High/Critical only)
        if send_email and priority in [NotificationPriority.HIGH, NotificationPriority.CRITICAL]:
            if receiver_user and receiver_user.email:
                try:
                    EmailService.send_email(
                        company=company,
                        recipient=receiver_user.email,
                        email_type=notification_type,
                        context={"title": title, "message": message, "action_url": action_url}
                    )
                    notification.sent_via_email = True
                    notification.save(update_fields=['sent_via_email'])
                except Exception as e:
                    logger.error(f"Failed to send email for notification {notification.id}: {e}")
                    
        return notification

    @classmethod
    def trigger_from_template(
        cls,
        template_id: str,
        context: dict,
        company=None,
        receiver_user=None,
        created_by=None,
        action_url: str = None,
        send_email: bool = False,
        recipient_type: str = None
    ):
        """
        Triggers a notification using a NotificationTemplate.
        """
        try:
            template = NotificationTemplate.objects.get(template_id=template_id)
            
            # Simple string replacement for now. Could use Django templates in production.
            title = template.title_template.format(**context)
            message = template.message_template.format(**context)
            
            return cls.send_notification(
                title=title,
                message=message,
                company=company,
                receiver_user=receiver_user,
                notification_type=template_id,
                category=template.category,
                priority=template.priority,
                source_module=template.source_module,
                created_by=created_by,
                action_url=action_url,
                metadata=context,
                send_email=send_email,
                recipient_type=recipient_type or template.recipient_type
            )
        except NotificationTemplate.DoesNotExist:
            logger.error(f"NotificationTemplate '{template_id}' not found.")
            return None
        except KeyError as e:
            logger.error(f"Missing context key for template '{template_id}': {e}")
            return None
