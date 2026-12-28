import { useState, useEffect } from 'react';
import { GraduationCap, CheckCircle, Clock, Trash2, AlertTriangle, Calendar, Users, RefreshCw, Shield } from 'lucide-react';
import API from '../../api';
import Modal from '../Modal';

interface GradStudent {
    id: number;
    name: string;
    register_no: string;
    department: string;
    section: string;
    year: number;
    graduation_status: string;
    hod_extension_until: string | null;
    graduation_cleared_by: string | null;
    days_remaining: number | null;
}

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: string }> = {
    active: { label: 'Active (3rd Year)', cls: 'bg-blue-100 text-blue-700 border border-blue-200', icon: '🎓' },
    hod_approved: { label: 'HOD Approved', cls: 'bg-emerald-100 text-emerald-700 border border-emerald-200', icon: '✅' },
    graduated: { label: 'Graduated', cls: 'bg-purple-100 text-purple-700 border border-purple-200', icon: '🏆' },
    '30_days_extended': { label: '30-Day Extended', cls: 'bg-amber-100 text-amber-700 border border-amber-200', icon: '📅' },
    extended_30: { label: '30-Day Extended', cls: 'bg-amber-100 text-amber-700 border border-amber-200', icon: '📅' },
    expired: { label: 'Expired', cls: 'bg-red-100 text-red-700 border border-red-200', icon: '⚠️' },
};

// Helper to check if a student can get the +30 days button
function canExtend(status: string) {
    return status === 'hod_approved' || status === '30_days_extended' || status === 'extended_30';
}

export default function PolytechnicGraduation() {
    const [students, setStudents] = useState<GradStudent[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState<number | null>(null);
    const [filterDept, setFilterDept] = useState('');
    const [filterStatus, setFilterStatus] = useState('');
    const [showPurgeModal, setShowPurgeModal] = useState(false);
    const [purgeConfirmText, setPurgeConfirmText] = useState('');
    const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    const fetchStudents = async () => {
        setLoading(true);
        try {
            const res = await API.get('polytechnic/graduations/');
            const data = res.data;
            // Handle both array and wrapped object responses
            if (Array.isArray(data)) {
                setStudents(data);
            } else if (data && Array.isArray(data.students)) {
                setStudents(data.students);
            } else if (data && Array.isArray(data.results)) {
                setStudents(data.results);
            } else {
                setStudents([]);
            }
        } catch {
            setStudents([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchStudents(); }, []);

    const doAction = async (studentId: number, action: string) => {
        // Map frontend action labels to backend action strings
        const ACTION_MAP: Record<string, string> = {
            approve: 'approve_graduation',
            extend_30: 'extend_30_days',
            graduate: 'approve_graduation',
        };
        const backendAction = ACTION_MAP[action] || action;
        setActionLoading(studentId);
        setMessage(null);
        try {
            const res = await API.post('polytechnic/graduation-action/', {
                student_ids: [studentId],
                action: backendAction,
            });
            setMessage({ type: 'success', text: (res.data as any).message || 'Done!' });
            await fetchStudents();
        } catch (e: any) {
            setMessage({ type: 'error', text: e?.response?.data?.message || e?.response?.data?.error || 'Action failed.' });
        } finally {
            setActionLoading(null);
        }
    };

    const doPurge = async () => {
        if (purgeConfirmText.trim().toLowerCase() !== 'purge') return;
        setMessage(null);
        try {
            const res = await API.post('polytechnic/graduation-action/', { action: 'purge_batch' });
            setMessage({ type: 'success', text: (res.data as any).message || 'Batch purged.' });
            setShowPurgeModal(false);
            setPurgeConfirmText('');
            await fetchStudents();
        } catch (e: any) {
            setMessage({ type: 'error', text: e?.response?.data?.message || e?.response?.data?.error || 'Purge failed.' });
        }
    };

    const departments = [...new Set(students.map(s => s.department))].sort();
    const filtered = students.filter(s =>
        (!filterDept || s.department === filterDept) &&
        (!filterStatus || s.graduation_status === filterStatus)
    );

    const counts = {
        total: students.length,
        approved: students.filter(s => s.graduation_status === 'hod_approved').length,
        extended: students.filter(s => s.graduation_status === 'extended_30').length,
        graduated: students.filter(s => s.graduation_status === 'graduated').length,
    };

    return (
        <div className="animate-fade-in">
            <div className="mb-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/20">
                        <GraduationCap className="w-5 h-5 text-white" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800">Polytechnic Graduation</h1>
                        <p className="text-sm text-slate-500 mt-0.5">Manage 3rd-year student graduation lifecycle &mdash; GTPC Diploma Program</p>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
                {[
                    { label: 'Total 3rd Year', value: counts.total, icon: Users },
                    { label: 'HOD Approved', value: counts.approved, icon: CheckCircle },
                    { label: '30-Day Extended', value: counts.extended, icon: Calendar },
                    { label: 'Graduated', value: counts.graduated, icon: GraduationCap },
                ].map(({ label, value, icon: Icon }) => (
                    <div key={label} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
                        <Icon className="w-8 h-8 text-slate-400 mb-3" />
                        <p className="text-2xl font-bold text-slate-800">{value}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{label}</p>
                    </div>
                ))}
            </div>

            {message && (
                <div className={`mb-4 p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                    {message.type === 'success' ? <CheckCircle size={16} /> : <AlertTriangle size={16} />}
                    {message.text}
                </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 mb-5">
                <select value={filterDept} onChange={e => setFilterDept(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400">
                    <option value="">All Departments</option>
                    {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
                <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-400">
                    <option value="">All Statuses</option>
                    {Object.entries(STATUS_CONFIG).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button onClick={fetchStudents} className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-600 hover:bg-slate-50 transition-colors">
                    <RefreshCw size={15} /> Refresh
                </button>
                <div className="flex-1" />
                <button
                    onClick={() => { setShowPurgeModal(true); setPurgeConfirmText(''); }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors shadow-lg shadow-red-500/20"
                >
                    <Trash2 size={15} /> Purge Graduated Batch
                </button>
            </div>

            <div className="mb-5 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <p className="text-xs font-semibold text-blue-700 mb-2">Graduation Workflow (GTPC 3-Year Diploma)</p>
                <div className="flex flex-wrap gap-2 text-xs text-blue-600">
                    <span className="px-2 py-1 bg-white rounded-lg border border-blue-200">1. Active (3rd Year)</span>
                    <span className="text-blue-400">-&gt;</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-blue-200">2. HOD Approval</span>
                    <span className="text-blue-400">-&gt;</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-blue-200">3. Graduate / +30 Days</span>
                    <span className="text-blue-400">-&gt;</span>
                    <span className="px-2 py-1 bg-white rounded-lg border border-red-200 text-red-600">4. Purge (permanent delete)</span>
                </div>
            </div>

            {loading ? (
                <div className="flex items-center justify-center py-20">
                    <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-20 text-slate-400 bg-white rounded-2xl border border-slate-100">
                    <GraduationCap className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-lg font-medium">No 3rd Year Students Found</p>
                    <p className="text-sm mt-1">Add students and set their year to "3rd Year" to see them here.</p>
                </div>
            ) : (
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                    <div className="hidden sm:grid grid-cols-12 gap-2 px-5 py-3 bg-slate-50 border-b border-slate-100 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <div className="col-span-3">Student</div>
                        <div className="col-span-2">Department</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-2">Extension</div>
                        <div className="col-span-3 text-right">Actions</div>
                    </div>
                    <div className="divide-y divide-slate-100">
                        {filtered.map(student => {
                            const statusCfg = STATUS_CONFIG[student.graduation_status] || STATUS_CONFIG['active'];
                            const isLoading = actionLoading === student.id;
                            return (
                                <div key={student.id} className="grid grid-cols-12 gap-2 px-5 py-4 items-center hover:bg-slate-50 transition-colors">
                                    <div className="col-span-3">
                                        <p className="text-sm font-medium text-slate-800">{student.name}</p>
                                        <p className="text-xs text-slate-400">{student.register_no} &bull; Sec {student.section}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <p className="text-xs text-slate-600 truncate">{student.department}</p>
                                    </div>
                                    <div className="col-span-2">
                                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold ${statusCfg.cls}`}>
                                            {statusCfg.icon} {statusCfg.label}
                                        </span>
                                    </div>
                                    <div className="col-span-2">
                                        {student.hod_extension_until ? (
                                            <div>
                                                <p className="text-xs text-amber-600 font-medium">{student.hod_extension_until}</p>
                                                {student.days_remaining !== null && (
                                                    <p className="text-[10px] text-slate-400">{student.days_remaining}d remaining</p>
                                                )}
                                            </div>
                                        ) : (
                                            <span className="text-xs text-slate-400">-</span>
                                        )}
                                    </div>
                                    <div className="col-span-3 flex flex-wrap gap-1.5 justify-end">
                                        {student.graduation_status === 'active' && (
                                            <button onClick={() => doAction(student.id, 'approve')} disabled={isLoading}
                                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500 text-white text-[11px] font-medium hover:bg-emerald-600 disabled:opacity-50">
                                                <CheckCircle size={12} /> HOD Approve
                                            </button>
                                        )}
                                        {(student.graduation_status === 'hod_approved' || student.graduation_status === 'extended_30') && (
                                            <button onClick={() => doAction(student.id, 'extend_30')} disabled={isLoading}
                                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500 text-white text-[11px] font-medium hover:bg-amber-600 disabled:opacity-50">
                                                <Calendar size={12} /> +30 Days
                                            </button>
                                        )}
                                        {student.graduation_status === 'hod_approved' && (
                                            <button onClick={() => doAction(student.id, 'graduate')} disabled={isLoading}
                                                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-purple-500 text-white text-[11px] font-medium hover:bg-purple-600 disabled:opacity-50">
                                                <GraduationCap size={12} /> Graduate
                                            </button>
                                        )}
                                        {student.graduation_status === 'graduated' && (
                                            <span className="flex items-center gap-1 text-[11px] text-purple-500 font-medium">
                                                <Clock size={12} /> Awaiting Purge
                                            </span>
                                        )}
                                        {isLoading && <span className="text-xs text-slate-400 animate-pulse">Processing...</span>}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            <Modal isOpen={showPurgeModal} onClose={() => setShowPurgeModal(false)} title="Purge Graduated Batch">
                <div className="space-y-4">
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2">
                        <AlertTriangle size={18} className="text-red-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="text-sm font-semibold text-red-700">Permanent Deletion - Cannot Be Undone</p>
                            <p className="text-xs text-red-600 mt-1">
                                This will permanently delete ALL students with "Graduated" status from the database.
                                Old student data will NOT be kept after deletion.
                            </p>
                        </div>
                    </div>
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2">
                        <Shield size={18} className="text-amber-600 shrink-0 mt-0.5" />
                        <p className="text-xs text-amber-700">
                            Only students with <strong>graduated</strong> status will be deleted.
                            Active, HOD-approved, and 30-day extended students are <strong>safe</strong>.
                        </p>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">
                            Type <code className="bg-slate-100 px-1.5 py-0.5 rounded text-red-600">purge</code> to confirm:
                        </label>
                        <input
                            type="text"
                            value={purgeConfirmText}
                            onChange={e => setPurgeConfirmText(e.target.value)}
                            placeholder="Type 'purge' here"
                            className="w-full px-3 py-2.5 rounded-xl border border-red-300 text-sm focus:outline-none focus:ring-2 focus:ring-red-400"
                        />
                    </div>
                    <div className="flex gap-3">
                        <button onClick={() => setShowPurgeModal(false)}
                            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50">
                            Cancel
                        </button>
                        <button onClick={doPurge}
                            disabled={purgeConfirmText.trim().toLowerCase() !== 'purge'}
                            className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-red-500/20">
                            Confirm Purge
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
}
