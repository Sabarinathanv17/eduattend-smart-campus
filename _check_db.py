import os, sys, django
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "backend"))
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from attendance.models import Admin, Staff, Student
print("=== ADMINS ===")
for a in Admin.objects.all():
    print(f"  ID={a.id} | {a.name} | {a.email} | password={a.password} | role={a.role}")
print("=== STAFF ===")
for s in Staff.objects.all():
    print(f"  ID={s.id} | {s.name} | {s.email} | password={s.password} | role={s.role}")
print("=== STUDENTS ===")
for s in Student.objects.all():
    print(f"  ID={s.id} | {s.name} | {s.email} | password={s.password} | role={s.role}")