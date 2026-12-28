import os

views_content = r'''import random
import os
import json
import csv
import base64
from datetime import timedelta
from uuid import uuid4

from django.db import transaction
from django.db.models import Avg, Sum, Count, Q
from django.contrib.auth.hashers import check_password, make_password
from django.http import JsonResponse, HttpResponse
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from .models import (
    Admin, Department, Staff, Parent, Student, Subject, Timetable,
    AttendanceSession, Attendance, Mark, Result, Fee, PaymentTransaction,
    Notification, ChatGroup, ChatMember, ChatMessage, LeaveRequest,
    Assignment, AssignmentSubmission, StudyMaterial, CalendarEvent,
    FeedbackTicket, PlacementDrive, PlacementApplication, Achievement,
    LibraryBook, LibraryLoan, AuditLog, Internship, DigitalID,
    OTPVerification, LoginOTP, CertificateRequest, NoDuesRequest,
    ExamQuiz, QuizQuestion, QuizSubmission, HallTicket
)
from .serializers import (
    DepartmentSerializer, StaffSerializer, StudentSerializer, ParentSerializer,
    SubjectSerializer, TimetableSerializer, AttendanceSessionSerializer,
    AttendanceSerializer, MarkSerializer, ResultSerializer, FeeSerializer,
    PaymentTransactionSerializer, NotificationSerializer, ChatGroupSerializer,
    ChatMessageSerializer, LeaveRequestSerializer, AssignmentSerializer,
    AssignmentSubmissionSerializer, StudyMaterialSerializer, CalendarEventSerializer,
    FeedbackTicketSerializer, PlacementDriveSerializer, PlacementApplicationSerializer,
    AchievementSerializer, LibraryBookSerializer, LibraryLoanSerializer,
    AuditLogSerializer, InternshipSerializer, DigitalIDSerializer,
    CertificateRequestSerializer, NoDuesRequestSerializer, ExamQuizSerializer,
    QuizQuestionSerializer, QuizSubmissionSerializer, HallTicketSerializer
)
from .utils import calculate_distance_meters, generate_token, parse_year, get_client_ip
from .payment_services import create_order, verify_signature, confirm_payment, process_refund
from .services import record_audit, calculate_student_analytics, answer_ai_query

def _student_payload(student):
    return {
        "id": student.id,
        "name": student.name,
        "email": student.email,
        "register_no": student.register_no,
        "rollNo": student.register_no,
        "department": student.department,
        "year": student.year,
        "semester": student.semester,
        "section": student.section,
        "phone": student.phone,
        "dateOfBirth": student.date_of_birth.isoformat() if student.date_of_birth else "",
        "gender": student.gender,
        "role": student.role,
        "isActive": student.is_active,
        "isClassRep": student.is_class_rep,
        "photo": student.photo.url if student.photo else "",
    }

def _staff_payload(staff):
    return {
        "id": staff.id,
        "name": staff.name,
        "staffId": staff.staff_id,
        "email": staff.email,
        "phone": staff.phone,
        "department": staff.department,
        "designation": staff.designation,
        "role": staff.role,
        "isActive": staff.is_active,
        "photo": staff.photo.url if staff.photo else "",
    }

def _parent_payload(parent):
    return {
        "id": parent.id,
        "name": parent.name,
        "email": parent.email,
        "phone": parent.phone,
        "relationship": parent.relationship,
        "role": parent.role,
        "student_id": parent.student_id,
        "student__name": parent.student.name if parent.student else "",
        "student__register_no": parent.student.register_no if parent.student else "",
        "department": parent.student.department if parent.student else "",
        "year": parent.student.year if parent.student else "",
        "section": parent.student.section if parent.student else "",
    }

# ----------------- AUTHENTICATION -----------------
@api_view(["POST"])
def login(request):
    email = str(request.data.get("email", "")).strip().lower()
    password = str(request.data.get("password", ""))

    if not email or not password:
        return Response({"success": False, "message": "Email and password are required"}, status=400)

    def authenticate(Model):
        account = Model.objects.filter(email__iexact=email).first()
        if not account or not getattr(account, "is_active", True):
            return None
        stored = account.password or ""
        valid = check_password(password, stored)
        if not valid and stored == password:
            account.password = make_password(password)
            account.save(update_fields=["password"])
            valid = True
        return account if valid else None

    admin = authenticate(Admin)
    if admin:
        record_audit(request, "LOGIN", "Admin", admin.id, {"email": admin.email}, "admin", admin.id)
        return Response({
            "success": True,
            "role": "admin",
            "user": {
                "id": admin.id,
                "name": admin.name,
                "email": admin.email,
                "role": "admin",
                "photo": admin.photo.url if admin.photo else "",
            },
            "id": admin.id,
            "name": admin.name,
            "email": admin.email,
            "role": "admin",
        })

    staff = authenticate(Staff)
    if staff:
        payload = _staff_payload(staff)
        record_audit(request, "LOGIN", "Staff", staff.id, {"email": staff.email}, "staff", staff.id)
        return Response({"success": True, "role": "staff", "user": payload, **payload})

    student = authenticate(Student)
    if student:
        payload = _student_payload(student)
        record_audit(request, "LOGIN", "Student", student.id, {"email": student.email}, "student", student.id)
        return Response({"success": True, "role": "student", "user": payload, **payload})

    parent = authenticate(Parent)
    if parent:
        payload = _parent_payload(parent)
        record_audit(request, "LOGIN", "Parent", parent.id, {"email": parent.email}, "parent", parent.id)
        return Response({"success": True, "role": "parent", "user": payload, **payload})

    return Response({"success": False, "message": "Invalid email or password"}, status=401)

@api_view(["POST"])
def request_login_otp(request):
    email = str(request.data.get("email", "")).strip().lower()
    role = str(request.data.get("role", "student"))
    if not email:
        return Response({"success": False, "message": "Email is required"}, status=400)
    code = f"{random.randint(100000, 999999)}"
    otp = LoginOTP.objects.create(
        email=email, role=role, code_hash=make_password(code),
        expires_at=timezone.now() + timedelta(minutes=5)
    )
    send_mail("EduAttend Login OTP", f"Your OTP is {code}. Valid for 5 minutes.", None, [email], fail_silently=True)
    return Response({"success": True, "message": "OTP sent successfully", "otp_id": otp.id})

@api_view(["POST"])
def verify_login_otp(request):
    otp = LoginOTP.objects.filter(id=request.data.get("otp_id"), verified=False).first()
    if not otp or timezone.now() > otp.expires_at or not check_password(str(request.data.get("code", "")), otp.code_hash):
        return Response({"success": False, "message": "Invalid or expired OTP"}, status=401)
    otp.verified = True
    otp.save(update_fields=["verified"])
    return Response({"success": True, "email": otp.email, "role": otp.role})

@api_view(["POST"])
def request_otp(request):
    email = request.data.get("email")
    student = Student.objects.filter(email=email).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    code = f"{random.randint(100000, 999999)}"
    channel = request.data.get("channel", "email")
    OTPVerification.objects.create(
        student=student, code=make_password(code), channel=channel,
        expires_at=timezone.now() + timedelta(minutes=5)
    )
    if channel == "email":
        send_mail("EduAttend Student OTP", f"Your OTP is {code}.", None, [student.email], fail_silently=True)
    return Response({"success": True, "message": "OTP sent successfully", "student_id": student.id})

@api_view(["POST"])
def verify_otp(request):
    student_id = request.data.get("student_id")
    code = request.data.get("code")
    otp = OTPVerification.objects.filter(student_id=student_id, is_verified=False).order_by("-created_at").first()
    if otp and not check_password(str(code or ""), otp.code):
        otp = None
    if not otp or timezone.now() > otp.expires_at:
        return Response({"success": False, "message": "Invalid OTP"}, status=401)
    otp.is_verified = True
    otp.save(update_fields=["is_verified"])
    return Response({"success": True, **_student_payload(otp.student)})

# ----------------- DEPARTMENTS -----------------
@api_view(["GET", "POST", "PUT", "DELETE"])
def departments(request, department_id=None):
    if request.method == "GET":
        qs = Department.objects.filter(is_active=True).order_by("name")
        return Response(DepartmentSerializer(qs, many=True).data)
    if request.method == "POST":
        serializer = DepartmentSerializer(data=request.data)
        if serializer.is_valid():
            dept = serializer.save()
            record_audit(request, "CREATE", "Department", dept.id, {"name": dept.name})
            return Response({"success": True, "department": serializer.data})
        return Response({"success": False, "errors": serializer.errors}, status=400)
    dept = Department.objects.filter(id=department_id).first() if department_id else None
    if not dept:
        return Response({"success": False, "message": "Department not found"}, status=404)
    if request.method == "PUT":
        serializer = DepartmentSerializer(dept, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            record_audit(request, "UPDATE", "Department", dept.id, {"name": dept.name})
            return Response({"success": True, "department": serializer.data})
        return Response({"success": False, "errors": serializer.errors}, status=400)
    dept.delete()
    record_audit(request, "DELETE", "Department", department_id)
    return Response({"success": True, "message": "Department deleted"})

# ----------------- STAFF -----------------
@api_view(["GET", "POST"])
def staffs(request):
    if request.method == "GET":
        return Response([_staff_payload(s) for s in Staff.objects.all().order_by("id")])
    return add_staff(request)

@api_view(["POST"])
def add_staff(request):
    staff_id = request.data.get("staff_id") or f"STF{Staff.objects.count()+1:03d}"
    staff = Staff.objects.create(
        name=request.data.get("name", ""),
        staff_id=staff_id,
        email=request.data.get("email", ""),
        password=make_password(request.data.get("password", "staff123")),
        phone=request.data.get("phone", ""),
        department=request.data.get("department", ""),
        designation=request.data.get("designation", "Faculty"),
        role=request.data.get("role", "staff"),
    )
    if "photo" in request.FILES:
        staff.photo = request.FILES["photo"]
        staff.save(update_fields=["photo"])
    record_audit(request, "CREATE", "Staff", staff.id, {"name": staff.name, "email": staff.email})
    return Response({"success": True, "message": "Staff Added Successfully", "staff": _staff_payload(staff)})

@api_view(["PUT"])
def edit_staff(request, staff_id):
    staff = Staff.objects.filter(id=staff_id).first()
    if not staff:
        return Response({"success": False, "message": "Staff not found"}, status=404)
    for field in ["name", "staff_id", "email", "phone", "department", "designation", "role"]:
        if field in request.data:
            setattr(staff, field, request.data[field])
    if request.data.get("password"):
        staff.password = make_password(request.data["password"])
    if "photo" in request.FILES:
        staff.photo = request.FILES["photo"]
    staff.save()
    record_audit(request, "UPDATE", "Staff", staff.id, {"name": staff.name})
    return Response({"success": True, "staff": _staff_payload(staff)})

@api_view(["DELETE"])
def delete_staff(request, staff_id):
    staff = Staff.objects.filter(id=staff_id).first()
    if not staff:
        return Response({"success": False, "message": "Staff not found"}, status=404)
    staff.delete()
    record_audit(request, "DELETE", "Staff", staff_id)
    return Response({"success": True, "message": "Staff deleted"})

# ----------------- STUDENTS & CLASS REP -----------------
@api_view(["GET", "POST"])
def students(request, student_id=None):
    if request.method == "POST" and student_id is not None:
        student = Student.objects.filter(id=student_id).first()
        if not student:
            return Response({"success": False, "message": "Student not found"}, status=404)
        Student.objects.filter(
            department=student.department,
            year=student.year,
            section=student.section
        ).exclude(id=student.id).update(is_class_rep=False)
        student.is_class_rep = True
        student.save(update_fields=["is_class_rep"])
        record_audit(request, "UPDATE", "StudentClassRep", student.id, {"name": student.name, "is_class_rep": True})
        return Response({"success": True, "student": _student_payload(student)})

    if request.method == "POST":
        role = request.data.get("role", "")
        staff_id = request.data.get("staff_id")
        qs = Student.objects.all().order_by("id")
        if role == "staff" and staff_id:
            stf = Staff.objects.filter(id=staff_id).first()
            if stf:
                qs = qs.filter(department=stf.department)
        return Response([_student_payload(s) for s in qs])

    return Response([_student_payload(s) for s in Student.objects.all().order_by("id")])

@api_view(["POST"])
def add_student(request):
    dob = request.data.get("date_of_birth") or None
    if dob == "":
        dob = None
    is_cr = str(request.data.get("is_class_rep", "false")).lower() in {"true", "1", "yes", "on"}
    student = Student.objects.create(
        name=request.data.get("name", ""),
        register_no=request.data.get("register_no", ""),
        email=request.data.get("email", ""),
        password=make_password(request.data.get("password", "student123")),
        department=request.data.get("department", ""),
        year=parse_year(request.data.get("year", 1)),
        semester=parse_year(request.data.get("semester", 1)),
        section=request.data.get("section", "A"),
        phone=request.data.get("phone", ""),
        date_of_birth=dob,
        gender=request.data.get("gender", ""),
        is_class_rep=is_cr,
        role=request.data.get("role", "student"),
    )
    if "photo" in request.FILES:
        student.photo = request.FILES["photo"]
        student.save(update_fields=["photo"])
    card_num = f"DID-{timezone.now().year}-{student.id:04d}"
    DigitalID.objects.create(student=student, card_number=card_num, qr_token=generate_token(), expires_at=timezone.now().date() + timedelta(days=365*4))
    record_audit(request, "CREATE", "Student", student.id, {"name": student.name, "reg": student.register_no})
    return Response({"success": True, "message": "Student Added Successfully", "student": _student_payload(student)})

@api_view(["PUT"])
def edit_student(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    for field in ["name", "register_no", "email", "phone", "department", "gender", "role"]:
        if field in request.data:
            setattr(student, field, request.data[field])
    if "year" in request.data:
        student.year = parse_year(request.data["year"])
    if "semester" in request.data:
        student.semester = parse_year(request.data["semester"])
    if "section" in request.data:
        student.section = request.data["section"]
    if "is_class_rep" in request.data:
        student.is_class_rep = str(request.data["is_class_rep"]).lower() in {"true", "1", "yes", "on"}
    if "date_of_birth" in request.data:
        dob = request.data["date_of_birth"]
        student.date_of_birth = None if dob in (None, "") else dob
    if request.data.get("password"):
        student.password = make_password(request.data["password"])
    if "photo" in request.FILES:
        student.photo = request.FILES["photo"]
    student.save()
    record_audit(request, "UPDATE", "Student", student.id, {"name": student.name})
    return Response({"success": True, "student": _student_payload(student)})

@api_view(["DELETE"])
def delete_student(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    student.delete()
    record_audit(request, "DELETE", "Student", student_id)
    return Response({"success": True, "message": "Student deleted"})

# ----------------- PARENTS -----------------
@api_view(["GET", "POST"])
def parents(request):
    if request.method == "GET":
        return Response([_parent_payload(p) for p in Parent.objects.select_related("student").all().order_by("id")])
    return add_parent(request)

@api_view(["POST"])
def add_parent(request):
    student_id = request.data.get("student") or request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first() if student_id else None
    if not student:
        return Response({"success": False, "message": "Linked student not found"}, status=404)
    parent = Parent.objects.create(
        name=request.data.get("name", ""),
        email=request.data.get("email", ""),
        password=make_password(request.data.get("password", "parent123")),
        phone=request.data.get("phone", ""),
        relationship=request.data.get("relationship", "Parent"),
        student=student,
    )
    record_audit(request, "CREATE", "Parent", parent.id, {"name": parent.name, "student": student.name})
    return Response({"success": True, "parent": _parent_payload(parent)})

@api_view(["PUT"])
def edit_parent(request, parent_id):
    parent = Parent.objects.filter(id=parent_id).first()
    if not parent:
        return Response({"success": False, "message": "Parent not found"}, status=404)
    for field in ["name", "email", "phone", "relationship"]:
        if field in request.data:
            setattr(parent, field, request.data[field])
    if request.data.get("password"):
        parent.password = make_password(request.data["password"])
    if "student" in request.data:
        st = Student.objects.filter(id=request.data["student"]).first()
        if st: parent.student = st
    parent.save()
    record_audit(request, "UPDATE", "Parent", parent.id, {"name": parent.name})
    return Response({"success": True, "parent": _parent_payload(parent)})

@api_view(["DELETE"])
def delete_parent(request, parent_id):
    parent = Parent.objects.filter(id=parent_id).first()
    if not parent:
        return Response({"success": False, "message": "Parent not found"}, status=404)
    parent.delete()
    record_audit(request, "DELETE", "Parent", parent_id)
    return Response({"success": True, "message": "Parent deleted"})

# ----------------- SUBJECTS & TIMETABLE -----------------
@api_view(["GET", "POST", "PUT", "DELETE"])
def subjects(request, subject_id=None):
    if request.method == "GET":
        qs = Subject.objects.filter(is_active=True).order_by("name")
        return Response(SubjectSerializer(qs, many=True).data)
    if request.method == "POST":
        serializer = SubjectSerializer(data=request.data)
        if serializer.is_valid():
            s = serializer.save()
            record_audit(request, "CREATE", "Subject", s.id, {"code": s.code, "name": s.name})
            return Response({"success": True, "subject": serializer.data})
        return Response({"success": False, "errors": serializer.errors}, status=400)
    subj = Subject.objects.filter(id=subject_id).first() if subject_id else None
    if not subj:
        return Response({"success": False, "message": "Subject not found"}, status=404)
    if request.method == "PUT":
        serializer = SubjectSerializer(subj, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response({"success": True, "subject": serializer.data})
        return Response({"success": False, "errors": serializer.errors}, status=400)
    subj.delete()
    return Response({"success": True, "message": "Subject deleted"})

@api_view(["GET", "POST"])
def timetable(request):
    if request.method == "POST":
        dept = request.data.get("department")
        sem = request.data.get("semester")
        sec = request.data.get("section")
        qs = Timetable.objects.all().order_by("day", "period")
        if dept: qs = qs.filter(department=dept)
        if sem: qs = qs.filter(semester=sem)
        if sec: qs = qs.filter(section=sec)
        return Response(TimetableSerializer(qs, many=True).data)
    return Response(TimetableSerializer(Timetable.objects.all().order_by("day", "period"), many=True).data)

@api_view(["POST"])
def add_timetable(request):
    serializer = TimetableSerializer(data=request.data)
    if serializer.is_valid():
        tt = serializer.save()
        return Response({"success": True, "timetable": serializer.data})
    return Response({"success": False, "errors": serializer.errors}, status=400)

# ----------------- ATTENDANCE & SESSIONS (QR + GPS) -----------------
@api_view(["GET", "POST", "DELETE"])
def attendance_sessions(request):
    if request.method == "GET":
        qs = AttendanceSession.objects.filter(is_open=True, expires_at__gt=timezone.now()).order_by("-opened_at")
        return Response(AttendanceSessionSerializer(qs, many=True).data)
    if request.method == "DELETE":
        AttendanceSession.objects.filter(is_open=True).update(is_open=False)
        return Response({"success": True, "message": "All active sessions closed"})
    
    role = request.data.get("role", "")
    if role not in {"admin", "staff"}:
        return Response({"success": False, "message": "Only staff/admin can open attendance sessions"}, status=403)
    
    duration = int(request.data.get("duration", 15))
    qr_tok = generate_token()
    session = AttendanceSession.objects.create(
        subject=request.data.get("subject", "General Lecture"),
        department=request.data.get("department", ""),
        year=int(request.data.get("year", 1)),
        semester=int(request.data.get("semester", 1)),
        section=request.data.get("section", "A"),
        latitude=request.data.get("latitude") or None,
        longitude=request.data.get("longitude") or None,
        radius=int(request.data.get("radius", 100)),
        qr_token=qr_tok,
        opened_by=request.data.get("opened_by", ""),
        expires_at=timezone.now() + timedelta(minutes=duration)
    )
    record_audit(request, "CREATE", "AttendanceSession", session.id, {"subject": session.subject, "qr": qr_tok[:8]})
    return Response({"success": True, "session": AttendanceSessionSerializer(session).data})

@api_view(["POST"])
def mark_attendance(request):
    student_id = request.data.get("student") or request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first() if student_id else None
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)

    qr_token = request.data.get("qr_token")
    session_id = request.data.get("session_id")
    user_lat = request.data.get("latitude")
    user_lon = request.data.get("longitude")

    session = None
    if qr_token:
        session = AttendanceSession.objects.filter(qr_token=qr_token, is_open=True).first()
        if not session or timezone.now() > session.expires_at:
            return Response({"success": False, "message": "Attendance QR code has expired or is invalid."}, status=400)
    elif session_id:
        session = AttendanceSession.objects.filter(id=session_id, is_open=True).first()
        if not session or timezone.now() > session.expires_at:
            return Response({"success": False, "message": "Attendance session has expired or is closed."}, status=400)

    if session and session.latitude is not None and session.longitude is not None:
        if not user_lat or not user_lon:
            return Response({"success": False, "message": "GPS location permission required for campus verification."}, status=400)
        dist = calculate_distance_meters(session.latitude, session.longitude, user_lat, user_lon)
        if dist > session.radius:
            return Response({"success": False, "message": f"Location verification failed. You are {int(dist)}m away (allowed: {session.radius}m)."}, status=400)

    date = request.data.get("date", timezone.now().date())
    hour = int(request.data.get("hour", 1))
    subject = session.subject if session else request.data.get("subject", "General Lecture")
    status = request.data.get("status", "present")

    existing = Attendance.objects.filter(student=student, subject=subject, date=date, hour=hour).first()
    if existing:
        existing.status = status
        existing.save(update_fields=["status"])
        return Response({"success": True, "message": "Attendance updated", "attendance": AttendanceSerializer(existing).data})

    record = Attendance.objects.create(
        student=student,
        subject=subject,
        session=session,
        date=date,
        hour=hour,
        status=status,
        latitude=user_lat or None,
        longitude=user_lon or None,
        marked_by=request.data.get("marked_by", "self" if session else "staff"),
    )
    record_audit(request, "ATTENDANCE", "Attendance", record.id, {"student": student.name, "status": status})
    return Response({"success": True, "message": "Attendance marked successfully", "attendance": AttendanceSerializer(record).data})

@api_view(["GET"])
def attendance_records(request):
    qs = Attendance.objects.select_related("student").order_by("-date", "-id")
    student_id = request.query_params.get("student_id")
    if student_id:
        qs = qs.filter(student_id=student_id)
    return Response(AttendanceSerializer(qs[:300], many=True).data)

@api_view(["GET"])
def attendance_analytics(request):
    student_id = request.query_params.get("student_id")
    if student_id:
        student = Student.objects.filter(id=student_id).first()
        if not student:
            return Response({"success": False, "message": "Student not found"}, status=404)
        return Response(calculate_student_analytics(student))
    
    total = Attendance.objects.count()
    present = Attendance.objects.filter(status__iexact="present").count()
    pct = round((present / total * 100), 2) if total > 0 else 0.0
    return Response({
        "total": total,
        "present": present,
        "percentage": pct,
    })

# ----------------- ACADEMICS: MARKS, RESULTS, RANKING, SMART SCORE -----------------
@api_view(["GET", "POST"])
def marks(request):
    if request.method == "GET":
        qs = Mark.objects.select_related("student").all().order_by("id")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(MarkSerializer(qs, many=True).data)
    return add_mark(request)

@api_view(["POST"])
def add_mark(request):
    student_id = request.data.get("student") or request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first() if student_id else None
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    mark = Mark.objects.create(
        student=student,
        subject=request.data.get("subject", ""),
        internal1=int(request.data.get("internal1", 0)),
        internal2=int(request.data.get("internal2", 0)),
        ca3=int(request.data.get("ca3", 0)),
        assignment=int(request.data.get("assignment", 0)),
        model_exam=int(request.data.get("model_exam", 0)),
        max_marks=int(request.data.get("max_marks", 100)),
    )
    record_audit(request, "CREATE", "Mark", mark.id, {"student": student.name, "subject": mark.subject})
    return Response({"success": True, "mark": MarkSerializer(mark).data})

@api_view(["PUT", "DELETE"])
def edit_mark(request, mark_id):
    mark = Mark.objects.filter(id=mark_id).first()
    if not mark:
        return Response({"success": False, "message": "Mark not found"}, status=404)
    if request.method == "DELETE":
        mark.delete()
        return Response({"success": True, "message": "Mark record deleted"})
    for f in ["internal1", "internal2", "ca3", "assignment", "model_exam", "max_marks"]:
        if f in request.data:
            setattr(mark, f, int(request.data[f]))
    mark.save()
    return Response({"success": True, "mark": MarkSerializer(mark).data})

@api_view(["GET", "POST"])
def results(request):
    if request.method == "GET":
        qs = Result.objects.select_related("student").all().order_by("id")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(ResultSerializer(qs, many=True).data)
    return add_result(request)

@api_view(["POST"])
def add_result(request):
    student_id = request.data.get("student") or request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first() if student_id else None
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    internal = int(request.data.get("internal", 0))
    external = int(request.data.get("external", 0))
    total = internal + external
    grade = "O" if total >= 90 else "A+" if total >= 80 else "A" if total >= 70 else "B+" if total >= 60 else "B" if total >= 50 else "F"
    gp = 10.0 if total >= 90 else 9.0 if total >= 80 else 8.0 if total >= 70 else 7.0 if total >= 60 else 6.0 if total >= 50 else 0.0
    status = "PASS" if grade != "F" else "FAIL"
    
    result = Result.objects.create(
        student=student,
        subject=request.data.get("subject", ""),
        semester=str(request.data.get("semester", "1")),
        internal=internal,
        external=external,
        total=total,
        grade=request.data.get("grade", grade),
        grade_point=gp,
        result_status=status,
        uploaded_by=request.data.get("uploaded_by", ""),
    )
    record_audit(request, "CREATE", "Result", result.id, {"student": student.name, "subject": result.subject, "total": total})
    return Response({"success": True, "result": ResultSerializer(result).data})

@api_view(["GET"])
def ranking(request):
    students_qs = Student.objects.filter(is_active=True).annotate(avg_score=Avg("results__total")).order_by("-avg_score", "name")
    dept = request.query_params.get("department")
    if dept:
        students_qs = students_qs.filter(department__iexact=dept)
    
    data = []
    rank = 0
    for s in students_qs:
        if s.avg_score is None:
            continue
        rank += 1
        data.append({
            "studentId": s.id,
            "name": s.name,
            "rollNo": s.register_no,
            "department": s.department,
            "score": round(s.avg_score, 2),
            "rank": rank,
        })
    return Response(data)

@api_view(["GET"])
def student_risk(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    return Response(calculate_student_analytics(student))

@api_view(["GET"])
def smart_score(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    return Response(calculate_student_analytics(student))

# ----------------- FEES & RAZORPAY PAYMENTS -----------------
@api_view(["GET", "POST"])
def fees(request):
    if request.method == "GET":
        qs = Fee.objects.select_related("student").all().order_by("id")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(FeeSerializer(qs, many=True).data)
    
    student_id = request.data.get("student") or request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first() if student_id else None
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    fee = Fee.objects.create(
        student=student,
        semester=int(request.data.get("semester", 1)),
        fee_type=request.data.get("fee_type", "Tuition Fee"),
        amount_due=float(request.data.get("amount_due", 0)),
        amount_paid=float(request.data.get("amount_paid", 0)),
        due_date=request.data.get("due_date") or None,
        fine_amount=float(request.data.get("fine_amount", 0)),
        fine_reason=request.data.get("fine_reason", ""),
    )
    record_audit(request, "CREATE", "Fee", fee.id, {"student": student.name, "due": float(fee.amount_due)})
    return Response({"success": True, "fee": FeeSerializer(fee).data})

@api_view(["PUT", "DELETE"])
def edit_fee(request, fee_id):
    fee = Fee.objects.filter(id=fee_id).first()
    if not fee:
        return Response({"success": False, "message": "Fee not found"}, status=404)
    if request.method == "DELETE":
        fee.delete()
        return Response({"success": True, "message": "Fee deleted"})
    for f in ["semester", "fee_type", "amount_due", "amount_paid", "fine_amount", "fine_reason", "due_date"]:
        if f in request.data:
            setattr(fee, f, request.data[f])
    fee.save()
    return Response({"success": True, "fee": FeeSerializer(fee).data})

@api_view(["POST"])
def create_payment_order(request):
    fee_id = request.data.get("fee_id")
    fee = Fee.objects.select_related("student").filter(id=fee_id).first()
    if not fee:
        return Response({"success": False, "message": "Fee record not found"}, status=404)
    
    amount = float(request.data.get("amount", 0))
    pending = max(float(fee.amount_due) + float(fee.fine_amount) - float(fee.amount_paid), 0.0)
    if amount <= 0 or amount > pending + 0.01:
        return Response({"success": False, "message": f"Invalid amount. Pending balance is Rs. {pending:.2f}"}, status=400)
    
    tx, err = create_order(fee, amount, fee.student)
    if err:
        return Response({"success": False, "message": err}, status=502)
    
    return Response({
        "success": True,
        "order_id": tx.order_id,
        "amount": int(round(amount * 100)),
        "currency": tx.currency,
        "key_id": os.getenv("RAZORPAY_KEY_ID", "rzp_test_demo"),
        "receipt_no": tx.receipt_no,
        "transaction": PaymentTransactionSerializer(tx).data,
    })

@api_view(["POST"])
def verify_payment(request):
    order_id = request.data.get("razorpay_order_id") or request.data.get("order_id")
    payment_id = request.data.get("razorpay_payment_id") or request.data.get("payment_id") or f"pay_{timezone.now().strftime('%Y%m%d%H%M%S')}"
    signature = request.data.get("razorpay_signature", "")

    tx = PaymentTransaction.objects.select_related("fee", "student").filter(order_id=order_id).first()
    if not tx:
        return Response({"success": False, "message": "Transaction order not found"}, status=404)

    if not verify_signature(order_id, payment_id, signature):
        tx.status = "failed"
        tx.save(update_fields=["status"])
        return Response({"success": False, "message": "Signature verification failed"}, status=400)

    updated_tx = confirm_payment(tx, payment_id, signature, request.data.get("payment_method", "online"))
    record_audit(request, "PAYMENT", "PaymentTransaction", updated_tx.id, {"amount": float(updated_tx.amount), "receipt": updated_tx.receipt_no})
    return Response({
        "success": True,
        "message": "Payment successfully verified and fee record updated.",
        "transaction": PaymentTransactionSerializer(updated_tx).data,
    })

@api_view(["POST"])
def payment_webhook(request):
    event = request.data.get("event", "")
    payload_ent = ((request.data.get("payload") or {}).get("payment") or {}).get("entity") or {}
    order_id = payload_ent.get("order_id") or request.data.get("order_id")
    if order_id and event in {"payment.captured", "order.paid"}:
        tx = PaymentTransaction.objects.filter(order_id=order_id).first()
        if tx and tx.status != "captured":
            confirm_payment(tx, payload_ent.get("id", "webhook_pay"), "webhook_verified", payload_ent.get("method", "online"))
    return Response({"success": True, "received": True})

@api_view(["GET"])
def payment_history(request):
    qs = PaymentTransaction.objects.select_related("student", "fee").all().order_by("-created_at")
    student_id = request.query_params.get("student_id")
    if student_id: qs = qs.filter(student_id=student_id)
    return Response(PaymentTransactionSerializer(qs, many=True).data)

@api_view(["GET"])
def payment_receipt(request, transaction_id):
    tx = PaymentTransaction.objects.select_related("student", "fee").filter(id=transaction_id).first()
    if not tx:
        return Response({"success": False, "message": "Transaction not found"}, status=404)
    return Response({
        "success": True,
        "receipt": {
            "receiptNo": tx.receipt_no,
            "studentName": tx.student.name,
            "registerNo": tx.student.register_no,
            "department": tx.student.department,
            "semester": tx.fee.semester,
            "feeType": tx.fee.fee_type,
            "amount": float(tx.amount),
            "currency": tx.currency,
            "paymentId": tx.payment_id,
            "orderId": tx.order_id,
            "status": tx.status,
            "paidAt": tx.paid_at.isoformat() if tx.paid_at else None,
        }
    })

@api_view(["POST"])
def refund_payment(request, transaction_id):
    tx = PaymentTransaction.objects.select_related("fee").filter(id=transaction_id).first()
    if not tx:
        return Response({"success": False, "message": "Transaction not found"}, status=404)
    success, err = process_refund(tx)
    if not success:
        return Response({"success": False, "message": err}, status=400)
    record_audit(request, "REFUND", "PaymentTransaction", tx.id, {"amount": float(tx.amount)})
    return Response({"success": True, "message": "Refund processed successfully", "transaction": PaymentTransactionSerializer(tx).data})

@api_view(["GET"])
def fee_reminders(request):
    today = timezone.now().date()
    data = []
    for fee in Fee.objects.select_related("student").all():
        if not fee.due_date: continue
        days = (fee.due_date - today).days
        pending = max(float(fee.amount_due) + float(fee.fine_amount) - float(fee.amount_paid), 0.0)
        if (days <= 7 and pending > 0) or (days < 0 and pending > 0):
            data.append({
                "id": fee.id,
                "studentId": fee.student_id,
                "studentName": fee.student.name,
                "dueDate": fee.due_date.isoformat(),
                "daysRemaining": days,
                "pending": round(pending, 2),
                "severity": "overdue" if days < 0 else ("urgent" if days <= 3 else "reminder")
            })
    return Response(data)

# ----------------- NOTIFICATIONS -----------------
@api_view(["GET", "POST"])
def notifications(request):
    if request.method == "GET":
        qs = Notification.objects.filter(is_active=True).order_by("-created_at")
        role = request.query_params.get("role")
        dept = request.query_params.get("department")
        if role and role != "admin":
            qs = qs.filter(Q(target_role="all") | Q(target_role=role))
        if dept:
            qs = qs.filter(Q(department="") | Q(department=dept))
        return Response(NotificationSerializer(qs[:100], many=True).data)
    
    n = Notification.objects.create(
        title=request.data.get("title", ""),
        message=request.data.get("message", ""),
        type=request.data.get("type", "general"),
        created_by=request.data.get("created_by", ""),
        created_by_role=request.data.get("created_by_role", "admin"),
        target_role=request.data.get("target_role", "all"),
        department=request.data.get("department", ""),
        target_year=request.data.get("target_year") or None,
    )
    record_audit(request, "CREATE", "Notification", n.id, {"title": n.title})
    return Response({"success": True, "notification": NotificationSerializer(n).data})

@api_view(["DELETE"])
def delete_notification(request, notification_id):
    n = Notification.objects.filter(id=notification_id).first()
    if not n: return Response({"success": False, "message": "Notification not found"}, status=404)
    n.delete()
    return Response({"success": True, "message": "Notification deleted"})

# ----------------- CHAT (ADMIN / STAFF / CLASS REP ONLY) -----------------
@api_view(["GET", "POST"])
def chat_groups(request):
    if request.method == "GET":
        role = request.query_params.get("role", "")
        dept = request.query_params.get("department", "")
        qs = ChatGroup.objects.filter(is_active=True).order_by("name")
        if role in ["staff", "class_rep"] and dept:
            qs = qs.filter(Q(department="") | Q(department=dept))
        return Response(ChatGroupSerializer(qs, many=True).data)
    
    role = request.data.get("role", "")
    if role != "admin":
        return Response({"success": False, "message": "Only admin can create chat groups"}, status=403)
    g = ChatGroup.objects.create(
        name=request.data.get("name", "New Group"),
        department=request.data.get("department", ""),
        year=int(request.data.get("year", 1)),
        section=request.data.get("section", "")
    )
    return Response({"success": True, "group": ChatGroupSerializer(g).data})

@api_view(["GET", "POST"])
def chat_messages(request, group_id):
    group = ChatGroup.objects.filter(id=group_id, is_active=True).first()
    if not group: return Response({"success": False, "message": "Group not found"}, status=404)
    if request.method == "GET":
        qs = ChatMessage.objects.filter(group=group).order_by("created_at")[:200]
        return Response(ChatMessageSerializer(qs, many=True).data)
    
    role = request.data.get("role", "")
    if role not in {"admin", "staff", "class_rep"}:
        return Response({"success": False, "message": "Only Admin, Staff, and Class Reps can participate in group chats."}, status=403)
    m = ChatMessage.objects.create(
        group=group,
        sender_id=int(request.data.get("sender_id", 0)),
        sender_role=role,
        message=request.data.get("message", ""),
        message_type=request.data.get("message_type", "text"),
        file_url=request.data.get("file_url", "")
    )
    return Response({"success": True, "message": ChatMessageSerializer(m).data})

@api_view(["POST"])
def toggle_chat_pin(request, message_id):
    m = ChatMessage.objects.filter(id=message_id).first()
    if not m: return Response({"success": False, "message": "Message not found"}, status=404)
    m.is_pinned = not m.is_pinned
    m.save(update_fields=["is_pinned"])
    return Response({"success": True, "isPinned": m.is_pinned})

# ----------------- LEAVE & OD -----------------
@api_view(["GET", "POST", "PUT"])
def leave_requests(request):
    if request.method == "GET":
        qs = LeaveRequest.objects.select_related("student").order_by("-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(LeaveRequestSerializer(qs, many=True).data)
    if request.method == "POST":
        student_id = request.data.get("student_id")
        student = Student.objects.filter(id=student_id).first()
        if not student: return Response({"success": False, "message": "Student not found"}, status=404)
        lr = LeaveRequest.objects.create(
            student=student,
            leave_type=request.data.get("leave_type", "On Duty (OD)"),
            start_date=request.data.get("start_date"),
            end_date=request.data.get("end_date"),
            reason=request.data.get("reason", ""),
            attachment=request.data.get("attachment", "")
        )
        return Response({"success": True, "leave": LeaveRequestSerializer(lr).data})
    
    lr = LeaveRequest.objects.filter(id=request.data.get("id")).first()
    if not lr: return Response({"success": False, "message": "Leave request not found"}, status=404)
    lr.status = request.data.get("status", lr.status)
    lr.reviewed_by = request.data.get("reviewed_by", "Staff")
    lr.save(update_fields=["status", "reviewed_by"])
    return Response({"success": True, "leave": LeaveRequestSerializer(lr).data})

# ----------------- ASSIGNMENTS & SUBMISSIONS -----------------
@api_view(["GET", "POST"])
def assignments(request):
    if request.method == "GET":
        qs = Assignment.objects.all().order_by("due_date")
        return Response(AssignmentSerializer(qs, many=True).data)
    a = Assignment.objects.create(
        title=request.data.get("title", ""),
        description=request.data.get("description", ""),
        subject=request.data.get("subject", ""),
        due_date=request.data.get("due_date"),
        max_marks=int(request.data.get("max_marks", 100)),
        created_by=request.data.get("created_by", "")
    )
    return Response({"success": True, "assignment": AssignmentSerializer(a).data})

@api_view(["GET", "POST"])
def assignment_submissions(request, assignment_id):
    if request.method == "GET":
        qs = AssignmentSubmission.objects.filter(assignment_id=assignment_id).select_related("student").order_by("-submitted_at")
        return Response(AssignmentSubmissionSerializer(qs, many=True).data)
    student_id = request.data.get("student_id")
    student = Student.objects.filter(id=student_id).first()
    if not student: return Response({"success": False, "message": "Student not found"}, status=404)
    sub, _ = AssignmentSubmission.objects.update_or_create(
        assignment_id=assignment_id,
        student=student,
        defaults={
            "file_url": request.data.get("file_url", ""),
            "note": request.data.get("note", ""),
            "status": "submitted"
        }
    )
    return Response({"success": True, "submission": AssignmentSubmissionSerializer(sub).data})

# ----------------- STUDY MATERIALS -----------------
@api_view(["GET", "POST"])
def study_materials(request):
    if request.method == "GET":
        qs = StudyMaterial.objects.all().order_by("-created_at")
        subj = request.query_params.get("subject")
        if subj: qs = qs.filter(subject__icontains=subj)
        return Response(StudyMaterialSerializer(qs, many=True).data)
    mat = StudyMaterial.objects.create(
        title=request.data.get("title", ""),
        subject=request.data.get("subject", ""),
        file_url=request.data.get("file_url", ""),
        material_type=request.data.get("material_type", "PDF"),
        created_by=request.data.get("created_by", "")
    )
    return Response({"success": True, "material": StudyMaterialSerializer(mat).data})

# ----------------- CALENDAR EVENTS -----------------
@api_view(["GET", "POST"])
def calendar_events(request):
    if request.method == "GET":
        qs = CalendarEvent.objects.all().order_by("event_date")
        return Response(CalendarEventSerializer(qs, many=True).data)
    ev = CalendarEvent.objects.create(
        title=request.data.get("title", ""),
        description=request.data.get("description", ""),
        event_date=request.data.get("event_date"),
        event_type=request.data.get("event_type", "general"),
        location=request.data.get("location", "Auditorium"),
        target_role=request.data.get("target_role", "all"),
        department=request.data.get("department", ""),
        created_by=request.data.get("created_by", "")
    )
    return Response({"success": True, "event": CalendarEventSerializer(ev).data})

# ----------------- FEEDBACK / COMPLAINTS -----------------
@api_view(["GET", "POST", "PUT"])
def feedback_tickets(request):
    if request.method == "GET":
        qs = FeedbackTicket.objects.select_related("student").order_by("-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(FeedbackTicketSerializer(qs, many=True).data)
    if request.method == "POST":
        student_id = request.data.get("student_id")
        student = Student.objects.filter(id=student_id).first() if student_id else None
        t = FeedbackTicket.objects.create(
            student=student,
            category=request.data.get("category", "General"),
            subject=request.data.get("subject", ""),
            message=request.data.get("message", ""),
            priority=request.data.get("priority", "medium")
        )
        return Response({"success": True, "ticket": FeedbackTicketSerializer(t).data})
    t = FeedbackTicket.objects.filter(id=request.data.get("id")).first()
    if not t: return Response({"success": False, "message": "Ticket not found"}, status=404)
    t.status = request.data.get("status", t.status)
    t.assigned_to = request.data.get("assigned_to", t.assigned_to)
    t.save(update_fields=["status", "assigned_to"])
    return Response({"success": True, "ticket": FeedbackTicketSerializer(t).data})

# ----------------- PLACEMENTS & INTERNSHIPS -----------------
@api_view(["GET", "POST"])
def placement_drives(request):
    if request.method == "GET":
        qs = PlacementDrive.objects.all().order_by("drive_date")
        return Response(PlacementDriveSerializer(qs, many=True).data)
    d = PlacementDrive.objects.create(
        company=request.data.get("company", ""),
        role=request.data.get("role", ""),
        package=request.data.get("package", ""),
        eligibility=request.data.get("eligibility", ""),
        drive_date=request.data.get("drive_date"),
        location=request.data.get("location", "Placement Cell")
    )
    return Response({"success": True, "drive": PlacementDriveSerializer(d).data})

@api_view(["GET", "POST", "PUT"])
def placement_applications(request):
    if request.method == "GET":
        qs = PlacementApplication.objects.select_related("drive", "student").order_by("-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(PlacementApplicationSerializer(qs, many=True).data)
    if request.method == "POST":
        app, _ = PlacementApplication.objects.get_or_create(
            drive_id=request.data.get("drive_id"),
            student_id=request.data.get("student_id"),
            defaults={"resume_url": request.data.get("resume_url", "")}
        )
        return Response({"success": True, "application": PlacementApplicationSerializer(app).data})
    app = PlacementApplication.objects.filter(id=request.data.get("id")).first()
    if not app: return Response({"success": False, "message": "Application not found"}, status=404)
    app.status = request.data.get("status", app.status)
    app.save(update_fields=["status"])
    return Response({"success": True, "application": PlacementApplicationSerializer(app).data})

@api_view(["GET", "POST"])
def internships(request):
    if request.method == "GET":
        qs = Internship.objects.select_related("student").order_by("-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(InternshipSerializer(qs, many=True).data)
    student = Student.objects.filter(id=request.data.get("student_id")).first()
    if not student: return Response({"success": False, "message": "Student not found"}, status=404)
    item = Internship.objects.create(
        student=student,
        company=request.data.get("company", ""),
        role=request.data.get("role", "Intern"),
        start_date=request.data.get("start_date"),
        end_date=request.data.get("end_date"),
        mentor=request.data.get("mentor", ""),
        status=request.data.get("status", "ongoing"),
        certificate_url=request.data.get("certificate_url", "")
    )
    return Response({"success": True, "internship": InternshipSerializer(item).data})

# ----------------- ACHIEVEMENTS & LIBRARY -----------------
@api_view(["GET", "POST"])
def achievements(request):
    if request.method == "GET":
        qs = Achievement.objects.select_related("student").order_by("-points", "-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(AchievementSerializer(qs, many=True).data)
    student = Student.objects.filter(id=request.data.get("student_id")).first()
    if not student: return Response({"success": False, "message": "Student not found"}, status=404)
    ach = Achievement.objects.create(
        student=student,
        title=request.data.get("title", ""),
        description=request.data.get("description", ""),
        category=request.data.get("category", "Academic"),
        points=int(request.data.get("points", 10)),
        certificate_url=request.data.get("certificate_url", "")
    )
    return Response({"success": True, "achievement": AchievementSerializer(ach).data})

@api_view(["GET", "POST"])
def library_books(request):
    if request.method == "GET":
        qs = LibraryBook.objects.all().order_by("title")
        return Response(LibraryBookSerializer(qs, many=True).data)
    copies = int(request.data.get("total_copies", 1))
    b = LibraryBook.objects.create(
        isbn=request.data.get("isbn", ""),
        title=request.data.get("title", ""),
        author=request.data.get("author", ""),
        category=request.data.get("category", "General"),
        total_copies=copies,
        available_copies=copies
    )
    return Response({"success": True, "book": LibraryBookSerializer(b).data})

@api_view(["GET", "POST", "PUT"])
def library_loans(request):
    if request.method == "GET":
        qs = LibraryLoan.objects.select_related("book", "student").order_by("-issued_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(LibraryLoanSerializer(qs, many=True).data)
    if request.method == "POST":
        book = LibraryBook.objects.filter(id=request.data.get("book_id")).first()
        student = Student.objects.filter(id=request.data.get("student_id")).first()
        if not book or book.available_copies < 1:
            return Response({"success": False, "message": "Book unavailable"}, status=400)
        loan = LibraryLoan.objects.create(
            book=book,
            student=student,
            due_date=request.data.get("due_date") or (timezone.now().date() + timedelta(days=14))
        )
        book.available_copies -= 1
        book.save(update_fields=["available_copies"])
        return Response({"success": True, "loan": LibraryLoanSerializer(loan).data})
    
    loan = LibraryLoan.objects.filter(id=request.data.get("id")).first()
    if not loan: return Response({"success": False, "message": "Loan not found"}, status=404)
    loan.status = "returned"
    loan.returned_at = timezone.now()
    loan.save(update_fields=["status", "returned_at"])
    loan.book.available_copies += 1
    loan.book.save(update_fields=["available_copies"])
    return Response({"success": True, "message": "Book returned successfully"})

# ----------------- CERTIFICATES & NO-DUES WORKFLOW -----------------
@api_view(["GET", "POST", "PUT"])
def certificate_requests(request):
    if request.method == "GET":
        qs = CertificateRequest.objects.select_related("student").order_by("-requested_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(CertificateRequestSerializer(qs, many=True).data)
    if request.method == "POST":
        student = Student.objects.filter(id=request.data.get("student_id")).first()
        if not student: return Response({"success": False, "message": "Student not found"}, status=404)
        c_num = f"CERT-{timezone.now().year}-{CertificateRequest.objects.count()+1:04d}"
        req = CertificateRequest.objects.create(
            student=student,
            certificate_type=request.data.get("certificate_type", "Bonafide Certificate"),
            purpose=request.data.get("purpose", ""),
            certificate_number=c_num
        )
        return Response({"success": True, "request": CertificateRequestSerializer(req).data})
    
    req_obj = CertificateRequest.objects.filter(id=request.data.get("id")).first()
    if not req_obj: return Response({"success": False, "message": "Certificate request not found"}, status=404)
    req_obj.status = request.data.get("status", req_obj.status)
    if req_obj.status in ["approved", "issued"]:
        req_obj.issued_at = timezone.now()
    req_obj.remarks = request.data.get("remarks", req_obj.remarks)
    req_obj.save()
    return Response({"success": True, "request": CertificateRequestSerializer(req_obj).data})

@api_view(["GET", "POST", "PUT"])
def nodues_requests(request):
    if request.method == "GET":
        qs = NoDuesRequest.objects.select_related("student").order_by("-created_at")
        student_id = request.query_params.get("student_id")
        if student_id: qs = qs.filter(student_id=student_id)
        return Response(NoDuesRequestSerializer(qs, many=True).data)
    if request.method == "POST":
        student = Student.objects.filter(id=request.data.get("student_id")).first()
        if not student: return Response({"success": False, "message": "Student not found"}, status=404)
        nd = NoDuesRequest.objects.create(
            student=student,
            reason=request.data.get("reason", "Semester Clearance")
        )
        return Response({"success": True, "request": NoDuesRequestSerializer(nd).data})
    
    nd = NoDuesRequest.objects.filter(id=request.data.get("id")).first()
    if not nd: return Response({"success": False, "message": "No-Dues record not found"}, status=404)
    for field in ["library_status", "fees_status", "hostel_status", "transport_status", "department_status", "admin_status"]:
        if field in request.data:
            setattr(nd, field, request.data[field])
    statuses = [nd.library_status, nd.fees_status, nd.hostel_status, nd.transport_status, nd.department_status, nd.admin_status]
    if all(s == "cleared" for s in statuses):
        nd.overall_status = "cleared"
    elif any(s == "rejected" for s in statuses):
        nd.overall_status = "rejected"
    else:
        nd.overall_status = "in_review"
    nd.save()
    return Response({"success": True, "request": NoDuesRequestSerializer(nd).data})

# ----------------- ONLINE EXAMS & HALL TICKETS -----------------
@api_view(["GET", "POST"])
def exam_quizzes(request):
    if request.method == "GET":
        qs = ExamQuiz.objects.filter(is_active=True).order_by("-created_at")
        return Response(ExamQuizSerializer(qs, many=True).data)
    q = ExamQuiz.objects.create(
        title=request.data.get("title", ""),
        subject=request.data.get("subject", ""),
        department=request.data.get("department", ""),
        semester=int(request.data.get("semester", 1)),
        duration_minutes=int(request.data.get("duration_minutes", 30)),
        total_marks=int(request.data.get("total_marks", 25)),
        created_by=request.data.get("created_by", "")
    )
    return Response({"success": True, "quiz": ExamQuizSerializer(q).data})

@api_view(["GET", "POST"])
def quiz_questions(request, quiz_id):
    if request.method == "GET":
        qs = QuizQuestion.objects.filter(quiz_id=quiz_id)
        return Response(QuizQuestionSerializer(qs, many=True).data)
    qq = QuizQuestion.objects.create(
        quiz_id=quiz_id,
        question_text=request.data.get("question_text", ""),
        option_a=request.data.get("option_a", ""),
        option_b=request.data.get("option_b", ""),
        option_c=request.data.get("option_c", ""),
        option_d=request.data.get("option_d", ""),
        correct_option=request.data.get("correct_option", "A"),
        marks=int(request.data.get("marks", 1)),
        difficulty=request.data.get("difficulty", "Medium")
    )
    return Response({"success": True, "question": QuizQuestionSerializer(qq).data})

@api_view(["POST"])
def submit_quiz(request, quiz_id):
    student = Student.objects.filter(id=request.data.get("student_id")).first()
    quiz = ExamQuiz.objects.filter(id=quiz_id).first()
    if not student or not quiz:
        return Response({"success": False, "message": "Quiz or student not found"}, status=404)
    
    user_answers = request.data.get("answers", {})
    questions = QuizQuestion.objects.filter(quiz=quiz)
    correct_count = 0
    total_score = 0
    for q in questions:
        ans = user_answers.get(str(q.id))
        if ans and str(ans).upper() == str(q.correct_option).upper():
            correct_count += 1
            total_score += q.marks
    
    sub = QuizSubmission.objects.create(
        quiz=quiz,
        student=student,
        score=total_score,
        total_questions=questions.count(),
        correct_answers=correct_count,
        answers=user_answers
    )
    return Response({"success": True, "score": total_score, "correct": correct_count, "total": questions.count()})

@api_view(["GET"])
def hall_tickets(request):
    student_id = request.query_params.get("student_id")
    if student_id:
        ht = HallTicket.objects.filter(student_id=student_id).first()
        if not ht:
            s = Student.objects.filter(id=student_id).first()
            if s:
                ht = HallTicket.objects.create(
                    student=s,
                    semester=s.semester,
                    qr_token=generate_token(),
                    schedule=[
                        {"subject": "Data Structures", "date": "2026-11-10", "time": "10:00 AM - 01:00 PM", "hall": "Exam Hall 3B"},
                        {"subject": "Database Systems", "date": "2026-11-13", "time": "10:00 AM - 01:00 PM", "hall": "Exam Hall 3B"},
                        {"subject": "Computer Networks", "date": "2026-11-16", "time": "10:00 AM - 01:00 PM", "hall": "Exam Hall 3B"},
                    ]
                )
        return Response(HallTicketSerializer(ht).data if ht else None)
    return Response(HallTicketSerializer(HallTicket.objects.all(), many=True).data)

# ----------------- DIGITAL ID -----------------
@api_view(["GET"])
def digital_id(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)
    did = getattr(student, "digital_id", None)
    if not did:
        card_num = f"DID-{timezone.now().year}-{student.id:04d}"
        did = DigitalID.objects.create(student=student, card_number=card_num, qr_token=generate_token(), expires_at=timezone.now().date() + timedelta(days=365*4))
    return Response(DigitalIDSerializer(did).data)

# ----------------- AUDIT LOGS, SEARCH, ASSISTANT, REPORTS, PROMOTION -----------------
@api_view(["GET"])
def audit_logs(request):
    qs = AuditLog.objects.all().order_by("-created_at")[:500]
    return Response(AuditLogSerializer(qs, many=True).data)

@api_view(["GET"])
def global_search(request):
    q = str(request.query_params.get("q", "")).strip().lower()
    if not q:
        return Response({"students": [], "staff": [], "departments": [], "subjects": [], "fees": [], "events": []})
    
    students = [_student_payload(x) for x in Student.objects.filter(Q(name__icontains=q) | Q(register_no__icontains=q) | Q(email__icontains=q))[:15]]
    staff = [_staff_payload(x) for x in Staff.objects.filter(Q(name__icontains=q) | Q(staff_id__icontains=q) | Q(email__icontains=q))[:15]]
    departments = DepartmentSerializer(Department.objects.filter(Q(name__icontains=q) | Q(code__icontains=q))[:10], many=True).data
    subjects = SubjectSerializer(Subject.objects.filter(Q(name__icontains=q) | Q(code__icontains=q))[:10], many=True).data
    events = CalendarEventSerializer(CalendarEvent.objects.filter(Q(title__icontains=q) | Q(description__icontains=q))[:10], many=True).data
    return Response({"students": students, "staff": staff, "departments": departments, "subjects": subjects, "events": events})

@api_view(["GET", "POST"])
def assistant(request):
    question = str(request.data.get("question", "") if request.method == "POST" else request.query_params.get("question", "")).strip()
    user_id = request.data.get("user_id") if request.method == "POST" else request.query_params.get("user_id")
    role = str(request.data.get("role", "student") if request.method == "POST" else request.query_params.get("role", "student"))
    dept = request.data.get("department") if request.method == "POST" else request.query_params.get("department")
    answer = answer_ai_query(question, role, user_id, dept)
    return Response({"answer": answer})

@api_view(["GET"])
def admin_dashboard_stats(request):
    total_students = Student.objects.filter(is_active=True).count()
    total_staff = Staff.objects.filter(is_active=True).count()
    total_parents = Parent.objects.count()
    total_departments = Department.objects.filter(is_active=True).count()
    
    total_attendance = Attendance.objects.count()
    present_attendance = Attendance.objects.filter(status__iexact="present").count()
    att_pct = round((present_attendance / total_attendance * 100), 2) if total_attendance > 0 else 0.0

    total_fees_due = float(Fee.objects.aggregate(v=Sum("amount_due"))["v"] or 0.0)
    total_fees_paid = float(Fee.objects.aggregate(v=Sum("amount_paid"))["v"] or 0.0)
    pending_fees = max(total_fees_due - total_fees_paid, 0.0)

    recent_audits = AuditLogSerializer(AuditLog.objects.all().order_by("-created_at")[:10], many=True).data
    recent_notifications = NotificationSerializer(Notification.objects.filter(is_active=True).order_by("-created_at")[:5], many=True).data

    return Response({
        "totalStudents": total_students,
        "totalStaff": total_staff,
        "totalParents": total_parents,
        "totalDepartments": total_departments,
        "attendancePercentage": att_pct,
        "totalFeesDue": total_fees_due,
        "totalFeesPaid": total_fees_paid,
        "pendingFees": pending_fees,
        "totalPlacements": PlacementDrive.objects.count(),
        "totalInternships": Internship.objects.count(),
        "totalBooks": LibraryBook.objects.count(),
        "recentAudits": recent_audits,
        "recentNotifications": recent_notifications,
    })

@api_view(["GET"])
def export_report(request):
    report_type = request.query_params.get("type", "students")
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = f'attachment; filename="{report_type}_report_{timezone.now().strftime("%Y%m%d")}.csv"'
    writer = csv.writer(response)

    if report_type == "students":
        writer.writerow(["ID", "Name", "Register No", "Email", "Department", "Year", "Section", "Class Rep"])
        for s in Student.objects.all():
            writer.writerow([s.id, s.name, s.register_no, s.email, s.department, s.year, s.section, s.is_class_rep])
    elif report_type == "fees":
        writer.writerow(["Fee ID", "Student Name", "Register No", "Semester", "Fee Type", "Due Amount", "Paid Amount", "Status"])
        for f in Fee.objects.select_related("student").all():
            writer.writerow([f.id, f.student.name, f.student.register_no, f.semester, f.fee_type, f.amount_due, f.amount_paid, f.payment_status])
    elif report_type == "attendance":
        writer.writerow(["Record ID", "Student Name", "Register No", "Subject", "Date", "Hour", "Status", "Marked By"])
        for a in Attendance.objects.select_related("student").all():
            writer.writerow([a.id, a.student.name, a.student.register_no, a.subject, a.date, a.hour, a.status, a.marked_by])
    elif report_type == "results":
        writer.writerow(["Result ID", "Student Name", "Register No", "Subject", "Semester", "Internal", "External", "Total", "Grade", "Status"])
        for r in Result.objects.select_related("student").all():
            writer.writerow([r.id, r.student.name, r.student.register_no, r.subject, r.semester, r.internal, r.external, r.total, r.grade, r.result_status])
    else:
        writer.writerow(["ID", "Detail"])
    return response

@api_view(["POST"])
def promote_students(request):
    from_year = int(request.data.get("from_year", 1))
    from_sem = int(request.data.get("from_semester", 1))
    to_year = int(request.data.get("to_year", from_year + 1 if from_sem % 2 == 0 else from_year))
    to_sem = int(request.data.get("to_semester", from_sem + 1))
    dept = request.data.get("department")

    qs = Student.objects.filter(year=from_year, semester=from_sem, is_active=True)
    if dept: qs = qs.filter(department=dept)
    count = qs.update(year=to_year, semester=to_sem)
    record_audit(request, "UPDATE", "StudentPromotion", None, {"promotedCount": count, "toYear": to_year, "toSem": to_sem})
    return Response({"success": True, "promotedCount": count, "message": f"Successfully promoted {count} students to Year {to_year}, Semester {to_sem}."})

@api_view(["GET"])
def api_documentation(request):
    docs = {
        "title": "EDUATTEND Smart College Campus Management & Student ERP API",
        "version": "2.0.0",
        "endpoints": [
            {"path": "/api/login/", "method": "POST", "desc": "User authentication (Admin, Staff, Student, Parent)"},
            {"path": "/api/students/", "method": "GET, POST", "desc": "Student roster & class rep management"},
            {"path": "/api/staffs/", "method": "GET, POST", "desc": "Faculty members directory & management"},
            {"path": "/api/departments/", "method": "GET, POST", "desc": "Academic departments management"},
            {"path": "/api/attendance/mark/", "method": "POST", "desc": "Mark attendance with GPS/QR validation"},
            {"path": "/api/attendance/sessions/", "method": "GET, POST", "desc": "Active attendance windows with QR tokens"},
            {"path": "/api/fees/", "method": "GET, POST", "desc": "Fee structure & student dues"},
            {"path": "/api/payments/create-order/", "method": "POST", "desc": "Razorpay payment order generation"},
            {"path": "/api/payments/verify/", "method": "POST", "desc": "Server-side payment signature verification"},
            {"path": "/api/chat/groups/", "method": "GET, POST", "desc": "Class coordination group chats"},
            {"path": "/api/certificates/requests/", "method": "GET, POST", "desc": "Bonafide & study certificate workflow"},
            {"path": "/api/nodues/requests/", "method": "GET, POST", "desc": "Multi-department No-Dues clearance"},
            {"path": "/api/exams/quizzes/", "method": "GET, POST", "desc": "Online quiz & examination system"},
            {"path": "/api/reports/export/", "method": "GET", "desc": "Downloadable CSV reports"},
            {"path": "/api/assistant/", "method": "POST", "desc": "Deterministic AI campus assistant"},
        ]
    }
    return Response(docs)
'''

urls_content = r'''from django.urls import path
from .views import (
    login, request_login_otp, verify_login_otp, request_otp, verify_otp,
    departments, staffs, add_staff, edit_staff, delete_staff,
    students, add_student, edit_student, delete_student,
    parents, add_parent, edit_parent, delete_parent,
    subjects, timetable, add_timetable,
    attendance_sessions, mark_attendance, attendance_records, attendance_analytics,
    marks, add_mark, edit_mark,
    results, add_result, ranking, student_risk, smart_score,
    fees, edit_fee, create_payment_order, verify_payment, payment_webhook,
    payment_history, payment_receipt, refund_payment, fee_reminders,
    notifications, delete_notification,
    chat_groups, chat_messages, toggle_chat_pin,
    leave_requests, assignments, assignment_submissions, study_materials,
    calendar_events, feedback_tickets, placement_drives, placement_applications,
    internships, achievements, library_books, library_loans,
    certificate_requests, nodues_requests, exam_quizzes, quiz_questions, submit_quiz,
    hall_tickets, digital_id, audit_logs, global_search, assistant,
    admin_dashboard_stats, export_report, promote_students, api_documentation
)

urlpatterns = [
    # Auth & OTP
    path("login/", login, name="login"),
    path("auth/request-otp/", request_login_otp, name="request_login_otp"),
    path("auth/verify-otp/", verify_login_otp, name="verify_login_otp"),
    path("student/request-otp/", request_otp, name="student_request_otp"),
    path("student/verify-otp/", verify_otp, name="student_verify_otp"),

    # Core ERP
    path("departments/", departments, name="departments"),
    path("departments/add/", departments, name="add_department"),
    path("departments/edit/<int:department_id>/", departments, name="edit_department"),
    path("departments/delete/<int:department_id>/", departments, name="delete_department"),

    path("staffs/", staffs, name="staffs"),
    path("staffs/add/", add_staff, name="add_staff"),
    path("staffs/edit/<int:staff_id>/", edit_staff, name="edit_staff"),
    path("staffs/delete/<int:staff_id>/", delete_staff, name="delete_staff"),

    path("students/", students, name="students"),
    path("students/add/", add_student, name="add_student"),
    path("students/edit/<int:student_id>/", edit_student, name="edit_student"),
    path("students/delete/<int:student_id>/", delete_student, name="delete_student"),
    path("students/<int:student_id>/class-rep/", students, name="student_class_rep"),

    path("parents/", parents, name="parents"),
    path("parents/add/", add_parent, name="add_parent"),
    path("parents/edit/<int:parent_id>/", edit_parent, name="edit_parent"),
    path("parents/delete/<int:parent_id>/", delete_parent, name="delete_parent"),

    path("subjects/", subjects, name="subjects"),
    path("subjects/add/", subjects, name="add_subject"),
    path("subjects/edit/<int:subject_id>/", subjects, name="edit_subject"),
    path("subjects/delete/<int:subject_id>/", subjects, name="delete_subject"),

    path("timetables/", timetable, name="timetables"),
    path("timetables/add/", add_timetable, name="add_timetable"),

    # Attendance
    path("attendance/", attendance_records, name="attendance_records"),
    path("attendance/mark/", mark_attendance, name="mark_attendance"),
    path("attendance/sessions/", attendance_sessions, name="attendance_sessions"),
    path("attendance/analytics/", attendance_analytics, name="attendance_analytics"),

    # Academics
    path("marks/", marks, name="marks"),
    path("marks/add/", add_mark, name="add_mark"),
    path("marks/edit/<int:mark_id>/", edit_mark, name="edit_mark"),
    path("marks/delete/<int:mark_id>/", edit_mark, name="delete_mark"),

    path("results/", results, name="results"),
    path("results/add/", add_result, name="add_result"),
    path("ranking/", ranking, name="ranking"),
    path("students/<int:student_id>/risk/", student_risk, name="student_risk"),
    path("students/<int:student_id>/smart-score/", smart_score, name="smart_score"),

    # Fees & Payments
    path("fees/", fees, name="fees"),
    path("fees/edit/<int:fee_id>/", edit_fee, name="edit_fee"),
    path("fees/delete/<int:fee_id>/", edit_fee, name="delete_fee"),
    path("fee-reminders/", fee_reminders, name="fee_reminders"),

    path("payments/create-order/", create_payment_order, name="create_payment_order"),
    path("payments/verify/", verify_payment, name="verify_payment"),
    path("payments/webhook/", payment_webhook, name="payment_webhook"),
    path("payments/history/", payment_history, name="payment_history"),
    path("payments/<int:transaction_id>/receipt/", payment_receipt, name="payment_receipt"),
    path("payments/<int:transaction_id>/refund/", refund_payment, name="refund_payment"),

    # Communication & Campus
    path("notifications/", notifications, name="notifications"),
    path("notifications/delete/<int:notification_id>/", delete_notification, name="delete_notification"),

    path("chat/groups/", chat_groups, name="chat_groups"),
    path("chat/groups/<int:group_id>/messages/", chat_messages, name="chat_messages"),
    path("chat/messages/<int:message_id>/pin/", toggle_chat_pin, name="toggle_chat_pin"),

    path("leave/", leave_requests, name="leave_requests"),
    path("assignments/", assignments, name="assignments"),
    path("assignments/<int:assignment_id>/submissions/", assignment_submissions, name="assignment_submissions"),
    path("study-materials/", study_materials, name="study_materials"),
    path("calendar/", calendar_events, name="calendar_events"),
    path("feedback/", feedback_tickets, name="feedback_tickets"),

    # Placement, Internship & Badges
    path("placements/", placement_drives, name="placement_drives"),
    path("placements/applications/", placement_applications, name="placement_applications"),
    path("internships/", internships, name="internships"),
    path("achievements/", achievements, name="achievements"),

    # Library & Digital ID
    path("library/books/", library_books, name="library_books"),
    path("library/loans/", library_loans, name="library_loans"),
    path("students/<int:student_id>/digital-id/", digital_id, name="digital_id"),

    # Certificates & No-Dues
    path("certificates/requests/", certificate_requests, name="certificate_requests"),
    path("nodues/requests/", nodues_requests, name="nodues_requests"),

    # Exams & Hall Tickets
    path("exams/quizzes/", exam_quizzes, name="exam_quizzes"),
    path("exams/quizzes/<int:quiz_id>/questions/", quiz_questions, name="quiz_questions"),
    path("exams/quizzes/<int:quiz_id>/submit/", submit_quiz, name="submit_quiz"),
    path("hall-tickets/", hall_tickets, name="hall_tickets"),

    # Admin Tools & AI
    path("audit-logs/", audit_logs, name="audit_logs"),
    path("search/", global_search, name="global_search"),
    path("assistant/", assistant, name="assistant"),
    path("admin/stats/", admin_dashboard_stats, name="admin_dashboard_stats"),
    path("reports/export/", export_report, name="export_report"),
    path("students/promote/", promote_students, name="promote_students"),
    path("docs/", api_documentation, name="api_documentation"),
]
'''

with open('attendance/views.py', 'w', encoding='utf-8') as f:
    f.write(views_content)

with open('attendance/urls.py', 'w', encoding='utf-8') as f:
    f.write(urls_content)

print('views.py and urls.py written successfully!')
