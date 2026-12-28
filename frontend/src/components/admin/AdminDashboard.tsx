import { Users, GraduationCap, Bell, ClipboardList, TrendingUp, BookOpen } from 'lucide-react';
import StatCard from '../StatCard';
import { getUsersByRole, getAllAttendance, getAllNotifications, getAllCAMarks, getAllResults, useStore } from '../../store';

export default function AdminDashboard() {
  useStore(); // re-render on store data change
  const staff = getUsersByRole('staff');
  const students = getUsersByRole('student');
  const attendance = getAllAttendance();
  const notifications = getAllNotifications();
  const caMarks = getAllCAMarks();
  const results = getAllResults();

  const todayDate = new Date().toISOString().split('T')[0];
  const todayAttendance = attendance.filter(a => a.date === todayDate);
  const presentToday = todayAttendance.filter(a => a.status === 'present').length;

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Welcome back! Here's your institution overview.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Staff" value={staff.length} icon={Users} color="green" subtitle="Active faculty members" />
        <StatCard title="Total Students" value={students.length} icon={GraduationCap} color="blue" subtitle="Enrolled students" />
        <StatCard title="Present Today" value={presentToday} icon={ClipboardList} color="purple" subtitle={`of ${students.length} students`} />
        <StatCard title="Notifications" value={notifications.length} icon={Bell} color="orange" subtitle="Active notices" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Activity */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">System Overview</h2>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-slate-800/45 border border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-slate-100">Total Attendance Records</span>
              </div>
              <span className="text-sm font-bold text-white">{attendance.length}</span>
            </div>
            <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-slate-800/45 border border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-slate-100">CA Marks Uploaded</span>
              </div>
              <span className="text-sm font-bold text-white">{caMarks.length}</span>
            </div>
            <div className="flex items-center justify-between py-2.5 px-3 rounded-xl bg-slate-800/45 border border-white/10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-cyan-500 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4 text-white" />
                </div>
                <span className="text-sm font-medium text-slate-100">Results Published</span>
              </div>
              <span className="text-sm font-bold text-white">{results.length}</span>
            </div>
          </div>
        </div>

        {/* Department Stats */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 mb-4">
            <GraduationCap className="w-5 h-5 text-cyan-300" />
            <h2 className="text-lg font-semibold text-white">Quick Stats</h2>
          </div>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-slate-600">Student Enrollment</span>
                <span className="font-semibold text-slate-800">{students.length} students</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full" style={{ width: `${Math.min(students.length * 10, 100)}%` }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-slate-600">Staff Count</span>
                <span className="font-semibold text-slate-800">{staff.length} members</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-emerald-500 to-emerald-600 rounded-full" style={{ width: `${Math.min(staff.length * 20, 100)}%` }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1.5">
                <span className="text-slate-600">Today's Attendance Rate</span>
                <span className="font-semibold text-slate-800">{students.length > 0 ? Math.round((presentToday / students.length) * 100) : 0}%</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-purple-500 to-purple-600 rounded-full" style={{ width: `${students.length > 0 ? (presentToday / students.length) * 100 : 0}%` }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Notifications */}
      <div className="mt-6 glass-card rounded-2xl p-5">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-5 h-5 text-cyan-300" />
          <h2 className="text-lg font-semibold text-white">Recent Notifications</h2>
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-4">No notifications yet</p>
        ) : (
          <div className="space-y-2">
            {notifications.slice(-5).reverse().map(n => (
              <div key={n.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 hover:bg-slate-100 transition-colors">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${n.type === 'festival' ? 'bg-pink-100 text-pink-500' :
                  n.type === 'exam' ? 'bg-blue-100 text-blue-500' :
                    n.type === 'urgent' ? 'bg-red-100 text-red-500' :
                      'bg-slate-100 text-slate-500'
                  }`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700">{n.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5 truncate">{n.message}</p>
                </div>
                <span className="text-xs text-slate-400 shrink-0">{new Date(n.createdAt).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
