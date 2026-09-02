import logging
from django.template import Context, Template
from django.template.loader import render_to_string
from .models import EmailLog
from accounts.models import EmailTemplate
# Import task functions — async is preferred, sync is the fallback
from .tasks import send_email_sync

logger = logging.getLogger(__name__)


# ─── Per-email-type subject/intro defaults ─────────────────────────────────────
# These are used ONLY when no EmailTemplate DB record exists for the given type.
# The master base.html renders the full layout; these values feed into it.
_EMAIL_DEFAULTS = {
    'welcome': {
        'subject': 'Welcome to InsightFlow — Your Account is Ready',
        'intro': 'Dear {{ owner_name }},<br><br>'
                 'Welcome to InsightFlow. Your company "{{ company_name }}" has been '
                 'successfully registered on the <strong>{{ plan_name }}</strong> plan.<br><br>'
                 'Your login credentials have been sent to you in a separate email. '
                 'Please check your inbox for an email with the subject '
                 '<strong>"Your InsightFlow Login Credentials"</strong>.',
    },
    'account_activated': {
        'subject': 'Your InsightFlow Account Has Been Activated',
        'intro': 'Great news! Your company account on the InsightFlow platform has been '
                 'successfully activated and is ready to use.',
    },
    'account_suspended': {
        'subject': 'Your InsightFlow Account Has Been Suspended',
        'intro': 'Your company account on the InsightFlow platform has been temporarily '
                 'suspended. Please contact our support team for assistance.',
    },
    'account_blocked': {
        'subject': 'Important: Your InsightFlow Account Has Been Blocked',
        'intro': 'Your company account on the InsightFlow platform has been blocked. '
                 'Please contact our support team immediately for assistance.',
    },
    'account_unblocked': {
        'subject': 'Your InsightFlow Account Has Been Restored',
        'intro': 'Your company account on the InsightFlow platform has been restored '
                 'and is now active again. You may log in at any time.',
    },
    'trial_start': {
        'subject': 'Your InsightFlow Trial Request Has Been Received',
        'intro': 'Thank you for requesting a free trial of InsightFlow. Our team is '
                 'reviewing your application and will be in touch shortly.',
    },
    'trial_rejected': {
        'subject': 'InsightFlow Trial Request Update',
        'intro': 'Thank you for your interest in InsightFlow. Unfortunately, we are '
                 'unable to approve your trial request at this time. Please contact '
                 'our support team for more information.',
    },
    'subscription_assigned': {
        'subject': 'InsightFlow Subscription Assigned',
        'intro': 'A subscription plan has been assigned to your InsightFlow account. '
                 'Your access has been updated accordingly.',
    },
    'subscription_updated': {
        'subject': 'InsightFlow Subscription Updated',
        'intro': 'Your InsightFlow subscription plan has been updated. Your new plan '
                 'is now active and all features have been unlocked.',
    },
    'subscription_expired': {
        'subject': 'Important: Your InsightFlow Subscription Has Expired',
        'intro': 'Your InsightFlow subscription has expired. To restore uninterrupted '
                 'access to all features and analytics, please renew your subscription plan.',
    },

    # ── Sprint 4.5: Payment Email Defaults ─────────────────────────────────────
    'payment_confirmed': {
        'subject': 'Payment Received & Confirmed — Receipt #{{ invoice_number }}',
        'intro': 'Thank you for your payment! We have successfully received and confirmed '
                 'your payment. Details of your transaction and updated subscription status are below.',
    },
    'payment_pending': {
        'subject': 'Action Required: Payment Pending — Invoice #{{ invoice_number }}',
        'intro': 'This is a notification regarding an outstanding payment for your InsightFlow account. '
                 'Please review the payment summary below to complete your transaction.',
    },
    'payment_partially_paid': {
        'subject': 'Partial Payment Received — Invoice #{{ invoice_number }}',
        'intro': 'We have received a partial payment for your InsightFlow account. '
                 'Please review the remaining balance and payment status details below.',
    },
    'subscription_renewed': {
        'subject': 'Subscription Successfully Renewed — InsightFlow',
        'intro': 'Your InsightFlow subscription has been successfully renewed. Your plan features '
                 'and platform access have been extended as detailed below.',
    },

    # ── Extensibility: Architecture prepared for future automated reminders ─────
    'payment_due_reminder': {
        'subject': 'Payment Due Reminder — Invoice #{{ invoice_number }}',
        'intro': 'This is a friendly reminder that an upcoming payment for your InsightFlow account is due soon.',
    },
    'subscription_expiry_reminder': {
        'subject': 'Reminder: Your Subscription Expires Soon — InsightFlow',
        'intro': 'Your InsightFlow subscription is set to expire soon. Renew today to keep your team connected.',
    },
    'trial_expiry_reminder': {
        'subject': 'Reminder: Your Free Trial Ends Soon — InsightFlow',
        'intro': 'Your InsightFlow trial period is coming to an end. Upgrade now to preserve your analytics data.',
    },

    # ── Sprint 12: Forgot Password ─────────────────────────────────────────────
    'password_reset': {
        'subject': 'Your Temporary Password — InsightFlow',
        'intro': (
            'Dear {{ owner_name }},<br><br>'
            'A temporary password has been generated for your InsightFlow account. '
            'Please use the credentials below to log in. '
            '<strong>You must change your password immediately after logging in.</strong><br><br>'
            'Your previous password has been invalidated. Only this temporary password '
            'will be accepted for authentication.'
        ),
    },
}


class EmailService:
    @staticmethod
    def send_email(company, recipient, email_type, context=None):
        if context is None:
            context = {}

        # ── Brand & company metadata ──────────────────────────────────────────
        brand_color = (
            company.brand_color
            if (company and getattr(company, 'brand_color', None))
            else '#D97706'
        )
        company_name = company.name if company else context.get('company_name', 'InsightFlow Client')

        # Hydrate baseline variables (won't overwrite caller-supplied values)
        context.setdefault('company_name', company_name)
        context.setdefault('brand_color', brand_color)
        context.setdefault('platform_name', 'InsightFlow')
        if company and not context.get('owner_name'):
            context['owner_name'] = getattr(company, 'owner_name', 'Not Specified')

        # ── Step 1: Resolve subject and intro paragraph ───────────────────────
        # Priority: DB EmailTemplate record → per-type defaults → generic fallback
        db_template = EmailTemplate.objects.filter(
            template_type=email_type, is_active=True
        ).first()

        if db_template:
            # Render the DB template subject & body using Django template engine
            django_ctx = Context(context)
            parsed_subject = Template(db_template.subject).render(django_ctx)
            intro_html = Template(db_template.body_html).render(django_ctx)
        else:
            # Use per-type defaults, falling back to a generic message
            defaults = _EMAIL_DEFAULTS.get(email_type, {})
            django_ctx = Context(context)
            
            raw_subject = context.get('subject') or defaults.get(
                'subject', f"InsightFlow — {email_type.replace('_', ' ').title()}"
            )
            raw_intro = context.get('message') or defaults.get(
                'intro', 'This is an automated notification from InsightFlow.'
            )

            # Render template variables inside subject/intro if any (e.g. {{ invoice_number }})
            parsed_subject = Template(raw_subject).render(django_ctx)
            intro_html = Template(raw_intro).render(django_ctx)

        # ── Step 2: Render master base.html template ──────────────────────────
        template_context = {
            'subject':                  parsed_subject,
            'intro_html':               intro_html,          # intro paragraph in content area
            'brand_color':              brand_color,
            'company_name':             company_name,
            'platform_name':            context.get('platform_name', 'InsightFlow'),
            # Credentials block
            'show_credentials':         context.get('show_credentials', False),
            'owner_name':               context.get('owner_name', ''),
            'username':                 context.get('username', ''),
            'temp_password':            context.get('temp_password', ''),
            'plan_name':                context.get('plan_name', ''),
            'status':                   context.get('status', ''),
            'date_created':             context.get('date_created', ''),
            # CTA button
            'cta_url':                  context.get('cta_url', ''),
            'cta_text':                 context.get('cta_text', ''),
            # Security notice
            'show_security_notice':     context.get('show_security_notice', False),
            # Payment Summary Card
            'show_payment_summary':     context.get('show_payment_summary', False),
            'invoice_number':           context.get('invoice_number', ''),
            'amount_paid':              context.get('amount_paid', ''),
            'amount_due':               context.get('amount_due', ''),
            'remaining_amount':         context.get('remaining_amount', ''),
            'payment_date':             context.get('payment_date', ''),
            'due_date':                 context.get('due_date', ''),
            'payment_method':           context.get('payment_method', ''),
            'transaction_status':       context.get('transaction_status', ''),
            'payment_notes':            context.get('payment_notes', ''),
            # Subscription Summary Card
            'show_subscription_summary': context.get('show_subscription_summary', False),
            'renewal_date':             context.get('renewal_date', ''),
            'expiry_date':              context.get('expiry_date', ''),
            'features_list':            context.get('features_list', []),
        }
        html_body = render_to_string('emails/base.html', template_context)

        # ── Step 3: Persist to EmailLog ───────────────────────────────────────
        log = EmailLog.objects.create(
            company=company,
            recipient=recipient,
            subject=parsed_subject,
            body=html_body,
            email_type=email_type,
            status='pending',
        )

        # ── Step 4: Dispatch ──────────────────────────────────────────────────
        # EMAIL_USE_CELERY controls whether async Celery dispatch is used.
        # Default is False (synchronous) because a running Celery worker is
        # required for async dispatch. Redis being reachable is NOT sufficient —
        # there must also be a worker consuming the queue.
        # Set EMAIL_USE_CELERY=True in .env only when a Celery worker is running.
        from django.conf import settings as django_settings
        use_celery = getattr(django_settings, 'EMAIL_USE_CELERY', False)

        if use_celery:
            try:
                from .tasks import send_email_async
                send_email_async.delay(log.id)
                logger.info(f"Email log {log.id} queued via Celery for {recipient}")
                return log
            except Exception as e:
                logger.warning(f"Celery dispatch failed for log {log.id}: {e}. Falling back to sync.")

        # Synchronous send — always executed unless Celery successfully queued above
        try:
            send_email_sync(log.id)
            logger.info(f"Email log {log.id} sent synchronously to {recipient}")
        except Exception as e:
            logger.error(f"Synchronous email send failed for log {log.id}: {e}")

        return log
