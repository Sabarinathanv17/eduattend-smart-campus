from django.urls import path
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
    chat_groups, chat_messages, toggle_chat_pin, upload_chat_file,
    leave_requests, assignments, assignment_submissions, study_materials,
    calendar_events, feedback_tickets, placement_drives, placement_applications,
    internships, achievements, library_books, library_loans,
    certificate_requests, nodues_requests, exam_quizzes, quiz_questions, submit_quiz,
    hall_tickets, digital_id, audit_logs, global_search, assistant,
    admin_dashboard_stats, export_report, promote_students, api_documentation,
    polytechnic_graduations, polytechnic_graduation_action,
    hostel_wardens, hostel_students,
    college_events, competitions, event_registrations, competition_teams, team_members,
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
    path("chat/upload/", upload_chat_file, name="upload_chat_file"),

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

    # Polytechnic 3-Year Graduation & Lifecycle Management
    path("polytechnic/graduations/", polytechnic_graduations, name="polytechnic_graduations"),
    path("polytechnic/graduation-action/", polytechnic_graduation_action, name="polytechnic_graduation_action"),

    # Hostel & Warden Management
    path("hostel/wardens/", hostel_wardens, name="hostel_wardens"),
    path("hostel/wardens/<int:warden_id>/", hostel_wardens, name="hostel_warden_detail"),
    path("hostel/students/", hostel_students, name="hostel_students"),

    # College Events & Competitions Management
    path("events/college/", college_events, name="college_events"),
    path("events/college/<int:event_id>/", college_events, name="college_event_detail"),
    path("events/competitions/", competitions, name="competitions"),
    path("events/competitions/<int:competition_id>/", competitions, name="competition_detail"),
    path("events/registrations/", event_registrations, name="event_registrations"),
    path("events/registrations/<int:registration_id>/", event_registrations, name="event_registration_detail"),
    path("events/teams/", competition_teams, name="competition_teams"),
    path("events/teams/<int:team_id>/", competition_teams, name="competition_team_detail"),
    path("events/teams/<int:team_id>/members/", team_members, name="team_members_add"),
    path("events/teams/<int:team_id>/members/<int:student_id>/", team_members, name="team_members_remove"),
]

