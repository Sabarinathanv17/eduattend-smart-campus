import { useEffect, useState } from 'react';
import API from '../api';
import { User } from '../types';
import { Trash2, UserPlus, Search, Plus, Edit2 } from 'lucide-react';
import Modal from './Modal';

interface Props {
    user: User;
}

const initialForm = {
    name: '',
    email: '',
    password: '',
    phone: '',
    student: '',
};

export default function ManageParents({ user }: Props) {
    const [parents, setParents] = useState<User[]>([]);
    const [students, setStudents] = useState<User[]>([]);
    const [search, setSearch] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [editingParent, setEditingParent] = useState<User | null>(null);
    const [form, setForm] = useState(initialForm);

    const fetchParents = async () => {
        try {
            const response = await API.get<any[]>('parents/');
            setParents(response.data.map((item) => ({
                id: String(item.id),
                name: String(item.name),
                email: String(item.email),
                phone: String(item.phone || ''),
                studentId: String(item.student_id),
                studentName: String(item.student__name || ''),
                rollNo: String(item.student__register_no || ''),
                role: 'parent',
                department: String(item.department || ''),
                year: item.year ? String(item.year) : undefined,
            })));
        } catch (error) {
            console.error('Error loading parents:', error);
        }
    };

    const fetchStudents = async () => {
        try {
            const response = await API.post<any[]>('students/', {
                role: user.role,
                staff_id: user.id,
            });
            setStudents(response.data.map((item) => ({
                id: String(item.id),
                name: String(item.name),
                email: String(item.email || ''),
                rollNo: String(item.register_no || item.rollNo || ''),
                department: String(item.department || ''),
                role: 'student' as const,
            })));
        } catch (error) {
            console.error('Error loading students:', error);
        }
    };

    useEffect(() => {
        fetchParents();
        fetchStudents();
    }, []);

    const refresh = async () => {
        await Promise.all([fetchParents(), fetchStudents()]);
    };

    const openAddModal = () => {
        setEditingParent(null);
        setForm({ ...initialForm, student: students[0]?.id || '' });
        setShowModal(true);
    };

    const openEditModal = (parent: User) => {
        setEditingParent(parent);
        setForm({
            name: parent.name,
            email: parent.email,
            password: '',
            phone: parent.phone || '',
            student: parent.studentId || '',
        });
        setShowModal(true);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            name: form.name,
            email: form.email,
            ...(form.password.trim() ? { password: form.password } : {}),
            phone: form.phone,
            student: form.student,
        };

        try {
            if (editingParent) {
                await API.put(`parents/edit/${editingParent.id}/`, payload);
            } else {
                await API.post('parents/add/', payload);
            }
            await refresh();
            setShowModal(false);
        } catch (error) {
            console.error('Error saving parent:', error);
            alert('Could not save parent');
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Delete this parent?')) return;
        try {
            await API.delete(`parents/delete/${id}/`);
            await fetchParents();
        } catch (error) {
            console.error('Error deleting parent:', error);
            alert('Could not delete parent');
        }
    };

    const filtered = parents.filter((parent) => {
        const lower = search.toLowerCase();
        return (
            parent.name.toLowerCase().includes(lower) ||
            parent.email.toLowerCase().includes(lower) ||
            parent.studentName?.toLowerCase().includes(lower) ||
            parent.rollNo?.toLowerCase().includes(lower)
        );
    });

    return (
        <div className="animate-fade-in">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Manage Parents</h1>
                    <p className="text-sm text-slate-500 mt-1">Create, update, and remove parent accounts.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-full sm:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search parents, students, or roll no..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                    </div>
                    <button
                        onClick={openAddModal}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2.5 text-sm font-semibold text-white hover:from-emerald-600 hover:to-teal-600 transition"
                    >
                        <Plus size={16} /> Add Parent
                    </button>
                </div>
            </div>

            <div className="glass-card rounded-3xl border border-slate-200 p-5">
                <div className="flex items-center justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-3xl bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white shadow-lg">
                            <UserPlus className="w-6 h-6" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-700">Parent Accounts</p>
                            <p className="text-xs text-slate-500">{parents.length} parent records</p>
                        </div>
                    </div>
                </div>

                {filtered.length === 0 ? (
                    <div className="rounded-3xl bg-slate-50 p-8 text-center text-slate-500">
                        No parent records found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-left border-separate border-spacing-y-3">
                            <thead>
                                <tr className="text-xs uppercase tracking-wide text-slate-500">
                                    <th className="px-3 py-3">Parent</th>
                                    <th className="px-3 py-3">Email</th>
                                    <th className="px-3 py-3">Phone</th>
                                    <th className="px-3 py-3">Student</th>
                                    <th className="px-3 py-3">Roll No</th>
                                    <th className="px-3 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.map((parent) => (
                                    <tr key={parent.id} className="bg-white rounded-3xl shadow-sm border border-slate-200">
                                        <td className="px-3 py-4 text-sm font-medium text-slate-800">{parent.name}</td>
                                        <td className="px-3 py-4 text-sm text-slate-500">{parent.email}</td>
                                        <td className="px-3 py-4 text-sm text-slate-500">{parent.phone || '—'}</td>
                                        <td className="px-3 py-4 text-sm text-slate-500">{parent.studentName || '—'}</td>
                                        <td className="px-3 py-4 text-sm text-slate-500">{parent.rollNo || '—'}</td>
                                        <td className="px-3 py-4 flex flex-wrap items-center gap-2">
                                            <button
                                                onClick={() => openEditModal(parent)}
                                                className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                                            >
                                                <Edit2 size={14} /> Edit
                                            </button>
                                            <button
                                                onClick={() => handleDelete(parent.id)}
                                                className="inline-flex items-center gap-2 rounded-full bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-100 transition"
                                            >
                                                <Trash2 size={14} /> Delete
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingParent ? 'Edit Parent' : 'Add Parent'}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Parent Name</label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Parent Email</label>
                        <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
                            <input
                                type="text"
                                value={form.password}
                                onChange={(e) => setForm({ ...form, password: e.target.value })}
                                required={!editingParent}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                            <input
                                type="text"
                                value={form.phone}
                                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Student</label>
                        <select
                            value={form.student}
                            onChange={(e) => setForm({ ...form, student: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                        >
                            <option value="">Select a student</option>
                            {students.map((student) => (
                                <option key={student.id} value={student.id}>
                                    {student.name} — {student.rollNo}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={() => setShowModal(false)}
                            className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white text-sm font-medium hover:from-blue-600 hover:to-indigo-600 transition-all shadow-lg shadow-blue-500/20"
                        >
                            {editingParent ? 'Save Changes' : 'Add Parent'}
                        </button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
