import { User } from '../../types';
import { getStudentCAMarks, useStore } from '../../store';
import { BookOpen, Award, TrendingUp } from 'lucide-react';

interface Props {
  user: User;
}

export default function MyCAMarks({ user }: Props) {
  useStore(); // re-render on data change
  const marks = getStudentCAMarks(user.id);

  const overallPercentage = marks.length > 0
    ? Math.round(marks.reduce((sum, m) => sum + ((m.total || 0) / m.maxMarks) * 100, 0) / marks.length)
    : 0;

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">CA Marks</h1>
        <p className="text-sm text-slate-500 mt-1">View your continuous assessment marks</p>
      </div>

      {/* Overall Summary */}
      {marks.length > 0 && (
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 rounded-2xl p-6 text-white mb-6 shadow-lg shadow-purple-500/20">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-6 h-6" />
            <h2 className="text-lg font-semibold">Overall Performance</h2>
          </div>
          <div className="grid grid-cols-3 gap-4 mt-4">
            <div>
              <p className="text-3xl font-bold">{marks.length}</p>
              <p className="text-purple-200 text-sm">Subjects</p>
            </div>
            <div>
              <p className="text-3xl font-bold">{overallPercentage}%</p>
              <p className="text-purple-200 text-sm">Avg Score</p>
            </div>
            <div>
              <p className="text-3xl font-bold">
                {marks.reduce((sum, m) => sum + (m.total || 0), 0)}/{marks.reduce((sum, m) => sum + m.maxMarks, 0)}
              </p>
              <p className="text-purple-200 text-sm">Total</p>
            </div>
          </div>
        </div>
      )}

      {/* Marks Cards */}
      {marks.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl shadow-sm">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <p className="text-slate-400">No CA marks available yet</p>
          <p className="text-xs text-slate-400 mt-1">Your marks will appear here once uploaded by staff</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {marks.map((m, i) => {
            const pct = Math.round(((m.total || 0) / m.maxMarks) * 100);
            return (
              <div key={m.id} className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all animate-slide-in" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">{m.subject}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Max: {m.maxMarks} marks</p>
                  </div>
                  <div className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold ${
                    pct >= 75 ? 'bg-emerald-50 text-emerald-600' :
                    pct >= 50 ? 'bg-yellow-50 text-yellow-600' :
                    'bg-red-50 text-red-600'
                  }`}>
                    <Award size={14} />
                    {pct}%
                  </div>
                </div>

                {/* Individual Marks */}
                <div className="grid grid-cols-4 gap-3 mb-4">
                  <div className="text-center p-2 rounded-xl bg-blue-50">
                    <p className="text-xs text-blue-500 font-medium">CA-1</p>
                    <p className="text-lg font-bold text-blue-700">{m.ca1 ?? '-'}</p>
                    <p className="text-xs text-blue-400">/25</p>
                  </div>
                  <div className="text-center p-2 rounded-xl bg-purple-50">
                    <p className="text-xs text-purple-500 font-medium">CA-2</p>
                    <p className="text-lg font-bold text-purple-700">{m.ca2 ?? '-'}</p>
                    <p className="text-xs text-purple-400">/25</p>
                  </div>
                  <div className="text-center p-2 rounded-xl bg-indigo-50">
                    <p className="text-xs text-indigo-500 font-medium">CA-3</p>
                    <p className="text-lg font-bold text-indigo-700">{m.ca3 ?? '-'}</p>
                    <p className="text-xs text-indigo-400">/25</p>
                  </div>
                  <div className="text-center p-2 rounded-xl bg-cyan-50">
                    <p className="text-xs text-cyan-500 font-medium">Asgn</p>
                    <p className="text-lg font-bold text-cyan-700">{m.assignment ?? '-'}</p>
                    <p className="text-xs text-cyan-400">/25</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-500">Total Score</span>
                    <span className="font-bold text-slate-800">{m.total}/{m.maxMarks}</span>
                  </div>
                  <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct >= 75 ? 'bg-gradient-to-r from-emerald-400 to-emerald-500' :
                        pct >= 50 ? 'bg-gradient-to-r from-yellow-400 to-yellow-500' :
                        'bg-gradient-to-r from-red-400 to-red-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    ></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
