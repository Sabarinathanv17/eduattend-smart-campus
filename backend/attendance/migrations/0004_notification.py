from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("attendance", "0003_secure_passwords"),
    ]

    operations = [
        migrations.CreateModel(
            name="Notification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=200)),
                ("message", models.TextField()),
                ("type", models.CharField(default="general", max_length=20)),
                ("created_by", models.CharField(blank=True, default="", max_length=100)),
                ("created_by_role", models.CharField(default="admin", max_length=20)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("target_role", models.CharField(default="all", max_length=20)),
                ("department", models.CharField(blank=True, default="", max_length=100)),
            ],
        ),
    ]
