from django.db.models import Avg, Sum, Count
from django.utils import timezone
from .models import (
    Student, Staff, Department, Subject, Attendance, Mark, Result,
    Fee, PaymentTransaction, AuditLog, Notification
)
from .utils import get_client_ip

def record_audit(request, action, entity, entity_id=None, details=None, actor_role='admin', actor_id=None):
    ip = get_client_ip(request) if request else '127.0.0.1'
    AuditLog.objects.create(
        actor_id=actor_id,
        actor_role=actor_role,
        action=action,
        entity=entity,
        entity_id=entity_id,
        details=details or {},
        ip_address=ip
    )

def calculate_student_analytics(student):
    total_sessions = Attendance.objects.filter(student=student).count()
    present_sessions = Attendance.objects.filter(student=student, status__iexact='present').count()
    attendance_pct = round((present_sessions / total_sessions * 100), 2) if total_sessions > 0 else 0.0

    marks_qs = Mark.objects.filter(student=student)
    if marks_qs.exists():
        avg_ca = marks_qs.aggregate(
            i1=Avg('internal1'), i2=Avg('internal2'), c3=Avg('ca3'), asg=Avg('assignment')
        )
        vals = [v for v in avg_ca.values() if v is not None]
        avg_marks = round(sum(vals) / len(vals), 2) if vals else 0.0
    else:
        avg_marks = 0.0

    results_qs = Result.objects.filter(student=student)
    res_avg = results_qs.aggregate(v=Avg('total'))['v'] or 0.0
    gpa = results_qs.aggregate(gp=Avg('grade_point'))['gp'] or 0.0

    fees_qs = Fee.objects.filter(student=student)
    pending_fees = sum(max(float(f.amount_due) + float(f.fine_amount) - float(f.amount_paid), 0.0) for f in fees_qs)

    if attendance_pct < 60 or avg_marks < 40 or (results_qs.exists() and float(res_avg) < 40):
        risk = 'HIGH'
        recommendation = 'Critical: Immediate attention required on attendance and internal assessments.'
    elif attendance_pct < 75 or avg_marks < 60 or (results_qs.exists() and float(res_avg) < 60):
        risk = 'MEDIUM'
        recommendation = 'Moderate: Improve class attendance and submit pending assignments.'
    else:
        risk = 'LOW'
        recommendation = 'Excellent: Consistent performance across attendance and examinations.'

    fee_clear_score = 10.0 if pending_fees <= 0 else 0.0
    smart_score = round(
        (attendance_pct * 0.35) + (avg_marks * 0.35) + (float(res_avg) * 0.20) + fee_clear_score, 2
    )

    if smart_score >= 85:
        band = 'Top Performer'
    elif smart_score >= 70:
        band = 'Good Standing'
    elif smart_score >= 50:
        band = 'Needs Attention'
    else:
        band = 'Critical Support Needed'

    return {
        'studentId': student.id,
        'name': student.name,
        'rollNo': student.register_no,
        'department': student.department,
        'totalSessions': total_sessions,
        'presentSessions': present_sessions,
        'attendancePct': attendance_pct,
        'averageMarks': avg_marks,
        'resultAverage': round(float(res_avg), 2),
        'gpa': round(float(gpa), 2),
        'pendingFees': round(pending_fees, 2),
        'risk': risk,
        'smartScore': smart_score,
        'band': band,
        'recommendation': recommendation,
    }

def answer_ai_query(question, user_role='student', user_id=None, user_dept=None):
    q = question.lower().strip()
    if not q:
        return 'Ask me anything about attendance, fees, exams, results, ranking, or timetable.'

    if 'attendance' in q:
        if user_role == 'student' and user_id:
            try:
                s = Student.objects.get(id=user_id)
                data = calculate_student_analytics(s)
                return f'Your overall attendance is ' + str(data['attendancePct']) + '% (' + str(data['presentSessions']) + '/' + str(data['totalSessions']) + ' sessions). Risk: ' + data['risk'] + '.'
            except Student.DoesNotExist:
                return 'Student record not found.'
        elif user_role in ['admin', 'staff']:
            total_students = Student.objects.filter(is_active=True).count()
            low_att = sum(1 for s in Student.objects.filter(is_active=True) if calculate_student_analytics(s)['attendancePct'] < 75)
            return f'Campus Attendance: Total active students = ' + str(total_students) + '. Students below 75% threshold = ' + str(low_att) + '.'

    if 'fee' in q or 'payment' in q or 'due' in q:
        if user_role in ['student', 'parent'] and user_id:
            fees = Fee.objects.filter(student_id=user_id)
            pending = sum(max(float(f.amount_due) + float(f.fine_amount) - float(f.amount_paid), 0.0) for f in fees)
            status = 'Cleared' if pending <= 0 else 'Payment Required'
            return 'Current pending fees: Rs. ' + str(round(pending, 2)) + '. Status: ' + status + '.'
        elif user_role == 'admin':
            total_due = Fee.objects.aggregate(v=Sum('amount_due'))['v'] or 0.0
            total_paid = Fee.objects.aggregate(v=Sum('amount_paid'))['v'] or 0.0
            return 'Fee Statistics: Total Invoiced = Rs. ' + str(round(float(total_due), 2)) + ', Collected = Rs. ' + str(round(float(total_paid), 2)) + ', Outstanding = Rs. ' + str(round(float(total_due)-float(total_paid), 2)) + '.'

    if 'result' in q or 'mark' in q or 'grade' in q:
        if user_role == 'student' and user_id:
            try:
                s = Student.objects.get(id=user_id)
                data = calculate_student_analytics(s)
                return 'Academic Summary: Result Average = ' + str(data['resultAverage']) + '%, Internal Average = ' + str(data['averageMarks']) + '%, GPA = ' + str(data['gpa']) + '.'
            except Student.DoesNotExist:
                pass

    if 'rank' in q or 'score' in q:
        if user_id:
            try:
                s = Student.objects.get(id=user_id)
                data = calculate_student_analytics(s)
                return 'Your Smart Score is ' + str(data['smartScore']) + '/100 (' + data['band'] + '). Check the Ranking Board for class standing.'
            except Student.DoesNotExist:
                pass

    if 'timetable' in q or 'class' in q or 'schedule' in q:
        return 'You can view today schedule in your Timetable tab.'

    return 'I can assist you with real-time attendance percentage, pending fee balances, marks & result averages, timetable lookups, and smart risk analytics.'
