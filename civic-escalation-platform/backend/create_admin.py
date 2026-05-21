import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'

import django
django.setup()

from core.models import User

if not User.objects.filter(email='admin@civic.com').exists():
    User.objects.create_superuser(
        email='admin@civic.com',
        password='admin1234',
        full_name='Admin'
    )
    print('Superuser created successfully!')
else:
    print('Superuser already exists!')
    