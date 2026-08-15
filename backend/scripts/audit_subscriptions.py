"""
Sprint 18.1 - Subscription audit script.
Run via: python manage.py shell < scripts/audit_subscriptions.py
"""
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

from accounts.models import Subscription, PricingPlan
from django.utils import timezone

print("\n=== PRICING PLANS ===")
for p in PricingPlan.objects.all().order_by('name'):
    print(f"  [{p.slug:30s}] name={p.name:35s} | type={p.plan_type:15s} | inv={p.has_inventory} | anl={p.has_analytics} | active={p.is_active} | status={p.status}")

print("\n=== SUBSCRIPTIONS ===")
mismatches = []
for s in Subscription.objects.select_related('company', 'plan').all().order_by('company__name'):
    plan = s.plan
    if plan:
        inv_ok = s.has_inventory == plan.has_inventory
        anl_ok = s.has_analytics == plan.has_analytics
        flag = "OK" if (inv_ok and anl_ok) else "MISMATCH"
        expired = ""
        if s.end_date and s.end_date < timezone.now():
            expired = " [EXPIRED]"
        print(f"  [{flag}] company={str(s.company.name)[:30]:30s} | plan={str(plan.name)[:30]:30s} | sub_inv={s.has_inventory} plan_inv={plan.has_inventory} | sub_anl={s.has_analytics} plan_anl={plan.has_analytics} | status={s.status}{expired}")
        if flag == "MISMATCH":
            mismatches.append(s)
    else:
        print(f"  [NO PLAN] company={s.company.name} | status={s.status}")

print(f"\n=== SUMMARY: {len(mismatches)} subscription(s) with mismatched flags ===")
for s in mismatches:
    print(f"  - {s.company.name}: sub.has_inventory={s.has_inventory} vs plan.has_inventory={s.plan.has_inventory}; sub.has_analytics={s.has_analytics} vs plan.has_analytics={s.plan.has_analytics}")
