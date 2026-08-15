"""
Sprint 18.1 - Deep audit of Apex Digital subscription history.
python manage.py shell -c "exec(open('scripts/audit_apex.py').read())"
"""
from accounts.models import (
    Subscription, SubscriptionHistory, RenewalHistory,
    Payment, Invoice, Company, PricingPlan
)
from django.utils import timezone

print("=" * 70)
print("APEX DIGITAL — FULL SUBSCRIPTION AUDIT")
print("=" * 70)

try:
    company = Company.objects.get(name__icontains='Apex')
    print(f"\nCompany: {company.name}")
    print(f"Email:   {company.email}")
    print(f"Status:  {company.status}")
    print(f"Created: {company.created_at}")
    print(f"Is Active: {company.is_active}")
except Company.DoesNotExist:
    print("ERROR: Apex company not found!")
    raise SystemExit

# --- Subscription ---
print("\n--- SUBSCRIPTION ---")
try:
    sub = company.subscription
    print(f"  ID:             {sub.id}")
    print(f"  Plan:           {sub.plan.name if sub.plan else None} (slug={sub.plan.slug if sub.plan else None})")
    print(f"  Status:         {sub.status}")
    print(f"  is_trial:       {sub.is_trial}")
    print(f"  billing_cycle:  {sub.billing_cycle}")
    print(f"  start_date:     {sub.start_date}")
    print(f"  end_date:       {sub.end_date}")
    print(f"  now:            {timezone.now()}")
    print(f"  EXPIRED:        {sub.end_date < timezone.now() if sub.end_date else 'N/A'}")
    print(f"  has_inventory:  {sub.has_inventory}")
    print(f"  has_analytics:  {sub.has_analytics}")
    print(f"  auto_renew:     {sub.auto_renew}")
    print(f"  discount_applied: {sub.discount_applied}")
    print(f"  coupon:         {sub.coupon}")
    print(f"  next_billing_date: {sub.next_billing_date}")
    print(f"  created_at:     {sub.created_at}")
    print(f"  updated_at:     {sub.updated_at}")
    print(f"  can_access_inventory:  {sub.can_access_inventory}")
    print(f"  can_access_analytics:  {sub.can_access_analytics}")
except Exception as e:
    print(f"  ERROR: {e}")

# --- Subscription History ---
print("\n--- SUBSCRIPTION HISTORY ---")
history = SubscriptionHistory.objects.filter(company=company).order_by('created_at')
if history.exists():
    for h in history:
        print(f"  [{h.created_at}] action={h.action} | {h.old_plan.name if h.old_plan else 'None'} → {h.new_plan.name if h.new_plan else 'None'} | old_status={h.old_status} new_status={h.new_status} | by={h.performed_by}")
else:
    print("  (no history records)")

# --- Renewal History ---
print("\n--- RENEWAL HISTORY ---")
renewals = RenewalHistory.objects.filter(company=company).order_by('created_at')
if renewals.exists():
    for r in renewals:
        print(f"  [{r.created_at}] {r.old_plan.name if r.old_plan else 'None'} → {r.new_plan.name if r.new_plan else 'None'} | amount={r.amount} | status={r.status} | end={r.new_end_date}")
else:
    print("  (no renewal history)")

# --- Payments ---
print("\n--- PAYMENTS ---")
payments = Payment.objects.filter(company=company).order_by('created_at')
if payments.exists():
    for p in payments:
        print(f"  [{p.created_at}] plan={p.plan.name if p.plan else None} | amount={p.amount} | status={p.status} | method={p.payment_method}")
else:
    print("  (no payment records)")

# --- Invoices ---
print("\n--- INVOICES ---")
invoices = Invoice.objects.filter(company=company).order_by('created_at')
if invoices.exists():
    for i in invoices:
        print(f"  [{i.created_at}] invoice={i.invoice_number} | total={i.total_amount} | status={i.status}")
else:
    print("  (no invoice records)")

print("\n--- VERDICT ---")
sub = company.subscription
is_trial = sub.is_trial
is_expired = sub.end_date and sub.end_date < timezone.now()
has_payments = Payment.objects.filter(company=company, status='paid').exists()
has_history = SubscriptionHistory.objects.filter(company=company).exists()

if is_trial and is_expired and not has_payments:
    print("VERDICT: This is a GENUINE EXPIRED TRIAL.")
    print("  → No payment records. No subscription history.")
    print("  → Should NOT be automatically upgraded to paid active.")
    print("  → DO NOT repair. Create a new valid Core account for testing.")
elif not is_trial and is_expired:
    print("VERDICT: This is an EXPIRED PAID SUBSCRIPTION.")
    print("  → Repair may be appropriate based on billing cycle.")
elif has_payments and is_expired:
    print("VERDICT: Has payment records but expired. Review payments above.")
else:
    print(f"VERDICT: status={sub.status}, is_trial={sub.is_trial}, expired={is_expired}, has_payments={has_payments}")
