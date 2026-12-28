import { useState } from 'react';
import { getStudentsForUser, addResult, getAllResults } from '../../store';
import { User } from '../../types';
import { BarChart3, Upload, Search, CheckCircle, Award } from 'lucide-react';

interface Props {
  user: User;
}

export default function UploadResults({ user }: Props) {
  const students = getStudentsForUser(user);
  const [allResults, setAllResults] = useState(getAllResults());
  const [selectedStudent, setSelectedStudent] = useState('');
  const [subject, setSubject] = useState('Data Structures');
  const [semester, setSemester] = useState('Sem 3');
  const [internal, setInternal] = useState('');
  const [external, setExternal] = useState('');
  const [grade, setGrade] = useState('A');
  const [search, setSearch] = useState('');
  const [success, setSuccess] = useState('');

  const subjects = ['Data Structures', 'DBMS', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Mathematics', 'Physics', 'Digital Electronics'];
  const grades = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const int = internal ? parseFloat(internal) : null;
    const ext = external ? parseFloat(external) : null;
    const total = (int || 0) + (ext || 0);

    addResult({
      studentId: selectedStudent,
      subject,
      internal: int,
      external: ext,
      total,
      grade,
      semester,
      uploadedBy: user.id,
    });

    setAllResults(getAllResults());
    setSuccess('Results uploaded successfully!');
    setInternal(''); setExternal('');
    setTimeout(() => setSuccess(''), 3000);
  };

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.rollNo || '').toLowerCase().includes(search.toLowerCase())
  );

  const selectedStudentResults = allResults.filter(r => r.studentId === selectedStudent);

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Upload Results</h1>
        <p className="text-sm text-slate-500 mt-1">Upload semester examination results</p>
      </div>

      {success && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm flex items-center gap-2 animate-fade-in">
          <CheckCircle size={18} /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Selection */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Search className="w-5 h-5 text-blue-500" /> Select Student
          </h2>
          <input
            type="text"
            placeholder="Search students..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-3 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <div className="space-y-1.5 max-h-80 overflow-y-auto">
            {filteredStudents.map(s => (
              <button
                key={s.id}
                onClick={() => setSelectedStudent(s.id)}
                className={`w-full text-left p-3 rounded-xl text-sm transition-all ${selectedStudent === s.id
                    ? 'bg-blue-50 border border-blue-200 text-blue-700'
                    : 'hover:bg-slate-50 border border-transparent'
                  }`}
              >
                <p className="font-medium">{s.name}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.rollNo} • {s.year}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Upload Form */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-purple-500" /> Enter Results
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <select value={subject} onChange={e => setSubject(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
              <select value={semester} onChange={e => setSemester(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                {[1, 2, 3, 4, 5, 6, 7, 8].map(s => <option key={s} value={`Sem ${s}`}>Semester {s}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Internal (40)</label>
                <input type="number" min="0" max="40" value={internal} onChange={e => setInternal(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-40" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">External (100)</label>
                <input type="number" min="0" max="100" value={external} onChange={e => setExternal(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-100" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
              <select value={grade} onChange={e => setGrade(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                {grades.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <button
              type="submit"
              disabled={!selectedStudent}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-sm font-medium hover:from-blue-600 hover:to-indigo-600 transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upload Result
            </button>
          </form>
        </div>

        {/* Existing Results */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-emerald-500" /> Published Results
          </h2>
          {selectedStudent ? (
            selectedStudentResults.length > 0 ? (
              <div className="space-y-3">
                {selectedStudentResults.map(r => (
                  <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="text-sm font-semibold text-slate-700">{r.subject}</p>
                        <p className="text-xs text-slate-400">{r.semester}</p>
                      </div>
                      <div className="flex items-center gap-1">
                        <Award size={14} className="text-yellow-500" />
                        <span className={`text-sm font-bold ${r.grade === 'O' || r.grade === 'A+' ? 'text-emerald-600' :
                            r.grade === 'A' || r.grade === 'B+' ? 'text-blue-600' :
                              r.grade === 'F' ? 'text-red-600' : 'text-slate-600'
                          }`}>{r.grade}</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-1 mt-2 text-xs text-slate-500">
                      <span>Int: {r.internal ?? '-'}/40</span>
                      <span>Ext: {r.external ?? '-'}/100</span>
                      <span className="font-semibold text-slate-700">Total: {r.total}/140</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-4">No results published yet</p>
            )
          ) : (
            <p className="text-sm text-slate-400 text-center py-4">Select a student to view results</p>
          )}
        </div>
      </div>
    </div>
  );
}
