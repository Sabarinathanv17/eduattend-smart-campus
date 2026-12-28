export type Role = 'admin' | 'staff' | 'student' | 'parent';

export interface User {
  id: string;
  name: string;
  email: string;
  register_no?: string;
  department: string;
  year?: string | number;
  semester?: string | number;
  role: 'admin' | 'staff' | 'student' | 'parent';
  password?: string;
  rollNo?: string;
  section?: string;
  phone?: string;
  dateOfBirth?: string;
  gender?: 'Male' | 'Female' | 'Other' | '';
  isClassRep?: boolean;
  is_class_rep?: boolean;
  isActive?: boolean;
  is_active?: boolean;
  designation?: string;
  createdAt?: string;
  staffId?: string;
  staff_id?: string;
  studentId?: string;
  student_id?: string;
  studentName?: string;
  student_name?: string;
  relationship?: string;
  photo?: string | null;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName?: string;
  registerNo?: string;
  date: string;
  time: string;
  status: 'present' | 'absent' | 'late';
  markedBy: 'self' | 'staff';
  subject?: string;
}

export interface CAMark {
  id: string;
  studentId: string;
  studentName?: string;
  registerNo?: string;
  subject: string;
  ca1: number | null;
  ca2: number | null;
  ca3: number | null;
  assignment: number | null;
  total: number | null;
  maxMarks: number;
  uploadedBy: string;
  uploadedAt: string;
}

export interface Result {
  id: string;
  studentId: string;
  studentName?: string;
  registerNo?: string;
  subject: string;
  internal: number | null;
  external: number | null;
  total: number | null;
  grade: string;
  semester: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface StudentRanking {
  studentId: string;
  name: string;
  rollNo?: string;
  department?: string;
  score: number;
  rank: number;
}

export interface Fee {
  id: string;
  studentId: string;
  studentName: string;
  rollNo: string;
  semester: number;
  feeType?: string;
  amountDue: number;
  amountPaid: number;
  dueDate?: string;
  fineAmount: number;
  fineReason?: string;
  pendingAmount?: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'festival' | 'exam' | 'general' | 'urgent' | 'placement' | 'fee';
  createdBy: string;
  createdByRole: Role;
  createdAt: string;
  targetRole: 'all' | 'students' | 'staff' | 'parents';
  department?: string;
  targetYear?: number;
}

export interface AttendanceWindow {
  id?: number | string;
  isOpen?: boolean;
  is_open?: boolean;
  subject: string;
  openedBy?: string;
  opened_by?: string;
  openedAt?: string;
  opened_at?: string;
  expiresAt: string;
  expires_at?: string;
  department?: string;
  year?: string | number;
  semester?: string | number;
  section?: string;
  latitude?: number | null;
  longitude?: number | null;
  radius?: number;
  qr_token?: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  hod?: string;
  description?: string;
  is_active: boolean;
}

export interface Subject {
  id: number;
  name: string;
  code: string;
  department: string;
  semester: number;
  credits: number;
  is_active: boolean;
}

export interface TimetableEntry {
  id: number;
  department: string;
  year: number;
  semester: number;
  section: string;
  day: string;
  period: number;
  subject: string;
  staff_name?: string;
  room_no?: string;
  start_time: string;
  end_time: string;
}

export interface PaymentTransaction {
  id: number;
  fee_id: number;
  student_id: number;
  student_name: string;
  register_no: string;
  amount: number;
  currency: string;
  order_id: string;
  payment_id: string;
  status: string;
  receipt_no: string;
  paid_at?: string;
  created_at: string;
}

export interface CertificateRequest {
  id: number;
  student_id: number;
  student_name: string;
  register_no: string;
  department: string;
  certificate_type: string;
  purpose: string;
  status: 'pending' | 'approved' | 'rejected' | 'issued';
  certificate_number?: string;
  requested_at: string;
  issued_at?: string;
  remarks?: string;
}

export interface NoDuesRequest {
  id: number;
  student_id: number;
  student_name: string;
  register_no: string;
  department: string;
  reason: string;
  library_status: 'pending' | 'cleared' | 'rejected';
  fees_status: 'pending' | 'cleared' | 'rejected';
  hostel_status: 'pending' | 'cleared' | 'rejected';
  transport_status: 'pending' | 'cleared' | 'rejected';
  department_status: 'pending' | 'cleared' | 'rejected';
  admin_status: 'pending' | 'cleared' | 'rejected';
  overall_status: 'in_review' | 'cleared' | 'rejected';
  created_at: string;
}

export interface ExamQuiz {
  id: number;
  title: string;
  subject: string;
  department: string;
  semester: number;
  duration_minutes: number;
  total_marks: number;
  question_count?: number;
  created_by: string;
  is_active: boolean;
}

export interface QuizQuestion {
  id: number;
  quiz: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: string;
  marks: number;
  difficulty: string;
}

export interface HallTicket {
  id: number;
  student_id: number;
  student_name: string;
  register_no: string;
  department: string;
  semester: number;
  qr_token: string;
  schedule: Array<{
    subject: string;
    date: string;
    time: string;
    hall: string;
  }>;
  photo_url?: string;
}

export interface DigitalID {
  id: number;
  student_id: number;
  student_name: string;
  register_no: string;
  department: string;
  year: number;
  section: string;
  card_number: string;
  qr_token: string;
  issued_date: string;
  expires_at: string;
  photo_url?: string;
}

export interface PlacementDrive {
  id: number;
  company: string;
  role: string;
  package: string;
  eligibility: string;
  drive_date: string;
  location: string;
  status: string;
}

export interface PlacementApplication {
  id: number;
  drive: number;
  company: string;
  role_name: string;
  student_id: number;
  student_name: string;
  resume_url: string;
  status: 'applied' | 'shortlisted' | 'selected' | 'rejected';
  created_at: string;
}

export interface LibraryBook {
  id: number;
  isbn: string;
  title: string;
  author: string;
  category: string;
  total_copies: number;
  available_copies: number;
}

export interface LibraryLoan {
  id: number;
  book: number;
  book_title: string;
  student: number;
  student_name: string;
  issued_at: string;
  due_date: string;
  returned_at?: string;
  status: 'issued' | 'returned' | 'overdue';
  fine_amount: number;
}

export interface AuditLog {
  id: number;
  actor_id?: number;
  actor_role: string;
  action: string;
  entity: string;
  entity_id?: number;
  details: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
}

export interface SmartScore {
  studentId: number;
  name: string;
  rollNo: string;
  department: string;
  totalSessions: number;
  presentSessions: number;
  attendancePct: number;
  averageMarks: number;
  resultAverage: number;
  gpa: number;
  pendingFees: number;
  risk: 'HIGH' | 'MEDIUM' | 'LOW';
  smartScore: number;
  band: string;
  recommendation: string;
}

export interface ChatGroup {
  id: number;
  name: string;
  department?: string;
  year?: number;
  section?: string;
  group_type?: 'students_only' | 'coordination' | 'general' | string;
  description?: string;
  is_active?: boolean;
  message_count?: number;
  created_at?: string;
}

export interface ChatMessage {
  id: number;
  group: number;
  sender_id: number;
  sender_name?: string;
  display_sender?: string;
  sender_role: 'admin' | 'staff' | 'student' | 'class_rep' | string;
  sender_photo?: string;
  message: string;
  message_type: 'text' | 'image' | 'file';
  file_url?: string;
  file_name?: string;
  is_pinned?: boolean;
  created_at: string;
}

export interface TeamMember {
  id: number;
  team: number;
  student: number;
  student_name?: string;
  register_no?: string;
  department?: string;
  added_by: string;
  added_at: string;
}

export interface CompetitionTeam {
  id: number;
  competition: number;
  team_name: string;
  captain: number | null;
  captain_name?: string;
  status: 'forming' | 'ready' | 'competing' | 'disqualified';
  result_position?: string;
  remarks?: string;
  members?: TeamMember[];
  member_count?: number;
  created_by?: string;
  created_at: string;
}

export interface EventRegistration {
  id: number;
  competition: number;
  competition_name?: string;
  participation_type?: 'individual' | 'group';
  student: number;
  student_name?: string;
  register_no?: string;
  department?: string;
  year?: number;
  section?: string;
  team_name?: string;
  status: 'pending' | 'approved' | 'rejected' | 'withdrawn';
  remarks?: string;
  registered_at: string;
  reviewed_at?: string;
  reviewed_by?: string;
}

export interface Competition {
  id: number;
  event: number;
  event_title?: string;
  event_date?: string;
  name: string;
  description?: string;
  participation_type: 'individual' | 'group';
  min_team_size: number;
  max_team_size: number;
  max_participants: number;
  prize_details?: string;
  eligibility_criteria?: string;
  registration_open: boolean;
  result_summary?: string;
  winner_info?: string;
  registrations?: EventRegistration[];
  teams?: CompetitionTeam[];
  registration_count?: number;
  approved_count?: number;
  created_at: string;
}

export interface CollegeEvent {
  id: number;
  title: string;
  description?: string;
  event_type: 'cultural' | 'technical' | 'sports' | 'academic' | 'workshop' | 'other';
  venue: string;
  event_date: string;
  registration_deadline?: string | null;
  status: 'draft' | 'upcoming' | 'active' | 'ongoing' | 'completed' | 'cancelled';
  department?: string;
  organizer?: string;
  banner_url?: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  competitions?: Competition[];
  competition_count?: number;
}

export const COLLEGE_CONFIG = {
  name: 'GTPC College',
  defaultLatitude: 13.0827,
  defaultLongitude: 80.2707,
  defaultRadius: 100,
};

