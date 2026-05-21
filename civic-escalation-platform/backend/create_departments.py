import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'

import django
django.setup()

from core.models import Department

departments = [
    {'name': 'Public Works Department', 'dept_type': 'pwd',         'email': 'pwd@civic.com',         'sla_hours_p1': 4,  'sla_hours_p2': 24,  'sla_hours_p3': 72},
    {'name': 'Water Supply Department', 'dept_type': 'water',       'email': 'water@civic.com',       'sla_hours_p1': 4,  'sla_hours_p2': 24,  'sla_hours_p3': 72},
    {'name': 'Electricity Board',       'dept_type': 'electricity',  'email': 'electric@civic.com',    'sla_hours_p1': 2,  'sla_hours_p2': 12,  'sla_hours_p3': 48},
    {'name': 'Sanitation Department',   'dept_type': 'sanitation',   'email': 'sanitation@civic.com',  'sla_hours_p1': 8,  'sla_hours_p2': 48,  'sla_hours_p3': 96},
    {'name': 'Traffic Department',      'dept_type': 'traffic',      'email': 'traffic@civic.com',     'sla_hours_p1': 4,  'sla_hours_p2': 24,  'sla_hours_p3': 72},
    {'name': 'General Department',      'dept_type': 'other',        'email': 'general@civic.com',     'sla_hours_p1': 24, 'sla_hours_p2': 72,  'sla_hours_p3': 168},
]

for d in departments:
    dept, created = Department.objects.get_or_create(dept_type=d['dept_type'], defaults=d)
    print(f"{'Created' if created else 'Exists'}: {dept.name}")

print('\nAll departments ready!')