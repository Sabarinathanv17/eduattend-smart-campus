from django.db import migrations
from django.contrib.auth.hashers import make_password


def hash_existing_passwords(apps, schema_editor):
    for model_name in ("Student", "Staff", "Admin", "Parent"):
        Model = apps.get_model("attendance", model_name)
        for obj in Model.objects.all():
            value = obj.password or ""
            if value and not value.startswith(("pbkdf2_", "argon2$", "bcrypt", "scrypt$")):
                obj.password = make_password(value)
                obj.save(update_fields=["password"])


def reverse_hash_passwords(apps, schema_editor):
    # Password hashes cannot safely be converted back to plaintext.
    pass


class Migration(migrations.Migration):
    dependencies = [("attendance", "0002_fix_missing_columns")]
    operations = [migrations.RunPython(hash_existing_passwords, reverse_hash_passwords)]
