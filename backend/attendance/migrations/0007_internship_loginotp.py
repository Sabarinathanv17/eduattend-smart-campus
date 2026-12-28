from django.db import migrations, models
import django.db.models.deletion

class Migration(migrations.Migration):
    dependencies = [("attendance", "0006_smart_campus")]
    operations = [
        migrations.CreateModel(
            name="Internship",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("company", models.CharField(max_length=150)),
                ("role", models.CharField(default="Intern", max_length=150, blank=True)),
                ("start_date", models.DateField()),
                ("end_date", models.DateField()),
                ("mentor", models.CharField(max_length=150, blank=True, default="")),
                ("status", models.CharField(default="ongoing", max_length=30)),
                ("certificate_url", models.CharField(max_length=500, blank=True, default="")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="internships", to="attendance.student")),
            ],
        ),
        migrations.CreateModel(
            name="LoginOTP",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("email", models.EmailField(max_length=254)),
                ("role", models.CharField(max_length=20)),
                ("code_hash", models.CharField(max_length=255)),
                ("expires_at", models.DateTimeField()),
                ("attempts", models.IntegerField(default=0)),
                ("verified", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
            ],
        ),
    ]
