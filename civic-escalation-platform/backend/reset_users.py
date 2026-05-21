import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'
import django
django.setup()

from core.models import User, Department

# Delete all test users
User.objects.filter(email__in=[
    'test2@civic.com',
    'authority@civic.com',
    'citizen1@test.com',
    'admin@civic.com'
]).delete()

# Create citizen
citizen = User.objects.create_user(
    email='citizen@civic.com',
    password='civic1234',
    full_name='Test Citizen',
    role='citizen'
)
print(f'Citizen: {citizen.email} | pwd check: {citizen.check_password("civic1234")}')

# Create authority
dept = Department.objects.filter(dept_type='pwd').first()
authority = User.objects.create_user(
    email='authority@civic.com',
    password='civic1234',
    full_name='PWD Officer',
    role='authority',
    department=dept
)
print(f'Authority: {authority.email} | pwd check: {authority.check_password("civic1234")}')

# Create admin
admin = User.objects.create_user(
    email='admin@civic.com',
    password='civic1234',
    full_name='System Admin',
    role='admin'
)
admin.is_staff = True
admin.is_superuser = True
admin.save()
print(f'Admin: {admin.email} | pwd check: {admin.check_password("civic1234")}')

print('\nAll users created! Password for all: civic1234')