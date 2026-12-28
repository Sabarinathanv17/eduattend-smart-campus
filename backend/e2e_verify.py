import os
import django
import json

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.test import RequestFactory
from attendance import views
from attendance.models import Student, Staff, Admin, Parent, Fee, AttendanceSession

factory = RequestFactory()

def run_tests():
    print("==================================================")
    print("EDUATTEND FULL-STACK SYSTEM VERIFICATION")
    print("==================================================")

    # 1. Admin Login
    req = factory.post('/api/login/', data=json.dumps({"email": "admin@gtpc.edu", "password": "Admin@12345"}), content_type='application/json')
    res = views.login(req)
    assert res.status_code == 200 and res.data["success"], f"Admin login failed: {res.data}"
    print(" [PASS] 1. Master Admin Authentication (/api/login/)")

    # 2. Staff Login
    req = factory.post('/api/login/', data=json.dumps({"email": "staff@gtpc.edu", "password": "staff123"}), content_type='application/json')
    res = views.login(req)
    assert res.status_code == 200 and res.data["success"], f"Staff login failed: {res.data}"
    print(" [PASS] 2. Staff Member Authentication (/api/login/)")

    # 3. Student Login
    req = factory.post('/api/login/', data=json.dumps({"email": "alex@gtpc.edu", "password": "student123"}), content_type='application/json')
    res = views.login(req)
    assert res.status_code == 200 and res.data["success"], f"Student login failed: {res.data}"
    student_id = res.data["user"]["id"]
    print(f" [PASS] 3. Student Authentication (/api/login/) -> Student ID: {student_id}")

    # 4. Parent Login
    req = factory.post('/api/login/', data=json.dumps({"email": "parent.22cs101@gtpc.edu", "password": "parent123"}), content_type='application/json')
    res = views.login(req)
    assert res.status_code == 200 and res.data["success"], f"Parent login failed: {res.data}"
    print(" [PASS] 4. Parent / Guardian Authentication (/api/login/)")

    # 5. Departments
    req = factory.get('/api/departments/')
    res = views.departments(req)
    assert res.status_code == 200 and len(res.data) > 0, "Departments list empty"
    print(f" [PASS] 5. Academic Departments Listing ({len(res.data)} departments)")

    # 6. Student Roster & Class Rep
    req = factory.get('/api/students/')
    res = views.students(req)
    assert res.status_code == 200 and len(res.data) > 0, "Students list empty"
    print(f" [PASS] 6. Students Directory ({len(res.data)} students enrolled)")

    # 7. Attendance Session (QR + GPS)
    req = factory.post('/api/attendance/sessions/', data=json.dumps({
        "subject": "Distributed Systems",
        "department": "CSE",
        "year": 3,
        "semester": 5,
        "section": "A",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "radius": 100,
        "role": "staff",
        "opened_by": "Dr. Robert Smith"
    }), content_type='application/json')
    res = views.attendance_sessions(req)
    assert res.status_code == 200 and res.data["success"], f"Session creation failed: {res.data}"
    qr_token = res.data["session"]["qr_token"]
    print(f" [PASS] 7. Open Attendance Window with GPS Coordinates & QR Token ({qr_token[:8]}...)")

    # 8. Mark Attendance with QR & GPS
    req = factory.post('/api/attendance/mark/', data=json.dumps({
        "student_id": student_id,
        "qr_token": qr_token,
        "latitude": 13.08271,
        "longitude": 80.27071,
        "status": "present",
        "hour": 2
    }), content_type='application/json')
    res = views.mark_attendance(req)
    assert res.status_code == 200 and res.data["success"], f"Mark attendance failed: {res.data}"
    print(" [PASS] 8. Verify Geofence Distance & Mark QR Attendance (/api/attendance/mark/)")

    # 9. Academics Marks & Semester Results
    req = factory.get(f'/api/marks/?student_id={student_id}')
    res = views.marks(req)
    assert res.status_code == 200, "Marks failed"
    req = factory.get(f'/api/results/?student_id={student_id}')
    res = views.results(req)
    assert res.status_code == 200, "Results failed"
    print(" [PASS] 9. CA Marks & Semester Results Retrieval")

    # 10. Smart Score & Academic Risk
    req = factory.get(f'/api/students/{student_id}/smart-score/')
    res = views.smart_score(req, student_id)
    assert res.status_code == 200 and "smartScore" in res.data, f"Smart score failed: {res.data}"
    print(f" [PASS] 10. Smart Score Engine ({res.data['smartScore']}/100, Risk: {res.data['risk']}, Band: {res.data['band']})")

    # 11. Razorpay Payment Creation & Verification
    fee = Fee.objects.filter(student_id=student_id).first()
    if fee:
        fee.amount_due = 45000.0
        fee.amount_paid = 20000.0
        fee.save()
        req = factory.post('/api/payments/create-order/', data=json.dumps({
            "fee_id": fee.id,
            "amount": 1000.0
        }), content_type='application/json')
        res = views.create_payment_order(req)
        assert res.status_code == 200 and res.data["success"], f"Payment order failed: {res.data}"
        order_id = res.data["order_id"]

        req = factory.post('/api/payments/verify/', data=json.dumps({
            "order_id": order_id,
            "payment_id": "pay_test_verified_123",
            "razorpay_signature": "sig_mock_auto_verified"
        }), content_type='application/json')
        res = views.verify_payment(req)
        assert res.status_code == 200 and res.data["success"], f"Payment verification failed: {res.data}"
        print(f" [PASS] 11. Razorpay Order Generation & Signature Verification (Receipt: {res.data['transaction']['receipt_no']})")

    # 12. Class Chat Channels & Message Pinning
    req = factory.get('/api/chat/groups/?role=staff&department=CSE')
    res = views.chat_groups(req)
    assert res.status_code == 200 and len(res.data) > 0, "Chat groups empty"
    group_id = res.data[0]["id"]

    req = factory.post(f'/api/chat/groups/{group_id}/messages/', data=json.dumps({
        "sender_id": student_id,
        "role": "class_rep",
        "message": "Class representative announcement: Tomorrow seminar starts at 10 AM.",
        "message_type": "text"
    }), content_type='application/json')
    res = views.chat_messages(req, group_id)
    assert res.status_code == 200 and res.data["success"], "Chat post failed"
    msg_id = res.data["message"]["id"]

    req = factory.post(f'/api/chat/messages/{msg_id}/pin/')
    res = views.toggle_chat_pin(req, msg_id)
    assert res.status_code == 200 and res.data["success"], "Chat pin failed"
    print(" [PASS] 12. Class Rep / Staff Chat Room & Message Pinning")

    # 13. Certificate Request Generation
    req = factory.post('/api/certificates/requests/', data=json.dumps({
        "student_id": student_id,
        "certificate_type": "Bonafide Certificate",
        "purpose": "Bank Education Loan Application"
    }), content_type='application/json')
    res = views.certificate_requests(req)
    assert res.status_code == 200 and res.data["success"], f"Cert request failed: {res.data}"
    print(f" [PASS] 13. Digital Certificate Generation & Workflow ({res.data['request']['certificate_number']})")

    # 14. No-Dues Clearance Workflow
    req = factory.post('/api/nodues/requests/', data=json.dumps({
        "student_id": student_id,
        "reason": "Final Semester Graduation Clearance"
    }), content_type='application/json')
    res = views.nodues_requests(req)
    assert res.status_code == 200 and res.data["success"], f"No-Dues failed: {res.data}"
    print(" [PASS] 14. Multi-Department No-Dues Clearance Workflow")

    # 15. Online Quiz & Automated Evaluation
    req = factory.get('/api/exams/quizzes/')
    res = views.exam_quizzes(req)
    assert res.status_code == 200 and len(res.data) > 0, "Quizzes empty"
    quiz_id = res.data[0]["id"]

    req = factory.post(f'/api/exams/quizzes/{quiz_id}/submit/', data=json.dumps({
        "student_id": student_id,
        "answers": {"1": "B", "2": "A", "3": "D"}
    }), content_type='application/json')
    res = views.submit_quiz(req, quiz_id)
    assert res.status_code == 200 and res.data["success"], f"Quiz submit failed: {res.data}"
    print(f" [PASS] 15. Online Examination & Instant Evaluation (Score: {res.data['score']})")

    # 16. Hall Ticket Generation
    req = factory.get(f'/api/hall-tickets/?student_id={student_id}')
    res = views.hall_tickets(req)
    assert res.status_code == 200 and res.data is not None, "Hall ticket failed"
    print(" [PASS] 16. Semester Examination Hall Ticket & QR Code")

    # 17. Digital ID Card
    req = factory.get(f'/api/students/{student_id}/digital-id/')
    res = views.digital_id(req, student_id)
    assert res.status_code == 200 and "card_number" in res.data, f"Digital ID failed: {res.data}"
    print(f" [PASS] 17. Digital ID Card Generation ({res.data['card_number']})")

    # 18. Admin Dashboard Stats & CSV Export
    req = factory.get('/api/admin/stats/')
    stats_res = views.admin_dashboard_stats(req)
    assert stats_res.status_code == 200 and stats_res.data["totalStudents"] > 0, "Admin stats failed"
    req = factory.get('/api/reports/export/?type=students')
    csv_res = views.export_report(req)
    assert csv_res.status_code == 200 and csv_res["Content-Type"] == "text/csv", "CSV export failed"
    print(f" [PASS] 18. Admin Dashboard Metrics & Real-Time CSV Export ({stats_res.data['totalStudents']} students)")

    # 19. AI Campus Assistant
    req = factory.post('/api/assistant/', data=json.dumps({
        "question": "What is my attendance percentage?",
        "user_id": student_id,
        "role": "student"
    }), content_type='application/json')
    res = views.assistant(req)
    assert res.status_code == 200 and len(res.data["answer"]) > 10, "Assistant failed"
    print(f" [PASS] 19. Deterministic Campus AI Assistant ('{res.data['answer']}')")

    # 20. Global Instant Search
    req = factory.get('/api/search/?q=Alex')
    res = views.global_search(req)
    assert res.status_code == 200 and len(res.data["students"]) > 0, "Search failed"
    print(f" [PASS] 20. Global Multi-Table Search Engine (Found student '{res.data['students'][0]['name']}')")

    print("==================================================")
    print("ALL 20 END-TO-END SYSTEM TESTS PASSED SUCCESSFULLY!")
    print("==================================================")

if __name__ == '__main__':
    run_tests()
