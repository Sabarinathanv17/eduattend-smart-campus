# Generated manually to keep the legacy migration compatible with the
# current SQLite-backed setup.

from django.db import migrations


def noop(apps, schema_editor):
    return None


class Migration(migrations.Migration):

    dependencies = [
        ('attendance', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(noop, migrations.RunPython.noop),
    ]