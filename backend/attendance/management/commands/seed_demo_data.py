import random
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.contrib.auth.hashers import make_password
from django.utils import timezone

from attendance.models import (
    Admin, Department, Staff, Student, Parent, Subject, Timetable,
    AttendanceSession, Attendance, Mark, Result, Fee, PaymentTransaction,
    Notification, ChatGroup, ChatMember, ChatMessage, LeaveRequest,
    Assignment, AssignmentSubmission, StudyMaterial, CalendarEvent,
    FeedbackTicket, PlacementDrive, PlacementApplication, Achievement,
    LibraryBook, LibraryLoan, AuditLog, Internship, DigitalID,
    CertificateRequest, NoDuesRequest, ExamQuiz, QuizQuestion,
    QuizSubmission, HallTicket
)
from attendance.utils import generate_token

class Command(BaseCommand):
    help = "Seed realistic demo campus data across all EduAttend modules."

    def handle(self, *args, **options):
        self.stdout.write("Starting EduAttend demo data seeding...")

        # 1. Admin
        admin, _ = Admin.objects.get_or_create(
            email="admin@gtpc.edu",
            defaults={"name": "Master Admin", "role": "admin", "password": make_password("Admin@12345")}
        )
        admin.password = make_password("Admin@12345")
        admin.is_active = True
        admin.save()

        # 2. Departments
        depts_data = [
            ("CSE", "Computer Science & Engineering", "Dr. Alan Turing", "Department of Computer Science & Engineering"),
            ("ECE", "Electronics & Communication Engineering", "Dr. Claude Shannon", "Department of Electronics & Communication"),
            ("MECH", "Mechanical Engineering", "Dr. Nikola Tesla", "Department of Mechanical Engineering"),
            ("AIDS", "Artificial Intelligence & Data Science", "Dr. Geoffrey Hinton", "Department of AI & Data Science"),
        ]
        dept_objs = {}
        for code, name, hod, desc in depts_data:
            d, _ = Department.objects.get_or_create(
                code=code,
                defaults={"name": name, "hod": hod, "description": desc}
            )
            dept_objs[code] = d

        # 3. Staff
        staff_data = [
            ("STF001", "Dr. Robert Smith", "staff@gtpc.edu", "CSE", "Professor & HOD", "9876543210"),
            ("STF002", "Prof. Sarah Jenkins", "sarah@gtpc.edu", "CSE", "Associate Professor", "9876543211"),
            ("STF003", "Dr. Michael Chen", "chen@gtpc.edu", "ECE", "Professor", "9876543212"),
            ("STF004", "Prof. Priya Nair", "priya@gtpc.edu", "AIDS", "Assistant Professor", "9876543213"),
        ]
        staff_objs = []
        for sid, name, email, dept, desig, phone in staff_data:
            s, _ = Staff.objects.get_or_create(
                staff_id=sid,
                defaults={
                    "name": name, "email": email, "department": dept,
                    "designation": desig, "phone": phone, "role": "staff",
                    "password": make_password("staff123")
                }
            )
            s.email = email
            s.password = make_password("staff123")
            s.is_active = True
            s.save()
            staff_objs.append(s)

        # 4. Students
        students_data = [
            ("22CS101", "Alex Johnson", "alex@gtpc.edu", "CSE", 3, 5, "A", "2004-05-14", "Male", True),
            ("22CS102", "Emma Watson", "emma@gtpc.edu", "CSE", 3, 5, "A", "2004-08-21", "Female", False),
            ("22CS103", "David Miller", "david@gtpc.edu", "CSE", 3, 5, "A", "2003-12-10", "Male", False),
            ("22CS104", "Sophia Garcia", "sophia@gtpc.edu", "CSE", 3, 5, "A", "2004-02-18", "Female", False),
            ("22EC101", "Liam Neeson", "liam@gtpc.edu", "ECE", 3, 5, "A", "2004-03-30", "Male", True),
            ("22AI101", "Maya Patel", "maya@gtpc.edu", "AIDS", 2, 3, "A", "2005-07-11", "Female", True),
        ]
        student_objs = []
        for regno, name, email, dept, year, sem, sec, dob, gender, is_cr in students_data:
            st, _ = Student.objects.get_or_create(
                register_no=regno,
                defaults={
                    "name": name, "email": email, "department": dept,
                    "year": year, "semester": sem, "section": sec,
                    "date_of_birth": dob, "gender": gender,
                    "is_class_rep": is_cr, "role": "student",
                    "phone": f"912345{random.randint(1000, 9999)}",
                    "password": make_password("student123")
                }
            )
            st.email = email
            st.password = make_password("student123")
            st.is_active = True
            st.save()
            student_objs.append(st)
            card_num = f"DID-{timezone.now().year}-{st.id:04d}"
            DigitalID.objects.get_or_create(
                student=st,
                defaults={"card_number": card_num, "qr_token": generate_token(), "expires_at": timezone.now().date() + timedelta(days=365*4)}
            )

        # 5. Parents
        for idx, st in enumerate(student_objs[:3]):
            p, _ = Parent.objects.get_or_create(
                email=f"parent.{st.register_no.lower()}@gtpc.edu",
                defaults={
                    "name": f"Mr./Mrs. {st.name.split()[-1]}",
                    "phone": "987650000" + str(idx),
                    "relationship": "Father" if idx % 2 == 0 else "Mother",
                    "student": st,
                    "role": "parent",
                    "password": make_password("parent123")
                }
            )
            p.password = make_password("parent123")
            p.is_active = True
            p.save()

        # 6. Subjects & Timetable
        subjects_data = [
            ("CS501", "Distributed Systems", "CSE", 5, 4),
            ("CS502", "Database Management Systems", "CSE", 5, 4),
            ("CS503", "Compiler Design", "CSE", 5, 3),
            ("CS504", "Machine Learning Techniques", "CSE", 5, 4),
            ("EC501", "Digital Signal Processing", "ECE", 5, 4),
            ("AI301", "Deep Learning Foundations", "AIDS", 3, 4),
        ]
        subject_objs = []
        for code, name, dept, sem, credits in subjects_data:
            sb, _ = Subject.objects.get_or_create(
                code=code,
                defaults={"name": name, "department": dept, "semester": sem, "credits": credits}
            )
            subject_objs.append(sb)

        days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        saturday_schedule = [
            "Advanced Lab Practical", "Mini Project / Code Review",
            "Technical Seminar & Paper Presentation", "Aptitude & Soft Skills",
            "Department Library / Research", "Mentorship & Sports / Clubs"
        ]

        for d_idx, day in enumerate(days):
            for period in range(1, 7):
                if day == "Saturday":
                    subj_name = saturday_schedule[period - 1]
                    staff_n = "Dr. Robert Smith" if period % 2 == 0 else "Prof. Sarah Jenkins"
                else:
                    subj = subject_objs[(d_idx + period) % len(subject_objs)]
                    subj_name = subj.name
                    staff_n = "Dr. Robert Smith" if period % 2 == 0 else "Prof. Sarah Jenkins"

                for dept_code in ["CSE", "ECE", "MECH", "AIDS"]:
                    Timetable.objects.update_or_create(
                        day=day, period=period, department=dept_code, year=3, semester=5, section="A",
                        defaults={
                            "subject": subj_name,
                            "staff_name": staff_n,
                            "start_time": f"{8+period:02d}:30 AM",
                            "end_time": f"{9+period:02d}:20 AM",
                            "room_no": f"LH-{period}01" if period <= 4 else f"Lab {period}B"
                        }
                    )

        # 7. Attendance Sessions & Records
        today = timezone.now().date()
        for i in range(1, 15):
            rec_date = today - timedelta(days=i)
            for st in student_objs:
                status = "present" if (st.id + i) % 7 != 0 else "absent"
                Attendance.objects.get_or_create(
                    student=st, date=rec_date, hour=1, subject="Database Management Systems",
                    defaults={"status": status, "marked_by": "staff"}
                )

        # 8. Marks & Results
        for st in student_objs:
            for sb in subject_objs[:3]:
                Mark.objects.get_or_create(
                    student=st, subject=sb.name,
                    defaults={
                        "internal1": random.randint(38, 48),
                        "internal2": random.randint(40, 50),
                        "ca3": random.randint(42, 50),
                        "assignment": random.randint(18, 20),
                        "model_exam": random.randint(80, 96),
                        "max_marks": 100
                    }
                )
                tot = random.randint(75, 95)
                Result.objects.get_or_create(
                    student=st, subject=sb.name, semester="5",
                    defaults={
                        "internal": random.randint(35, 45),
                        "external": tot - 40,
                        "total": tot,
                        "grade": "O" if tot >= 90 else "A+",
                        "grade_point": 10.0 if tot >= 90 else 9.0,
                        "result_status": "PASS",
                        "uploaded_by": "Dr. Robert Smith"
                    }
                )

        # 9. Fees & Payments
        for st in student_objs:
            fee, _ = Fee.objects.get_or_create(
                student=st, semester=5, fee_type="Tuition & Lab Fee",
                defaults={
                    "amount_due": 45000.0,
                    "amount_paid": 45000.0 if st.is_class_rep else 25000.0,
                    "due_date": today + timedelta(days=15),
                    "fine_amount": 0.0
                }
            )
            if fee.amount_paid > 0:
                rec_num = f"REC-{timezone.now().year}-{st.id:04d}"
                PaymentTransaction.objects.get_or_create(
                    receipt_no=rec_num,
                    defaults={
                        "fee": fee,
                        "order_id": f"order_{st.id}_{random.randint(1000, 9999)}",
                        "student": st,
                        "amount": fee.amount_paid,
                        "currency": "INR",
                        "payment_id": f"pay_{generate_token()[:12]}",
                        "status": "captured",
                        "paid_at": timezone.now()
                    }
                )

        # 10. Notifications
        Notification.objects.get_or_create(
            title="Campus Placement Drive - Google & Microsoft",
            defaults={
                "message": "Eligible 3rd & 4th year CSE/ECE students must register before Nov 20th.",
                "type": "placement", "created_by": "Placement Officer", "target_role": "all"
            }
        )
        Notification.objects.get_or_create(
            title="Model Examination Schedule Released",
            defaults={
                "message": "Model examinations for Semester 5 will commence from next Monday.",
                "type": "exam", "created_by": "Controller of Examinations", "target_role": "student"
            }
        )

        # 11. Chat Groups & Messages
        cg, _ = ChatGroup.objects.get_or_create(
            name="CSE 3rd Year - Official Class Group",
            defaults={"department": "CSE", "year": 3, "section": "A"}
        )
        ChatMessage.objects.get_or_create(
            group=cg, sender_id=staff_objs[0].id, sender_role="staff",
            defaults={
                "message": "Welcome everyone. Please ensure assignment 2 is submitted by tomorrow 5 PM.",
                "message_type": "text", "is_pinned": True
            }
        )

        # 12. Library Books
        books = [
            ("978-0131103627", "The C Programming Language", "Brian Kernighan, Dennis Ritchie", "Programming", 10),
            ("978-0262033848", "Introduction to Algorithms (CLRS)", "Thomas H. Cormen", "Algorithms", 15),
            ("978-0132350884", "Clean Code", "Robert C. Martin", "Software Engineering", 8),
            ("978-0134685991", "Effective Java", "Joshua Bloch", "Java", 12),
        ]
        for isbn, title, author, cat, copies in books:
            LibraryBook.objects.get_or_create(
                isbn=isbn,
                defaults={"title": title, "author": author, "category": cat, "total_copies": copies, "available_copies": copies - 1}
            )

        # 13. Placements & Internships
        drive, _ = PlacementDrive.objects.get_or_create(
            company="Google India", role="Associate Software Engineer",
            defaults={
                "package": "18.5 LPA",
                "eligibility": "CGPA >= 8.0, No Standing Arrears",
                "drive_date": today + timedelta(days=20),
                "location": "Main Auditorium"
            }
        )
        PlacementApplication.objects.get_or_create(
            drive=drive, student=student_objs[0],
            defaults={"status": "shortlisted", "resume_url": "https://gtpc.edu/resumes/alex.pdf"}
        )

        # 14. Exam Quiz
        quiz, _ = ExamQuiz.objects.get_or_create(
            title="Database Systems Mid-Term Quiz",
            defaults={
                "subject": "Database Management Systems", "department": "CSE",
                "semester": 5, "duration_minutes": 20, "total_marks": 10, "created_by": "Dr. Robert Smith"
            }
        )
        questions = [
            ("Which normal form eliminates partial dependency?", "1NF", "2NF", "3NF", "BCNF", "B"),
            ("What does ACID stand for in databases?", "Atomicity, Consistency, Isolation, Durability", "Access, Control, Index, Data", "Auto, Cache, Insert, Delete", "Array, Column, Index, Domain", "A"),
            ("Which command is used to remove all records from a table without logging?", "DELETE", "REMOVE", "DROP", "TRUNCATE", "D"),
        ]
        for q_text, a, b, c, d, corr in questions:
            QuizQuestion.objects.get_or_create(
                quiz=quiz, question_text=q_text,
                defaults={"option_a": a, "option_b": b, "option_c": c, "option_d": d, "correct_option": corr, "marks": 2}
            )

        # 15. Hall Tickets
        for st in student_objs:
            HallTicket.objects.get_or_create(
                student=st, semester=st.semester,
                defaults={
                    "qr_token": generate_token(),
                    "schedule": [
                        {"subject": "Distributed Systems", "date": "2026-11-10", "time": "10:00 AM - 01:00 PM", "hall": "Hall 3B"},
                        {"subject": "Database Management Systems", "date": "2026-11-13", "time": "10:00 AM - 01:00 PM", "hall": "Hall 3B"},
                        {"subject": "Compiler Design", "date": "2026-11-16", "time": "10:00 AM - 01:00 PM", "hall": "Hall 3B"},
                    ]
                }
            )

        self.stdout.write(self.style.SUCCESS("All EduAttend demo data seeded successfully!"))
