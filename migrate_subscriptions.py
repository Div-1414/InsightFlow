import os
import django
import sys

sys.path.append(os.path.join(os.getcwd(), 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from accounts.models import PricingPlan, Subscription

# 1. Update PricingPlans
print('Updating Pricing Plans...')
plans = PricingPlan.objects.all()
for plan in plans:
    changed = False
    if plan.plan_type == 'analytics' or plan.plan_type == 'analytics_only':
        plan.plan_type = 'business_suite'
        plan.has_inventory = True
        plan.has_analytics = True
        changed = True
        print(f"Migrated Plan: {plan.name} to Business Suite")
    
    if plan.slug == 'trial':
        plan.name = 'Business Suite Trial'
        plan.plan_type = 'business_suite'
        plan.has_inventory = True
        plan.has_analytics = True
        changed = True
        print(f"Updated Trial Plan: {plan.name}")
        
    if changed:
        plan.save()

# 2. Update Subscriptions
print('Updating Subscriptions...')
subs = Subscription.objects.all()
for sub in subs:
    changed = False
    if sub.plan and sub.plan.plan_type == 'business_suite':
        if not sub.has_inventory or not sub.has_analytics:
            sub.has_inventory = True
            sub.has_analytics = True
            changed = True
            print(f"Upgraded Subscription for {sub.company.name} to Business Suite")
    elif sub.has_analytics and not sub.has_inventory:
        sub.has_inventory = True
        changed = True
        print(f"Upgraded Analytics Only Subscription for {sub.company.name} to Business Suite")
        
    if changed:
        sub.save()

print('Migration complete.')
