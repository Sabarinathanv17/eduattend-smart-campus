        import { useEffect, useState, type ReactNode } from 'react';
import API from '../api';
import { User, ExamQuiz, QuizQuestion, CertificateRequest, NoDuesRequest, HallTicket, DigitalID } from '../types';
import CampusChat from './CampusChat';
import {
  AlertTriangle,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  CheckCircle,
  Clock,
  Download,
  FileCheck,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  HelpCircle,
  IdCard,
  Key,
  Library,
  LockKeyhole,
  MessageCircle,
  Pin,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Trophy,
  UserCheck,
  XCircle
} from 'lucide-react';

interface Props { user: User; }

type Tab =
  | 'chat' | 'leave' | 'assignments' | 'calendar' | 'feedback' | 'placements'
  | 'library' | 'risk' | 'audit' | 'achievements' | 'attendance-security'
  | 'digital-id' | 'assistant' | 'smart-score' | 'global-search' | 'fee-reminders'
  | 'internships' | 'two-factor' | 'certificates' | 'nodues' | 'exams' | 'hall-tickets';

type Row = Record<string, any>;

export default function SmartCampusHub({ user }: Props) {
  const [tab, setTab] = useState<Tab>('chat');
  const [groups, setGroups] = useState<Row[]>([]);
  const [groupId, setGroupId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Row[]>([]);
  const [message, setMessage] = useState('');
  const [leaves, setLeaves] = useState<Row[]>([]);
  const [assignments, setAssignments] = useState<Row[]>([]);
  const [events, setEvents] = useState<Row[]>([]);
  const [feedback, setFeedback] = useState<Row[]>([]);
  const [placements, setPlacements] = useState<Row[]>([]);
  const [books, setBooks] = useState<Row[]>([]);
  const [risk, setRisk] = useState<Row | null>(null);
  const [audit, setAudit] = useState<Row[]>([]);
  const [achievements, setAchievements] = useState<Row[]>([]);
  const [sessions, setSessions] = useState<Row[]>([]);
  const [smartScore, setSmartScore] = useState<Row | null>(null);
  const [assistantQuestion, setAssistantQuestion] = useState('');
  const [assistantAnswer, setAssistantAnswer] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Record<string, Row[]>>({});
  const [feeReminders, setFeeReminders] = useState<Row[]>([]);
  const [internships, setInternships] = useState<Row[]>([]);
  const [digitalIdData, setDigitalIdData] = useState<DigitalID | null>(null);
  const [certificates, setCertificates] = useState<CertificateRequest[]>([]);
  const [nodues, setNodues] = useState<NoDuesRequest[]>([]);
  const [quizzes, setQuizzes] = useState<ExamQuiz[]>([]);
  const [activeQuiz, setActiveQuiz] = useState<ExamQuiz | null>(null);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizResult, setQuizResult] = useState<Row | null>(null);
  const [hallTicket, setHallTicket] = useState<HallTicket | null>(null);

  const [otpId, setOtpId] = useState<number | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [otpMessage, setOtpMessage] = useState('');
  const [newGroup, setNewGroup] = useState({
    name: '',
    department: user.department || '',
    year: '1',
    section: user.section || 'A',
  });

  const canChat = user.role === 'admin' || user.role === 'staff' || Boolean(user.isClassRep);

  const loadGroups = async () => {
    if (!canChat) return;
    try {
      const response = await API.get('chat/groups/', {
        params: {
          role: user.isClassRep ? 'class_rep' : user.role,
          department: user.department || '',
          year: user.year || '',
          section: user.section || '',
        },
      });
      const list = response.data || [];
      setGroups(list);
      if (!groupId && list.length) setGroupId(list[0].id);
    } catch (e) {
      console.error(e);
    }
  };

  const loadMessages = async () => {
    if (!groupId) return;
    try {
      const response = await API.get(`chat/groups/${groupId}/messages/`);
      setMessages(response.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const refreshTab = async () => {
    try {
      if (tab === 'chat') {
        await loadGroups();
        await loadMessages();
        return;
      }
      if (tab === 'attendance-security') {
        const response = await API.get('attendance/sessions/');
        setSessions(response.data || []);
        return;
      }
      if (tab === 'digital-id') {
        if (user.role === 'student') {
          const res = await API.get(`students/${user.id}/digital-id/`);
          setDigitalIdData(res.data);
        }
        return;
      }
      if (tab === 'certificates') {
        const res = await API.get('certificates/requests/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setCertificates(res.data || []);
        return;
      }
      if (tab === 'nodues') {
        const res = await API.get('nodues/requests/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setNodues(res.data || []);
        return;
      }
      if (tab === 'exams') {
        const res = await API.get('exams/quizzes/');
        setQuizzes(res.data || []);
        return;
      }
      if (tab === 'hall-tickets') {
        if (user.role === 'student') {
          const res = await API.get('hall-tickets/', { params: { student_id: user.id } });
          setHallTicket(res.data);
        }
        return;
      }
      if (tab === 'leave') {
        const res = await API.get('leave/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setLeaves(res.data || []);
        return;
      }
      if (tab === 'assignments') {
        const res = await API.get('assignments/');
        setAssignments(res.data || []);
        return;
      }
      if (tab === 'calendar') {
        const res = await API.get('calendar/');
        setEvents(res.data || []);
        return;
      }
      if (tab === 'feedback') {
        const res = await API.get('feedback/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setFeedback(res.data || []);
        return;
      }
      if (tab === 'placements') {
        const res = await API.get('placements/');
        setPlacements(res.data || []);
        return;
      }
      if (tab === 'library') {
        const res = await API.get('library/books/');
        setBooks(res.data || []);
        return;
      }
      if (tab === 'risk' && user.role === 'student') {
        const res = await API.get(`students/${user.id}/risk/`);
        setRisk(res.data);
        return;
      }
      if (tab === 'smart-score' && user.role === 'student') {
        const res = await API.get(`students/${user.id}/smart-score/`);
        setSmartScore(res.data);
        return;
      }
      if (tab === 'audit' && user.role === 'admin') {
        const res = await API.get('audit-logs/');
        setAudit(res.data || []);
        return;
      }
      if (tab === 'achievements') {
        const res = await API.get('achievements/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setAchievements(res.data || []);
        return;
      }
      if (tab === 'internships') {
        const res = await API.get('internships/', { params: user.role === 'student' ? { student_id: user.id } : {} });
        setInternships(res.data || []);
        return;
      }
      if (tab === 'fee-reminders') {
        const res = await API.get('fee-reminders/');
        setFeeReminders(res.data || []);
        return;
      }
    } catch (e) {
      console.error('Error refreshing tab:', e);
    }
  };

  useEffect(() => {
    refreshTab();
  }, [tab, groupId]);

  const sendMessage = async () => {
    if (!message.trim() || !groupId) return;
    try {
      await API.post(`chat/groups/${groupId}/messages/`, {
        sender_id: user.id,
        role: user.isClassRep ? 'class_rep' : user.role,
        message,
        message_type: 'text',
      });
      setMessage('');
      await loadMessages();
    } catch (e) {
      alert('Failed to send message.');
    }
  };

  const createGroup = async () => {
    if (!newGroup.name.trim()) return;
    try {
      await API.post('chat/groups/', {
        ...newGroup,
        role: user.role,
      });
      setNewGroup({ name: '', department: user.department || '', year: '1', section: user.section || 'A' });
      await loadGroups();
    } catch (e) {
      alert('Only Admin can create chat groups.');
    }
  };

  const askAssistant = async () => {
    if (!assistantQuestion.trim()) return;
    try {
      const res = await API.post('assistant/', {
        question: assistantQuestion,
        user_id: user.id,
        role: user.role,
        department: user.department,
      });
      setAssistantAnswer(res.data.answer || 'No response.');
    } catch (e) {
      setAssistantAnswer('Could not reach assistant service.');
    }
  };

  const runGlobalSearch = async () => {
    if (!searchQuery.trim()) return;
    try {
      const res = await API.get('search/', { params: { q: searchQuery } });
      setSearchResults(res.data || {});
    } catch (e) {
      console.error(e);
    }
  };

  const applyCertificate = async (type: string, purpose: string) => {
    try {
      await API.post('certificates/requests/', {
        student_id: user.id,
        certificate_type: type,
        purpose,
      });
      alert('Certificate requested successfully!');
      refreshTab();
    } catch (e) {
      alert('Failed to request certificate.');
    }
  };

  const applyNoDues = async (reason: string) => {
    try {
      await API.post('nodues/requests/', {
        student_id: user.id,
        reason,
      });
      alert('No-Dues clearance submitted!');
      refreshTab();
    } catch (e) {
      alert('Failed to submit No-Dues request.');
    }
  };

  const startQuiz = async (q: ExamQuiz) => {
    setActiveQuiz(q);
    setQuizResult(null);
    setQuizAnswers({});
    const res = await API.get(`exams/quizzes/${q.id}/questions/`);
    setQuizQuestions(res.data || []);
  };

  const submitQuiz = async () => {
    if (!activeQuiz) return;
    try {
      const res = await API.post(`exams/quizzes/${activeQuiz.id}/submit/`, {
        student_id: user.id,
        answers: quizAnswers,
      });
      setQuizResult(res.data);
    } catch (e) {
      alert('Failed to submit quiz.');
    }
  };

  const requestOtp = async () => {
    try {
      const res = await API.post('auth/request-otp/', { email: user.email, role: user.role });
      setOtpId(res.data.otp_id);
      setOtpMessage('OTP has been sent to your email.');
    } catch (e) {
      setOtpMessage('Failed to request OTP.');
    }
  };

  const verifyOtp = async () => {
    if (!otpId || !otpCode) return;
    try {
      await API.post('auth/verify-otp/', { otp_id: otpId, code: otpCode });
      setOtpMessage('2FA verification successful!');
    } catch (e) {
      setOtpMessage('Invalid or expired OTP.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-2xl border border-slate-800 text-white shadow-xl">
        <div>
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <GraduationCap size={24} />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Smart Campus ERP Hub</h1>
              <p className="text-xs text-slate-400 mt-0.5">Enterprise Academic & Operations Suite</p>
            </div>
          </div>
        </div>
        <button
          onClick={refreshTab}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-xl transition shadow-lg shadow-indigo-600/20 w-full sm:w-auto"
        >
          <RefreshCw size={16} /> Sync Data
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 dark:border-slate-800">
        {[
          { id: 'chat', label: 'Campus Chat', icon: MessageCircle, show: true },
          { id: 'digital-id', label: 'Digital ID', icon: IdCard, show: user.role === 'student' },
          { id: 'certificates', label: 'Certificates', icon: FileCheck, show: true },
          { id: 'nodues', label: 'No-Dues Clearance', icon: ShieldCheck, show: true },
          { id: 'exams', label: 'Online Exams', icon: Trophy, show: true },
          { id: 'hall-tickets', label: 'Hall Ticket', icon: QrCode, show: user.role === 'student' },
          { id: 'smart-score', label: 'Smart Score', icon: Trophy, show: user.role === 'student' },
          { id: 'risk', label: 'Academic Risk', icon: AlertTriangle, show: user.role === 'student' },
          { id: 'leave', label: 'Leave & OD', icon: Clock, show: true },
          { id: 'assignments', label: 'Assignments', icon: FileText, show: true },
          { id: 'placements', label: 'Placements', icon: BriefcaseBusiness, show: true },
          { id: 'internships', label: 'Internships', icon: BriefcaseBusiness, show: true },
          { id: 'library', label: 'Library', icon: Library, show: true },
          { id: 'calendar', label: 'Events Calendar', icon: CalendarDays, show: true },
          { id: 'feedback', label: 'Grievances', icon: HelpCircle, show: true },
          { id: 'assistant', label: 'AI Campus Assistant', icon: Bot, show: true },
          { id: 'global-search', label: 'Global Search', icon: Search, show: true },
          { id: 'fee-reminders', label: 'Fee Reminders', icon: AlertTriangle, show: user.role === 'admin' || user.role === 'staff' },
          { id: 'audit', label: 'Audit Logs', icon: ShieldCheck, show: user.role === 'admin' },
          { id: 'two-factor', label: '2FA Security', icon: Key, show: true },
        ].filter(t => t.show).map(t => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as Tab)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                active
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                  : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
              }`}
            >
              <Icon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Content Rendering */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm min-h-[400px]">
        {/* 1. CAMPUS CHAT */}
        {tab === 'chat' && (
          <CampusChat user={user} />
        )}

        {/* 2. DIGITAL ID */}
        {tab === 'digital-id' && (
          <div className="max-w-md mx-auto p-6 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-950 text-white border border-indigo-500/30 shadow-2xl space-y-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="font-black tracking-widest text-lg text-indigo-400 uppercase">GTPC CAMPUS ID</h3>
                <p className="text-[10px] text-slate-400">STUDENT IDENTITY CARD</p>
              </div>
              <ShieldCheck className="text-indigo-400" size={32} />
            </div>

            <div className="flex items-center gap-4">
              <div className="w-20 h-24 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-slate-400 font-bold overflow-hidden">
                {digitalIdData?.photo_url ? (
                  <img src={digitalIdData.photo_url} alt="ID" className="w-full h-full object-cover" />
                ) : (
                  user.name.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-base text-white">{user.name}</h4>
                <p className="text-xs text-indigo-300 font-mono">Reg: {digitalIdData?.register_no || user.rollNo || user.register_no}</p>
                <p className="text-xs text-slate-300">Dept: {digitalIdData?.department || user.department}</p>
                <p className="text-xs text-slate-400">Year {digitalIdData?.year || user.year} • Sec {digitalIdData?.section || user.section || 'A'}</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
              <div>
                <p className="text-[10px] text-slate-400 uppercase font-mono">Card Number</p>
                <p className="text-xs font-mono font-bold text-indigo-300">{digitalIdData?.card_number || 'DID-2026-0001'}</p>
                <p className="text-[10px] text-slate-400 mt-1 font-mono">Valid Thru: {digitalIdData?.expires_at || '2030-05-30'}</p>
              </div>
              <div className="w-16 h-16 bg-white p-1 rounded-xl flex items-center justify-center">
                <QrCode size={56} className="text-slate-900" />
              </div>
            </div>
          </div>
        )}

        {/* 3. CERTIFICATES */}
        {tab === 'certificates' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Certificate Generation & Issuance</h2>
              {user.role === 'student' && (
                <button
                  onClick={() => {
                    const type = prompt('Certificate Type (Bonafide / Study / Course Completion):', 'Bonafide Certificate');
                    const purpose = prompt('Purpose of Certificate:', 'Higher Studies / Bus Pass');
                    if (type && purpose) applyCertificate(type, purpose);
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition"
                >
                  + Request Certificate
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="p-3">Cert No</th>
                    <th className="p-3">Student</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Purpose</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Requested At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {certificates.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-slate-400">No certificate requests found.</td></tr>
                  ) : (
                    certificates.map(c => (
                      <tr key={c.id}>
                        <td className="p-3 font-mono font-bold text-indigo-600">{c.certificate_number || `CERT-${c.id}`}</td>
                        <td className="p-3 font-medium">{c.student_name} ({c.register_no})</td>
                        <td className="p-3">{c.certificate_type}</td>
                        <td className="p-3">{c.purpose}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            c.status === 'issued' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>{c.status.toUpperCase()}</span>
                        </td>
                        <td className="p-3">{new Date(c.requested_at).toLocaleDateString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 4. NO-DUES CLEARANCE */}
        {tab === 'nodues' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">No-Dues Multi-Department Clearance</h2>
              {user.role === 'student' && (
                <button
                  onClick={() => {
                    const reason = prompt('Reason for No-Dues Clearance:', 'Semester Examination Clearance');
                    if (reason) applyNoDues(reason);
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition"
                >
                  + Apply No-Dues
                </button>
              )}
            </div>

            <div className="space-y-3">
              {nodues.map(nd => (
                <div key={nd.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3 bg-slate-50/50 dark:bg-slate-950/50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 dark:text-white">{nd.student_name} ({nd.register_no}) - {nd.department}</h4>
                      <p className="text-xs text-slate-500">{nd.reason}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      nd.overall_status === 'cleared' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      Overall: {nd.overall_status.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 text-center text-xs">
                    {[
                      { label: 'Library', status: nd.library_status },
                      { label: 'Accounts / Fees', status: nd.fees_status },
                      { label: 'Hostel', status: nd.hostel_status },
                      { label: 'Transport', status: nd.transport_status },
                      { label: 'Department', status: nd.department_status },
                      { label: 'Admin Office', status: nd.admin_status },
                    ].map(dep => (
                      <div key={dep.label} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <p className="font-medium text-slate-500 text-[10px]">{dep.label}</p>
                        <p className={`font-bold capitalize text-xs mt-1 ${
                          dep.status === 'cleared' ? 'text-emerald-600' : 'text-amber-600'
                        }`}>{dep.status}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. ONLINE EXAMS */}
        {tab === 'exams' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100">Online Examination & Quizzes</h2>
            {!activeQuiz ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {quizzes.map(q => (
                  <div key={q.id} className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 bg-white dark:bg-slate-900 shadow-sm">
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{q.title}</h3>
                    <p className="text-xs text-slate-500">{q.subject} • {q.department} • Semester {q.semester}</p>
                    <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Duration: {q.duration_minutes} Mins</span>
                      <span>Total Marks: {q.total_marks}</span>
                    </div>
                    <button
                      onClick={() => startQuiz(q)}
                      className="w-full py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500 transition"
                    >
                      Start Examination
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="font-bold text-base text-slate-900 dark:text-white">{activeQuiz.title}</h3>
                    <p className="text-xs text-slate-500">Duration: {activeQuiz.duration_minutes} Mins</p>
                  </div>
                  <button
                    onClick={() => setActiveQuiz(null)}
                    className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-white"
                  >
                    Cancel / Back
                  </button>
                </div>

                {quizResult ? (
                  <div className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-center space-y-2">
                    <CheckCircle className="mx-auto text-emerald-600" size={40} />
                    <h4 className="font-bold text-lg text-emerald-900 dark:text-emerald-200">Exam Submitted Successfully!</h4>
                    <p className="text-sm text-emerald-800 dark:text-emerald-300">
                      Score: {quizResult.score} Marks ({quizResult.correct} / {quizResult.total} Correct)
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {quizQuestions.map((qq, idx) => (
                      <div key={qq.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50 dark:bg-slate-950">
                        <p className="font-bold text-sm text-slate-900 dark:text-white">Q{idx + 1}. {qq.question_text}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                          {[
                            { key: 'A', text: qq.option_a },
                            { key: 'B', text: qq.option_b },
                            { key: 'C', text: qq.option_c },
                            { key: 'D', text: qq.option_d },
                          ].map(opt => (
                            <button
                              key={opt.key}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [String(qq.id)]: opt.key })}
                              className={`p-2.5 rounded-xl border text-xs text-left font-medium transition ${
                                quizAnswers[String(qq.id)] === opt.key
                                  ? 'bg-indigo-600 text-white border-indigo-600 font-bold'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                              }`}
                            >
                              <span className="font-bold mr-2">{opt.key}.</span> {opt.text}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                    <button
                      onClick={submitQuiz}
                      className="w-full py-2.5 bg-emerald-600 text-white font-bold text-sm rounded-xl hover:bg-emerald-500 transition"
                    >
                      Submit Exam Answers
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 6. HALL TICKETS */}
        {tab === 'hall-tickets' && hallTicket && (
          <div className="max-w-xl mx-auto p-6 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-4 shadow-xl">
            <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">GOVERNMENT POLYTECHNIC COLLEGE</h3>
              <p className="text-xs font-semibold text-indigo-600 uppercase">SEMESTER EXAMINATION HALL TICKET</p>
            </div>

            <div className="flex items-center justify-between text-xs">
              <div className="space-y-1">
                <p><span className="text-slate-500">Student Name:</span> <strong className="text-slate-900 dark:text-white">{hallTicket.student_name}</strong></p>
                <p><span className="text-slate-500">Register No:</span> <strong className="text-indigo-600">{hallTicket.register_no}</strong></p>
                <p><span className="text-slate-500">Department:</span> <strong>{hallTicket.department}</strong></p>
                <p><span className="text-slate-500">Semester:</span> <strong>{hallTicket.semester}</strong></p>
              </div>
              <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl flex items-center justify-center">
                <QrCode size={52} className="text-slate-800 dark:text-slate-200" />
              </div>
            </div>

            <table className="w-full text-xs text-left border border-slate-200 dark:border-slate-800 mt-2">
              <thead className="bg-slate-100 dark:bg-slate-800">
                <tr>
                  <th className="p-2">Subject</th>
                  <th className="p-2">Date</th>
                  <th className="p-2">Time</th>
                  <th className="p-2">Hall</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {hallTicket.schedule.map((s, i) => (
                  <tr key={i}>
                    <td className="p-2 font-medium">{s.subject}</td>
                    <td className="p-2">{s.date}</td>
                    <td className="p-2">{s.time}</td>
                    <td className="p-2 font-bold">{s.hall}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. SMART SCORE & RISK */}
        {(tab === 'smart-score' || tab === 'risk') && (
          <div className="max-w-lg mx-auto space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">Smart Academic Performance Score</h3>
            {smartScore && (
              <div className="p-6 rounded-2xl bg-gradient-to-br from-indigo-900 to-slate-900 text-white space-y-4 shadow-xl border border-indigo-500/20">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-indigo-300 font-bold uppercase">Weighted Index (0-100)</p>
                    <h2 className="text-4xl font-black">{smartScore.smartScore} / 100</h2>
                    <p className="text-xs text-emerald-400 font-semibold mt-1">{smartScore.band}</p>
                  </div>
                  <Trophy size={48} className="text-amber-400" />
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs pt-4 border-t border-white/10">
                  <div className="p-2.5 rounded-xl bg-white/5">
                    <p className="text-slate-400">Attendance ({smartScore.presentSessions}/{smartScore.totalSessions})</p>
                    <p className="text-sm font-bold text-white">{smartScore.attendancePct}%</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5">
                    <p className="text-slate-400">Semester GPA</p>
                    <p className="text-sm font-bold text-white">{smartScore.gpa}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5">
                    <p className="text-slate-400">Risk Assessment</p>
                    <p className={`text-sm font-bold ${
                      smartScore.risk === 'HIGH' ? 'text-red-400' : smartScore.risk === 'MEDIUM' ? 'text-amber-400' : 'text-emerald-400'
                    }`}>{smartScore.risk}</p>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white/5">
                    <p className="text-slate-400">Pending Fees</p>
                    <p className="text-sm font-bold text-white">₹{smartScore.pendingFees}</p>
                  </div>
                </div>

                <p className="text-xs text-indigo-200 italic pt-2">{smartScore.recommendation}</p>
              </div>
            )}
          </div>
        )}

        {/* 8. AI ASSISTANT */}
        {tab === 'assistant' && (
          <div className="max-w-xl mx-auto space-y-4">
            <div className="flex items-center gap-3">
              <Bot className="text-indigo-600" size={32} />
              <div>
                <h3 className="font-bold text-lg text-slate-800 dark:text-slate-100">Deterministic Campus AI Assistant</h3>
                <p className="text-xs text-slate-500">Ask about attendance percentage, pending fees, GPA, timetable, or risk</p>
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ask e.g. What is my attendance percentage? / Any pending fees?"
                value={assistantQuestion}
                onChange={e => setAssistantQuestion(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && askAssistant()}
                className="flex-1 text-sm p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
              <button
                onClick={askAssistant}
                className="px-5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-500 transition shadow-lg shadow-indigo-600/20"
              >
                Ask
              </button>
            </div>

            {assistantAnswer && (
              <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-sm text-indigo-900 dark:text-indigo-200 leading-relaxed">
                {assistantAnswer}
              </div>
            )}
          </div>
        )}

        {/* 9. GLOBAL SEARCH */}
        {tab === 'global-search' && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Search across students, staff, departments, subjects, calendar events..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && runGlobalSearch()}
                className="flex-1 text-sm p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
              />
              <button
                onClick={runGlobalSearch}
                className="px-5 bg-indigo-600 text-white font-bold text-sm rounded-xl hover:bg-indigo-500 transition"
              >
                Search
              </button>
            </div>

            {Object.keys(searchResults).length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                {Object.entries(searchResults).map(([section, items]) => (
                  <div key={section} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
                    <h4 className="font-bold text-xs uppercase text-indigo-600">{section} ({items.length})</h4>
                    <div className="space-y-1 max-h-48 overflow-y-auto">
                      {items.map((it, idx) => (
                        <p key={idx} className="text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium">
                          {it.name || it.title || it.code}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 10. 2FA SECURITY */}
        {tab === 'two-factor' && (
          <div className="max-w-md mx-auto p-6 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-4 text-center">
            <Key className="mx-auto text-indigo-600" size={40} />
            <h3 className="font-bold text-lg text-slate-900 dark:text-white">Two-Factor Authentication (2FA)</h3>
            <p className="text-xs text-slate-500">Secure your session with time-based One-Time Password verification</p>

            <button
              onClick={requestOtp}
              className="w-full py-2 bg-indigo-600 text-white font-bold text-xs rounded-xl hover:bg-indigo-500 transition"
            >
              Request 2FA OTP Code
            </button>

            {otpId && (
              <div className="space-y-2 pt-2">
                <input
                  type="text"
                  placeholder="Enter 6-digit OTP"
                  value={otpCode}
                  onChange={e => setOtpCode(e.target.value)}
                  className="w-full text-center text-lg tracking-widest font-mono p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <button
                  onClick={verifyOtp}
                  className="w-full py-2 bg-emerald-600 text-white font-bold text-xs rounded-xl hover:bg-emerald-500 transition"
                >
                  Verify OTP
                </button>
              </div>
            )}

            {otpMessage && (
              <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mt-2">{otpMessage}</p>
            )}
          </div>
        )}

        {/* 11. AUDIT LOGS */}
        {tab === 'audit' && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100">System Security Audit Logs</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  <tr>
                    <th className="p-2.5">Time</th>
                    <th className="p-2.5">Actor</th>
                    <th className="p-2.5">Action</th>
                    <th className="p-2.5">Entity</th>
                    <th className="p-2.5">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {audit.map(a => (
                    <tr key={a.id}>
                      <td className="p-2.5">{new Date(a.created_at).toLocaleString()}</td>
                      <td className="p-2.5 font-bold capitalize">{a.actor_role}</td>
                      <td className="p-2.5 font-mono">{a.action}</td>
                      <td className="p-2.5">{a.entity}</td>
                      <td className="p-2.5 font-mono text-slate-400">{a.ip_address || '127.0.0.1'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
