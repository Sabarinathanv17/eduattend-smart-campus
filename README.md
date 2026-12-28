# EduAttend — Smart Campus Complete

Full-stack college management system using React + TypeScript + Vite + Django REST Framework + MySQL.

## Modules
- Admin, Staff, Student, Parent authentication
- Departments, Staff, Students, Parents, Subjects, Timetable CRUD
- Student DOB, Gender, Class Representative
- Attendance + QR/GPS session foundation + attendance reports
- CA marks, Results, Ranking, Student Risk Insights, Smart Score
- Fees, online payment foundation, payment history, receipts, refunds, smart fee reminders
- Notifications and parent/student alerts
- Group Chat for Admin/Staff/Class Rep
- Leave / OD management
- Assignments and submissions
- Study materials
- College calendar/events
- Feedback and complaints
- Placements and internship management
- Achievements / badges
- Library books and loans
- Audit logs
- Digital Student ID
- Global search
- AI-style EduAttend assistant (rule-based DB assistant; replace with an LLM provider for generative AI)
- Admin/Staff OTP/2FA foundation
- Dark mode and PWA foundation

## Backend setup (Windows)
```bat
cd backend
py -m venv venv
venv\Scripts\activate
py -m pip install -r requirements.txt
copy .env.example .env
```
Edit `.env` and set the real MySQL password for the `attendance` database.

```bat
py manage.py makemigrations
py manage.py migrate
py manage.py check
py manage.py create_master_admin
py manage.py runserver
```

## Frontend
```bat
cd frontend
npm install
npm run dev
```

## MySQL
The project is configured for MySQL by default. Use an existing database named `attendance`. Do not drop it when it contains data.

```sql
SHOW DATABASES;
USE attendance;
SHOW TABLES;
```

## Payment
Razorpay keys go in backend `.env`. Use TEST mode first. Never expose the secret key in the frontend.

## Notes
The AI Assistant is deliberately dependency-free and rule-based so the project runs locally without an external AI provider. A real LLM provider can be plugged into the `/api/assistant/` endpoint later.
