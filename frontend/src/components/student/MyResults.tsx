import { User } from '../../types';
import { getStudentResults, getClassRankings, useStore } from '../../store';
import { BarChart3, Award, Trophy, TrendingUp } from 'lucide-react';

interface Props {
  user: User;
}

export default function MyResults({ user }: Props) {
  useStore(); // re-render on data change
  const results = getStudentResults(user.id);
  const ranking = getClassRankings().find(item => item.studentId === user.id);
  const topRankings = getClassRankings().slice(0, 5);

  // Group by semester
  const bySemester: Record<string, typeof results> = {};
  results.forEach(r => {
    if (!bySemester[r.semester]) bySemester[r.semester] = [];
    bySemester[r.semester].push(r);
  });

  const gradeColors: Record<string, string> = {
    'O': 'from-emerald-400 to-emerald-600',
    'A+': 'from-green-400 to-green-600',
    'A': 'from-blue-400 to-blue-600',
    'B+': 'from-cyan-400 to-cyan-600',
    'B': 'from-yellow-400 to-yellow-600',
    'C': 'from-orange-400 to-orange-600',
    'F': 'from-red-400 to-red-600',
  };

  const gradePoints: Record<string, number> = {
    'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'C': 5, 'F': 0,
  };

  const overallGPA = results.length > 0
    ? (results.reduce((sum, r) => sum + (gradePoints[r.grade] || 0), 0) / results.length).toFixed(2)
    : '0.00';

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Exam Results</h1>
        <p className="text-sm text-slate-500 mt-1">View your semester examination results</p>
      </div>

      {/* GPA Overview */}
      {results.length > 0 && (
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-6 text-white mb-6 shadow-lg shadow-blue-500/25">
          <div className="flex items-center gap-3 mb-3">
            <Trophy className="w-7 h-7 text-yellow-300" />
            <h2 className="text-lg font-semibold">Academic Performance</h2>
          </div>
          <div className="grid grid-cols-3 gap-6 mt-4">
            <div>
              <p className="text-4xl font-bold">{overallGPA}</p>
              <p className="text-blue-200 text-sm mt-1">Overall GPA</p>
            </div>
            <div>
              <p className="text-4xl font-bold">{results.length}</p>
              <p className="text-blue-200 text-sm mt-1">Subjects</p>
            </div>
            <div>
              <p className="text-4xl font-bold">{results.filter(r => r.grade !== 'F').length}/{results.length}</p>
              <p className="text-blue-200 text-sm mt-1">Passed</p>
            </div>
          </div>
        </div>
      )}

      {ranking && (
        <div className="mb-6 rounded-2xl border border-yellow-200 bg-yellow-50 p-5 flex items-center justify-between">
          <div>
            <p className="text-sm font-semibold text-yellow-800">Class ranking</p>
            <p className="text-xs text-yellow-700 mt-1">Based on your published total marks</p>
          </div>
          <p className="text-3xl font-bold text-yellow-700">#{ranking.rank}</p>
        </div>
      )}

      {topRankings.length > 0 && (
        <div className="mb-6 rounded-2xl bg-white border border-slate-100 p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800 mb-3">Class Toppers</h2>
          <div className="space-y-2">
            {topRankings.map(topper => (
              <div key={topper.studentId} className={`flex items-center justify-between rounded-xl px-3 py-2 ${topper.studentId === user.id ? 'bg-blue-50' : 'bg-slate-50'}`}>
                <span className="text-sm font-medium text-slate-700">#{topper.rank} {topper.name}</span>
                <span className="text-sm font-bold text-indigo-600">{topper.score} marks</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl shadow-sm">
          <BarChart3 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">No results published yet</p>
          <p className="text-xs text-slate-400 mt-1">Results will appear here once published by staff</p>
        </div>
      ) : (
        Object.keys(bySemester).sort().reverse().map(semester => (
          <div key={semester} className="mb-6">
            <div className="flex items-center gap-2 mb-3">
              <TrendingUp className="w-5 h-5 text-blue-500" />
              <h2 className="text-lg font-semibold text-slate-800">{semester}</h2>
              <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 text-xs font-medium">
                {bySemester[semester].length} subjects
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bySemester[semester].map((r, i) => (
                <div key={r.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all animate-slide-in" style={{ animationDelay: `${i * 50}ms` }}>
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">{r.subject}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">{r.semester}</p>
                    </div>
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradeColors[r.grade] || 'from-slate-400 to-slate-600'} flex items-center justify-center shadow-lg`}>
                      <span className="text-white font-bold text-sm">{r.grade}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mb-3">
                    <div className="text-center p-2.5 rounded-xl bg-blue-50">
                      <p className="text-xs text-blue-500 font-medium">Internal</p>
                      <p className="text-lg font-bold text-blue-700">{r.internal ?? '-'}</p>
                      <p className="text-xs text-blue-400">/40</p>
                    </div>
                    <div className="text-center p-2.5 rounded-xl bg-purple-50">
                      <p className="text-xs text-purple-500 font-medium">External</p>
                      <p className="text-lg font-bold text-purple-700">{r.external ?? '-'}</p>
                      <p className="text-xs text-purple-400">/100</p>
                    </div>
                    <div className="text-center p-2.5 rounded-xl bg-indigo-50">
                      <p className="text-xs text-indigo-500 font-medium">Total</p>
                      <p className="text-lg font-bold text-indigo-700">{r.total}</p>
                      <p className="text-xs text-indigo-400">/140</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <Award size={14} className="text-yellow-500" />
                      <span className="text-xs text-slate-500">Grade Points: {gradePoints[r.grade] || 0}</span>
                    </div>
                    <span className={`text-xs font-medium px-2 py-1 rounded-lg ${
                      r.grade === 'F' ? 'bg-red-50 text-red-600' : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      {r.grade === 'F' ? '❌ Failed' : '✅ Passed'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
