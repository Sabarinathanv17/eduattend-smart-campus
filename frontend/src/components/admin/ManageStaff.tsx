import { useEffect, useState } from 'react';
import API from '../../api';
import { User } from '../../types';
import Modal from '../Modal';
import { Plus, Edit2, Trash2, Search, Users, Mail, Phone, Camera } from 'lucide-react';

export default function ManageStaff() {
  const [staff, setStaff] = useState<User[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    name: '', email: '', password: '', department: '', staffId: '', phone: '', photo: null as File | null
  });

  const refresh = async () => {
    try {
      const [staffResponse, departmentsResponse] = await Promise.all([
        API.get<User[]>('staffs/'),
        API.get<{ name: string }[]>('departments/'),
      ]);
      setStaff(staffResponse.data);
      setDepartments(departmentsResponse.data.map((department) => department.name));
    } catch (error) {
      console.error('Error loading staff data:', error);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const openAdd = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: 'staff123', department: departments[0] || '', staffId: '', phone: '', photo: null });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setForm({
      name: user.name, email: user.email, password: '',
      department: user.department || '', staffId: user.staffId || '', phone: user.phone || '', photo: null
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('email', form.email);
      if (!editingUser || form.password.trim()) {
        formData.append('password', form.password);
      }
      formData.append('department', form.department);
      formData.append('staff_id', form.staffId);
      formData.append('designation', 'Faculty');
      formData.append('phone', form.phone);

      if (form.photo) {
        formData.append('photo', form.photo);
      }

      if (editingUser) {
        await API.put(`staffs/edit/${editingUser.id}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await API.post('staffs/add/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      await refresh();
      setShowModal(false);
    } catch (error) {
      console.error('Error saving staff:', error);
      alert('Could not save staff to the backend');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this staff member?')) {
      try {
        await API.delete(`staffs/delete/${id}/`);
        await refresh();
      } catch (error) {
        console.error('Error deleting staff:', error);
        alert('Could not delete staff from backend');
      }
    }
  };

  const filtered = staff.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.email.toLowerCase().includes(search.toLowerCase()) ||
    (s.staffId || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manage Staff</h1>
          <p className="text-sm text-slate-500 mt-1">Add, edit, or remove faculty members</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-medium text-sm hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg shadow-emerald-500/20">
          <Plus size={18} /> Add Staff
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
        <input
          type="text"
          placeholder="Search by name, email or staff ID..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
        />
      </div>

      {/* Staff List */}
      <div className="grid gap-3">
        {filtered.length === 0 ? (
          <div className="glass-card text-center py-12 rounded-2xl">
            <Users className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-200">No staff members found</p>
          </div>
        ) : (
          filtered.map((s, i) => (
            <div key={s.id} className="glass-card rounded-xl p-4 hover:shadow-md transition-all animate-slide-in" style={{ animationDelay: `${i * 50}ms` }}>
              <div className="flex items-center gap-4">
                {s.photo ? (
                  <img src={s.photo} alt={s.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-emerald-500/20">
                    {s.name.charAt(0)}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-800">{s.name}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                    <span className="flex items-center gap-1 text-xs text-slate-500">
                      <Mail size={12} /> {s.email}
                    </span>
                    {s.phone && (
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        <Phone size={12} /> {s.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2 mt-2">
                    <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-600 text-xs font-medium">{s.department}</span>
                    {s.staffId && <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium">{s.staffId}</span>}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(s)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(s.id)} className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingUser ? 'Edit Staff' : 'Add New Staff'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Enter full name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
            <input type="text" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Enter username" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Staff ID</label>
              <input type="text" value={form.staffId} onChange={e => setForm({ ...form, staffId: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="STF001" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Phone number" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Department</label>
            <select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
              {departments.length === 0 ? (
                <option value="">No departments available</option>
              ) : (
                departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))
              )}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Profile Photo</label>
            <label className="flex items-center gap-2 w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-100">
              <Camera size={16} />
              <span>{form.photo ? form.photo.name : 'Choose image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => setForm({ ...form, photo: e.target.files?.[0] || null })}
              />
            </label>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input type="text" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required={!editingUser} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-medium hover:from-blue-600 hover:to-blue-700 transition-all shadow-lg shadow-blue-500/20">
              {editingUser ? 'Save Changes' : 'Add Staff'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
