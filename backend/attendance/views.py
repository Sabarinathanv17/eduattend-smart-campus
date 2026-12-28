import random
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
    Admin, Department, Staff, Employee, Parent, Student, Subject, Timetable,
    AttendanceSession, Attendance, Mark, Result, Fee, PaymentTransaction,
    Notification, ChatGroup, ChatMember, ChatMessage, LeaveRequest,
    Assignment, AssignmentSubmission, StudyMaterial, CalendarEvent,
    FeedbackTicket, PlacementDrive, PlacementApplication, Achievement,
    LibraryBook, LibraryLoan, AuditLog, Internship, DigitalID,
    OTPVerification, LoginOTP, CertificateRequest, NoDuesRequest,
    ExamQuiz, QuizQuestion, QuizSubmission, HallTicket,
    CollegeEvent, Competition, EventRegistration, CompetitionTeam, TeamMember,
)
from .serializers import (
    DepartmentSerializer, StaffSerializer, EmployeeSerializer, StudentSerializer, ParentSerializer,
    SubjectSerializer, TimetableSerializer, AttendanceSessionSerializer,
    AttendanceSerializer, MarkSerializer, ResultSerializer, FeeSerializer,
    PaymentTransactionSerializer, NotificationSerializer, ChatGroupSerializer,
    ChatMessageSerializer, LeaveRequestSerializer, AssignmentSerializer,
    AssignmentSubmissionSerializer, StudyMaterialSerializer, CalendarEventSerializer,
    FeedbackTicketSerializer, PlacementDriveSerializer, PlacementApplicationSerializer,
    AchievementSerializer, LibraryBookSerializer, LibraryLoanSerializer,
    AuditLogSerializer, InternshipSerializer, DigitalIDSerializer,
    CertificateRequestSerializer, NoDuesRequestSerializer, ExamQuizSerializer,
    QuizQuestionSerializer, QuizSubmissionSerializer, HallTicketSerializer,
    CollegeEventSerializer, CompetitionSerializer, EventRegistrationSerializer,
    CompetitionTeamSerializer, TeamMemberSerializer,
)
from .utils import calculate_distance_meters, generate_token, parse_year, get_client_ip
from .payment_services import create_order, verify_signature, confirm_payment, process_refund
from .services import record_audit, calculate_student_analytics, answer_ai_query

def _format_date(val):
    if not val:
        return ""
    if hasattr(val, "isoformat"):
        return val.isoformat()
    return str(val)

def _student_payload(student):
    dob_str = _format_date(student.date_of_birth)
    hod_ext_str = _format_date(student.hod_extension_until) if student.hod_extension_until else None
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
        "address": student.address or "",
        "dateOfBirth": dob_str,
        "date_of_birth": dob_str,
        "gender": student.gender,
        "role": student.role,
        "isActive": student.is_active,
        "is_active": student.is_active,
        "isClassRep": student.is_class_rep,
        "is_class_rep": student.is_class_rep,
        "isHostelStudent": student.is_hostel_student,
        "is_hostel_student": student.is_hostel_student,
        "hostelBlock": student.hostel_block or "",
        "hostel_block": student.hostel_block or "",
        "hostelRoomNo": student.hostel_room_no or "",
        "hostel_room_no": student.hostel_room_no or "",
        "wardenId": student.warden_id,
        "warden_id": student.warden_id,
        "graduation_status": student.graduation_status or "active",
        "hod_extension_until": hod_ext_str,
        "graduation_cleared_by": student.graduation_cleared_by or "",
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
        "isIncharge": staff.is_incharge,
        "is_incharge": staff.is_incharge,
        "inchargeYear": staff.incharge_year,
        "incharge_year": staff.incharge_year,
        "inchargeSection": staff.incharge_section,
        "incharge_section": staff.incharge_section,
        "inchargeRole": staff.incharge_role or "Faculty",
        "incharge_role": staff.incharge_role or "Faculty",
        "isWarden": staff.is_warden,
        "is_warden": staff.is_warden,
        "hostelBlockAssigned": staff.hostel_block_assigned or "",
        "hostel_block_assigned": staff.hostel_block_assigned or "",
        "isActive": staff.is_active,
        "photo": staff.photo.url if staff.photo else "",
    }

def _employee_payload(emp):
    return {
        "id": emp.id,
        "name": emp.name,
        "employeeId": emp.employee_id,
        "employee_id": emp.employee_id,
        "email": emp.email,
        "phone": emp.phone,
        "department": emp.department or "Administration",
        "designation": emp.designation or "Admin Assistant",
        "role": "employee",
        "isApproved": emp.is_approved,
        "is_approved": emp.is_approved,
        "approvedBy": emp.approved_by,
        "approved_by": emp.approved_by,
        "isActive": emp.is_active,
        "photo": emp.photo.url if emp.photo else "",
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
    raw_identifier = str(request.data.get("email", "")).strip()
    identifier_lower = raw_identifier.lower()
    password = str(request.data.get("password", ""))
    login_as_warden = bool(request.data.get("is_warden_portal", False))

    if not raw_identifier or not password:
        return Response({"success": False, "message": "Email / ID and password are required"}, status=400)

    def check_acc_password(account):
        if not account or not getattr(account, "is_active", True):
            return False
        stored = account.password or ""
        valid = check_password(password, stored)
        if not valid and stored == password:
            account.password = make_password(password)
            account.save(update_fields=["password"])
            valid = True
        return valid

    # 1. Admin (by email or username)
    admin = Admin.objects.filter(Q(email__iexact=identifier_lower) | Q(name__iexact=raw_identifier)).first()
    if admin and check_acc_password(admin):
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

    # 2. Staff / Warden (by email or staff_id)
    staff = Staff.objects.filter(
        Q(email__iexact=identifier_lower) | Q(staff_id__iexact=raw_identifier)
    ).first()
    if staff and check_acc_password(staff):
        payload = _staff_payload(staff)
        # If logging in via Hostel/Warden portal or if staff is warden
        if login_as_warden or staff.is_warden:
            payload["role"] = "warden"
            payload["is_warden"] = True
            payload["isWarden"] = True
        record_audit(request, "LOGIN", "Staff", staff.id, {"email": staff.email}, payload["role"], staff.id)
        return Response({"success": True, "role": payload["role"], "user": payload, **payload})

    # 3. Employee (Administrative staff)
    employee = Employee.objects.filter(
        Q(email__iexact=identifier_lower) | Q(employee_id__iexact=raw_identifier)
    ).first()
    if employee and check_acc_password(employee):
        if not employee.is_approved:
            return Response({
                "success": False,
                "message": "Your Employee account has been registered but is pending Administrator approval. Please contact the Admin."
            }, status=403)
        payload = _employee_payload(employee)
        record_audit(request, "LOGIN", "Employee", employee.id, {"email": employee.email}, "employee", employee.id)
        return Response({"success": True, "role": "employee", "user": payload, **payload})

    # 4. Student (by email or register_no)
    student = Student.objects.filter(
        Q(email__iexact=identifier_lower) | Q(register_no__iexact=raw_identifier)
    ).first()
    if student and check_acc_password(student):
        payload = _student_payload(student)
        record_audit(request, "LOGIN", "Student", student.id, {"email": student.email}, "student", student.id)
        return Response({"success": True, "role": "student", "user": payload, **payload})

    # 5. Parent (by email or phone)
    parent = Parent.objects.filter(
        Q(email__iexact=identifier_lower) | Q(phone__iexact=raw_identifier)
    ).first()
    if parent and check_acc_password(parent):
        payload = _parent_payload(parent)
        record_audit(request, "LOGIN", "Parent", parent.id, {"email": parent.email}, "parent", parent.id)
        return Response({"success": True, "role": "parent", "user": payload, **payload})

    return Response({"success": False, "message": "Invalid credentials. Please check your username/email and password."}, status=401)

# ----------------- EMPLOYEE REGISTRATION & MANAGEMENT -----------------
@api_view(["POST"])
def register_employee(request):
    data = request.data
    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", "")).strip()
    employee_id = str(data.get("employee_id", "")).strip() or None
    phone = str(data.get("phone", "")).strip()
    department = str(data.get("department", "Administration")).strip()
    designation = str(data.get("designation", "Admin Assistant")).strip()

    if not name or not email or not password:
        return Response({"success": False, "message": "Name, Email, and Password are required."}, status=400)

    if Employee.objects.filter(email=email).exists():
        return Response({"success": False, "message": "An employee with this email already exists."}, status=400)

    emp = Employee.objects.create(
        name=name,
        email=email,
        password=make_password(password),
        employee_id=employee_id,
        phone=phone,
        department=department,
        designation=designation,
        is_approved=False,
        is_active=True
    )
    # Notify admin
    Notification.objects.create(
        title="New Employee Registration Pending Approval",
        message=f"Employee {emp.name} ({emp.email}) has registered and requires Admin approval.",
        type="general",
        created_by="System",
        created_by_role="system",
        target_role="admin"
    )
    return Response({
        "success": True,
        "message": "Registration successful! Your account is pending Admin approval. You can log in once approved.",
        "employee": _employee_payload(emp)
    }, status=201)

@api_view(["GET", "POST"])
def employees(request):
    if request.method == "GET":
        qs = Employee.objects.all().order_by("-created_at")
        serializer = EmployeeSerializer(qs, many=True)
        return Response(serializer.data)

    # POST (Admin create approved employee)
    data = request.data
    try:
        emp = Employee.objects.create(
            name=data["name"],
            email=data["email"].strip().lower(),
            password=make_password(data.get("password", "123456")),
            employee_id=data.get("employee_id"),
            phone=data.get("phone", ""),
            department=data.get("department", "Administration"),
            designation=data.get("designation", "Admin Assistant"),
            is_approved=bool(data.get("is_approved", True)),
            approved_by=request.session.get("name", "Admin")
        )
        return Response(EmployeeSerializer(emp).data, status=201)
    except Exception as e:
        return Response({"error": str(e)}, status=400)

@api_view(["PUT", "DELETE"])
def approve_employee(request, employee_id):
    try:
        emp = Employee.objects.get(id=employee_id)
    except Employee.DoesNotExist:
        return Response({"error": "Employee not found."}, status=404)

    if request.method == "PUT":
        action = request.data.get("action", "approve") # 'approve' or 'reject'
        if action == "approve":
            emp.is_approved = True
            emp.approved_by = request.session.get("name", "Admin")
            emp.save(update_fields=["is_approved", "approved_by"])
            return Response({"success": True, "message": f"Employee {emp.name} approved successfully.", "employee": _employee_payload(emp)})
        else:
            emp.is_approved = False
            emp.save(update_fields=["is_approved"])
            return Response({"success": True, "message": f"Employee {emp.name} approval revoked / rejected.", "employee": _employee_payload(emp)})

    if request.method == "DELETE":
        name = emp.name
        emp.delete()
        return Response({"success": True, "message": f"Employee {name} removed."})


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
    email = str(request.data.get("email", "")).strip().lower()
    student = Student.objects.filter(Q(email__iexact=email) | Q(register_no__iexact=email)).first()
    if not student:
        return Response({"success": False, "message": "Student account not found with this email or register number"}, status=404)
    code = f"{random.randint(100000, 999999)}"
    channel = request.data.get("channel", "email")
    OTPVerification.objects.create(
        student=student, code=make_password(code), channel=channel,
        expires_at=timezone.now() + timedelta(minutes=5)
    )
    email_subject = f"GTPC EduAttend — Login OTP: {code}"
    email_body = (
        f"Dear {student.name},\n\n"
        f"Your one-time login verification code for GTPC EduAttend is:\n\n"
        f"  🔑 {code}\n\n"
        f"This code will expire in 5 minutes. Do not disclose this code to anyone.\n\n"
        f"Campus: Government Technical Polytechnic College (GTPC)\n"
        f"Student Reg No: {student.register_no}\n"
    )
    send_mail(email_subject, email_body, None, [student.email], fail_silently=True)
    return Response({
        "success": True,
        "message": f"Real-time OTP dispatched to {student.email} (Demo PIN: {code})",
        "student_id": student.id,
        "email": student.email,
        "otp_preview": code,
    })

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
        is_incharge=bool(request.data.get("is_incharge", False) or request.data.get("isIncharge", False)),
        incharge_year=int(request.data.get("incharge_year") or request.data.get("inchargeYear") or 1),
        incharge_section=str(request.data.get("incharge_section") or request.data.get("inchargeSection") or "A"),
        incharge_role=str(request.data.get("incharge_role") or request.data.get("inchargeRole") or "Faculty"),
        is_warden=bool(request.data.get("is_warden", False) or request.data.get("isWarden", False)),
        hostel_block_assigned=str(request.data.get("hostel_block_assigned") or request.data.get("hostelBlockAssigned") or "")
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
    for field in ["name", "staff_id", "email", "phone", "department", "designation", "role", "incharge_role"]:
        if field in request.data:
            setattr(staff, field, request.data[field])
    if "is_incharge" in request.data or "isIncharge" in request.data:
        staff.is_incharge = bool(request.data.get("is_incharge", request.data.get("isIncharge")))
    if "incharge_year" in request.data or "inchargeYear" in request.data:
        staff.incharge_year = int(request.data.get("incharge_year", request.data.get("inchargeYear", 1)))
    if "incharge_section" in request.data or "inchargeSection" in request.data:
        staff.incharge_section = str(request.data.get("incharge_section", request.data.get("inchargeSection", "A")))
    if "incharge_role" in request.data or "inchargeRole" in request.data:
        staff.incharge_role = str(request.data.get("incharge_role", request.data.get("inchargeRole", "Faculty")))
    if "is_warden" in request.data or "isWarden" in request.data:
        staff.is_warden = bool(request.data.get("is_warden", request.data.get("isWarden")))
    if "hostel_block_assigned" in request.data or "hostelBlockAssigned" in request.data:
        staff.hostel_block_assigned = str(request.data.get("hostel_block_assigned", request.data.get("hostelBlockAssigned", "")))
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
        dept_filter = request.data.get("department", "")
        qs = Student.objects.all().order_by("id")

        if dept_filter:
            qs = qs.filter(Q(department__iexact=dept_filter) | Q(department__icontains=dept_filter))
        elif role == "staff" and staff_id:
            stf = Staff.objects.filter(id=staff_id).first()
            if stf and stf.department:
                matching_dept = Department.objects.filter(
                    Q(code__iexact=stf.department) | Q(name__iexact=stf.department)
                ).first()
                valid_names = [stf.department]
                if matching_dept:
                    valid_names.extend([matching_dept.name, matching_dept.code])
                filtered_qs = qs.filter(
                    Q(department__in=valid_names) |
                    Q(department__iexact=stf.department) |
                    Q(department__icontains=stf.department)
                )
                if filtered_qs.exists():
                    qs = filtered_qs
        return Response([_student_payload(s) for s in qs])

    return Response([_student_payload(s) for s in Student.objects.all().order_by("id")])

@api_view(["POST"])
def add_student(request):
    try:
        email = str(request.data.get("email", "")).strip()
        reg_no = str(request.data.get("register_no", request.data.get("rollNo", ""))).strip()
        if not email or not reg_no:
            return Response({"success": False, "message": "Email and Register No are required"}, status=400)

        if Student.objects.filter(email__iexact=email).exists():
            return Response({"success": False, "message": f"Student with email '{email}' already exists"}, status=400)
        if Student.objects.filter(register_no__iexact=reg_no).exists():
            return Response({"success": False, "message": f"Student with roll number '{reg_no}' already exists"}, status=400)

        dob = request.data.get("date_of_birth") or request.data.get("dateOfBirth") or None
        if dob in ("", "null", "undefined"):
            dob = None
        is_cr = str(request.data.get("is_class_rep", request.data.get("isClassRep", "false"))).lower() in {"true", "1", "yes", "on"}
        is_hostel = str(request.data.get("is_hostel_student", request.data.get("isHostelStudent", "false"))).lower() in {"true", "1", "yes", "on"}
        hostel_block = request.data.get("hostel_block", request.data.get("hostelBlock", ""))
        hostel_room_no = request.data.get("hostel_room_no", request.data.get("hostelRoomNo", ""))
        student = Student.objects.create(
            name=request.data.get("name", ""),
            register_no=reg_no,
            email=email,
            password=make_password(request.data.get("password", "student123")),
            department=request.data.get("department", ""),
            year=parse_year(request.data.get("year", 1)),
            semester=parse_year(request.data.get("semester", 1)),
            section=request.data.get("section", "A"),
            phone=request.data.get("phone", ""),
            address=request.data.get("address", ""),
            date_of_birth=dob,
            gender=request.data.get("gender", ""),
            is_class_rep=is_cr,
            is_hostel_student=is_hostel,
            hostel_block=hostel_block,
            hostel_room_no=hostel_room_no,
            role=request.data.get("role", "student"),
        )
        if "photo" in request.FILES:
            student.photo = request.FILES["photo"]
            student.save(update_fields=["photo"])
        card_num = f"DID-{timezone.now().year}-{student.id:04d}"
        DigitalID.objects.create(student=student, card_number=card_num, qr_token=generate_token(), expires_at=timezone.now().date() + timedelta(days=365*4))
        record_audit(request, "CREATE", "Student", student.id, {"name": student.name, "reg": student.register_no})
        return Response({"success": True, "message": "Student Added Successfully", "student": _student_payload(student)})
    except Exception as e:
        return Response({"success": False, "message": str(e)}, status=400)

@api_view(["PUT"])
def edit_student(request, student_id):
    student = Student.objects.filter(id=student_id).first()
    if not student:
        return Response({"success": False, "message": "Student not found"}, status=404)

    try:
        new_email = request.data.get("email")
        if new_email:
            new_email = str(new_email).strip()
            if Student.objects.filter(email__iexact=new_email).exclude(id=student.id).exists():
                return Response({"success": False, "message": f"Email '{new_email}' is already used by another student"}, status=400)
            student.email = new_email

        new_reg = request.data.get("register_no", request.data.get("rollNo"))
        if new_reg:
            new_reg = str(new_reg).strip()
            if Student.objects.filter(register_no__iexact=new_reg).exclude(id=student.id).exists():
                return Response({"success": False, "message": f"Roll number '{new_reg}' is already used by another student"}, status=400)
            student.register_no = new_reg

        for field in ["name", "phone", "department", "gender", "role", "address"]:
            if field in request.data:
                setattr(student, field, request.data[field])

        if "year" in request.data:
            student.year = parse_year(request.data["year"])
        if "semester" in request.data:
            student.semester = parse_year(request.data["semester"])
        if "section" in request.data:
            student.section = request.data["section"]
        if "is_class_rep" in request.data or "isClassRep" in request.data:
            raw_cr = request.data.get("is_class_rep", request.data.get("isClassRep"))
            student.is_class_rep = str(raw_cr).lower() in {"true", "1", "yes", "on"}
        if "is_hostel_student" in request.data or "isHostelStudent" in request.data:
            raw_h = request.data.get("is_hostel_student", request.data.get("isHostelStudent"))
            student.is_hostel_student = str(raw_h).lower() in {"true", "1", "yes", "on"}
        if "hostel_block" in request.data or "hostelBlock" in request.data:
            student.hostel_block = request.data.get("hostel_block", request.data.get("hostelBlock", ""))
        if "hostel_room_no" in request.data or "hostelRoomNo" in request.data:
            student.hostel_room_no = request.data.get("hostel_room_no", request.data.get("hostelRoomNo", ""))
        if "date_of_birth" in request.data or "dateOfBirth" in request.data:
            dob = request.data.get("date_of_birth", request.data.get("dateOfBirth"))
            student.date_of_birth = None if dob in (None, "", "null", "undefined") else dob
        if request.data.get("password"):
            student.password = make_password(request.data["password"])
        if "photo" in request.FILES:
            student.photo = request.FILES["photo"]
        student.save()
        record_audit(request, "UPDATE", "Student", student.id, {"name": student.name})
        return Response({"success": True, "student": _student_payload(student)})
    except Exception as e:
        return Response({"success": False, "message": str(e)}, status=400)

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
    dept = request.data.get("department") if request.method == "POST" else request.query_params.get("department")
    sem = request.data.get("semester") if request.method == "POST" else request.query_params.get("semester")
    sec = request.data.get("section") if request.method == "POST" else request.query_params.get("section")
    year = request.data.get("year") if request.method == "POST" else request.query_params.get("year")
    role = request.data.get("role") if request.method == "POST" else request.query_params.get("role")
    student_id = request.data.get("student_id") if request.method == "POST" else request.query_params.get("student_id")
    staff_id = request.data.get("staff_id") if request.method == "POST" else request.query_params.get("staff_id")

    if (role == "student" or student_id) and not dept:
        st = Student.objects.filter(id=student_id).first() if student_id else None
        if st:
            dept = st.department
            sem = st.semester
            sec = st.section
            year = st.year

    elif (role == "staff" or staff_id) and not dept:
        sf = Staff.objects.filter(id=staff_id).first() if staff_id else None
        if sf:
            dept = sf.department

    qs = Timetable.objects.all()
    if dept: qs = qs.filter(department=dept)
    if sem: qs = qs.filter(semester=sem)
    if sec: qs = qs.filter(section=sec)
    if year: qs = qs.filter(year=year)

    records = list(qs.order_by("day", "period"))
    by_day = {}
    for r in records:
        day_key = r.day.strip().capitalize() if r.day else "Monday"
        if day_key not in by_day:
            by_day[day_key] = {}
        by_day[day_key][r.period] = r.subject

    days_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    grouped = []

    for idx, day_name in enumerate(days_order):
        if day_name == "Sunday":
            # Sunday is ALWAYS Leave / Holiday
            grouped.append({
                "id": f"sun-{idx+1}",
                "day": "Sunday",
                "department": dept or "CSE",
                "year": year or 3,
                "semester": sem or 5,
                "section": sec or "A",
                "period1": "Holiday / Leave",
                "period2": "Holiday / Leave",
                "period3": "Holiday / Leave",
                "period4": "Holiday / Leave",
                "period5": "Holiday / Leave",
                "period6": "Holiday / Leave",
                "is_holiday": True,
                "is_leave": True,
                "day_type": "Sunday Leave",
                "notes": "Weekly Holiday — Campus Closed"
            })
        elif day_name == "Saturday":
            # Saturday: Random Day Order / Rotational schedule
            sat_periods = by_day.get("Saturday", {})
            p1 = sat_periods.get(1) or by_day.get("Wednesday", {}).get(1) or "Lab Practical / Project"
            p2 = sat_periods.get(2) or by_day.get("Wednesday", {}).get(2) or "Technical Seminar"
            p3 = sat_periods.get(3) or by_day.get("Thursday", {}).get(3) or "Model Exam Revision"
            p4 = sat_periods.get(4) or by_day.get("Thursday", {}).get(4) or "Aptitude & Soft Skills"
            p5 = sat_periods.get(5) or by_day.get("Monday", {}).get(5) or "Department Library"
            p6 = sat_periods.get(6) or by_day.get("Tuesday", {}).get(6) or "Mentorship & Sports"

            grouped.append({
                "id": f"sat-{idx+1}",
                "day": "Saturday",
                "department": dept or "CSE",
                "year": year or 3,
                "semester": sem or 5,
                "section": sec or "A",
                "period1": p1,
                "period2": p2,
                "period3": p3,
                "period4": p4,
                "period5": p5,
                "period6": p6,
                "is_holiday": False,
                "is_leave": False,
                "is_random_day_order": True,
                "day_type": "Random / Rotational Day Order",
                "notes": "Saturday — Rotational / Random Day Order Timetable"
            })
        else:
            day_periods = by_day.get(day_name, {})
            grouped.append({
                "id": f"{day_name.lower()}-{idx+1}",
                "day": day_name,
                "department": dept or "CSE",
                "year": year or 3,
                "semester": sem or 5,
                "section": sec or "A",
                "period1": day_periods.get(1, "Distributed Systems" if idx == 0 else "DBMS"),
                "period2": day_periods.get(2, "DBMS" if idx == 0 else "Compiler Design"),
                "period3": day_periods.get(3, "Compiler Design" if idx == 0 else "ML Techniques"),
                "period4": day_periods.get(4, "ML Techniques" if idx == 0 else "Computer Networks"),
                "period5": day_periods.get(5, "Web Tech Lab" if idx == 0 else "AI Ethics"),
                "period6": day_periods.get(6, "Library / Sports" if idx == 0 else "Mini Project"),
                "is_holiday": False,
                "is_leave": False,
                "day_type": "Regular Working Day",
                "notes": f"Regular {day_name} Schedule"
            })

    return Response(grouped)

@api_view(["POST"])
def add_timetable(request):
    dept = request.data.get("department", "CSE")
    year = int(request.data.get("year", 3) or 3)
    sem = int(request.data.get("semester", 5) or 5)
    sec = request.data.get("section", "A")
    day = request.data.get("day", "Monday")

    if any(k in request.data for k in ["period1", "period2", "period3", "period4", "period5", "period6"]):
        for p_num in range(1, 7):
            subj_val = str(request.data.get(f"period{p_num}", "")).strip()
            if subj_val and subj_val not in {"—", "Holiday / Leave"}:
                Timetable.objects.update_or_create(
                    department=dept, year=year, semester=sem, section=sec, day=day, period=p_num,
                    defaults={
                        "subject": subj_val,
                        "start_time": f"{8+p_num:02d}:30 AM",
                        "end_time": f"{9+p_num:02d}:20 AM",
                        "room_no": f"LH-{p_num}01"
                    }
                )
            else:
                Timetable.objects.filter(department=dept, year=year, semester=sem, section=sec, day=day, period=p_num).delete()
        record_audit(request, "UPDATE", "Timetable", 0, {"day": day, "dept": dept, "section": sec})
        return Response({"success": True, "message": f"Timetable updated for {day}"})

    serializer = TimetableSerializer(data=request.data)
    if serializer.is_valid():
        tt = serializer.save()
        return Response({"success": True, "timetable": serializer.data})
    return Response({"success": False, "errors": serializer.errors}, status=400)

# ----------------- ATTENDANCE & SESSIONS (QR + GPS) -----------------
@api_view(["GET", "POST", "DELETE"])
def attendance_sessions(request):
    if request.method == "GET":
        # Auto-close any sessions that have expired but weren't explicitly closed
        AttendanceSession.objects.filter(is_open=True, expires_at__lte=timezone.now()).update(is_open=False)
        qs = AttendanceSession.objects.filter(is_open=True, expires_at__gt=timezone.now()).order_by("-opened_at")
        return Response(AttendanceSessionSerializer(qs, many=True).data)
    if request.method == "DELETE":
        AttendanceSession.objects.filter(is_open=True).update(is_open=False)
        return Response({"success": True, "message": "All active sessions closed"})
    
    opened_by = str(request.data.get("opened_by", request.data.get("openedBy", "")))
    role = request.data.get("role", "")
    if not role and opened_by:
        # Check if opener is staff or admin
        if Staff.objects.filter(Q(id__iexact=opened_by) | Q(staff_id__iexact=opened_by) | Q(name__iexact=opened_by)).exists():
            role = "staff"
        elif Admin.objects.filter(Q(id__iexact=opened_by) | Q(name__iexact=opened_by)).exists():
            role = "admin"
        else:
            role = "staff"

    if role and role not in {"admin", "staff"}:
        return Response({"success": False, "message": "Only staff/admin can open attendance sessions"}, status=403)

    # Close any existing open sessions before opening a new one
    AttendanceSession.objects.filter(is_open=True).update(is_open=False)

    duration = int(request.data.get("duration", 15))
    qr_tok = generate_token()
    raw_year = request.data.get("year", 1)
    raw_sem = request.data.get("semester", 1)
    session = AttendanceSession.objects.create(
        subject=request.data.get("subject", "General Lecture"),
        department=request.data.get("department", ""),
        year=parse_year(raw_year),
        semester=parse_year(raw_sem),
        section=request.data.get("section", "A"),
        latitude=request.data.get("latitude") or None,
        longitude=request.data.get("longitude") or None,
        radius=int(request.data.get("radius", 100)),
        qr_token=qr_tok,
        opened_by=opened_by or "Faculty",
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

    # GPS verification is optional — only enforce if student provides coordinates AND session has geofence
    if session and session.latitude is not None and session.longitude is not None:
        if user_lat and user_lon:
            try:
                dist = calculate_distance_meters(session.latitude, session.longitude, user_lat, user_lon)
                if dist > session.radius:
                    return Response({"success": False, "message": f"Location verification failed. You are {int(dist)}m away (allowed: {session.radius}m)."}, status=400)
            except Exception:
                pass  # If distance calc fails, allow through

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
            "photo": s.photo.url if s.photo else "",
            "isClassRep": s.is_class_rep,
            "is_class_rep": s.is_class_rep,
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

# ----------------- CHAT SYSTEM (STUDENTS ONLY, HOSTEL, & ADMIN/STAFF/CR COORDINATION) -----------------
def _ensure_default_chat_groups():
    if not ChatGroup.objects.filter(group_type="students_only").exists():
        ChatGroup.objects.create(
            name="🎓 Students Discussion Lounge",
            department="",
            year=0,
            section="",
            group_type="students_only",
            description="Students-only room for peer chat, study discussions, notes, and file/image sharing."
        )
        ChatGroup.objects.create(
            name="💻 Computer Science & Engg Lounge",
            department="Computer Science",
            year=3,
            section="A",
            group_type="students_only",
            description="CSE student discussion, project coordination, and code sharing."
        )

    if not ChatGroup.objects.filter(group_type="hostel_students").exists():
        ChatGroup.objects.create(
            name="🏠 Hostel Residents Lounge",
            department="",
            year=0,
            section="",
            group_type="hostel_students",
            description="Exclusive room for all hostel students — mess updates, hostel notices & discussions."
        )

    if not ChatGroup.objects.filter(group_type="warden_students").exists():
        ChatGroup.objects.create(
            name="🏨 Warden & Hostel Residents Council",
            department="",
            year=0,
            section="",
            group_type="warden_students",
            description="Official channel for Hostel Warden and enrolled hostel students."
        )

    if not ChatGroup.objects.filter(group_type="coordination").exists():
        ChatGroup.objects.create(
            name="🏛️ Faculty, Admin & Class Rep Council",
            department="",
            year=0,
            section="",
            group_type="coordination",
            description="Official channel for Admin, Faculty Staff, and Class Representatives."
        )

    if not ChatGroup.objects.filter(group_type="general").exists():
        ChatGroup.objects.create(
            name="📢 Polytechnic Campus Hub",
            department="",
            year=0,
            section="",
            group_type="general",
            description="Campus-wide open communication channel."
        )

@api_view(["GET", "POST"])
def chat_groups(request):
    _ensure_default_chat_groups()
    if request.method == "GET":
        role = request.query_params.get("role", "")
        dept = request.query_params.get("department", "")
        group_type = request.query_params.get("group_type", "")
        student_id = request.query_params.get("student_id")
        qs = ChatGroup.objects.filter(is_active=True).order_by("id")
        
        if group_type:
            qs = qs.filter(group_type=group_type)
        else:
            # Check if student is hostel resident
            is_hostel = False
            if student_id:
                st = Student.objects.filter(id=student_id).first()
                if st and st.is_hostel_student:
                    is_hostel = True

            if role == "student":
                allowed_types = ["students_only", "general"]
                if is_hostel:
                    allowed_types.extend(["hostel_students", "warden_students"])
                qs = qs.filter(Q(group_type__in=allowed_types) | Q(department="") | Q(department__iexact=dept))
            elif role in ["staff", "class_rep"]:
                qs = qs.filter(Q(group_type__in=["coordination", "students_only", "general", "hostel_students", "warden_students"]) | Q(department="") | Q(department__iexact=dept))

        return Response(ChatGroupSerializer(qs, many=True).data)
    
    role = request.data.get("role", "")
    if role not in ["admin", "staff", "class_rep"]:
        return Response({"success": False, "message": "Only Admin, Staff, or Class Reps can create channels"}, status=403)
    
    g = ChatGroup.objects.create(
        name=request.data.get("name", "New Group"),
        department=request.data.get("department", ""),
        year=int(request.data.get("year", 1) or 1),
        section=request.data.get("section", ""),
        group_type=request.data.get("group_type", "general"),
        description=request.data.get("description", "")
    )
    return Response({"success": True, "group": ChatGroupSerializer(g).data})

@api_view(["GET", "POST"])
def chat_messages(request, group_id):
    group = ChatGroup.objects.filter(id=group_id, is_active=True).first()
    if not group: 
        return Response({"success": False, "message": "Group not found"}, status=404)
    
    if request.method == "GET":
        qs = ChatMessage.objects.filter(group=group).order_by("created_at")[:300]
        return Response(ChatMessageSerializer(qs, many=True).data)
    
    role = str(request.data.get("role", "student")).lower()
    is_cr = str(request.data.get("is_class_rep", request.data.get("isClassRep", "false"))).lower() in {"true", "1", "yes"}
    if is_cr:
        role = "class_rep"
    
    sender_id = int(request.data.get("sender_id", 0))
    sender_name = request.data.get("sender_name", "")
    is_warden = False
    is_hostel_student = False

    # Check warden or hostel student status
    if role in ("student", "class_rep") and sender_id:
        s = Student.objects.filter(id=sender_id).first()
        if s:
            sender_name = sender_name or s.name
            if s.is_class_rep: role = "class_rep"
            if s.is_hostel_student: is_hostel_student = True
    elif role == "staff" and sender_id:
        st = Staff.objects.filter(id=sender_id).first()
        if st:
            sender_name = sender_name or st.name
            if st.is_warden: is_warden = True
    elif role == "admin" and sender_id:
        ad = Admin.objects.filter(id=sender_id).first()
        if ad: sender_name = sender_name or ad.name

    # Permission verification based on channel type
    if group.group_type == "coordination" and role not in {"admin", "staff", "class_rep"}:
        return Response({"success": False, "message": "Only Admin, Staff, and Class Reps can message in the Coordination Council."}, status=403)
    
    if group.group_type in ("hostel_students", "warden_students"):
        if role not in ("admin", "staff") and not is_hostel_student and not is_warden:
            return Response({"success": False, "message": "Only enrolled hostel residents and wardens can chat in this hostel channel."}, status=403)

    msg_text = request.data.get("message", "")
    msg_type = request.data.get("message_type", "text")
    file_url = request.data.get("file_url", "")
    file_name = request.data.get("file_name", "")

    # Handle file upload if present
    uploaded_file = request.FILES.get("file") or request.FILES.get("image") or request.FILES.get("attachment")
    
    m = ChatMessage(
        group=group,
        sender_id=sender_id,
        sender_name=sender_name or role.title(),
        sender_role=role,
        message=msg_text,
        message_type=msg_type,
        file_url=file_url,
        file_name=file_name
    )

    if uploaded_file:
        m.attachment = uploaded_file
        m.file_name = uploaded_file.name
        ext = uploaded_file.name.lower().split(".")[-1] if "." in uploaded_file.name else ""
        if ext in ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"]:
            m.message_type = "image"
        else:
            m.message_type = "file"
        m.save()
        if m.attachment:
            m.file_url = m.attachment.url
            m.save(update_fields=["file_url"])
    else:
        if file_url:
            if any(file_url.lower().endswith(x) for x in [".jpg", ".jpeg", ".png", ".gif", ".webp"]) or file_url.startswith("data:image"):
                m.message_type = "image"
            else:
                m.message_type = "file"
        m.save()

    return Response({"success": True, "message": ChatMessageSerializer(m).data})

@api_view(["POST"])
def toggle_chat_pin(request, message_id):
    m = ChatMessage.objects.filter(id=message_id).first()
    if not m: return Response({"success": False, "message": "Message not found"}, status=404)
    m.is_pinned = not m.is_pinned
    m.save(update_fields=["is_pinned"])
    return Response({"success": True, "isPinned": m.is_pinned})

@api_view(["POST"])
def upload_chat_file(request):
    f = request.FILES.get("file") or request.FILES.get("image") or request.FILES.get("attachment")
    if not f:
        return Response({"success": False, "message": "No file provided"}, status=400)
    
    import uuid
    from django.core.files.storage import default_storage
    unique_name = f"chat_uploads/{uuid.uuid4().hex[:8]}_{f.name}"
    saved_path = default_storage.save(unique_name, f)
    file_url = default_storage.url(saved_path)
    
    ext = f.name.lower().split(".")[-1] if "." in f.name else ""
    is_img = ext in ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"]
    return Response({
        "success": True,
        "file_url": file_url,
        "file_name": f.name,
        "file_type": "image" if is_img else "file",
        "file_size": f"{f.size / 1024:.1f} KB" if f.size < 1024*1024 else f"{f.size / (1024*1024):.1f} MB"
    })

# ----------------- HOSTEL & WARDEN MANAGEMENT -----------------
@api_view(["GET", "POST", "PUT", "DELETE"])
def hostel_wardens(request, warden_id=None):
    if request.method == "GET":
        qs = Staff.objects.filter(Q(is_warden=True) | Q(designation__icontains="warden")).order_by("name")
        return Response([_staff_payload(s) for s in qs])
    
    if request.method == "POST":
        # Admin adds new Hostel Warden
        staff_id = request.data.get("staff_id") or f"WRD{Staff.objects.count()+1:03d}"
        warden = Staff.objects.create(
            name=request.data.get("name", ""),
            staff_id=staff_id,
            email=request.data.get("email", ""),
            password=make_password(request.data.get("password", "warden123")),
            phone=request.data.get("phone", ""),
            department=request.data.get("department", "Hostel Administration"),
            designation=request.data.get("designation", "Hostel Warden"),
            role="staff",
            is_warden=True,
            hostel_block_assigned=request.data.get("hostel_block_assigned", "Block A - Kaveri Hostel"),
        )
        if "photo" in request.FILES:
            warden.photo = request.FILES["photo"]
            warden.save(update_fields=["photo"])
        record_audit(request, "CREATE", "HostelWarden", warden.id, {"name": warden.name, "block": warden.hostel_block_assigned})
        return Response({"success": True, "message": "Hostel Warden Added Successfully", "warden": _staff_payload(warden)})

    warden = Staff.objects.filter(id=warden_id).first() if warden_id else None
    if not warden:
        return Response({"success": False, "message": "Warden not found"}, status=404)

    if request.method == "PUT":
        for field in ["name", "email", "phone", "department", "designation", "hostel_block_assigned"]:
            if field in request.data:
                setattr(warden, field, request.data[field])
        if "is_warden" in request.data:
            warden.is_warden = str(request.data["is_warden"]).lower() in {"true", "1", "yes"}
        if request.data.get("password"):
            warden.password = make_password(request.data["password"])
        if "photo" in request.FILES:
            warden.photo = request.FILES["photo"]
        warden.save()
        return Response({"success": True, "warden": _staff_payload(warden)})

    if request.method == "DELETE":
        warden.is_warden = False
        warden.save(update_fields=["is_warden"])
        return Response({"success": True, "message": "Hostel Warden removed"})

@api_view(["GET", "POST"])
def hostel_students(request):
    if request.method == "GET":
        qs = Student.objects.all().order_by("department", "section", "register_no")
        is_hostel = request.query_params.get("is_hostel")
        block = request.query_params.get("block")
        warden_id = request.query_params.get("warden_id")

        if is_hostel == "true":
            qs = qs.filter(is_hostel_student=True)
        elif is_hostel == "false":
            qs = qs.filter(is_hostel_student=False)

        if block:
            qs = qs.filter(hostel_block__icontains=block)
        if warden_id:
            qs = qs.filter(warden_id=warden_id)

        warden_map = {w.id: w.name for w in Staff.objects.filter(is_warden=True)}
        data = []
        for s in qs:
            payload = _student_payload(s)
            payload["warden_name"] = warden_map.get(s.warden_id, "Hostel Warden") if s.warden_id else "Unassigned"
            data.append(payload)
        return Response(data)

    if request.method == "POST":
        # Warden / Admin assigns or removes students from hostel
        student_ids = request.data.get("student_ids", [])
        if not isinstance(student_ids, list):
            student_ids = [student_ids]
        
        is_hostel = str(request.data.get("is_hostel_student", "true")).lower() in {"true", "1", "yes"}
        block = request.data.get("hostel_block", "Block A - Kaveri Hostel")
        room_no = request.data.get("hostel_room_no", "")
        warden_id = request.data.get("warden_id")

        updated_count = 0
        for sid in student_ids:
            st = Student.objects.filter(id=sid).first()
            if st:
                st.is_hostel_student = is_hostel
                if is_hostel:
                    if block: st.hostel_block = block
                    if room_no: st.hostel_room_no = room_no
                    if warden_id: st.warden_id = int(warden_id)
                else:
                    st.hostel_block = ""
                    st.hostel_room_no = ""
                    st.warden_id = None
                st.save()
                updated_count += 1

        action_msg = f"Enrolled {updated_count} student(s) into Hostel" if is_hostel else f"Removed {updated_count} student(s) from Hostel"
        record_audit(request, "UPDATE", "HostelStudents", 0, {"action": action_msg, "count": updated_count})
        return Response({
            "success": True, 
            "message": f"Successfully updated {updated_count} student(s) hostel status.",
            "updated_count": updated_count
        })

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
def polytechnic_graduations(request):
    """
    Polytechnic is a 3-Year academic cycle. Lists 3rd-year students eligible for graduation,
    pending HOD clearance, 30-day extension status, or ready for archival.
    """
    students_3rd = Student.objects.filter(year=3).order_by("department", "section", "register_no")
    dept = request.query_params.get("department")
    if dept:
        students_3rd = students_3rd.filter(Q(department__iexact=dept) | Q(department__icontains=dept))

    today = timezone.now().date()
    batch_data = []
    for s in students_3rd:
        ext_days_remaining = None
        if s.hod_extension_until:
            ext_days_remaining = (s.hod_extension_until - today).days

        batch_data.append({
            "id": s.id,
            "name": s.name,
            "register_no": s.register_no,
            "department": s.department,
            "year": s.year,
            "semester": s.semester,
            "section": s.section,
            "email": s.email,
            "phone": s.phone,
            "address": s.address or "",
            "dateOfBirth": s.date_of_birth.isoformat() if s.date_of_birth else "",
            "graduation_status": s.graduation_status or "active",
            "hod_extension_until": s.hod_extension_until.isoformat() if s.hod_extension_until else None,
            "ext_days_remaining": ext_days_remaining,
            "graduation_cleared_by": s.graduation_cleared_by or "",
            "is_extension_active": bool(s.hod_extension_until and s.hod_extension_until >= today),
            "is_extension_expired": bool(s.hod_extension_until and s.hod_extension_until < today),
            "photo": s.photo.url if s.photo else "",
        })
    return Response({
        "success": True,
        "total_3rd_year_students": len(batch_data),
        "students": batch_data,
        "policy": "Polytechnic 3-Year Lifecycle with HOD Permission & 30-Day Clearance Extension"
    })

@api_view(["POST"])
def polytechnic_graduation_action(request):
    """
    Action on 3rd year graduation batch:
    - extend_30_days: HOD grants 30-day extension
    - approve_graduation: HOD / Staff clears student for graduation
    - purge_batch: Deletes/archives 3rd year students who completed clearance
    """
    action = request.data.get("action")
    student_ids = request.data.get("student_ids", [])
    hod_name = request.data.get("hod_name", "HOD / Faculty")
    today = timezone.now().date()

    if not student_ids:
        dept = request.data.get("department")
        qs = Student.objects.filter(year=3)
        if dept:
            qs = qs.filter(department__iexact=dept)
        student_ids = list(qs.values_list("id", flat=True))

    students_to_process = Student.objects.filter(id__in=student_ids, year=3)

    if action == "extend_30_days":
        ext_date = today + timedelta(days=30)
        updated = students_to_process.update(
            graduation_status="30_days_extended",
            hod_extension_until=ext_date,
            graduation_cleared_by=f"Extension granted by {hod_name}"
        )
        record_audit(request, "UPDATE", "PolytechnicGraduation", 0, {"action": "extend_30_days", "count": updated, "until": str(ext_date)})
        return Response({
            "success": True,
            "message": f"Successfully granted 30-day extension until {ext_date.strftime('%d %b %Y')} for {updated} student(s).",
            "extension_until": ext_date.isoformat()
        })

    elif action == "approve_graduation":
        updated = students_to_process.update(
            graduation_status="graduated",
            graduation_cleared_by=f"Cleared & Approved by {hod_name}"
        )
        record_audit(request, "UPDATE", "PolytechnicGraduation", 0, {"action": "approve_graduation", "count": updated})
        return Response({
            "success": True,
            "message": f"Graduation clearance approved for {updated} 3rd-year student(s) by {hod_name}."
        })

    elif action == "purge_batch" or action == "archive_batch":
        count = students_to_process.count()
        students_to_process.delete()
        record_audit(request, "DELETE", "PolytechnicGraduation", 0, {"action": "purge_batch", "count": count})
        return Response({
            "success": True,
            "message": f"Successfully cleared & purged {count} graduated 3rd-year student records from active database."
        })

    return Response({"success": False, "message": "Invalid action specified"}, status=400)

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
            {"path": "/api/polytechnic/graduations/", "method": "GET, POST", "desc": "Polytechnic 3rd-year graduation & clearance lifecycle"},
            {"path": "/api/reports/export/", "method": "GET", "desc": "Downloadable CSV reports"},
            {"path": "/api/assistant/", "method": "POST", "desc": "Deterministic AI campus assistant"},
            {"path": "/api/events/college/", "method": "GET, POST", "desc": "College events management"},
            {"path": "/api/events/competitions/", "method": "GET, POST", "desc": "Competitions management"},
            {"path": "/api/events/registrations/", "method": "GET, POST", "desc": "Event registration management"},
            {"path": "/api/events/teams/", "method": "GET, POST", "desc": "Competition team management"},
        ]
    }
    return Response(docs)


# ─────────────────── EVENTS & COMPETITIONS VIEWS ───────────────────

@api_view(["GET", "POST", "PUT", "DELETE"])
def college_events(request, event_id=None):
    """
    GET    — list all events (students see active/upcoming only)
    POST   — admin creates a new event
    PUT    — admin edits event (pass event_id)
    DELETE — admin deletes event (pass event_id)
    """
    role = request.session.get("role", "")
    user_id = request.session.get("user_id")

    if request.method == "GET":
        if role in ("admin", "staff"):
            events = CollegeEvent.objects.all().order_by("-event_date")
        else:
            events = CollegeEvent.objects.filter(
                status__in=["upcoming", "active", "ongoing", "completed"]
            ).order_by("-event_date")
        serializer = CollegeEventSerializer(events, many=True)
        return Response(serializer.data)

    if role != "admin":
        return Response({"error": "Admin access required."}, status=403)

    if request.method == "POST":
        data = request.data
        try:
            event = CollegeEvent.objects.create(
                title=data.get("title", ""),
                description=data.get("description", ""),
                event_type=data.get("event_type", "cultural"),
                venue=data.get("venue", "College Campus"),
                event_date=data["event_date"],
                registration_deadline=data.get("registration_deadline") or None,
                status=data.get("status", "upcoming"),
                department=data.get("department", ""),
                organizer=data.get("organizer", ""),
                banner_url=data.get("banner_url", ""),
                created_by=request.session.get("name", "Admin"),
            )
            record_audit(user_id, role, "create", f"CollegeEvent:{event.id}", {"title": event.title})
            return Response(CollegeEventSerializer(event).data, status=201)
        except Exception as e:
            return Response({"error": str(e)}, status=400)

    if request.method == "PUT" and event_id:
        try:
            event = CollegeEvent.objects.get(id=event_id)
            for field in ["title", "description", "event_type", "venue", "event_date",
                          "registration_deadline", "status", "department", "organizer", "banner_url"]:
                if field in request.data:
                    val = request.data[field]
                    setattr(event, field, val if val != "" else getattr(event, field))
            if "registration_deadline" in request.data and request.data["registration_deadline"] == "":
                event.registration_deadline = None
            event.save()
            record_audit(user_id, role, "update", f"CollegeEvent:{event.id}", {"title": event.title})
            return Response(CollegeEventSerializer(event).data)
        except CollegeEvent.DoesNotExist:
            return Response({"error": "Event not found."}, status=404)

    if request.method == "DELETE" and event_id:
        try:
            event = CollegeEvent.objects.get(id=event_id)
            title = event.title
            event.delete()
            record_audit(user_id, role, "delete", f"CollegeEvent", {"title": title})
            return Response({"message": f"Event '{title}' deleted."})
        except CollegeEvent.DoesNotExist:
            return Response({"error": "Event not found."}, status=404)

    return Response({"error": "Invalid request."}, status=400)


@api_view(["GET", "POST", "PUT", "DELETE"])
def competitions(request, competition_id=None):
    """
    GET  — list competitions (filter by ?event_id=)
    POST — admin creates competition under an event
    PUT  — admin edits competition
    DELETE — admin deletes competition
    """
    role = request.session.get("role", "")
    user_id = request.session.get("user_id")
    student_id = request.session.get("student_id")

    if request.method == "GET":
        event_id = request.GET.get("event_id")
        if event_id:
            qs = Competition.objects.filter(event_id=event_id)
        else:
            qs = Competition.objects.all()
        serializer = CompetitionSerializer(qs.order_by("-created_at"), many=True)
        return Response(serializer.data)

    if role != "admin":
        return Response({"error": "Admin access required."}, status=403)

    if request.method == "POST":
        data = request.data
        try:
            event = CollegeEvent.objects.get(id=data["event_id"])
            p_type = data.get("participation_type", "individual")
            min_sz = int(data.get("min_team_size", 1))
            max_sz = int(data.get("max_team_size", 1))
            if p_type == "individual":
                min_sz = max_sz = 1
            comp = Competition.objects.create(
                event=event,
                name=data.get("name", ""),
                description=data.get("description", ""),
                participation_type=p_type,
                min_team_size=min_sz,
                max_team_size=max_sz,
                max_participants=int(data.get("max_participants", 100)),
                prize_details=data.get("prize_details", ""),
                eligibility_criteria=data.get("eligibility_criteria", "Open to all students"),
                registration_open=bool(data.get("registration_open", True)),
            )
            record_audit(user_id, role, "create", f"Competition:{comp.id}", {"name": comp.name})
            return Response(CompetitionSerializer(comp).data, status=201)
        except CollegeEvent.DoesNotExist:
            return Response({"error": "Event not found."}, status=404)
        except Exception as e:
            return Response({"error": str(e)}, status=400)

    if request.method == "PUT" and competition_id:
        try:
            comp = Competition.objects.get(id=competition_id)
            data = request.data
            for field in ["name", "description", "participation_type", "prize_details",
                          "eligibility_criteria", "result_summary", "winner_info"]:
                if field in data:
                    setattr(comp, field, data[field])
            if "min_team_size" in data:
                comp.min_team_size = int(data["min_team_size"])
            if "max_team_size" in data:
                comp.max_team_size = int(data["max_team_size"])
            if "max_participants" in data:
                comp.max_participants = int(data["max_participants"])
            if "registration_open" in data:
                comp.registration_open = bool(data["registration_open"])
            comp.save()
            record_audit(user_id, role, "update", f"Competition:{comp.id}", {"name": comp.name})
            return Response(CompetitionSerializer(comp).data)
        except Competition.DoesNotExist:
            return Response({"error": "Competition not found."}, status=404)

    if request.method == "DELETE" and competition_id:
        try:
            comp = Competition.objects.get(id=competition_id)
            name = comp.name
            comp.delete()
            return Response({"message": f"Competition '{name}' deleted."})
        except Competition.DoesNotExist:
            return Response({"error": "Competition not found."}, status=404)

    return Response({"error": "Invalid request."}, status=400)


@api_view(["GET", "POST", "PUT", "DELETE"])
def event_registrations(request, registration_id=None):
    """
    GET  — list registrations (admin: all; student: own; ?competition_id= filter)
    POST — student registers for a competition
    PUT  — admin approves/rejects; student withdraws
    DELETE — admin deletes a registration
    """
    role = request.session.get("role", "")
    user_id = request.session.get("user_id")
    student_id = request.session.get("student_id")

    if request.method == "GET":
        competition_id = request.GET.get("competition_id")
        if role in ("admin", "staff"):
            qs = EventRegistration.objects.all()
            if competition_id:
                qs = qs.filter(competition_id=competition_id)
        else:
            try:
                student = Student.objects.get(id=student_id)
                qs = EventRegistration.objects.filter(student=student)
                if competition_id:
                    qs = qs.filter(competition_id=competition_id)
            except Student.DoesNotExist:
                return Response([])
        serializer = EventRegistrationSerializer(qs.order_by("-registered_at"), many=True)
        return Response(serializer.data)

    if request.method == "POST":
        # Student registers
        data = request.data
        try:
            if role == "student":
                student = Student.objects.get(id=student_id)
            elif role == "admin":
                student = Student.objects.get(id=data.get("student_id"))
            else:
                return Response({"error": "Only students can register."}, status=403)

            comp = Competition.objects.get(id=data["competition_id"])

            if not comp.registration_open:
                return Response({"error": "Registration is closed for this competition."}, status=400)

            # Check if already registered
            if EventRegistration.objects.filter(competition=comp, student=student).exists():
                return Response({"error": "Already registered for this competition."}, status=400)

            # Check if student is already in a team in this competition (group)
            if comp.participation_type == "group":
                if TeamMember.objects.filter(team__competition=comp, student=student).exists():
                    return Response({"error": "Student already assigned to a team in this competition."}, status=400)

            reg = EventRegistration.objects.create(
                competition=comp,
                student=student,
                team_name=data.get("team_name", ""),
                status="pending",
            )
            return Response(EventRegistrationSerializer(reg).data, status=201)
        except Student.DoesNotExist:
            return Response({"error": "Student not found."}, status=404)
        except Competition.DoesNotExist:
            return Response({"error": "Competition not found."}, status=404)
        except Exception as e:
            return Response({"error": str(e)}, status=400)

    if request.method == "PUT" and registration_id:
        try:
            reg = EventRegistration.objects.get(id=registration_id)
            data = request.data
            action = data.get("action", "")

            if action in ("approve", "reject") and role == "admin":
                reg.status = "approved" if action == "approve" else "rejected"
                reg.remarks = data.get("remarks", "")
                reg.reviewed_by = request.session.get("name", "Admin")
                reg.reviewed_at = timezone.now()
                reg.save()
                record_audit(user_id, role, action, f"EventRegistration:{reg.id}",
                             {"student": reg.student.name, "competition": reg.competition.name})
                return Response(EventRegistrationSerializer(reg).data)

            if action == "withdraw" and (role == "student" or role == "admin"):
                reg.status = "withdrawn"
                reg.save()
                return Response({"message": "Registration withdrawn."})

            return Response({"error": "Invalid action."}, status=400)
        except EventRegistration.DoesNotExist:
            return Response({"error": "Registration not found."}, status=404)

    if request.method == "DELETE" and registration_id:
        if role != "admin":
            return Response({"error": "Admin access required."}, status=403)
        try:
            reg = EventRegistration.objects.get(id=registration_id)
            reg.delete()
            return Response({"message": "Registration deleted."})
        except EventRegistration.DoesNotExist:
            return Response({"error": "Not found."}, status=404)

    return Response({"error": "Invalid request."}, status=400)


@api_view(["GET", "POST", "PUT", "DELETE"])
def competition_teams(request, team_id=None):
    """
    GET    — list teams (filter ?competition_id=)
    POST   — admin creates a team
    PUT    — admin edits team (name, status, result_position, remarks)
    DELETE — admin deletes team
    """
    role = request.session.get("role", "")
    user_id = request.session.get("user_id")

    if request.method == "GET":
        competition_id = request.GET.get("competition_id")
        if competition_id:
            qs = CompetitionTeam.objects.filter(competition_id=competition_id)
        else:
            qs = CompetitionTeam.objects.all()
        serializer = CompetitionTeamSerializer(qs.order_by("-created_at"), many=True)
        return Response(serializer.data)

    if role != "admin":
        return Response({"error": "Admin access required."}, status=403)

    if request.method == "POST":
        data = request.data
        try:
            comp = Competition.objects.get(id=data["competition_id"])
            if comp.participation_type != "group":
                return Response({"error": "Teams only apply to group competitions."}, status=400)

            team_name = data.get("team_name", "").strip()
            if not team_name:
                return Response({"error": "Team name is required."}, status=400)

            if CompetitionTeam.objects.filter(competition=comp, team_name=team_name).exists():
                return Response({"error": "Team name already exists in this competition."}, status=400)

            team = CompetitionTeam.objects.create(
                competition=comp,
                team_name=team_name,
                created_by=request.session.get("name", "Admin"),
            )
            record_audit(user_id, role, "create", f"CompetitionTeam:{team.id}", {"name": team_name})
            return Response(CompetitionTeamSerializer(team).data, status=201)
        except Competition.DoesNotExist:
            return Response({"error": "Competition not found."}, status=404)
        except Exception as e:
            return Response({"error": str(e)}, status=400)

    if request.method == "PUT" and team_id:
        try:
            team = CompetitionTeam.objects.get(id=team_id)
            data = request.data
            for field in ["team_name", "status", "result_position", "remarks"]:
                if field in data:
                    setattr(team, field, data[field])
            # Set captain
            if "captain_id" in data:
                if data["captain_id"]:
                    captain = Student.objects.get(id=data["captain_id"])
                    # Captain must be a member
                    if not TeamMember.objects.filter(team=team, student=captain).exists():
                        return Response({"error": "Captain must be a team member."}, status=400)
                    team.captain = captain
                else:
                    team.captain = None
            team.save()
            record_audit(user_id, role, "update", f"CompetitionTeam:{team.id}", {"name": team.team_name})
            return Response(CompetitionTeamSerializer(team).data)
        except CompetitionTeam.DoesNotExist:
            return Response({"error": "Team not found."}, status=404)
        except Student.DoesNotExist:
            return Response({"error": "Captain student not found."}, status=404)

    if request.method == "DELETE" and team_id:
        try:
            team = CompetitionTeam.objects.get(id=team_id)
            name = team.team_name
            team.delete()
            return Response({"message": f"Team '{name}' deleted."})
        except CompetitionTeam.DoesNotExist:
            return Response({"error": "Team not found."}, status=404)

    return Response({"error": "Invalid request."}, status=400)


@api_view(["POST", "DELETE"])
def team_members(request, team_id, student_id=None):
    """
    POST   — admin adds a student to a team
    DELETE — admin removes a student from a team
    """
    role = request.session.get("role", "")
    user_id = request.session.get("user_id")

    if role != "admin":
        return Response({"error": "Admin access required."}, status=403)

    try:
        team = CompetitionTeam.objects.get(id=team_id)
    except CompetitionTeam.DoesNotExist:
        return Response({"error": "Team not found."}, status=404)

    comp = team.competition

    if request.method == "POST":
        sid = request.data.get("student_id")
        if not sid:
            return Response({"error": "student_id required."}, status=400)
        try:
            student = Student.objects.get(id=sid)
        except Student.DoesNotExist:
            return Response({"error": "Student not found."}, status=404)

        # Check team size limit
        current_count = team.members.count()
        if current_count >= comp.max_team_size:
            return Response({"error": f"Team is full (max {comp.max_team_size} members)."}, status=400)

        # Prevent same student in another team of the same competition
        if TeamMember.objects.filter(team__competition=comp, student=student).exists():
            return Response({"error": f"{student.name} is already in another team in this competition."}, status=400)

        if TeamMember.objects.filter(team=team, student=student).exists():
            return Response({"error": "Student is already in this team."}, status=400)

        member = TeamMember.objects.create(
            team=team,
            student=student,
            added_by=request.session.get("name", "Admin"),
        )
        record_audit(user_id, role, "add_member", f"Team:{team.id}", {"student": student.name})
        return Response(TeamMemberSerializer(member).data, status=201)

    if request.method == "DELETE" and student_id:
        try:
            member = TeamMember.objects.get(team=team, student_id=student_id)
            # If this student was captain, remove captain
            if team.captain_id == member.student_id:
                team.captain = None
                team.save()
            member.delete()
            record_audit(user_id, role, "remove_member", f"Team:{team.id}", {"student_id": student_id})
            return Response({"message": "Member removed."})
        except TeamMember.DoesNotExist:
            return Response({"error": "Member not found."}, status=404)

    return Response({"error": "Invalid request."}, status=400)
