import { User } from '../../types';
import { getStudentAttendance, getAttendancePercentage, useStore } from '../../store';
import { Calendar, CheckCircle, XCircle, Clock, TrendingUp, AlertTriangle } from 'lucide-react';

interface Props {
  user: User;
}

export default function MyAttendance({ user }: Props) {
  useStore(); // re-render on data change
  const attendance = getStudentAttendance(user.id);
  const percentage = getAttendancePercentage(user.id);

  const present = attendance.filter(a => a.status === 'present').length;
  const late = attendance.filter(a => a.status === 'late').length;
  const absent = attendance.filter(a => a.status === 'absent').length;

  // Group by date
  const groupedByDate: Record<string, typeof attendance> = {};
  attendance.forEach(a => {
    if (!groupedByDate[a.date]) groupedByDate[a.date] = [];
    groupedByDate[a.date].push(a);
  });

  const sortedDates = Object.keys(groupedByDate).sort().reverse();

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">My Attendance</h1>
        <p className="text-sm text-slate-500 mt-1">Track your attendance records and percentage</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="col-span-2 lg:col-span-1 bg-white rounded-2xl p-5 shadow-sm border border-slate-100 text-center">
          <div className="relative w-24 h-24 mx-auto">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r="50" fill="none" stroke="#f1f5f9" strokeWidth="8" />
              <circle
                cx="60" cy="60" r="50" fill="none"
                stroke={percentage >= 75 ? '#22c55e' : percentage >= 50 ? '#f59e0b' : '#ef4444'}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={`${(percentage / 100) * 314} 314`}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-bold text-slate-800">{percentage}%</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 mt-2">Overall Attendance</p>
          {percentage < 75 && (
            <div className="flex items-center justify-center gap-1 mt-1 text-xs text-red-500">
              <AlertTriangle size={12} /> Below 75%
            </div>
          )}
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center mx-auto mb-2">
            <Calendar size={18} className="text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-slate-800">{attendance.length}</p>
          <p className="text-xs text-slate-500">Total Classes</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center mx-auto mb-2">
            <CheckCircle size={18} className="text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-emerald-600">{present}</p>
          <p className="text-xs text-slate-500">Present</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center">
          <div className="w-10 h-10 rounded-lg bg-yellow-100 flex items-center justify-center mx-auto mb-2">
            <Clock size={18} className="text-yellow-500" />
          </div>
          <p className="text-2xl font-bold text-yellow-600">{late}</p>
          <p className="text-xs text-slate-500">Late</p>
        </div>
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 text-center hidden lg:block">
          <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center mx-auto mb-2">
            <XCircle size={18} className="text-red-500" />
          </div>
          <p className="text-2xl font-bold text-red-600">{absent}</p>
          <p className="text-xs text-slate-500">Absent</p>
        </div>
      </div>

      {/* Attendance Threshold Alert */}
      {percentage < 75 && attendance.length > 0 && (
        <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
            <div>
              <p className="text-sm font-semibold text-red-700">Low Attendance Warning</p>
              <p className="text-xs text-red-600 mt-0.5">
                Your attendance is below the minimum required 75%. You need to attend more classes to avoid detention.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Daily Records */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-blue-500" />
          <h2 className="text-lg font-semibold text-slate-800">Attendance History</h2>
        </div>
        {sortedDates.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-8">No attendance records yet</p>
        ) : (
          <div className="space-y-4">
            {sortedDates.map(date => (
              <div key={date}>
                <div className="flex items-center gap-2 mb-2">
                  <Calendar size={14} className="text-slate-400" />
                  <h3 className="text-sm font-semibold text-slate-600">
                    {new Date(date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                  </h3>
                </div>
                <div className="grid gap-2 pl-6">
                  {groupedByDate[date].map(a => (
                    <div key={a.id} className={`flex items-center justify-between p-3 rounded-xl ${
                      a.status === 'present' ? 'bg-emerald-50 border border-emerald-100' :
                      a.status === 'late' ? 'bg-yellow-50 border border-yellow-100' :
                      'bg-red-50 border border-red-100'
                    }`}>
                      <div className="flex items-center gap-2">
                        {a.status === 'present' ? <CheckCircle size={16} className="text-emerald-500" /> :
                         a.status === 'late' ? <Clock size={16} className="text-yellow-500" /> :
                         <XCircle size={16} className="text-red-500" />}
                        <span className="text-sm font-medium text-slate-700">{a.subject || 'General'}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-xs font-medium capitalize px-2 py-0.5 rounded ${
                          a.status === 'present' ? 'bg-emerald-100 text-emerald-600' :
                          a.status === 'late' ? 'bg-yellow-100 text-yellow-600' :
                          'bg-red-100 text-red-600'
                        }`}>{a.status}</span>
                        <span className="text-xs text-slate-500">{a.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
