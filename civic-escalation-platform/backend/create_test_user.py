import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'
import django
django.setup()
from core.models import User, Department

# Create authority user
User.objects.filter(email='authority@civic.com').delete()
dept = Department.objects.filter(dept_type='pwd').first()
user = User.objects.create_user(
    email='authority@civic.com',
    password='auth1234',
    full_name='PWD Officer',
    role='authority',
    department=dept
)
print(f'Authority user created: {user.email}')
print(f'Department: {user.department}')