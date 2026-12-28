import { useState } from 'react';
import { getStudentsForUser, addCAMark, getAllCAMarks, updateCAMark } from '../../store';
import { User } from '../../types';
import { BookOpen, Upload, Search, CheckCircle } from 'lucide-react';

interface Props {
  user: User;
}

export default function UploadCAMarks({ user }: Props) {
  const students = getStudentsForUser(user);
  const [allMarks, setAllMarks] = useState(getAllCAMarks());
  const [selectedStudent, setSelectedStudent] = useState('');
  const [subject, setSubject] = useState('Data Structures');
  const [ca1, setCa1] = useState('');
  const [ca2, setCa2] = useState('');
  const [ca3, setCa3] = useState('');
  const [assignment, setAssignment] = useState('');
  const [search, setSearch] = useState('');
  const [success, setSuccess] = useState('');

  const subjects = ['Data Structures', 'DBMS', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Mathematics', 'Physics', 'Digital Electronics'];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const c1 = ca1 ? parseFloat(ca1) : null;
    const c2 = ca2 ? parseFloat(ca2) : null;
    const c3 = ca3 ? parseFloat(ca3) : null;
    const asg = assignment ? parseFloat(assignment) : null;
    const total = [c1, c2, c3, asg].filter(v => v !== null).reduce((a, b) => (a || 0) + (b || 0), 0);

    // Check if already exists
    const existing = allMarks.find(m => m.studentId === selectedStudent && m.subject === subject);
    if (existing) {
      updateCAMark(existing.id, { ca1: c1, ca2: c2, ca3: c3, assignment: asg, total });
    } else {
      addCAMark({
        studentId: selectedStudent,
        subject,
        ca1: c1,
        ca2: c2,
        ca3: c3,
        assignment: asg,
        total,
        maxMarks: 100,
        uploadedBy: user.id,
      });
    }

    setAllMarks(getAllCAMarks());
    setSuccess(`CA marks ${existing ? 'updated' : 'uploaded'} successfully!`);
    setCa1(''); setCa2(''); setCa3(''); setAssignment('');
    setTimeout(() => setSuccess(''), 3000);
  };

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    (s.rollNo || '').toLowerCase().includes(search.toLowerCase())
  );

  const selectedStudentMarks = allMarks.filter(m => m.studentId === selectedStudent);

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Upload CA Marks</h1>
        <p className="text-sm text-slate-500 mt-1">Upload continuous assessment marks for students</p>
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
                <p className="text-xs text-slate-400 mt-0.5">{s.rollNo} • {s.year} • Sec {s.section}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Upload Form */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <Upload className="w-5 h-5 text-purple-500" /> Enter Marks
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <select value={subject} onChange={e => setSubject(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CA-1 (25)</label>
                <input type="number" min="0" max="25" value={ca1} onChange={e => setCa1(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-25" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CA-2 (20)</label>
                <input type="number" min="0" max="25" value={ca2} onChange={e => setCa2(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-25" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">CA-3 (20)</label>
                <input type="number" min="0" max="25" value={ca3} onChange={e => setCa3(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-25" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Assignment (20)</label>
                <input type="number" min="0" max="25" value={assignment} onChange={e => setAssignment(e.target.value)} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="0-25" />
              </div>
            </div>
            <button
              type="submit"
              disabled={!selectedStudent}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-sm font-medium hover:from-purple-600 hover:to-indigo-600 transition-all shadow-lg shadow-purple-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Upload CA Marks
            </button>
          </form>
        </div>

        {/* Existing Marks */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-500" /> Existing Marks
          </h2>
          {selectedStudent ? (
            selectedStudentMarks.length > 0 ? (
              <div className="space-y-3">
                {selectedStudentMarks.map(m => (
                  <div key={m.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-sm font-semibold text-slate-700">{m.subject}</p>
                    <div className="grid grid-cols-2 gap-1 mt-2 text-xs text-slate-500">
                      <span>CA-1: {m.ca1 ?? '-'}/20</span>
                      <span>CA-2: {m.ca2 ?? '-'}/20</span>
                      <span>CA-3: {m.ca3 ?? '-'}/20</span>
                      <span>Asgn: {m.assignment ?? '-'}/20</span>
                    </div>
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-xs font-bold text-blue-600">Total: {m.total}/{m.maxMarks}</span>
                      <span className={`text-xs font-medium px-2 py-0.5 rounded ${(m.total || 0) >= 60 ? 'bg-emerald-50 text-emerald-600' :
                          (m.total || 0) >= 40 ? 'bg-yellow-50 text-yellow-600' :
                            'bg-red-50 text-red-600'
                        }`}>{Math.round(((m.total || 0) / m.maxMarks) * 100)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 text-center py-4">No marks uploaded yet</p>
            )
          ) : (
            <p className="text-sm text-slate-400 text-center py-4">Select a student to view marks</p>
          )}
        </div>
      </div>
    </div>
  );
}
