from celery import shared_task
from django.core.mail import send_mail
from django.conf import settings
from .models import EmailLog
import logging

logger = logging.getLogger(__name__)

@shared_task(bind=True, max_retries=3, default_retry_delay=300)
def send_email_async(self, log_id):
    try:
        log = EmailLog.objects.get(id=log_id)
        if not settings.EMAIL_HOST or settings.EMAIL_HOST == 'localhost' or settings.EMAIL_HOST == '127.0.0.1':
            # Eager/Mock success for dev if no external SMTP is configured
            log.status = 'sent'
            log.save()
            return f"Mock sent to {log.recipient}"
            
        send_mail(
            subject=log.subject,
            message=log.body,  # Plain text fallback
            html_message=log.body,  # Rich HTML content
            from_email=settings.DEFAULT_FROM_EMAIL or 'noreply@insightflow.com',
            recipient_list=[log.recipient],
            fail_silently=False
        )
        log.status = 'sent'
        log.save()
        return f"Successfully sent to {log.recipient}"
    except Exception as e:
        logger.error(f"Error sending email {log_id}: {str(e)}")
        try:
            # Auto-retry up to 3 times
            self.retry(exc=e)
        except Exception as retry_exc:
            # Log as failed after final exhaustion
            log = EmailLog.objects.get(id=log_id)
            log.status = 'failed'
            log.error_message = str(retry_exc)
            log.save()
            raise retry_exc

def send_email_sync(log_id):
    """Synchronous fallback for sending emails when Celery is unavailable."""
    try:
        log = EmailLog.objects.get(id=log_id)
        if not settings.EMAIL_HOST or settings.EMAIL_HOST == 'localhost' or settings.EMAIL_HOST == '127.0.0.1':
            log.status = 'sent'
            log.save()
            return f"Mock sent to {log.recipient}"
            
        send_mail(
            subject=log.subject,
            message=log.body,
            html_message=log.body,
            from_email=settings.DEFAULT_FROM_EMAIL or 'noreply@insightflow.com',
            recipient_list=[log.recipient],
            fail_silently=False
        )
        log.status = 'sent'
        log.save()
        return f"Successfully sent to {log.recipient}"
    except Exception as e:
        logger.error(f"Error sending email synchronously {log_id}: {str(e)}")
        try:
            log = EmailLog.objects.get(id=log_id)
            log.status = 'failed'
            log.error_message = str(e)
            log.save()
        except:
            pass
