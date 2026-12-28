import { useState } from 'react';
import { getAllResults, getUserById } from '../../store';
import { BarChart3, Search, Award } from 'lucide-react';

export default function AdminResults() {
  const results = getAllResults();
  const [search, setSearch] = useState('');

  const filtered = results.filter(r => {
    const student = getUserById(r.studentId);
    return !search || (student && (
      student.name.toLowerCase().includes(search.toLowerCase()) ||
      (student.rollNo || '').toLowerCase().includes(search.toLowerCase()) ||
      r.subject.toLowerCase().includes(search.toLowerCase())
    ));
  });

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Results Overview</h1>
        <p className="text-sm text-slate-500 mt-1">{results.length} results published</p>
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
                <th className="text-left py-3 px-4 font-semibold text-slate-600">Semester</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">Internal</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">External</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">Total</th>
                <th className="text-center py-3 px-4 font-semibold text-slate-600">Grade</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-slate-400">No results found</td></tr>
              ) : (
                filtered.map(r => {
                  const student = getUserById(r.studentId);
                  return (
                    <tr key={r.id} className="border-t border-slate-50 hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-700">{student?.name || 'Unknown'}</p>
                        <p className="text-xs text-slate-400">{student?.rollNo}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{r.subject}</td>
                      <td className="py-3 px-4 text-slate-500">{r.semester}</td>
                      <td className="py-3 px-4 text-center text-slate-600">{r.internal ?? '-'}/40</td>
                      <td className="py-3 px-4 text-center text-slate-600">{r.external ?? '-'}/100</td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">{r.total}/140</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold ${
                          r.grade === 'O' || r.grade === 'A+' ? 'bg-emerald-50 text-emerald-600' :
                          r.grade === 'A' || r.grade === 'B+' ? 'bg-blue-50 text-blue-600' :
                          r.grade === 'F' ? 'bg-red-50 text-red-600' : 'bg-yellow-50 text-yellow-600'
                        }`}>
                          <Award size={12} /> {r.grade}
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

      {results.length === 0 && (
        <div className="text-center py-12 bg-white rounded-2xl shadow-sm mt-4">
          <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">No results published yet</p>
        </div>
      )}
    </div>
  );
}
