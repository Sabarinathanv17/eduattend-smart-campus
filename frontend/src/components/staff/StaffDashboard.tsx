import { useState, useEffect } from 'react';
import { GraduationCap, ClipboardList, BookOpen, Bell, Clock, Plus, Edit2 } from 'lucide-react';
import StatCard from '../StatCard';
import { getStudentsForUser, getAllAttendance, getNotificationsForRole, isAttendanceWindowOpen, getAttendanceWindow, useStore } from '../../store';
import { User } from '../../types';
import API from '../../api';
import Modal from '../Modal';

interface Props {
  user: User;
}

/** Maps attendance status to a Tailwind background color class. */
function statusColor(status: string): string {
  switch (status) {
    case 'present':
      return 'bg-emerald-500';
    case 'late':
      return 'bg-yellow-500';
    default:
      return 'bg-red-500';
  }
}

/** Get today's date in YYYY-MM-DD format. */
function getTodayDate(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function StaffDashboard({ user }: Props) {
  useStore(); // re-render on store data change
  const [timetable, setTimetable] = useState<Record<string, any>[]>([]);
  const [showTimetableModal, setShowTimetableModal] = useState(false);
  const [editingTimetable, setEditingTimetable] = useState<any | null>(null);
  const [timetableForm, setTimetableForm] = useState({
    day: 'Monday',
    year: '2',
    semester: '3',
    section: 'A',
    period1: '',
    period2: '',
    period3: '',
    period4: '',
    period5: '',
    period6: '',
  });
  const students = getStudentsForUser(user);
  const attendance = getAllAttendance();
  const notifications = getNotificationsForRole('staff');
  const windowOpen = isAttendanceWindowOpen();
  const attendanceWindow = getAttendanceWindow();

  const todayDate = getTodayDate();
  const departmentStudentIds = new Set(students.map(student => student.id));
  const todayAttendance = attendance.filter(a => a.date === todayDate && departmentStudentIds.has(a.studentId));

  useEffect(() => {
    const loadTimetable = async () => {
      try {
        const response = await API.post<any[]>('timetables/', { role: 'staff', staff_id: user.id });
        setTimetable(response.data);
      } catch (error) {
        console.error('Error loading timetable:', error);
      }
    };
    void loadTimetable();
  }, [user.id]);

  const openAddTimetable = () => {
    setEditingTimetable(null);
    setTimetableForm({ day: 'Monday', year: '2', semester: '3', section: 'A', period1: '', period2: '', period3: '', period4: '', period5: '', period6: '' });
    setShowTimetableModal(true);
  };

  const openEditTimetable = (row: any) => {
    setEditingTimetable(row);
    setTimetableForm({
      day: row.day || 'Monday',
      year: String(row.year || ''),
      semester: String(row.semester || ''),
      section: row.section || 'A',
      period1: row.period1 || '',
      period2: row.period2 || '',
      period3: row.period3 || '',
      period4: row.period4 || '',
      period5: row.period5 || '',
      period6: row.period6 || '',
    });
    setShowTimetableModal(true);
  };

  const handleTimetableSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        id: editingTimetable?.id,
        department: user.department,
        year: timetableForm.year,
        semester: timetableForm.semester,
        section: timetableForm.section,
        day: timetableForm.day,
        period1: timetableForm.period1,
        period2: timetableForm.period2,
        period3: timetableForm.period3,
        period4: timetableForm.period4,
        period5: timetableForm.period5,
        period6: timetableForm.period6,
      };
      await API.post('timetables/add/', payload);
      const response = await API.post<any[]>('timetables/', { role: 'staff', staff_id: user.id });
      setTimetable(response.data);
      setShowTimetableModal(false);
    } catch (error) {
      console.error('Error saving timetable:', error);
      alert('Could not save timetable');
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Staff Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">Welcome, {user.name}! Manage your classes.</p>
        </div>
        <button onClick={openAddTimetable} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-emerald-500 text-white shadow-sm">
          <Plus size={16} /> Add Timetable
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Students" value={students.length} icon={GraduationCap} color="blue" subtitle="In your department" />
        <StatCard title="Today's Attendance" value={todayAttendance.length} icon={ClipboardList} color="green" subtitle="Marked today" />
        <StatCard title="Notifications" value={notifications.length} icon={Bell} color="orange" subtitle="Active notices" />
        <StatCard title="Attendance Window" value={windowOpen ? 'OPEN' : 'CLOSED'} icon={Clock} color={windowOpen ? 'green' : 'red'} subtitle={windowOpen && attendanceWindow ? `${attendanceWindow.subject}` : 'No active session'} />
      </div>

      {/* Live Attendance Status */}
      <div className="glass-card rounded-2xl p-5 mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-cyan-300" />
          <h2 className="text-lg font-semibold text-white">Attendance Session</h2>
        </div>
        {windowOpen && attendanceWindow ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
                <div className="absolute inset-0 w-3 h-3 rounded-full bg-emerald-500 pulse-ring"></div>
              </div>
              <div>
                <p className="font-semibold text-emerald-700">Live Session Active</p>
                <p className="text-sm text-emerald-600">Subject: {attendanceWindow.subject}</p>
                <p className="text-xs text-emerald-500 mt-1">Expires at: {new Date(attendanceWindow.expiresAt).toLocaleTimeString()}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <p className="text-sm text-slate-500">No active attendance session. Go to the Attendance tab to open a session.</p>
          </div>
        )}
      </div>

      <div className="glass-card rounded-2xl p-5 mb-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Department Weekly Timetable</h2>
            <p className="text-sm text-slate-300">Daily academic timetable (Monday–Saturday with Sunday Leave)</p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/30 font-medium">
              Sat: Rotational Day Order
            </span>
            <span className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/30 font-medium">
              Sun: Leave
            </span>
          </div>
        </div>
        {timetable.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No timetable rows yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-white/10 text-xs uppercase tracking-wider">
                  <th className="px-3 py-2.5">Day</th>
                  <th className="px-3 py-2.5">Year</th>
                  <th className="px-3 py-2.5">Sem</th>
                  <th className="px-3 py-2.5">Section</th>
                  <th className="px-3 py-2.5">Periods (1–6)</th>
                  <th className="px-3 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {timetable.map((row) => {
                  const isSunday = row.day === 'Sunday' || row.is_holiday;
                  const isSaturday = row.day === 'Saturday' || row.is_random_day_order;

                  if (isSunday) {
                    return (
                      <tr key={row.id} className="bg-amber-500/10 border-t border-amber-500/20">
                        <td className="px-3 py-3 font-semibold text-amber-300 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                          Sunday
                        </td>
                        <td className="px-3 py-3 text-slate-400">{row.year}</td>
                        <td className="px-3 py-3 text-slate-400">{row.semester}</td>
                        <td className="px-3 py-3 text-slate-400">{row.section}</td>
                        <td className="px-3 py-3 text-amber-200/90 font-medium text-xs">
                          🌴 SUNDAY LEAVE / WEEKLY HOLIDAY — Campus Closed
                        </td>
                        <td className="px-3 py-3 text-right">
                          <span className="text-[11px] text-slate-500 italic">Off</span>
                        </td>
                      </tr>
                    );
                  }

                  return (
                    <tr
                      key={row.id}
                      className={`hover:bg-white/5 transition-colors ${
                        isSaturday ? 'bg-purple-500/5' : ''
                      }`}
                    >
                      <td className="px-3 py-3 font-medium text-slate-200 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {row.day}
                          {isSaturday && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-purple-500/30 text-purple-200 border border-purple-400/40">
                              Day Order
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-slate-300">{row.year}</td>
                      <td className="px-3 py-3 text-slate-300">{row.semester}</td>
                      <td className="px-3 py-3 text-slate-300">{row.section}</td>
                      <td className="px-3 py-3 text-slate-300 text-xs">
                        {[row.period1, row.period2, row.period3, row.period4, row.period5, row.period6]
                          .filter(Boolean)
                          .join(' • ') || '—'}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          onClick={() => openEditTimetable(row)}
                          className="p-1.5 rounded-lg hover:bg-blue-500/20 text-cyan-300 transition"
                          title="Edit Day Schedule"
                        >
                          <Edit2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Today's Log */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <BookOpen className="w-5 h-5 text-cyan-300" />
          <h2 className="text-lg font-semibold text-white">Today's Attendance Log</h2>
        </div>
        {todayAttendance.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No attendance records for today</p>
        ) : (
          <div className="space-y-2">
            {todayAttendance.map(a => {
              const student = students.find(s => s.id === a.studentId);
              return (
                <div key={a.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-slate-50">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${statusColor(a.status)}`}></div>
                    <div>
                      <span className="text-sm font-medium text-slate-700">{student?.name || 'Unknown student'}</span>
                      <span className="ml-2 text-xs text-slate-400">{student?.rollNo || student?.register_no || '-'}</span>
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full font-medium ${a.status === 'present' ? 'bg-emerald-100 text-emerald-700' :
                    a.status === 'late' ? 'bg-yellow-100 text-yellow-700' :
                      'bg-red-100 text-red-700'
                    }`}>
                    {a.status.toUpperCase()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <Modal isOpen={showTimetableModal} onClose={() => setShowTimetableModal(false)} title={editingTimetable ? `Edit ${timetableForm.day} Timetable` : 'Add Timetable'}>
        <form onSubmit={handleTimetableSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Day of Week</label>
              <select
                value={timetableForm.day}
                onChange={(e) => setTimetableForm({ ...timetableForm, day: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-800"
              >
                <option value="Monday">Monday (Regular)</option>
                <option value="Tuesday">Tuesday (Regular)</option>
                <option value="Wednesday">Wednesday (Regular)</option>
                <option value="Thursday">Thursday (Regular)</option>
                <option value="Friday">Friday (Regular)</option>
                <option value="Saturday">Saturday (Rotational / Day Order)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Section</label>
              <input type="text" value={timetableForm.section} onChange={(e) => setTimetableForm({ ...timetableForm, section: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
              <input type="text" value={timetableForm.year} onChange={(e) => setTimetableForm({ ...timetableForm, year: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
              <input type="text" value={timetableForm.semester} onChange={(e) => setTimetableForm({ ...timetableForm, semester: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {['period1', 'period2', 'period3', 'period4', 'period5', 'period6'].map((period, index) => (
              <div key={period}>
                <label className="block text-xs font-medium text-slate-600 mb-1">Period {index + 1}</label>
                <input
                  type="text"
                  value={timetableForm[period as keyof typeof timetableForm]}
                  onChange={(e) => setTimetableForm({ ...timetableForm, [period]: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  placeholder={`Subject ${index + 1}`}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowTimetableModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-medium">Save Timetable</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
