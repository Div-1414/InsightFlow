#!/usr/bin/env python
"""
Setup script for InsightFlow.
Run this after migrations to create default data.
"""

import os
import sys
import django

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth import get_user_model
from accounts.models import PricingPlan, SystemSettings

User = get_user_model()


def create_subscription_plans():
    plans = [
        {
            'slug': 'inventory',
            'name': 'InsightFlow Core',
            'description': 'Essential business management with advanced inventory tracking and basic reporting.',
            'plan_type': 'inventory',
            'has_inventory': True,
            'has_analytics': False,
            'price_monthly': 49,
            'price_yearly': 490,
            'is_default': True,
            'display_order': 1,
        },
        {
            'slug': 'business_suite',
            'name': 'InsightFlow Business Suite',
            'description': 'Complete AI-powered business intelligence suite including forecasting and advanced analytics.',
            'plan_type': 'business_suite',
            'has_inventory': True,
            'has_analytics': True,
            'price_monthly': 99,
            'price_yearly': 990,
            'is_default': False,
            'display_order': 2,
        },
        {
            'slug': 'trial',
            'name': 'Business Suite Trial',
            'description': '14-day full access to all Business Suite features.',
            'plan_type': 'business_suite',
            'has_inventory': True,
            'has_analytics': True,
            'price_monthly': 0,
            'price_yearly': 0,
            'is_default': False,
            'display_order': 3,
            'free_trial_available': False,
        },
    ]

    for plan_data in plans:
        plan, created = PricingPlan.objects.get_or_create(
            slug=plan_data['slug'],
            defaults=plan_data
        )
        if created:
            print(f"Created plan: {plan.name}")
        else:
            print(f"Plan already exists: {plan.name}")


def create_system_settings():
    settings, created = SystemSettings.objects.get_or_create(
        id=1,
        defaults={
            'platform_name': 'InsightFlow',
            'platform_tagline': 'AI-Powered Business Intelligence',
            'support_email': 'support@insightflow.com',
            'support_phone': '+1 (555) 123-4567',
            'default_currency': 'INR',
            'default_timezone': 'Asia/Kolkata',
            'trial_days': 14,
        }
    )
    if created:
        print(f"Created system settings for: {settings.platform_name}")
    else:
        print(f"System settings already exist for: {settings.platform_name}")


def create_superuser():
    if not User.objects.filter(email='admin@insightflow.com').exists():
        user = User(
            email='admin@insightflow.com',
            first_name='Platform',
            last_name='Owner',
            role='platform_owner',
            is_staff=True,
            is_superuser=True
        )
        user.set_password('admin12345')
        user.save()
        print("Created platform owner user: admin@insightflow.com / admin12345")
    else:
        print("Platform owner user already exists: admin@insightflow.com")

if __name__ == '__main__':
    print("Setting up InsightFlow...")
    create_subscription_plans()
    create_system_settings()
    create_superuser()
    print("Setup complete!")
