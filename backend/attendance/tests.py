from django.test import TestCase
from rest_framework.test import APIClient

from .models import Department, Student


class AttendanceApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.student = Student.objects.create(
            name="Alice Johnson",
            register_no="REG001",
            email="alice@example.com",
            password="secret123",
            department="Computer Science",
            year=2,
        )

    def test_login_endpoint_authenticates_existing_student(self):
        response = self.client.post(
            "/api/login/",
            {"email": "alice@example.com", "password": "secret123"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.json()["success"])
        self.assertEqual(response.json()["email"], self.student.email)

    def test_departments_endpoint_returns_created_departments(self):
        Department.objects.create(name="Computer Science", code="CSE", hod="Dr. Rao", description="Engineering")

        response = self.client.get("/api/departments/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 1)
        self.assertEqual(response.json()[0]["name"], "Computer Science")
