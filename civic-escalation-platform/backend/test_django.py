import os, sys
sys.path.insert(0, '.')
os.environ['DJANGO_SETTINGS_MODULE'] = 'app.settings'
try:
    import django
    django.setup()
    print('OK')
except Exception as e:
    print('ERROR:', type(e).__name__, str(e))