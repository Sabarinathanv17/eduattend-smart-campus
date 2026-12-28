import { useEffect, useState, type FormEvent } from 'react';
import API from '../../api';
import Modal from '../Modal';
import { Building2, Plus, Search, UserCircle2 } from 'lucide-react';

interface DepartmentItem {
    id: number;
    name: string;
    code: string;
    hod: string;
    description: string;
}

const emptyForm = {
    name: '',
    code: '',
    hod: '',
    description: '',
};

export default function ManageDepartments() {
    const [departments, setDepartments] = useState<DepartmentItem[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [search, setSearch] = useState('');
    const [editingDepartmentId, setEditingDepartmentId] = useState<number | null>(null);
    const [form, setForm] = useState(emptyForm);

    const fetchDepartments = async () => {
        try {
            const response = await API.get<DepartmentItem[]>('departments/');
            setDepartments(response.data);
        } catch (error) {
            console.error('Error fetching departments:', error);
        }
    };

    useEffect(() => {
        void fetchDepartments();
    }, []);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        try {
            if (editingDepartmentId) {
                await API.put(`departments/edit/${editingDepartmentId}/`, form);
            } else {
                await API.post('departments/add/', form);
            }
            setForm(emptyForm);
            setEditingDepartmentId(null);
            await fetchDepartments();
            setShowModal(false);
        } catch (error) {
            console.error('Error saving department:', error);
            alert('Could not save department to the backend');
        }
    };

    const startEdit = (department: DepartmentItem) => {
        setForm({
            name: department.name,
            code: department.code,
            hod: department.hod,
            description: department.description,
        });
        setEditingDepartmentId(department.id);
        setShowModal(true);
    };

    const handleDelete = async (id: number) => {
        if (!window.confirm('Delete this department?')) return;

        try {
            await API.delete(`departments/delete/${id}/`);
            await fetchDepartments();
        } catch (error) {
            console.error('Error deleting department:', error);
            alert('Could not delete department from the backend');
        }
    };

    const filtered = departments.filter((department) => {
        const query = search.toLowerCase();
        return (
            department.name.toLowerCase().includes(query) ||
            department.code.toLowerCase().includes(query) ||
            department.hod.toLowerCase().includes(query)
        );
    });

    return (
        <div className="animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Manage Departments</h1>
                    <p className="text-sm text-slate-500 mt-1">Create and organize academic departments</p>
                </div>
                <button
                    onClick={() => setShowModal(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white font-medium text-sm hover:from-purple-600 hover:to-indigo-600 transition-all shadow-lg shadow-purple-500/20"
                >
                    <Plus size={18} /> Add Department
                </button>
            </div>

            <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                    type="text"
                    placeholder="Search departments"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                />
            </div>

            <div className="grid gap-3">
                {filtered.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl">
                        <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-400">No departments found</p>
                    </div>
                ) : (
                    filtered.map((department) => (
                        <div key={department.id} className="bg-white rounded-xl p-4 shadow-sm border border-slate-100">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-purple-500/20">
                                    {department.name.charAt(0)}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="font-semibold text-slate-800">{department.name}</h3>
                                        <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-600 text-xs font-medium">{department.code}</span>
                                    </div>
                                    <div className="flex items-center gap-2 mt-2 text-sm text-slate-500">
                                        <UserCircle2 size={14} />
                                        <span>{department.hod || 'No HOD assigned'}</span>
                                    </div>
                                    {department.description && <p className="text-sm text-slate-500 mt-2">{department.description}</p>}
                                </div>
                                <div className="flex items-center gap-2 mt-4">
                                    <button
                                        type="button"
                                        onClick={() => startEdit(department)}
                                        className="px-3 py-2 rounded-xl bg-slate-800/80 text-white text-sm font-medium hover:bg-slate-700 transition-all"
                                    >
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(department.id)}
                                        className="px-3 py-2 rounded-xl bg-red-500/90 text-white text-sm font-medium hover:bg-red-600 transition-all"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>

            <Modal isOpen={showModal} onClose={() => {
                setShowModal(false);
                setEditingDepartmentId(null);
                setForm(emptyForm);
            }} title={editingDepartmentId ? 'Edit Department' : 'Add New Department'}>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Department Name</label>
                        <input
                            type="text"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="Computer Science"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Department Code</label>
                        <input
                            type="text"
                            value={form.code}
                            onChange={(e) => setForm({ ...form, code: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="CSE"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">HOD Name</label>
                        <input
                            type="text"
                            value={form.hod}
                            onChange={(e) => setForm({ ...form, hod: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="Dr. Jane Doe"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
                        <textarea
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            rows={3}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                            placeholder="Short department description"
                        />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
                        <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 text-white text-sm font-medium hover:from-purple-600 hover:to-indigo-600 transition-all shadow-lg shadow-purple-500/20">Save Department</button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
