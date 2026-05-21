import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'
import django
django.setup()
from core.models import User, Department

# Reset citizen
u = User.objects.get(email='citizen@civic.com')
u.set_password('civic1234')
u.role = 'citizen'
u.save()
print('Citizen reset:', u.email, '| check:', u.check_password('civic1234'))

# Create authority
dept = Department.objects.filter(dept_type='pwd').first()
a, _ = User.objects.get_or_create(
    email='authority@civic.com',
    defaults={'full_name': 'PWD Officer', 'role': 'authority', 'department': dept}
)
a.set_password('civic1234')
a.role = 'authority'
a.department = dept
a.save()
print('Authority:', a.email, '| check:', a.check_password('civic1234'))

# Create admin
ad, _ = User.objects.get_or_create(
    email='admin@civic.com',
    defaults={'full_name': 'System Admin', 'role': 'admin'}
)
ad.set_password('civic1234')
ad.role = 'admin'
ad.is_staff = True
ad.is_superuser = True
ad.save()
print('Admin:', ad.email, '| check:', ad.check_password('civic1234'))

print('All done! Password for all: civic1234')