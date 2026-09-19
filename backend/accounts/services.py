from .models import User, EmployeeSeatRequest
from django.db.models import Sum

class EmployeeLimitService:
    @staticmethod
    def get_plan_limit(company):
        if not company or not hasattr(company, 'subscription'):
            return 0
        sub = company.subscription
        if not sub or not sub.plan:
            return 0
            
        if sub.plan.slug == 'business_suite':
            return 4
        elif sub.plan.slug == 'inventory':
            return 2
        # Default to 0 for unknown plans so we don't accidentally grant seats
        return 0

    @staticmethod
    def get_approved_extra_seats(company):
        result = EmployeeSeatRequest.objects.filter(
            company=company, status='approved'
        ).aggregate(total=Sum('approved_quantity'))['total']
        return result or 0

    @staticmethod
    def get_effective_capacity(company):
        return EmployeeLimitService.get_plan_limit(company) + EmployeeLimitService.get_approved_extra_seats(company)

    @staticmethod
    def get_active_employee_count(company):
        return User.objects.filter(company=company, role='company_employee', is_active=True).count()

    @staticmethod
    def get_available_seats(company):
        return max(0, EmployeeLimitService.get_effective_capacity(company) - EmployeeLimitService.get_active_employee_count(company))
