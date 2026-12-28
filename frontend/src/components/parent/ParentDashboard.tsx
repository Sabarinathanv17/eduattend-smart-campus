import { User } from '../../types';
import { getStudentAttendance, getAttendancePercentage, getStudentCAMarks, getStudentResults, getStudentFees, getNotificationsForRole, useStore } from '../../store';
import { Calendar, BookOpen, Trophy, DollarSign, Bell, CheckCircle, XCircle, Clock } from 'lucide-react';

interface Props {
    user: User;
}

export default function ParentDashboard({ user }: Props) {
    useStore(); // re-render on store data change
    const studentId = user.studentId || '';
    const attendance = getStudentAttendance(studentId);
    const caMarks = getStudentCAMarks(studentId);
    const results = getStudentResults(studentId);
    const fees = getStudentFees(studentId);
    const notifications = getNotificationsForRole('student');

    const percentage = getAttendancePercentage(studentId);
    const present = attendance.filter(a => a.status === 'present').length;
    const late = attendance.filter(a => a.status === 'late').length;
    const absent = attendance.filter(a => a.status === 'absent').length;

    const totalDue = fees.reduce((sum, fee) => sum + fee.amountDue, 0);
    const totalPaid = fees.reduce((sum, fee) => sum + fee.amountPaid, 0);
    const totalFine = fees.reduce((sum, fee) => sum + (fee.fineAmount || 0), 0);
    const totalBalance = totalDue - totalPaid + totalFine;

    return (
        <div className="animate-fade-in">
            <div className="mb-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Parent Dashboard</h1>
                        <p className="text-sm text-slate-500 mt-1">View your child&apos;s attendance, CA marks, semester fees, and results.</p>
                    </div>
                    <div className="rounded-3xl bg-white/90 border border-slate-200 p-4 shadow-sm">
                        <p className="text-xs uppercase tracking-[0.25em] text-slate-500">Child</p>
                        <p className="text-lg font-semibold text-slate-900">{user.studentName || 'Student details'}</p>
                        <p className="text-sm text-slate-500">Department: {user.department || 'N/A'}</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_1fr] gap-6">
                <div className="space-y-6">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-3 mb-4">
                                <Calendar className="w-5 h-5 text-blue-500" />
                                <p className="text-sm font-medium text-slate-700">Attendance</p>
                            </div>
                            <p className="text-3xl font-bold text-slate-900">{percentage}%</p>
                            <p className="text-xs text-slate-500 mt-1">Overall attendance</p>
                        </div>
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-3 mb-4">
                                <CheckCircle className="w-5 h-5 text-emerald-500" />
                                <p className="text-sm font-medium text-slate-700">Present</p>
                            </div>
                            <p className="text-3xl font-bold text-emerald-700">{present}</p>
                            <p className="text-xs text-slate-500 mt-1">Classes attended</p>
                        </div>
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-3 mb-4">
                                <Clock className="w-5 h-5 text-yellow-500" />
                                <p className="text-sm font-medium text-slate-700">Late</p>
                            </div>
                            <p className="text-3xl font-bold text-yellow-700">{late}</p>
                            <p className="text-xs text-slate-500 mt-1">Late marks</p>
                        </div>
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-3 mb-4">
                                <XCircle className="w-5 h-5 text-red-500" />
                                <p className="text-sm font-medium text-slate-700">Absent</p>
                            </div>
                            <p className="text-3xl font-bold text-red-700">{absent}</p>
                            <p className="text-xs text-slate-500 mt-1">Classes missed</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between gap-4 mb-5">
                            <div>
                                <p className="text-sm font-medium text-slate-700">Fee Summary</p>
                                <p className="text-xs text-slate-400">This semester&apos;s due and paid amount</p>
                            </div>
                            <DollarSign className="w-6 h-6 text-indigo-500" />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="rounded-3xl bg-slate-50 p-4">
                                <p className="text-xs text-slate-500 uppercase tracking-[0.2em]">Total Due</p>
                                <p className="text-2xl font-semibold text-slate-900">₹{totalDue.toFixed(2)}</p>
                            </div>
                            <div className="rounded-3xl bg-slate-50 p-4">
                                <p className="text-xs text-slate-500 uppercase tracking-[0.2em]">Paid</p>
                                <p className="text-2xl font-semibold text-emerald-700">₹{totalPaid.toFixed(2)}</p>
                            </div>
                            <div className={`rounded-3xl p-4 ${totalBalance <= 0 ? 'bg-emerald-50' : 'bg-red-50'}`}>
                                <p className="text-xs text-slate-500 uppercase tracking-[0.2em]">Balance</p>
                                <p className={`text-2xl font-semibold ${totalBalance <= 0 ? 'text-emerald-700' : 'text-red-700'}`}>₹{totalBalance.toFixed(2)}</p>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-4">
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-2 mb-4">
                                <BookOpen className="w-5 h-5 text-purple-500" />
                                <h2 className="text-lg font-semibold text-slate-800">CA Marks</h2>
                            </div>
                            {caMarks.length === 0 ? (
                                <p className="text-sm text-slate-500">No CA marks available yet.</p>
                            ) : (
                                <div className="space-y-3">
                                    {caMarks.map(mark => (
                                        <div key={mark.id} className="rounded-3xl bg-slate-50 p-4 border border-slate-200">
                                            <div className="flex items-center justify-between gap-4">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{mark.subject}</p>
                                                    <p className="text-xs text-slate-500 mt-1">Max: {mark.maxMarks}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-lg font-semibold text-slate-900">{mark.total}/{mark.maxMarks}</p>
                                                    <p className="text-xs text-slate-500">Avg score</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100">
                            <div className="flex items-center gap-2 mb-4">
                                <Trophy className="w-5 h-5 text-amber-500" />
                                <h2 className="text-lg font-semibold text-slate-800">Results</h2>
                            </div>
                            {results.length === 0 ? (
                                <p className="text-sm text-slate-500">No results available yet.</p>
                            ) : (
                                <div className="space-y-3">
                                    {results.map(result => (
                                        <div key={result.id} className="rounded-3xl bg-slate-50 p-4 border border-slate-200">
                                            <div className="flex items-center justify-between gap-4">
                                                <div>
                                                    <p className="font-semibold text-slate-900">{result.subject}</p>
                                                    <p className="text-xs text-slate-500 mt-1">Semester {result.semester}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-lg font-semibold text-slate-900">{result.total}</p>
                                                    <p className="text-xs text-slate-500">Grade: {result.grade}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between gap-4 mb-5">
                            <div>
                                <p className="text-sm font-medium text-slate-700">Recent Attendance</p>
                                <p className="text-xs text-slate-400">Latest classes recorded for your child</p>
                            </div>
                            <Bell className="w-6 h-6 text-slate-400" />
                        </div>
                        {attendance.length === 0 ? (
                            <p className="text-sm text-slate-500">No attendance records found.</p>
                        ) : (
                            <div className="space-y-3">
                                {attendance.slice(-6).reverse().map(record => (
                                    <div key={record.id} className="flex items-center justify-between gap-4 rounded-3xl bg-slate-50 p-4 border border-slate-200">
                                        <div>
                                            <p className="font-medium text-slate-900">{record.subject || 'Class'}</p>
                                            <p className="text-xs text-slate-500 mt-1">{new Date(record.date + 'T00:00:00').toLocaleDateString()}</p>
                                        </div>
                                        <span className={`text-xs font-semibold uppercase rounded-full px-3 py-1 ${record.status === 'present' ? 'bg-emerald-100 text-emerald-700' : record.status === 'late' ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'}`}>
                                            {record.status}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        <div className="flex items-center justify-between gap-4 mb-5">
                            <div>
                                <p className="text-sm font-medium text-slate-700">Fee Details</p>
                                <p className="text-xs text-slate-400">Semester fee installments and due dates</p>
                            </div>
                        </div>
                        {fees.length === 0 ? (
                            <p className="text-sm text-slate-500">No fee records available yet.</p>
                        ) : (
                            <div className="space-y-3">
                                {fees.map(fee => (
                                    <div key={fee.id} className="rounded-3xl bg-slate-50 p-4 border border-slate-200">
                                        <div className="flex items-center justify-between gap-4">
                                            <div>
                                                <p className="font-semibold text-slate-900">Semester {fee.semester}</p>
                                                <p className="text-xs text-slate-500 mt-1">Due date: {fee.dueDate ? new Date(fee.dueDate).toLocaleDateString() : 'Not set'}</p>
                                            </div>
                                            <div className="text-right">
                                                <p className="text-slate-700">Due: ₹{fee.amountDue.toFixed(2)}</p>
                                                <p className="text-emerald-700">Paid: ₹{fee.amountPaid.toFixed(2)}</p>
                                                {fee.fineAmount > 0 ? <p className="text-amber-700">Fine: ₹{fee.fineAmount.toFixed(2)}</p> : null}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-gradient-to-br from-slate-900 to-indigo-900 rounded-3xl p-6 text-white shadow-lg shadow-indigo-500/10">
                        <h2 className="text-lg font-semibold">Important Notices</h2>
                        <p className="text-sm text-slate-300 mt-2">You will receive the latest notifications about your child&apos;s progress and school updates.</p>
                        <div className="mt-5 space-y-2 text-sm text-slate-300">
                            {notifications.length === 0 ? (
                                <p>No recent notices found.</p>
                            ) : (
                                notifications.slice(-3).reverse().map((note, index) => (
                                    <div key={index} className="rounded-2xl bg-slate-800/70 p-3">
                                        <p className="font-semibold text-white">{note.title}</p>
                                        <p className="text-slate-300 text-sm mt-1">{note.message}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
