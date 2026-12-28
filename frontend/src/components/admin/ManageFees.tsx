import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { DollarSign, Plus, Search, Pencil, Trash2 } from 'lucide-react';
import API from '../../api';
import Modal from '../Modal';

interface FeeItem {
    id: number;
    student_id: number;
    student__name: string;
    student__register_no: string;
    semester: number;
    amount_due: number;
    amount_paid: number;
    due_date: string | null;
    fine_amount: number;
    fine_reason: string;
}

interface StudentOption {
    id: number;
    name: string;
    register_no: string;
}

const emptyForm = {
    student: '',
    semester: '1',
    amount_due: '0',
    amount_paid: '0',
    due_date: '',
    fine_amount: '0',
    fine_reason: '',
};

export default function ManageFees() {
    const [fees, setFees] = useState<FeeItem[]>([]);
    const [students, setStudents] = useState<StudentOption[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [search, setSearch] = useState('');
    const [editingFeeId, setEditingFeeId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    const fetchData = async () => {
        try {
            const [feeResponse, studentResponse] = await Promise.all([
                API.get<FeeItem[]>('fees/'),
                API.get<StudentOption[]>('students/'),
            ]);
            setFees(feeResponse.data);
            setStudents(studentResponse.data.map((student: any) => ({
                id: student.id,
                name: student.name,
                register_no: student.register_no || student.rollNo || '',
            })));
        } catch (error) {
            console.error('Error fetching fees:', error);
        }
    };

    useEffect(() => {
        void fetchData();
    }, []);

    const filteredFees = useMemo(() => {
        const term = search.toLowerCase();
        return fees.filter((fee) => {
            const studentLabel = `${fee.student__name} ${fee.student__register_no}`.toLowerCase();
            return studentLabel.includes(term) || String(fee.semester).includes(term);
        });
    }, [fees, search]);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        try {
            const payload = {
                student: form.student,
                semester: Number(form.semester || 1),
                amount_due: Number(form.amount_due || 0),
                amount_paid: Number(form.amount_paid || 0),
                due_date: form.due_date || null,
                fine_amount: Number(form.fine_amount || 0),
                fine_reason: form.fine_reason,
            };

            if (editingFeeId) {
                await API.put(`fees/edit/${editingFeeId}/`, payload);
            } else {
                await API.post('fees/', payload);
            }

            setForm(emptyForm);
            setEditingFeeId(null);
            setShowModal(false);
            await fetchData();
        } catch (error) {
            console.error('Error saving fee:', error);
            alert('Could not save fee to the backend');
        }
    };

    const startEdit = (fee: FeeItem) => {
        setForm({
            student: String(fee.student_id),
            semester: String(fee.semester),
            amount_due: String(fee.amount_due),
            amount_paid: String(fee.amount_paid),
            due_date: fee.due_date || '',
            fine_amount: String(fee.fine_amount || 0),
            fine_reason: fee.fine_reason || '',
        });
        setEditingFeeId(fee.id);
        setShowModal(true);
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Delete this fee record?')) return;
        try {
            await API.delete(`fees/delete/${id}/`);
            await fetchData();
        } catch (error) {
            console.error('Error deleting fee:', error);
            alert('Could not delete fee from the backend');
        }
    };

    return (
        <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Manage Fees</h1>
                    <p className="text-sm text-slate-500 mt-1">Add, edit, and track student fee payments including late fines.</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-medium text-sm hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg shadow-emerald-500/20"
                >
                    <Plus size={18} /> Add Fee
                </button>
            </div>

            <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                    type="text"
                    placeholder="Search by student or semester"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                />
            </div>

            <div className="grid gap-3">
                {filteredFees.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl">
                        <DollarSign className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-400">No fee records found</p>
                    </div>
                ) : (
                    filteredFees.map((fee) => {
                        const balance = Number(fee.amount_due || 0) - Number(fee.amount_paid || 0) + Number(fee.fine_amount || 0);
                        return (
                            <div key={fee.id} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
                                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                                    <div>
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <h3 className="font-semibold text-slate-800">{fee.student__name}</h3>
                                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-xs font-medium">Sem {fee.semester}</span>
                                        </div>
                                        <p className="text-sm text-slate-500 mt-1">{fee.student__register_no}</p>
                                        <p className="text-sm text-slate-500 mt-1">Due: ₹{Number(fee.amount_due || 0).toFixed(2)} • Paid: ₹{Number(fee.amount_paid || 0).toFixed(2)} • Fine: ₹{Number(fee.fine_amount || 0).toFixed(2)}</p>
                                        {fee.fine_reason ? <p className="text-xs text-amber-600 mt-1">Fine: {fee.fine_reason}</p> : null}
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <div className="text-right">
                                            <p className="text-sm font-semibold text-slate-800">Balance ₹{balance.toFixed(2)}</p>
                                            <p className="text-xs text-slate-500">Due date: {fee.due_date ? new Date(fee.due_date).toLocaleDateString() : 'Not set'}</p>
                                        </div>
                                        <button type="button" onClick={() => startEdit(fee)} className="p-2 rounded-lg bg-slate-800/80 text-white hover:bg-slate-700">
                                            <Pencil size={16} />
                                        </button>
                                        <button type="button" onClick={() => handleDelete(fee.id)} className="p-2 rounded-lg bg-red-500/90 text-white hover:bg-red-600">
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditingFeeId(null); setForm(emptyForm); }} title={editingFeeId ? 'Edit Fee' : 'Add New Fee'}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                        <select
                            value={form.student}
                            onChange={(e) => setForm({ ...form, student: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        >
                            <option value="">Select student</option>
                            {students.map((student) => (
                                <option key={student.id} value={student.id}>{student.name} ({student.register_no})</option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
                            <input type="number" min="1" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Due Date</label>
                            <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Amount Due</label>
                            <input type="number" min="0" step="0.01" value={form.amount_due} onChange={(e) => setForm({ ...form, amount_due: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Amount Paid</label>
                            <input type="number" min="0" step="0.01" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Fine Amount</label>
                            <input type="number" min="0" step="0.01" value={form.fine_amount} onChange={(e) => setForm({ ...form, fine_amount: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Fine Reason</label>
                            <input type="text" value={form.fine_reason} onChange={(e) => setForm({ ...form, fine_reason: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Late payment" />
                        </div>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
                        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-medium hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg shadow-emerald-500/20">Save Fee</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
