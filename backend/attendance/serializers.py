from rest_framework import serializers
from .models import (
    Department, Student, Staff, Employee, Admin, Parent, Subject, Timetable,
    AttendanceSession, Attendance, Mark, Result, Fee, PaymentTransaction,
    Notification, ChatGroup, ChatMember, ChatMessage, LeaveRequest,
    Assignment, AssignmentSubmission, StudyMaterial, CalendarEvent,
    FeedbackTicket, PlacementDrive, PlacementApplication, Achievement,
    LibraryBook, LibraryLoan, AuditLog, Internship, DigitalID,
    CertificateRequest, NoDuesRequest, ExamQuiz, QuizQuestion,
    QuizSubmission, HallTicket,
    CollegeEvent, Competition, EventRegistration, CompetitionTeam, TeamMember,
)

class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'

class StudentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Student
        fields = ['id', 'name', 'register_no', 'email', 'phone', 'date_of_birth', 'gender', 'department', 'year', 'semester', 'section', 'role', 'is_active', 'is_class_rep', 'photo', 'is_hostel_student', 'hostel_block', 'hostel_room_no', 'warden_id']
        extra_kwargs = {'password': {'write_only': True, 'required': False}}

class StaffSerializer(serializers.ModelSerializer):
    class Meta:
        model = Staff
        fields = ['id', 'staff_id', 'name', 'email', 'phone', 'department', 'designation', 'role', 'is_active', 'is_incharge', 'incharge_year', 'incharge_section', 'incharge_role', 'is_warden', 'hostel_block_assigned', 'photo']
        extra_kwargs = {'password': {'write_only': True, 'required': False}}

class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = ['id', 'employee_id', 'name', 'email', 'phone', 'department', 'designation', 'role', 'is_approved', 'approved_by', 'is_active', 'photo', 'created_at']
        extra_kwargs = {'password': {'write_only': True, 'required': False}}


class ParentSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    student_register_no = serializers.CharField(source='student.register_no', read_only=True)
    class Meta:
        model = Parent
        fields = ['id', 'name', 'email', 'phone', 'relationship', 'role', 'student', 'student_name', 'student_register_no']
        extra_kwargs = {'password': {'write_only': True, 'required': False}}

class SubjectSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subject
        fields = '__all__'

class TimetableSerializer(serializers.ModelSerializer):
    class Meta:
        model = Timetable
        fields = '__all__'

class AttendanceSessionSerializer(serializers.ModelSerializer):
    isOpen = serializers.BooleanField(source='is_open', read_only=True)
    expiresAt = serializers.DateTimeField(source='expires_at', read_only=True)
    openedAt = serializers.DateTimeField(source='opened_at', read_only=True)
    openedBy = serializers.CharField(source='opened_by', read_only=True)

    class Meta:
        model = AttendanceSession
        fields = '__all__'

class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    class Meta:
        model = Attendance
        fields = '__all__'

class MarkSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    class Meta:
        model = Mark
        fields = '__all__'

class ResultSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    class Meta:
        model = Result
        fields = '__all__'

class FeeSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    pending_amount = serializers.SerializerMethodField()

    class Meta:
        model = Fee
        fields = '__all__'

    def get_pending_amount(self, obj):
        return max(float(obj.amount_due) + float(obj.fine_amount) - float(obj.amount_paid), 0.0)

class PaymentTransactionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    class Meta:
        model = PaymentTransaction
        fields = '__all__'

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = '__all__'

class ChatGroupSerializer(serializers.ModelSerializer):
    message_count = serializers.SerializerMethodField()

    class Meta:
        model = ChatGroup
        fields = '__all__'

    def get_message_count(self, obj):
        return obj.messages.count()

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_photo = serializers.SerializerMethodField()
    display_sender = serializers.SerializerMethodField()

    class Meta:
        model = ChatMessage
        fields = '__all__'

    def get_display_sender(self, obj):
        if obj.sender_name:
            return obj.sender_name
        # Fallback lookup
        try:
            if obj.sender_role in ('student', 'class_rep'):
                s = Student.objects.filter(id=obj.sender_id).first()
                if s: return s.name
            elif obj.sender_role == 'staff':
                st = Staff.objects.filter(id=obj.sender_id).first()
                if st: return st.name
            elif obj.sender_role == 'admin':
                ad = Admin.objects.filter(id=obj.sender_id).first()
                if ad: return ad.name
        except Exception:
            pass
        return obj.sender_role.title()

    def get_sender_photo(self, obj):
        try:
            if obj.sender_role in ('student', 'class_rep'):
                s = Student.objects.filter(id=obj.sender_id).first()
                if s and s.photo: return s.photo.url
            elif obj.sender_role == 'staff':
                st = Staff.objects.filter(id=obj.sender_id).first()
                if st and st.photo: return st.photo.url
            elif obj.sender_role == 'admin':
                ad = Admin.objects.filter(id=obj.sender_id).first()
                if ad and ad.photo: return ad.photo.url
        except Exception:
            pass
        return ""

class LeaveRequestSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = LeaveRequest
        fields = '__all__'

class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = '__all__'

class AssignmentSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = AssignmentSubmission
        fields = '__all__'

class StudyMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudyMaterial
        fields = '__all__'

class CalendarEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = CalendarEvent
        fields = '__all__'

class FeedbackTicketSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = FeedbackTicket
        fields = '__all__'

class PlacementDriveSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlacementDrive
        fields = '__all__'

class PlacementApplicationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    company = serializers.CharField(source='drive.company', read_only=True)
    role_name = serializers.CharField(source='drive.role', read_only=True)
    class Meta:
        model = PlacementApplication
        fields = '__all__'

class AchievementSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = Achievement
        fields = '__all__'

class LibraryBookSerializer(serializers.ModelSerializer):
    class Meta:
        model = LibraryBook
        fields = '__all__'

class LibraryLoanSerializer(serializers.ModelSerializer):
    book_title = serializers.CharField(source='book.title', read_only=True)
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = LibraryLoan
        fields = '__all__'

class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = '__all__'

class InternshipSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    class Meta:
        model = Internship
        fields = '__all__'

class DigitalIDSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    year = serializers.IntegerField(source='student.year', read_only=True)
    section = serializers.CharField(source='student.section', read_only=True)
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = DigitalID
        fields = '__all__'

    def get_photo_url(self, obj):
        return obj.student.photo.url if obj.student.photo else ''

class CertificateRequestSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    class Meta:
        model = CertificateRequest
        fields = '__all__'

class NoDuesRequestSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    class Meta:
        model = NoDuesRequest
        fields = '__all__'

class ExamQuizSerializer(serializers.ModelSerializer):
    question_count = serializers.IntegerField(source='questions.count', read_only=True)
    class Meta:
        model = ExamQuiz
        fields = '__all__'

class QuizQuestionSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuizQuestion
        fields = '__all__'

class QuizSubmissionSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    quiz_title = serializers.CharField(source='quiz.title', read_only=True)
    class Meta:
        model = QuizSubmission
        fields = '__all__'

class HallTicketSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    photo_url = serializers.SerializerMethodField()

    class Meta:
        model = HallTicket
        fields = '__all__'

    def get_photo_url(self, obj):
        return obj.student.photo.url if obj.student.photo else ''


# ─────────────────── EVENTS & COMPETITIONS SERIALIZERS ───────────────────

class TeamMemberSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)

    class Meta:
        model = TeamMember
        fields = '__all__'


class CompetitionTeamSerializer(serializers.ModelSerializer):
    members = TeamMemberSerializer(many=True, read_only=True)
    captain_name = serializers.CharField(source='captain.name', read_only=True)
    member_count = serializers.SerializerMethodField()

    class Meta:
        model = CompetitionTeam
        fields = '__all__'

    def get_member_count(self, obj):
        return obj.members.count()


class EventRegistrationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='student.name', read_only=True)
    register_no = serializers.CharField(source='student.register_no', read_only=True)
    department = serializers.CharField(source='student.department', read_only=True)
    year = serializers.IntegerField(source='student.year', read_only=True)
    section = serializers.CharField(source='student.section', read_only=True)
    competition_name = serializers.CharField(source='competition.name', read_only=True)
    participation_type = serializers.CharField(source='competition.participation_type', read_only=True)

    class Meta:
        model = EventRegistration
        fields = '__all__'


class CompetitionSerializer(serializers.ModelSerializer):
    registrations = EventRegistrationSerializer(many=True, read_only=True)
    teams = CompetitionTeamSerializer(many=True, read_only=True)
    registration_count = serializers.SerializerMethodField()
    approved_count = serializers.SerializerMethodField()
    event_title = serializers.CharField(source='event.title', read_only=True)
    event_date = serializers.DateField(source='event.event_date', read_only=True)

    class Meta:
        model = Competition
        fields = '__all__'

    def get_registration_count(self, obj):
        return obj.registrations.count()

    def get_approved_count(self, obj):
        return obj.registrations.filter(status='approved').count()


class CollegeEventSerializer(serializers.ModelSerializer):
    competitions = CompetitionSerializer(many=True, read_only=True)
    competition_count = serializers.SerializerMethodField()

    class Meta:
        model = CollegeEvent
        fields = '__all__'

    def get_competition_count(self, obj):
        return obj.competitions.count()
