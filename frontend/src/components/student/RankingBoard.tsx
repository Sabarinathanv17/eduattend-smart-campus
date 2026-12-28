import { useState, useEffect } from 'react';
import { Trophy, ArrowUpDown, Search, Star } from 'lucide-react';
import { User, StudentRanking } from '../../types';
import API from '../../api';

interface Props {
    user: User;
}

const MEDAL_ICONS = ['🥇', '🥈', '🥉'];

function getRankDisplay(rank: number) {
    if (rank <= 3) return MEDAL_ICONS[rank - 1];
    return `#${rank}`;
}

function getRowStyle(rank: number, isCurrentUser: boolean) {
    if (isCurrentUser) return 'bg-blue-50 border-blue-200 ring-2 ring-blue-400';
    if (rank === 1) return 'bg-yellow-50/60';
    if (rank === 2) return 'bg-slate-50/60';
    if (rank === 3) return 'bg-amber-50/60';
    return 'hover:bg-slate-50';
}

export default function RankingBoard({ user }: Props) {
    const [rankings, setRankings] = useState<StudentRanking[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [sortAsc, setSortAsc] = useState(false);

    useEffect(() => {
        setLoading(true);
        API.get<StudentRanking[]>('ranking/')
            .then(res => setRankings(res.data))
            .catch(() => setRankings([]))
            .finally(() => setLoading(false));
    }, []);

    const filtered = rankings
        .filter(s => !user.department || (s.department || '').toLowerCase() === (user.department || '').toLowerCase())
        .filter(s =>
            s.name.toLowerCase().includes(search.toLowerCase()) ||
            (s.rollNo || '').toLowerCase().includes(search.toLowerCase())
        );

    const displayed = sortAsc ? [...filtered].reverse() : filtered;
    const currentUserRank = filtered.find(r => String(r.studentId) === String(user.id))?.rank || '-';
    const totalRanked = filtered.length;

    return (
        <div className="animate-fade-in">
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Ranking Board</h1>
                <p className="text-sm text-slate-500 mt-1">Department leaderboard based on total academic scores.</p>
            </div>

            {/* Current User Rank Card */}
            <div className="mb-6 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-2xl p-5 shadow-lg shadow-blue-500/20 text-white">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        {user.photo ? (
                            <img src={user.photo} alt={user.name} className="w-14 h-14 rounded-xl object-cover border-2 border-white/30 shadow" />
                        ) : (
                            <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center text-white text-xl font-bold">
                                {user.name.charAt(0)}
                            </div>
                        )}
                        <div>
                            <p className="text-blue-100 text-sm font-medium">Your Rank</p>
                            <p className="text-3xl font-bold mt-0.5">
                                {currentUserRank === '-' ? (
                                    <span className="text-lg font-normal text-blue-200">Not ranked yet</span>
                                ) : (
                                    <>{currentUserRank}<span className="text-lg text-blue-200">/{totalRanked}</span></>
                                )}
                            </p>
                            <p className="text-blue-200 text-xs mt-0.5">{user.department}</p>
                        </div>
                    </div>
                    <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center">
                        <Trophy className="w-7 h-7 text-yellow-300" />
                    </div>
                </div>
            </div>

            {/* Search & Sort */}
            <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search by name or roll number..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white"
                    />
                </div>
                <button
                    onClick={() => setSortAsc(!sortAsc)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                    <ArrowUpDown size={16} />
                    {sortAsc ? 'Lowest First' : 'Highest First'}
                </button>
            </div>

            {/* Leaderboard */}
            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            ) : displayed.length === 0 ? (
                <div className="text-center py-20 text-slate-400">
                    <Trophy className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-lg font-medium">No rankings available</p>
                    <p className="text-sm mt-1">Results need to be published first.</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    {/* Table Header */}
                    <div className="hidden sm:grid grid-cols-12 gap-3 px-5 py-3 bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <div className="col-span-1 text-center">#</div>
                        <div className="col-span-6">Student</div>
                        <div className="col-span-2">Roll No</div>
                        <div className="col-span-3 text-right">Avg Score</div>
                    </div>

                    {/* Table Body */}
                    <div className="divide-y divide-slate-100">
                        {displayed.map((student) => {
                            const rank = student.rank;
                            const isCurrentUser = String(student.studentId) === String(user.id);
                            const studentPhoto = (student as any).photo as string | undefined;
                            const isClassRep = (student as any).isClassRep || (student as any).is_class_rep;
                            return (
                                <div
                                    key={student.studentId}
                                    className={`grid grid-cols-12 gap-3 px-5 py-3.5 items-center transition-all ${getRowStyle(rank, isCurrentUser)}`}
                                >
                                    {/* Rank */}
                                    <div className="col-span-1 flex justify-center">
                                        {rank <= 3 ? (
                                            <span className="text-xl" role="img">{getRankDisplay(rank)}</span>
                                        ) : (
                                            <span className="text-sm font-bold text-slate-400">#{rank}</span>
                                        )}
                                    </div>

                                    {/* Name + Photo */}
                                    <div className="col-span-6 flex items-center gap-3">
                                        {studentPhoto ? (
                                            <img
                                                src={studentPhoto}
                                                alt={student.name}
                                                className={`w-9 h-9 rounded-lg object-cover border-2 shrink-0 ${rank === 1 ? 'border-yellow-400 shadow-yellow-200 shadow' : rank === 2 ? 'border-slate-400' : rank === 3 ? 'border-amber-600' : 'border-slate-200'}`}
                                            />
                                        ) : (
                                            <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0 ${isCurrentUser
                                                ? 'bg-blue-500'
                                                : rank === 1
                                                    ? 'bg-gradient-to-br from-yellow-400 to-yellow-500'
                                                    : rank === 2
                                                        ? 'bg-gradient-to-br from-slate-400 to-slate-500'
                                                        : rank === 3
                                                            ? 'bg-gradient-to-br from-amber-600 to-amber-700'
                                                            : 'bg-slate-200 text-slate-500'
                                            }`}>
                                                {student.name.charAt(0)}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-1.5">
                                                <p className="text-sm font-medium text-slate-700 truncate">
                                                    {student.name}
                                                    {isCurrentUser && (
                                                        <span className="ml-1.5 text-xs text-blue-500 font-semibold">(You)</span>
                                                    )}
                                                </p>
                                                {isClassRep && (
                                                    <span className="shrink-0 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[9px] font-black border border-amber-300 flex items-center gap-0.5">
                                                        <Star size={8} /> CR
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-slate-400 truncate">{student.department}</p>
                                        </div>
                                    </div>

                                    {/* Roll No (desktop) */}
                                    <div className="col-span-2 hidden sm:block">
                                        <span className="text-sm text-slate-500">{student.rollNo || '-'}</span>
                                    </div>

                                    {/* Score */}
                                    <div className="col-span-3 text-right">
                                        <span className={`text-sm font-bold ${rank === 1 ? 'text-yellow-600' : rank === 2 ? 'text-slate-600' : rank === 3 ? 'text-amber-700' : 'text-slate-800'}`}>
                                            {student.score}
                                        </span>
                                        <p className="text-[10px] text-slate-400">avg marks</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {rankings.length > 0 && (
                <p className="text-xs text-slate-400 text-center mt-4">
                    Rankings are based on average marks across all published results in your department.
                </p>
            )}
        </div>
    );
}

