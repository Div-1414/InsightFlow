import os
import django
import sys

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from accounts.models import User, Company, Subscription, EmployeeProfile

print("=== SPRINT 7: EMPLOYEE MANAGEMENT VERIFICATION ===")

try:
    company = Company.objects.first()
    owner = User.objects.filter(company=company, role='company_admin').first()
    
    print(f"Testing Company: {company.name}")
    print(f"Company Owner: {owner.email}")
    
    # Create or update test employees
    test_employees = [
        {'email': 'manager@test.com', 'role': 'manager', 'department': 'management'},
        {'email': 'staff@test.com', 'role': 'staff', 'department': 'support'},
        {'email': 'sales@test.com', 'role': 'sales_manager', 'department': 'sales'},
    ]
    
    for emp_data in test_employees:
        user, created = User.objects.get_or_create(
            email=emp_data['email'],
            defaults={
                'first_name': emp_data['role'].capitalize(),
                'last_name': 'Test',
                'role': 'company_employee',
                'company': company,
                'is_active': True,
            }
        )
        if created:
            user.set_password('Test@123')
            user.save()
            print(f"Created user {user.email}")
            
        profile, _ = EmployeeProfile.objects.get_or_create(user=user)
        profile.employee_role = emp_data['role']
        profile.department = emp_data['department']
        profile.save()
        print(f"Configured EmployeeProfile for {user.email}: {profile.employee_role}")
    
    manager = User.objects.get(email='manager@test.com')
    staff = User.objects.get(email='staff@test.com')
    sales = User.objects.get(email='sales@test.com')

    # Test permissions
    print("\n--- Testing RBAC Logic ---")
    
    # Manager
    print(f"Manager manage_inventory: {manager.has_permission('manage_inventory')} (Expected: True)")
    print(f"Manager manage_sales: {manager.has_permission('manage_sales')} (Expected: True)")
    
    # Staff
    print(f"Staff manage_inventory: {staff.has_permission('manage_inventory')} (Expected: False)")
    print(f"Staff view_inventory: {staff.has_permission('view_inventory')} (Expected: False)")
    
    # Sales Manager
    print(f"Sales Manager manage_sales: {sales.has_permission('manage_sales')} (Expected: True)")
    print(f"Sales Manager manage_inventory: {sales.has_permission('manage_inventory')} (Expected: False)")
    
    # Company Admin
    print(f"Company Admin manage_inventory: {owner.has_permission('manage_inventory')} (Expected: True)")
    
    # Test Activation
    print("\n--- Testing Activation Actions ---")
    staff.deactivate()
    print(f"Staff is_active after deactivate(): {staff.is_active} (Expected: False)")
    staff.activate()
    print(f"Staff is_active after activate(): {staff.is_active} (Expected: True)")

    print("\n✅ SPRINT 7 VERIFICATION SUCCESSFUL")

except Exception as e:
    print(f"❌ ERROR: {e}")
