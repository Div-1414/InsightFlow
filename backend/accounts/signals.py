from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from datetime import timedelta
from django.conf import settings
from .models import User, Company, PricingPlan, Subscription, CompanySettings, EmailTemplate
from emails.services import EmailService
from notifications.services import NotificationService


@receiver(post_save, sender=User)
def create_company_settings(sender, instance, created, **kwargs):
    if created and instance.company and instance.role == 'company_admin':
        CompanySettings.objects.get_or_create(company=instance.company)


@receiver(post_save, sender=Company)
def create_company_subscription(sender, instance, created, **kwargs):
    if created:
        # Create default company settings
        CompanySettings.objects.get_or_create(company=instance)
        
        # Create trial subscription
        plan = PricingPlan.objects.filter(slug='trial').first()
        if not plan:
            plan = PricingPlan.objects.create(
                name='Business Suite Trial',
                slug='trial',
                description='14-day trial with all features',
                plan_type='business_suite',
                has_inventory=True,
                has_analytics=True,
                price_monthly=0,
                price_yearly=0,
                is_active=True
            )
        else:
            # Ensure the existing trial plan is properly configured
            if plan.plan_type != 'business_suite' or not plan.has_analytics or plan.name == 'Trial':
                plan.plan_type = 'business_suite'
                plan.has_analytics = True
                plan.has_inventory = True
                plan.name = 'Business Suite Trial'
                plan.save()
        
        Subscription.objects.create(
            company=instance,
            plan=plan,
            status='trial',
            start_date=timezone.now(),
            end_date=timezone.now() + timedelta(days=14),
            is_trial=True,
            has_inventory=plan.has_inventory,
            has_analytics=plan.has_analytics
        )
        
        # Send company creation email using templated email service
        try:
            EmailService.send_email(
                company=instance,
                recipient=instance.email,
                email_type='welcome',
                context={
                    'company_name': instance.name,
                    'message': f'Your company {instance.name} has been successfully created. Start your 14-day trial now!'
                }
            )
            # Create in-app system notification
            NotificationService.send_notification(
                company=instance,
                receiver_user=None,
                notification_type='system',
                category='system',
                title='Company Trial Registered',
                message=f'Welcome! Your company {instance.name} has been registered. All features are enabled for your 14-day trial.',
                source_module='accounts',
                send_email=False
            )
        except Exception:
            pass


@receiver(post_save, sender=PricingPlan)
def sync_subscriptions_on_plan_change(sender, instance, **kwargs):
    """
    Sprint 18.1: When a PricingPlan's feature flags change, automatically
    synchronise all linked subscriptions so they reflect the current plan.

    Uses queryset .update() to avoid triggering extra signals or recursive saves.
    Only touches has_inventory and has_analytics — never billing, status, or dates.
    """
    updated = Subscription.objects.filter(plan=instance).update(
        has_inventory=instance.has_inventory,
        has_analytics=instance.has_analytics,
    )
    if updated:
        import logging
        logger = logging.getLogger(__name__)
        logger.info(
            'PricingPlan "%s" (slug=%s) saved: synced %d subscription(s) — '
            'has_inventory=%s has_analytics=%s',
            instance.name, instance.slug, updated,
            instance.has_inventory, instance.has_analytics,
        )

