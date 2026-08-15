"""
Sprint 18.1 - Data repair management command.
Usage: python manage.py repair_subscriptions [--dry-run]

Fixes:
1. Renames official plan names to match spec (pure ASCII output)
2. Verifies/corrects official plan feature flags
3. Syncs subscription feature flags to their current plan
4. Activates subscriptions that have a confirmed paid payment but are still in expired trial state
"""
import sys
from django.core.management.base import BaseCommand
from django.utils import timezone
from datetime import timedelta


class Command(BaseCommand):
    help = 'Sprint 18.1: Repair plan names, sync subscription flags, activate paid subscriptions'

    def add_arguments(self, parser):
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Show what would be changed without making changes',
        )

    def out(self, msg):
        """ASCII-safe output for Windows CP1252 consoles."""
        safe = msg.encode('ascii', errors='replace').decode('ascii')
        self.stdout.write(safe)

    def handle(self, *args, **options):
        from accounts.models import PricingPlan, Subscription, Payment

        dry_run = options['dry_run']
        if dry_run:
            self.out('--- DRY RUN MODE (no changes will be saved) ---\n')

        now = timezone.now()

        # ── Step 1: Rename official plans to spec ─────────────────────────────
        self.out('\n=== STEP 1: Rename official plans ===')

        plan_renames = [
            ('inventory',      'InsightFlow Core'),
            ('business_suite', 'InsightFlow Business Suite'),
            ('trial',          'Business Suite Trial'),
        ]
        for slug, expected_name in plan_renames:
            try:
                plan = PricingPlan.objects.get(slug=slug)
                if plan.name != expected_name:
                    self.out(f'  Renaming [{slug}]: "{plan.name}" -> "{expected_name}"')
                    if not dry_run:
                        plan.name = expected_name
                        plan.save(update_fields=['name'])
                        self.out('    Saved.')
                    else:
                        self.out('    (skipped -- dry run)')
                else:
                    self.out(f'  [{slug}]: already named "{plan.name}" OK')
            except PricingPlan.DoesNotExist:
                self.out(f'  [{slug}]: NOT FOUND in database')

        # ── Step 2: Verify official plan feature flags ─────────────────────────
        self.out('\n=== STEP 2: Verify official plan feature flags ===')

        expected_flags = [
            ('inventory',      True,  False),
            ('business_suite', True,  True),
            ('trial',          True,  True),
        ]
        for slug, exp_inv, exp_anl in expected_flags:
            try:
                plan = PricingPlan.objects.get(slug=slug)
                inv_ok = plan.has_inventory == exp_inv
                anl_ok = plan.has_analytics == exp_anl
                if inv_ok and anl_ok:
                    self.out(f'  [{slug}]: has_inventory={plan.has_inventory} has_analytics={plan.has_analytics} OK')
                else:
                    self.out(
                        f'  [{slug}]: MISMATCH -- has_inventory={plan.has_inventory} (expected {exp_inv}), '
                        f'has_analytics={plan.has_analytics} (expected {exp_anl})'
                    )
                    if not dry_run:
                        plan.has_inventory = exp_inv
                        plan.has_analytics = exp_anl
                        plan.save(update_fields=['has_inventory', 'has_analytics'])
                        self.out(f'    Corrected.')
                    else:
                        self.out('    (skipped -- dry run)')
            except PricingPlan.DoesNotExist:
                self.out(f'  [{slug}]: NOT FOUND')

        # ── Step 3: Sync subscription feature flags to plan ───────────────────
        self.out('\n=== STEP 3: Sync subscription flags to PricingPlan ===')

        mismatched = 0
        for sub in Subscription.objects.select_related('company', 'plan').all():
            if not sub.plan:
                self.out(f'  SKIP {sub.company.name}: no plan assigned')
                continue
            inv_ok = sub.has_inventory == sub.plan.has_inventory
            anl_ok = sub.has_analytics == sub.plan.has_analytics
            if not (inv_ok and anl_ok):
                mismatched += 1
                self.out(
                    f'  MISMATCH: {sub.company.name} | plan={sub.plan.name} | '
                    f'sub_inv={sub.has_inventory} (plan={sub.plan.has_inventory}) | '
                    f'sub_anl={sub.has_analytics} (plan={sub.plan.has_analytics})'
                )
                if not dry_run:
                    Subscription.objects.filter(pk=sub.pk).update(
                        has_inventory=sub.plan.has_inventory,
                        has_analytics=sub.plan.has_analytics,
                    )
                    self.out('    Corrected.')
                else:
                    self.out('    (skipped -- dry run)')
            else:
                self.out(f'  OK: {sub.company.name} | plan={sub.plan.name}')

        if mismatched == 0:
            self.out('  All subscription flags are in sync OK')

        # ── Step 4: Activate paid-but-unactivated subscriptions ───────────────
        self.out('\n=== STEP 4: Activate subscriptions with confirmed paid payments ===')

        # Only target subscriptions where:
        #   - status = 'trial' AND end_date < now  (expired trial)
        #   - AND a Payment record exists with status='paid' for the same company+plan
        # Use the payment's due_date as the new end_date (the billing due date proves
        # the platform owner recorded a monthly billing period).
        for sub in Subscription.objects.select_related('company', 'plan').filter(
            status='trial',
            is_trial=True,
            end_date__lt=now
        ):
            paid_payment = Payment.objects.filter(
                company=sub.company,
                plan=sub.plan,
                status='paid',
            ).order_by('-paid_date').first()

            if paid_payment:
                # Determine end_date from payment due_date
                if paid_payment.due_date:
                    new_end_date = paid_payment.due_date
                elif sub.billing_cycle == 'yearly':
                    new_end_date = (paid_payment.paid_date or now) + timedelta(days=365)
                else:
                    new_end_date = (paid_payment.paid_date or now) + timedelta(days=30)

                self.out(
                    f'  ACTIVATING: {sub.company.name} | plan={sub.plan.name} | '
                    f'payment={paid_payment.amount} paid on {paid_payment.paid_date} | '
                    f'invoice={paid_payment.invoice_number} | '
                    f'new_end_date={new_end_date} (from payment due_date)'
                )
                if not dry_run:
                    Subscription.objects.filter(pk=sub.pk).update(
                        status='active',
                        is_trial=False,
                        end_date=new_end_date,
                        next_billing_date=new_end_date,
                    )
                    self.out('    Activated: status=active, is_trial=False OK')
                else:
                    self.out('    (skipped -- dry run)')
            else:
                self.out(
                    f'  SKIP: {sub.company.name} | expired trial, no paid payment -> leave as expired trial'
                )

        # ── Step 5: Final state report ─────────────────────────────────────────
        self.out('\n=== STEP 5: Final State Report ===')
        for sub in Subscription.objects.select_related('company', 'plan').all():
            expired = bool(sub.end_date and sub.end_date < now)
            self.out(
                f'  {sub.company.name[:30]:30s} | plan={str(sub.plan.name if sub.plan else "None")[:25]:25s} | '
                f'status={sub.status:10s} | inv={sub.has_inventory} anl={sub.has_analytics} | '
                f'expired={expired} | can_inv={sub.can_access_inventory}'
            )

        self.out('\nSprint 18.1 data repair complete.')
