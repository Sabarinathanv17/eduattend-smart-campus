import { useState } from 'react';
import { getAllAttendance, getUsersByRole, getUserById, useStore } from '../../store';
import { ClipboardList, Search, Calendar, CheckCircle, XCircle, Clock, Download } from 'lucide-react';

export default function AdminAttendance() {
  useStore(); // re-render on store data change
  const attendance = getAllAttendance();
  const students = getUsersByRole('student');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');

  const subjects = [...new Set(attendance.map(a => a.subject).filter(Boolean))];

  const filtered = attendance.filter(a => {
    const student = getUserById(a.studentId);
    const matchSearch = !search || (student && (
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      (student.rollNo || '').toLowerCase().includes(search.toLowerCase())
    ));
    const matchDate = !dateFilter || a.date === dateFilter;
    const matchSubject = !subjectFilter || a.subject === subjectFilter;
    return matchSearch && matchDate && matchSubject;
  }).sort((a, b) => b.date.localeCompare(a.date));

  const todayDate = new Date().toISOString().split('T')[0];
  const todayRecords = attendance.filter(a => a.date === todayDate);
  const presentToday = todayRecords.filter(a => a.status === 'present').length;

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Attendance Records</h1>
          <p className="text-sm text-slate-500 mt-1">{attendance.length} total records • {presentToday} present today</p>
        </div>
        <button className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-medium text-sm">
          <Download size={16} /> Export Report
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 text-center">
          <ClipboardList className="w-6 h-6 text-blue-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-slate-800">{attendance.length}</p>
          <p className="text-xs text-slate-500">Total Records</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 text-center">
          <CheckCircle className="w-6 h-6 text-emerald-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-emerald-600">{attendance.filter(a => a.status === 'present').length}</p>
          <p className="text-xs text-slate-500">Present</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 text-center">
          <Clock className="w-6 h-6 text-yellow-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-yellow-600">{attendance.filter(a => a.status === 'late').length}</p>
          <p className="text-xs text-slate-500">Late</p>
        </div>
        <div className="bg-white rounded-xl p-4 shadow-sm border border-slate-100 text-center">
          <XCircle className="w-6 h-6 text-red-500 mx-auto mb-1" />
          <p className="text-2xl font-bold text-red-600">{attendance.filter(a => a.status === 'absent').length}</p>
          <p className="text-xs text-slate-500">Absent</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text" placeholder="Search by student name or roll no..."
            value={search} onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
        </div>
        <div className="flex items-center gap-2 bg-white rounded-xl border border-slate-200 px-3">
          <Calendar size={16} className="text-slate-400" />
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)} className="py-2.5 text-sm focus:outline-none bg-transparent" />
        </div>
        <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)} className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">All Subjects</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Student</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Roll No</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Subject</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Date</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Time</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">No records found</td>
                </tr>
              ) : (
                filtered.map(a => {
                  const student = students.find(s => String(s.id) === String(a.studentId)) || getUserById(String(a.studentId));
                  const displayName = student?.name || (a as any).studentName || 'Unknown';
                  const displayRoll = student?.rollNo || student?.register_no || (a as any).rollNo || '-';
                  return (
                    <tr key={a.id} className="border-t border-slate-50 hover:bg-slate-50 transition-colors">
                      <td className="py-3 px-4 font-medium text-slate-700">{displayName}</td>
                      <td className="py-3 px-4 text-slate-500">{displayRoll}</td>
                      <td className="py-3 px-4 text-slate-500">{a.subject || '-'}</td>
                      <td className="py-3 px-4 text-slate-500">{new Date(a.date + 'T00:00:00').toLocaleDateString()}</td>
                      <td className="py-3 px-4 text-slate-500">{a.time}</td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium ${
                          a.status === 'present' ? 'bg-emerald-50 text-emerald-600' :
                          a.status === 'late' ? 'bg-yellow-50 text-yellow-600' :
                          'bg-red-50 text-red-600'
                        }`}>
                          {a.status === 'present' ? <CheckCircle size={12} /> :
                           a.status === 'late' ? <Clock size={12} /> : <XCircle size={12} />}
                          {a.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
