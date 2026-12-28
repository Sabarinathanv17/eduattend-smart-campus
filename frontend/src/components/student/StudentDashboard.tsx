import { useEffect, useState } from 'react';
import { CheckCircle, ClipboardList, BookOpen, Bell, BarChart3, Percent, TrendingUp, CalendarRange } from 'lucide-react';
import StatCard from '../StatCard';
import {
  getStudentAttendance, getAttendancePercentage,
  getStudentCAMarks, getStudentResults, getNotificationsForRole,
  isAttendanceWindowOpen, getAttendanceWindow, useStore
} from '../../store';
import { User } from '../../types';
import API from '../../api';

interface Props {
  user: User;
}

export default function StudentDashboard({ user }: Props) {
  useStore(); // re-render on store data change
  const [timetable, setTimetable] = useState<any[]>([]);
  const attendance = getStudentAttendance(user.id);
  const attendancePct = getAttendancePercentage(user.id);
  const caMarks = getStudentCAMarks(user.id);
  const results = getStudentResults(user.id);
  const notifications = getNotificationsForRole('student');
  const windowOpen = isAttendanceWindowOpen();
  const attendanceWindow = getAttendanceWindow();

  useEffect(() => {
    const fetchTimetable = async () => {
      try {
        const response = await API.post<any[]>('timetables/', { role: 'student', student_id: user.id });
        setTimetable(response.data);
      } catch (error) {
        console.error('Error loading timetable:', error);
      }
    };
    void fetchTimetable();
  }, [user.id]);

  const todayDate = new Date().toISOString().split('T')[0];
  const todayMarked = attendance.filter(a => a.date === todayDate);
  const totalPresent = attendance.filter(a => a.status === 'present' || a.status === 'late').length;

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-800">Student Dashboard</h1>
            {(user.is_class_rep || user.isClassRep) && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 text-slate-900 text-xs font-black shadow-md shadow-amber-500/20 border border-yellow-300">
                ⭐ CLASS REPRESENTATIVE (CR)
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 mt-1">Welcome, {user.name}! Here's your academic overview.</p>
        </div>
      </div>

      {(user.is_class_rep || user.isClassRep) && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-amber-500/15 via-purple-500/15 to-indigo-500/15 border border-amber-400/30 backdrop-blur-xl shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center text-slate-950 font-extrabold text-xl shadow-lg shadow-amber-500/30">
                ⭐
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">Class Representative Portal</h3>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Department: <span className="font-semibold">{user.department}</span> • Year: <span className="font-semibold">{user.year || '3rd'}</span> • Section: <span className="font-semibold">{user.section || 'A'}</span>
                </p>
                <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium mt-0.5">
                  Privileges: Class Announcement Broadcasting • CR Chat Channel Pinning • Attendance Co-verification
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Live Attendance Alert */}
      {windowOpen && attendanceWindow && (
        <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/25 animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-4 h-4 rounded-full bg-white"></div>
              <div className="absolute inset-0 w-4 h-4 rounded-full bg-white pulse-ring"></div>
            </div>
            <div>
              <h3 className="font-bold text-lg">🔴 Live Attendance Open!</h3>
              <p className="text-emerald-100 text-sm">Subject: {attendanceWindow.subject} • Mark your attendance now!</p>
              <p className="text-emerald-200 text-xs mt-1">Expires at: {new Date(attendanceWindow.expiresAt).toLocaleTimeString()}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Attendance %"
          value={`${attendancePct}%`}
          icon={Percent}
          color={attendancePct >= 75 ? 'green' : attendancePct >= 50 ? 'yellow' : 'red'}
          subtitle={`${totalPresent}/${attendance.length} present`}
        />
        <StatCard title="Today's Classes" value={todayMarked.length} icon={CheckCircle} color="blue" subtitle="Attendance marked" />
        <StatCard title="Subjects (CA)" value={caMarks.length} icon={BookOpen} color="purple" subtitle="Marks available" />
        <StatCard title="Notifications" value={notifications.length} icon={Bell} color="orange" subtitle="New updates" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Attendance Overview */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <ClipboardList className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">Attendance Overview</h2>
          </div>
          <div className="flex items-center justify-center mb-4">
            <div className="relative w-36 h-36">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#f1f5f9" strokeWidth="10" />
                <circle
                  cx="60" cy="60" r="50" fill="none"
                  stroke={attendancePct >= 75 ? '#22c55e' : attendancePct >= 50 ? '#f59e0b' : '#ef4444'}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={`${(attendancePct / 100) * 314} 314`}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-slate-800">{attendancePct}%</span>
                <span className="text-xs text-slate-400">Attendance</span>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2 rounded-lg bg-emerald-50">
              <p className="text-lg font-bold text-emerald-600">{attendance.filter(a => a.status === 'present').length}</p>
              <p className="text-xs text-emerald-500">Present</p>
            </div>
            <div className="p-2 rounded-lg bg-yellow-50">
              <p className="text-lg font-bold text-yellow-600">{attendance.filter(a => a.status === 'late').length}</p>
              <p className="text-xs text-yellow-500">Late</p>
            </div>
            <div className="p-2 rounded-lg bg-red-50">
              <p className="text-lg font-bold text-red-600">{attendance.filter(a => a.status === 'absent').length}</p>
              <p className="text-xs text-red-500">Absent</p>
            </div>
          </div>
        </div>

        {/* CA Marks Summary */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">CA Marks Summary</h2>
          </div>
          {caMarks.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">No CA marks available yet</p>
          ) : (
            <div className="space-y-3">
              {caMarks.map(m => (
                <div key={m.id}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{m.subject}</span>
                    <span className="font-semibold text-slate-800">{m.total}/{m.maxMarks}</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${((m.total || 0) / m.maxMarks) >= 0.75 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' :
                        ((m.total || 0) / m.maxMarks) >= 0.5 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                          'bg-gradient-to-r from-red-400 to-red-500'
                        }`}
                      style={{ width: `${((m.total || 0) / m.maxMarks) * 100}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="glass-card rounded-2xl p-5 mt-6">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <CalendarRange className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">Weekly Class Timetable</h2>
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
          <p className="text-sm text-slate-400 text-center py-4">No timetable available yet</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="text-slate-400 border-b border-white/10 text-xs uppercase tracking-wider">
                  <th className="px-3 py-2.5">Day</th>
                  <th className="px-3 py-2.5">Period 1<br/><span className="text-[10px] text-slate-500 font-normal">09:30 - 10:20</span></th>
                  <th className="px-3 py-2.5">Period 2<br/><span className="text-[10px] text-slate-500 font-normal">10:30 - 11:20</span></th>
                  <th className="px-3 py-2.5">Period 3<br/><span className="text-[10px] text-slate-500 font-normal">11:30 - 12:20</span></th>
                  <th className="px-3 py-2.5">Period 4<br/><span className="text-[10px] text-slate-500 font-normal">01:10 - 02:00</span></th>
                  <th className="px-3 py-2.5">Period 5<br/><span className="text-[10px] text-slate-500 font-normal">02:10 - 03:00</span></th>
                  <th className="px-3 py-2.5">Period 6<br/><span className="text-[10px] text-slate-500 font-normal">03:10 - 04:00</span></th>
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
                        <td colSpan={6} className="px-3 py-3 text-center text-amber-200/90 font-medium text-xs">
                          🌴 SUNDAY LEAVE / WEEKLY HOLIDAY — Campus Closed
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
                      {['period1', 'period2', 'period3', 'period4', 'period5', 'period6'].map((period) => (
                        <td key={period} className="px-3 py-3 text-slate-300 text-xs">
                          <span className="inline-block px-2 py-1 rounded-md bg-white/5 border border-white/10">
                            {row[period] || '—'}
                          </span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Results & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">Exam Results</h2>
          </div>
          {results.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">No results published yet</p>
          ) : (
            <div className="space-y-2">
              {results.map(r => (
                <div key={r.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                  <div>
                    <p className="text-sm font-medium text-slate-700">{r.subject}</p>
                    <p className="text-xs text-slate-400">{r.semester}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-800">{r.total}/140</p>
                    <span className={`text-xs font-bold ${r.grade === 'O' || r.grade === 'A+' ? 'text-emerald-600' :
                      r.grade === 'A' || r.grade === 'B+' ? 'text-blue-600' :
                        r.grade === 'F' ? 'text-red-600' : 'text-slate-600'
                      }`}>Grade: {r.grade}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <Bell className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">Recent Updates</h2>
          </div>
          {notifications.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-4">No updates</p>
          ) : (
            <div className="space-y-2">
              {[...notifications].reverse().slice(0, 5).map(n => (
                <div key={n.id} className="p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                  <p className="text-sm font-medium text-slate-700">{n.title}</p>
                  <p className="text-xs text-slate-400 mt-1 line-clamp-2">{n.message}</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-medium ${n.type === 'exam' ? 'bg-blue-50 text-blue-600' :
                    n.type === 'festival' ? 'bg-pink-50 text-pink-600' :
                      n.type === 'urgent' ? 'bg-red-50 text-red-600' :
                        'bg-slate-100 text-slate-500'
                    }`}>{n.type}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
