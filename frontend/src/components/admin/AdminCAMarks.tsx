import { useState } from 'react';
import { getAllCAMarks, getUserById } from '../../store';
import { BookOpen, Search } from 'lucide-react';

export default function AdminCAMarks() {
  const marks = getAllCAMarks();
  const [search, setSearch] = useState('');

  const filtered = marks.filter(m => {
    const student = getUserById(m.studentId);
    return !search || (student && (
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      (student.rollNo || '').toLowerCase().includes(search.toLowerCase()) ||
      m.subject.toLowerCase().includes(search.toLowerCase())
    ));
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">CA Marks Overview</h1>
        <p className="text-sm text-slate-500 mt-1">{marks.length} records</p>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input type="text" placeholder="Search by student name, roll no or subject..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Student</th>
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Subject</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">CA-1</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">CA-2</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">CA-3</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">Asgn</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">Total</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">%</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-8 text-slate-400">No records found</td></tr>
              ) : (
                filtered.map(m => {
                  const student = getUserById(m.studentId);
                  const pct = Math.round(((m.total || 0) / m.maxMarks) * 100);
                  return (
                    <tr key={m.id} className="border-t border-slate-50 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-700">{student?.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-400">{student?.rollNo}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{m.subject}</td>
                      <td className="py-3 px-4 text-center text-slate-600">{m.ca1 ?? '-'}/25</td>
                      <td className="py-3 px-4 text-center text-slate-600">{m.ca2 ?? '-'}/25</td>
                      <td className="py-3 px-4 text-center text-slate-600">{m.ca3 ?? '-'}/25</td>
                      <td className="py-3 px-4 text-center text-slate-600">{m.assignment ?? '-'}/25</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">{m.total}/{m.maxMarks}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                          pct >= 75 ? 'bg-emerald-50 text-emerald-600' : pct >= 50 ? 'bg-yellow-50 text-yellow-600' : 'bg-red-50 text-red-600'
                        }`}>{pct}%</span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {marks.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl shadow-sm mt-4">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">No CA marks uploaded yet</p>
        </div>
      )}
    </div>
  );
}
