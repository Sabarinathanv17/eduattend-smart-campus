from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("attendance", "0004_notification")]
    operations = [
        migrations.AddField(model_name="student", name="phone", field=models.CharField(blank=True, default="", max_length=20)),
        migrations.AddField(model_name="student", name="date_of_birth", field=models.DateField(blank=True, null=True)),
        migrations.AddField(model_name="student", name="gender", field=models.CharField(blank=True, default="", max_length=20)),
        migrations.AddField(model_name="student", name="semester", field=models.IntegerField(default=1)),
        migrations.AddField(model_name="student", name="section", field=models.CharField(default="A", max_length=5)),
        migrations.AlterField(model_name="student", name="register_no", field=models.CharField(max_length=30, unique=True)),
        migrations.AddField(model_name="staff", name="staff_id", field=models.CharField(blank=True, default=None, max_length=30, null=True, unique=True)),
        migrations.AddField(model_name="staff", name="phone", field=models.CharField(blank=True, default="", max_length=20)),
        migrations.AddField(model_name="staff", name="designation", field=models.CharField(blank=True, default="Faculty", max_length=100)),
        migrations.CreateModel(
            name="Subject",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("code", models.CharField(max_length=30, unique=True)),
                ("name", models.CharField(max_length=150)),
                ("department", models.CharField(blank=True, default="", max_length=100)),
                ("semester", models.IntegerField(default=1)),
                ("credits", models.IntegerField(default=4)),
                ("is_active", models.BooleanField(default=True)),
            ],
        ),
        migrations.CreateModel(
            name="PaymentTransaction",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("order_id", models.CharField(max_length=100, unique=True)),
                ("payment_id", models.CharField(blank=True, default="", max_length=100)),
                ("signature", models.CharField(blank=True, default="", max_length=255)),
                ("amount", models.DecimalField(decimal_places=2, max_digits=10)),
                ("currency", models.CharField(default="INR", max_length=10)),
                ("status", models.CharField(choices=[("created", "Created"), ("pending", "Pending"), ("authorized", "Authorized"), ("captured", "Captured"), ("failed", "Failed"), ("refunded", "Refunded"), ("cancelled", "Cancelled")], default="created", max_length=20)),
                ("payment_method", models.CharField(blank=True, default="", max_length=50)),
                ("receipt_no", models.CharField(blank=True, default="", max_length=50, unique=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("paid_at", models.DateTimeField(blank=True, null=True)),
                ("refunded_at", models.DateTimeField(blank=True, null=True)),
                ("metadata", models.JSONField(blank=True, default=dict)),
                ("fee", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="payment_transactions", to="attendance.fee")),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="payment_transactions", to="attendance.student")),
            ],
        ),
    ]
