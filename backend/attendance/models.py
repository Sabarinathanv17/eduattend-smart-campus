from django.db import models
from django.utils import timezone


class Department(models.Model):
    name = models.CharField(max_length=100, unique=True)
    code = models.CharField(max_length=20, unique=True)
    hod = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)
    photo = models.ImageField(upload_to="staffs/", blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class Student(models.Model):
    name = models.CharField(max_length=100)
    register_no = models.CharField(max_length=30, unique=True)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True, default="")
    date_of_birth = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=20, blank=True, default="")
    address = models.TextField(blank=True, default="")
    department = models.CharField(max_length=50)
    year = models.IntegerField()
    semester = models.IntegerField(default=1)
    section = models.CharField(max_length=5, default="A")
    role = models.CharField(max_length=20, default="student")
    photo = models.ImageField(upload_to="students/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    is_class_rep = models.BooleanField(default=False)
    graduation_status = models.CharField(max_length=30, default="active", blank=True)
    hod_extension_until = models.DateField(blank=True, null=True)
    graduation_cleared_by = models.CharField(max_length=100, blank=True, default="")
    is_hostel_student = models.BooleanField(default=False)
    hostel_block = models.CharField(max_length=100, blank=True, default="")
    hostel_room_no = models.CharField(max_length=30, blank=True, default="")
    warden_id = models.IntegerField(null=True, blank=True, default=None)

    def __str__(self):
        return f"{self.name} ({self.register_no})"


class Staff(models.Model):
    name = models.CharField(max_length=100)
    staff_id = models.CharField(max_length=30, unique=True, blank=True, null=True, default=None)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True, default="")
    department = models.CharField(max_length=50)
    designation = models.CharField(max_length=100, blank=True, default="Faculty")
    role = models.CharField(max_length=20, default="staff")
    is_incharge = models.BooleanField(default=False)
    incharge_year = models.IntegerField(default=1, blank=True, null=True)
    incharge_section = models.CharField(max_length=5, blank=True, default="A")
    incharge_role = models.CharField(max_length=30, blank=True, default="Faculty") # 'Incharge 1', 'Incharge 2', 'HOD', 'Faculty'
    is_warden = models.BooleanField(default=False)
    hostel_block_assigned = models.CharField(max_length=100, blank=True, default="")
    photo = models.ImageField(upload_to="staffs/", blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.name} ({self.department})"


class Employee(models.Model):
    name = models.CharField(max_length=100)
    employee_id = models.CharField(max_length=30, unique=True, blank=True, null=True, default=None)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True, default="")
    department = models.CharField(max_length=50, blank=True, default="Administration")
    designation = models.CharField(max_length=100, blank=True, default="Admin Assistant")
    role = models.CharField(max_length=20, default="employee")
    is_approved = models.BooleanField(default=False)
    approved_by = models.CharField(max_length=100, blank=True, default="")
    photo = models.ImageField(upload_to="employees/", blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} - {self.designation} (Approved: {self.is_approved})"


class Admin(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True, default="")
    photo = models.ImageField(upload_to="admins/", blank=True, null=True)
    role = models.CharField(max_length=20, default="admin")
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name



class Parent(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField(unique=True)
    password = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True)
    relationship = models.CharField(max_length=30, default="Parent")
    role = models.CharField(max_length=20, default="parent")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="parents")

    def __str__(self):
        return self.name


class Subject(models.Model):
    code = models.CharField(max_length=30, unique=True)
    name = models.CharField(max_length=150)
    department = models.CharField(max_length=100, blank=True, default="")
    semester = models.IntegerField(default=1)
    credits = models.IntegerField(default=4)
    staff = models.ForeignKey(Staff, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_subjects")
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.code} - {self.name}"


class Timetable(models.Model):
    department = models.CharField(max_length=100, blank=True, default="")
    year = models.IntegerField(default=1)
    semester = models.IntegerField(default=1)
    section = models.CharField(max_length=5, default="A")
    day = models.CharField(max_length=20, default="Monday")
    period = models.IntegerField(default=1)
    subject = models.CharField(max_length=100, default="")
    staff_name = models.CharField(max_length=100, blank=True, default="")
    room_no = models.CharField(max_length=30, blank=True, default="LH-101")
    start_time = models.CharField(max_length=20, blank=True, default="09:00 AM")
    end_time = models.CharField(max_length=20, blank=True, default="09:50 AM")

    def __str__(self):
        return f"{self.day} - {self.subject} ({self.section})"


class AttendanceSession(models.Model):
    subject = models.CharField(max_length=120)
    department = models.CharField(max_length=100, blank=True, default="")
    year = models.IntegerField(default=1)
    semester = models.IntegerField(default=1)
    section = models.CharField(max_length=5, default="A")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    radius = models.IntegerField(default=100)
    qr_token = models.CharField(max_length=100, unique=True)
    opened_by = models.CharField(max_length=100, blank=True, default="")
    opened_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_open = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.subject} - {self.section} ({self.qr_token[:8]})"


class Attendance(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="attendance_records")
    subject = models.CharField(max_length=100, blank=True, default="")
    session = models.ForeignKey(AttendanceSession, on_delete=models.SET_NULL, null=True, blank=True, related_name="records")
    date = models.DateField()
    hour = models.IntegerField(default=1)
    status = models.CharField(max_length=20, default="present")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    marked_by = models.CharField(max_length=100, blank=True, default="")
    marked_at = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.student.name} - {self.subject} - {self.date}"


class Mark(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="marks")
    subject = models.CharField(max_length=100)
    internal1 = models.IntegerField(default=0)
    internal2 = models.IntegerField(default=0)
    ca3 = models.IntegerField(default=0)
    assignment = models.IntegerField(default=0)
    model_exam = models.IntegerField(default=0)
    total = models.IntegerField(default=0)
    max_marks = models.IntegerField(default=100)

    def save(self, *args, **kwargs):
        self.total = self.internal1 + self.internal2 + self.ca3 + self.assignment + self.model_exam
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.student.name} - {self.subject}"


class Result(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="results")
    subject = models.CharField(max_length=100)
    semester = models.CharField(max_length=20)
    internal = models.IntegerField(default=0)
    external = models.IntegerField(default=0)
    total = models.IntegerField(default=0)
    grade = models.CharField(max_length=5, default="F")
    grade_point = models.DecimalField(max_digits=4, decimal_places=2, default=0.0)
    result_status = models.CharField(max_length=20, default="PASS")
    uploaded_by = models.CharField(max_length=100, blank=True, default="")
    uploaded_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=("student", "subject", "semester"), name="unique_student_result_subject_semester")
        ]

    def __str__(self):
        return f"{self.student.name} - {self.subject} - {self.grade}"


class Fee(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="fees")
    semester = models.IntegerField(default=1)
    fee_type = models.CharField(max_length=50, default="Tuition Fee")
    amount_due = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    fine_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    fine_reason = models.CharField(max_length=200, blank=True, default="")
    due_date = models.DateField(blank=True, null=True)
    payment_status = models.CharField(max_length=20, default="Pending")

    def __str__(self):
        return f"{self.student.name} - {self.fee_type} (Sem {self.semester})"


class PaymentTransaction(models.Model):
    STATUS_CHOICES = [
        ("created", "Created"),
        ("pending", "Pending"),
        ("authorized", "Authorized"),
        ("captured", "Captured"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
        ("cancelled", "Cancelled"),
    ]

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="payment_transactions")
    fee = models.ForeignKey(Fee, on_delete=models.CASCADE, related_name="payment_transactions")
    order_id = models.CharField(max_length=100, unique=True)
    payment_id = models.CharField(max_length=100, blank=True, default="")
    signature = models.CharField(max_length=255, blank=True, default="")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=10, default="INR")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="created")
    payment_method = models.CharField(max_length=50, blank=True, default="")
    receipt_no = models.CharField(max_length=50, unique=True, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    refunded_at = models.DateTimeField(blank=True, null=True)
    metadata = models.JSONField(default=dict, blank=True)

    def __str__(self):
        return f"{self.receipt_no or self.order_id} - {self.student.name}"


class Notification(models.Model):
    title = models.CharField(max_length=200)
    message = models.TextField()
    type = models.CharField(max_length=20, default="general")
    created_by = models.CharField(max_length=100, blank=True, default="")
    created_by_role = models.CharField(max_length=20, default="admin")
    created_at = models.DateTimeField(auto_now_add=True)
    target_role = models.CharField(max_length=20, default="all")
    department = models.CharField(max_length=100, blank=True, default="")
    target_year = models.IntegerField(blank=True, null=True)
    expires_at = models.DateField(blank=True, null=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.title


class ChatGroup(models.Model):
    name = models.CharField(max_length=150)
    department = models.CharField(max_length=100, blank=True, default="")
    year = models.IntegerField(default=1)
    section = models.CharField(max_length=5, blank=True, default="")
    group_type = models.CharField(max_length=50, default="general", blank=True)
    description = models.CharField(max_length=255, blank=True, default="")
    created_by_id = models.IntegerField(null=True, blank=True, default=None)
    only_admins_can_post = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ChatMember(models.Model):
    group = models.ForeignKey(ChatGroup, on_delete=models.CASCADE, related_name="members")
    user_id = models.IntegerField()
    role = models.CharField(max_length=20)
    is_admin = models.BooleanField(default=False)
    joined_at = models.DateTimeField(auto_now_add=True)
    is_muted = models.BooleanField(default=False)


class ChatMessage(models.Model):
    group = models.ForeignKey(ChatGroup, on_delete=models.CASCADE, related_name="messages")
    sender_id = models.IntegerField()
    sender_name = models.CharField(max_length=150, blank=True, default="")
    sender_role = models.CharField(max_length=20)
    message = models.TextField(blank=True, default="")
    message_type = models.CharField(max_length=20, default="text")
    file_url = models.CharField(max_length=500, blank=True, default="")
    file_name = models.CharField(max_length=200, blank=True, default="")
    attachment = models.FileField(upload_to="chat_uploads/", blank=True, null=True)
    is_pinned = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class LeaveRequest(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("approved", "Approved"), ("rejected", "Rejected")]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="leave_requests")
    leave_type = models.CharField(max_length=30, default="Medical Leave")
    request_type = models.CharField(max_length=30, default="Leave") # 'Leave' or 'On Duty (OD)'
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    incharge_approval = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    hod_approval = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    incharge_name = models.CharField(max_length=100, blank=True, default="")
    hod_name = models.CharField(max_length=100, blank=True, default="")
    reviewed_by = models.CharField(max_length=100, blank=True, default="")
    attachment = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class Assignment(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    subject = models.CharField(max_length=120)
    due_date = models.DateField()
    max_marks = models.IntegerField(default=100)
    created_by = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class AssignmentSubmission(models.Model):
    assignment = models.ForeignKey(Assignment, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="assignment_submissions")
    file_url = models.CharField(max_length=500, blank=True, default="")
    note = models.TextField(blank=True)
    score = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    feedback = models.TextField(blank=True)
    status = models.CharField(max_length=20, default="submitted")
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("assignment", "student"), name="unique_assignment_student")]


class StudyMaterial(models.Model):
    title = models.CharField(max_length=200)
    subject = models.CharField(max_length=120)
    file_url = models.CharField(max_length=500)
    material_type = models.CharField(max_length=30, default="PDF")
    created_by = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class CalendarEvent(models.Model):
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    event_date = models.DateField()
    end_date = models.DateField(blank=True, null=True)
    event_type = models.CharField(max_length=30, default="general")
    location = models.CharField(max_length=150, blank=True, default="Campus Auditorium")
    target_role = models.CharField(max_length=20, default="all")
    department = models.CharField(max_length=100, blank=True, default="")
    created_by = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class FeedbackTicket(models.Model):
    STATUS_CHOICES = [("open", "Open"), ("progress", "In Progress"), ("resolved", "Resolved"), ("closed", "Closed")]
    PRIORITY_CHOICES = [("low", "Low"), ("medium", "Medium"), ("high", "High"), ("urgent", "Urgent")]
    student = models.ForeignKey(Student, on_delete=models.SET_NULL, null=True, blank=True, related_name="feedback_tickets")
    category = models.CharField(max_length=50, default="general") # 'academic', 'hostel', 'fees', 'infrastructure', 'general'
    subject = models.CharField(max_length=200)
    message = models.TextField()
    priority = models.CharField(max_length=20, choices=PRIORITY_CHOICES, default="medium")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    assigned_role = models.CharField(max_length=30, default="admin", blank=True)
    assigned_to = models.CharField(max_length=100, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)



class PlacementDrive(models.Model):
    company = models.CharField(max_length=150)
    role = models.CharField(max_length=150)
    package = models.CharField(max_length=50, blank=True, default="")
    eligibility = models.TextField(blank=True)
    drive_date = models.DateField()
    location = models.CharField(max_length=150, blank=True, default="Main Placement Hall")
    created_at = models.DateTimeField(auto_now_add=True)


class PlacementApplication(models.Model):
    STATUS_CHOICES = [("applied", "Applied"), ("shortlisted", "Shortlisted"), ("interview", "Interview"), ("selected", "Selected"), ("rejected", "Rejected")]
    drive = models.ForeignKey(PlacementDrive, on_delete=models.CASCADE, related_name="applications")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="placement_applications")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="applied")
    resume_url = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("drive", "student"), name="unique_drive_student")]


class Achievement(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="achievements")
    title = models.CharField(max_length=150)
    description = models.TextField(blank=True)
    category = models.CharField(max_length=50, default="Academic")
    points = models.IntegerField(default=10)
    certificate_url = models.CharField(max_length=500, blank=True, default="")
    achieved_date = models.DateField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)


class LibraryBook(models.Model):
    isbn = models.CharField(max_length=50, blank=True, default="")
    title = models.CharField(max_length=200)
    author = models.CharField(max_length=150)
    category = models.CharField(max_length=100, blank=True, default="")
    total_copies = models.IntegerField(default=1)
    available_copies = models.IntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)


class LibraryLoan(models.Model):
    book = models.ForeignKey(LibraryBook, on_delete=models.CASCADE, related_name="loans")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="library_loans")
    issued_at = models.DateTimeField(auto_now_add=True)
    due_date = models.DateField()
    returned_at = models.DateTimeField(blank=True, null=True)
    fine = models.DecimalField(max_digits=7, decimal_places=2, default=0.0)
    status = models.CharField(max_length=20, default="issued")


class AuditLog(models.Model):
    actor_id = models.IntegerField(blank=True, null=True)
    actor_role = models.CharField(max_length=20, blank=True, default="")
    action = models.CharField(max_length=30)
    entity = models.CharField(max_length=100)
    entity_id = models.IntegerField(blank=True, null=True)
    details = models.JSONField(default=dict, blank=True)
    ip_address = models.CharField(max_length=50, blank=True, default="127.0.0.1")
    created_at = models.DateTimeField(auto_now_add=True)


class Internship(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="internships")
    company = models.CharField(max_length=150)
    role = models.CharField(max_length=150, blank=True, default="Intern")
    start_date = models.DateField()
    end_date = models.DateField()
    mentor = models.CharField(max_length=150, blank=True, default="")
    status = models.CharField(max_length=30, default="ongoing")
    certificate_url = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)


class DigitalID(models.Model):
    student = models.OneToOneField(Student, on_delete=models.CASCADE, related_name="digital_id")
    card_number = models.CharField(max_length=50, unique=True)
    qr_token = models.CharField(max_length=100, unique=True)
    issued_at = models.DateField(default=timezone.now)
    expires_at = models.DateField(default=timezone.now)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.card_number} ({self.student.name})"


class OTPVerification(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="otps")
    code = models.CharField(max_length=255)
    channel = models.CharField(max_length=10, choices=[("email", "Email"), ("sms", "SMS")])
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()
    is_verified = models.BooleanField(default=False)
    attempts = models.IntegerField(default=0)


class LoginOTP(models.Model):
    email = models.EmailField()
    role = models.CharField(max_length=20)
    code_hash = models.CharField(max_length=255)
    expires_at = models.DateTimeField()
    attempts = models.IntegerField(default=0)
    verified = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)


class CertificateRequest(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("approved", "Approved"), ("issued", "Issued"), ("rejected", "Rejected")]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="certificate_requests")
    certificate_type = models.CharField(max_length=100)
    purpose = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    certificate_number = models.CharField(max_length=50, blank=True, default="")
    file_url = models.CharField(max_length=500, blank=True, default="")
    remarks = models.TextField(blank=True)
    requested_at = models.DateTimeField(auto_now_add=True)
    issued_at = models.DateTimeField(blank=True, null=True)


class NoDuesRequest(models.Model):
    STATUS_CHOICES = [("pending", "Pending"), ("in_review", "In Review"), ("cleared", "Cleared"), ("rejected", "Rejected")]
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="nodues_requests")
    reason = models.CharField(max_length=200, default="Semester Clearance")
    library_status = models.CharField(max_length=20, default="pending")
    fees_status = models.CharField(max_length=20, default="pending")
    hostel_status = models.CharField(max_length=20, default="cleared")
    transport_status = models.CharField(max_length=20, default="cleared")
    department_status = models.CharField(max_length=20, default="pending")
    admin_status = models.CharField(max_length=20, default="pending")
    overall_status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    remarks = models.TextField(blank=True)
    certificate_url = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class ExamQuiz(models.Model):
    title = models.CharField(max_length=200)
    subject = models.CharField(max_length=120)
    department = models.CharField(max_length=100, blank=True, default="")
    semester = models.IntegerField(default=1)
    duration_minutes = models.IntegerField(default=30)
    total_marks = models.IntegerField(default=25)
    start_time = models.DateTimeField(default=timezone.now)
    end_time = models.DateTimeField(default=timezone.now)
    quiz_bank_text = models.TextField(blank=True, default="")
    pdf_url = models.CharField(max_length=500, blank=True, default="")
    created_by = models.CharField(max_length=100, blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} - {self.subject}"


class QuizQuestion(models.Model):
    quiz = models.ForeignKey(ExamQuiz, on_delete=models.CASCADE, related_name="questions")
    question_text = models.TextField()
    option_a = models.CharField(max_length=300)
    option_b = models.CharField(max_length=300)
    option_c = models.CharField(max_length=300)
    option_d = models.CharField(max_length=300)
    correct_option = models.CharField(max_length=1, choices=[("A", "A"), ("B", "B"), ("C", "C"), ("D", "D")])
    marks = models.IntegerField(default=1)
    difficulty = models.CharField(max_length=20, default="Medium")


class QuizSubmission(models.Model):
    quiz = models.ForeignKey(ExamQuiz, on_delete=models.CASCADE, related_name="submissions")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="quiz_submissions")
    score = models.IntegerField(default=0)
    total_questions = models.IntegerField(default=0)
    correct_answers = models.IntegerField(default=0)
    answers = models.JSONField(default=dict, blank=True)
    analysis = models.JSONField(default=dict, blank=True)
    remarks = models.TextField(blank=True, default="")
    submitted_at = models.DateTimeField(auto_now_add=True)



class HallTicket(models.Model):
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="hall_tickets")
    exam_name = models.CharField(max_length=200, default="End Semester Theory Examinations")
    semester = models.IntegerField(default=1)
    hall_number = models.CharField(max_length=50, default="Exam Hall 3B")
    qr_token = models.CharField(max_length=100, unique=True)
    schedule = models.JSONField(default=list, blank=True)
    is_published = models.BooleanField(default=True)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Hall Ticket - {self.student.name} ({self.exam_name})"


# ─────────────────── EVENTS & COMPETITIONS MODULE ───────────────────

class CollegeEvent(models.Model):
    EVENT_TYPE_CHOICES = [
        ("cultural", "Cultural"),
        ("technical", "Technical"),
        ("sports", "Sports"),
        ("academic", "Academic"),
        ("workshop", "Workshop"),
        ("other", "Other"),
    ]
    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("upcoming", "Upcoming"),
        ("active", "Active / Registration Open"),
        ("ongoing", "Ongoing"),
        ("completed", "Completed"),
        ("cancelled", "Cancelled"),
    ]
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    event_type = models.CharField(max_length=30, choices=EVENT_TYPE_CHOICES, default="cultural")
    venue = models.CharField(max_length=200, blank=True, default="College Campus")
    event_date = models.DateField()
    registration_deadline = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="upcoming")
    department = models.CharField(max_length=120, blank=True, default="")  # blank = all departments
    organizer = models.CharField(max_length=150, blank=True, default="")
    banner_url = models.CharField(max_length=500, blank=True, default="")
    created_by = models.CharField(max_length=150, default="Admin")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} ({self.event_date})"


class Competition(models.Model):
    PARTICIPATION_CHOICES = [
        ("individual", "Individual"),
        ("group", "Group"),
    ]
    event = models.ForeignKey(CollegeEvent, on_delete=models.CASCADE, related_name="competitions")
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True, default="")
    participation_type = models.CharField(max_length=20, choices=PARTICIPATION_CHOICES, default="individual")
    min_team_size = models.IntegerField(default=1)
    max_team_size = models.IntegerField(default=1)
    max_participants = models.IntegerField(default=100, help_text="Max individual/teams allowed")
    prize_details = models.TextField(blank=True, default="")
    eligibility_criteria = models.TextField(blank=True, default="Open to all students")
    registration_open = models.BooleanField(default=True)
    result_summary = models.TextField(blank=True, default="")
    winner_info = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.name} ({self.event.title})"


class EventRegistration(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("withdrawn", "Withdrawn"),
    ]
    competition = models.ForeignKey(Competition, on_delete=models.CASCADE, related_name="registrations")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="event_registrations")
    team_name = models.CharField(max_length=100, blank=True, default="")  # for group competitions
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    remarks = models.TextField(blank=True, default="")
    registered_at = models.DateTimeField(auto_now_add=True)
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.CharField(max_length=150, blank=True, default="")

    class Meta:
        unique_together = ("competition", "student")

    def __str__(self):
        return f"{self.student.name} → {self.competition.name} [{self.status}]"


class CompetitionTeam(models.Model):
    STATUS_CHOICES = [
        ("forming", "Forming"),
        ("ready", "Ready"),
        ("competing", "Competing"),
        ("disqualified", "Disqualified"),
    ]
    competition = models.ForeignKey(Competition, on_delete=models.CASCADE, related_name="teams")
    team_name = models.CharField(max_length=100)
    captain = models.ForeignKey(Student, on_delete=models.SET_NULL, null=True, blank=True, related_name="captained_teams")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="forming")
    result_position = models.CharField(max_length=50, blank=True, default="", help_text="e.g. 1st Place, Runner Up")
    remarks = models.TextField(blank=True, default="")
    created_by = models.CharField(max_length=150, blank=True, default="Admin")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("competition", "team_name")

    def __str__(self):
        return f"{self.team_name} @ {self.competition.name}"


class TeamMember(models.Model):
    team = models.ForeignKey(CompetitionTeam, on_delete=models.CASCADE, related_name="members")
    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="team_memberships")
    added_by = models.CharField(max_length=150, blank=True, default="Admin")
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ("team", "student")

    def __str__(self):
        return f"{self.student.name} in {self.team.team_name}"
