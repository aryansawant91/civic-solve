# backend/seed_badges.py
import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'app.settings')
django.setup()

from core.badge_model import Badge

badges = [
    dict(code='first_step',         name='First Step',         icon='🌱', description='Submitted your first complaint',             bonus_points=5),
    dict(code='on_fire',            name='On Fire',            icon='🔥', description='Had 5 complaints resolved',                 bonus_points=20),
    dict(code='voice_of_city',      name='Voice of the City',  icon='📣', description='Received 50 upvotes across all complaints', bonus_points=30),
    dict(code='top_contributor',    name='Top Contributor',    icon='🏆', description='Reached rank #1 on the leaderboard',        bonus_points=50),
    dict(code='consistent_citizen', name='Consistent Citizen', icon='📅', description='Maintained a 4-week activity streak',      bonus_points=25),
]

for b in badges:
    obj, created = Badge.objects.get_or_create(code=b['code'], defaults=b)
    print(f"{'Created' if created else 'Already exists'}: {obj.name}")

print(f"\nTotal badges in DB: {Badge.objects.count()}")