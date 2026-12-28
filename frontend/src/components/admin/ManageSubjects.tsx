import { useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Trash2 } from 'lucide-react';
import API from '../../api';
import Modal from '../Modal';

type Subject = { id: number; code: string; name: string; department: string; semester: number; credits: number };
const empty = { code: '', name: '', department: '', semester: '1', credits: '4' };

export default function ManageSubjects() {
  const [items, setItems] = useState<Subject[]>([]);
  const [departments, setDepartments] = useState<{ name: string }[]>([]);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const load = async () => {
    const [a, d] = await Promise.all([API.get<Subject[]>('subjects/'), API.get<{ name: string }[]>('departments/')]);
    setItems(a.data); setDepartments(d.data);
  };
  useEffect(() => { void load(); }, []);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...form, semester: Number(form.semester), credits: Number(form.credits) };
    if (editing) await API.put(`subjects/edit/${editing}/`, payload); else await API.post('subjects/add/', payload);
    setForm(empty); setEditing(null); setOpen(false); await load();
  };
  const edit = (item: Subject) => { setEditing(item.id); setForm({ code: item.code, name: item.name, department: item.department, semester: String(item.semester), credits: String(item.credits) }); setOpen(true); };
  const remove = async (id: number) => { if (!confirm('Delete this subject?')) return; await API.delete(`subjects/delete/${id}/`); await load(); };
  return <div className="space-y-5">
    <div className="flex items-center justify-between"><div><h1 className="text-2xl font-bold text-slate-800">Subjects</h1><p className="text-sm text-slate-500">Manage subjects used by marks, results and timetable.</p></div><button onClick={() => { setEditing(null); setForm(empty); setOpen(true); }} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white flex items-center gap-2"><Plus size={17}/> Add Subject</button></div>
    <div className="grid gap-3">{items.map(item => <div key={item.id} className="bg-white rounded-2xl border border-slate-100 p-4 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600"><BookOpen size={18}/></div><div><h3 className="font-semibold text-slate-800">{item.code} — {item.name}</h3><p className="text-sm text-slate-500">{item.department || 'All'} • Semester {item.semester} • {item.credits} credits</p></div></div><div className="flex gap-2"><button onClick={() => edit(item)} className="p-2 rounded-lg bg-slate-100"><Pencil size={16}/></button><button onClick={() => void remove(item.id)} className="p-2 rounded-lg bg-red-50 text-red-600"><Trash2 size={16}/></button></div></div>)}{items.length === 0 && <div className="bg-white rounded-2xl p-10 text-center text-slate-500">No subjects yet.</div>}</div>
    <Modal isOpen={open} onClose={() => setOpen(false)} title={editing ? 'Edit Subject' : 'Add Subject'}><form onSubmit={save} className="space-y-4"><input required placeholder="Subject code" value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className="w-full rounded-xl border p-3"/><input required placeholder="Subject name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border p-3"/><select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="w-full rounded-xl border p-3"><option value="">All departments</option>{departments.map(d => <option key={d.name} value={d.name}>{d.name}</option>)}</select><div className="grid grid-cols-2 gap-3"><input type="number" min="1" value={form.semester} onChange={e => setForm({ ...form, semester: e.target.value })} className="w-full rounded-xl border p-3"/><input type="number" min="1" value={form.credits} onChange={e => setForm({ ...form, credits: e.target.value })} className="w-full rounded-xl border p-3"/></div><button className="w-full rounded-xl bg-blue-600 py-3 text-white font-semibold">Save Subject</button></form></Modal>
  </div>;
}
