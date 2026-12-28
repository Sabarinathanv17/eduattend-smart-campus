import { useState, useEffect } from 'react';
import { getAttendancePercentage } from '../store';
import API from '../api';
import { User } from '../types';
import Modal from './Modal';
import { Plus, Edit2, Trash2, Search, GraduationCap, Phone, Percent, Star, UserPlus, Calendar, Camera } from 'lucide-react';

interface Props {
  canEdit: boolean;
  user: User;
}

export default function ManageStudents({ canEdit, user }: Props) {
  const [students, setStudents] = useState<User[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const visibleStudents = students;
  const [showModal, setShowModal] = useState(false);

  const fetchStudents = async () => {
    try {
      const [studentsResponse, departmentsResponse] = await Promise.all([
        API.post('students/', { role: user.role, staff_id: user.id }),
        API.get<{ name: string }[]>('departments/'),
      ]);
      setStudents(studentsResponse.data);
      setDepartments(departmentsResponse.data.map((department) => department.name));
    } catch (error) {
      console.error('Error fetching students:', error);
    }
  };

  const fetchTimetable = async () => {
    if (user.role !== 'staff') return;
    try {
      const response = await API.post<any[]>('timetables/', { role: user.role, staff_id: user.id });
      setTimetable(response.data);
    } catch (error) {
      console.error('Error fetching timetable:', error);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchTimetable();
  }, []);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showParentModal, setShowParentModal] = useState(false);
  const [selectedParentStudent, setSelectedParentStudent] = useState<User | null>(null);
  const [parentForm, setParentForm] = useState({ name: '', email: '', password: 'parent123', phone: '' });
  const [search, setSearch] = useState('');
  const [filterYear, setFilterYear] = useState('');
  const [filterSection, setFilterSection] = useState('');
  const [timetable, setTimetable] = useState<any[]>([]);
  const [form, setForm] = useState({
    name: '', email: '', password: '', department: user.department || '', rollNo: '', year: '', section: '', phone: '', dateOfBirth: '', gender: '', isClassRep: false, address: '', isHostelStudent: false, hostelBlock: 'Block A - Kaveri Boys Hostel', hostelRoomNo: '', photo: null as File | null
  });

  const refresh = async () => {
    await fetchStudents();
  };

  const openAdd = () => {
    setEditingUser(null);
    setForm({ name: '', email: '', password: 'student123', department: user.role === 'staff' ? user.department : departments[0] || '', rollNo: '', year: '1st Year', section: 'A', phone: '', dateOfBirth: '', gender: '', isClassRep: false, address: '', isHostelStudent: false, hostelBlock: 'Block A - Kaveri Boys Hostel', hostelRoomNo: '', photo: null });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setForm({
      name: user.name || '', email: user.email || '', password: '',
      department: user.department || '', rollNo: user.rollNo || user.register_no || '',
      year: user.year || '', section: user.section || '', phone: user.phone || '',
      dateOfBirth: user.dateOfBirth || '', gender: user.gender || '',
      isClassRep: Boolean(user.isClassRep), address: (user as any).address || '',
      isHostelStudent: Boolean((user as any).is_hostel_student || (user as any).isHostelStudent),
      hostelBlock: (user as any).hostel_block || (user as any).hostelBlock || 'Block A - Kaveri Boys Hostel',
      hostelRoomNo: (user as any).hostel_room_no || (user as any).hostelRoomNo || '',
      photo: null
    });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('register_no', form.rollNo);
      formData.append('email', form.email);
      if (!editingUser || form.password.trim()) {
        formData.append('password', form.password);
      }
      formData.append('department', user.role === 'staff' ? user.department : form.department);
      formData.append('year', form.year);
      formData.append('section', form.section);
      formData.append('phone', form.phone);
      if (form.dateOfBirth) formData.append('date_of_birth', form.dateOfBirth);
      formData.append('gender', form.gender);
      formData.append('is_class_rep', String(form.isClassRep));
      formData.append('is_hostel_student', String(form.isHostelStudent));
      formData.append('hostel_block', form.isHostelStudent ? form.hostelBlock : '');
      formData.append('hostel_room_no', form.isHostelStudent ? form.hostelRoomNo : '');
      formData.append('role', 'student');
      formData.append('address', form.address || '');

      if (form.photo) {
        formData.append('photo', form.photo);
      }

      if (editingUser) {
        await API.put(`students/edit/${editingUser.id}/`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await API.post('students/add/', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      }

      await refresh();
      setShowModal(false);
    } catch (error) {
      console.error('Error saving student:', error);
      alert('Could not save student to backend');
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to remove this student?')) {
      try {
        await API.delete(`students/delete/${id}/`);
        await refresh();
      } catch (error) {
        console.error('Error deleting student:', error);
        alert('Could not delete student from backend');
      }
    }
  };

  const openParentModal = (student: User) => {
    setSelectedParentStudent(student);
    setParentForm({ name: '', email: '', password: 'parent123', phone: '' });
    setShowParentModal(true);
  };

  const handleParentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedParentStudent) return;

    try {
      await API.post('parents/add/', {
        student: selectedParentStudent.id,
        name: parentForm.name,
        email: parentForm.email,
        password: parentForm.password,
        phone: parentForm.phone,
      });
      setShowParentModal(false);
      setSelectedParentStudent(null);
      setParentForm({ name: '', email: '', password: 'parent123', phone: '' });
      alert('Parent added successfully');
    } catch (error) {
      console.error('Error adding parent:', error);
      alert('Could not save parent to backend');
    }
  };

  const makeClassRep = async (id: string) => {
    try {
      await API.post(`students/${id}/class-rep/`);
      await refresh();
    } catch {
      alert('Could not assign class representative');
    }
  };

  const filtered = visibleStudents.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      (s.rollNo || '').toLowerCase().includes(search.toLowerCase());
    const matchYear = !filterYear || s.year === filterYear;
    const matchSection = !filterSection || s.section === filterSection;
    return matchSearch && matchYear && matchSection;
  });

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manage Students</h1>
          <p className="text-sm text-slate-500 mt-1">{filtered.length} students in {user.role === 'staff' ? user.department : 'the current scope'}</p>
        </div>
        {canEdit && (
          <button onClick={openAdd} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-medium text-sm hover:from-blue-600 hover:to-indigo-600 transition-all shadow-lg shadow-blue-500/20">
            <Plus size={18} /> Add Student
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Search by name, email or roll no..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
        </div>
        <select value={filterYear} onChange={e => setFilterYear(e.target.value)} className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">All Years</option>
          <option value="1st Year">1st Year</option>
          <option value="2nd Year">2nd Year</option>
          <option value="3rd Year">3rd Year</option>
          <option value="4th Year">4th Year</option>
        </select>
        <select value={filterSection} onChange={e => setFilterSection(e.target.value)} className="px-3 py-2.5 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
          <option value="">All Sections</option>
          <option value="A">Section A</option>
          <option value="B">Section B</option>
          <option value="C">Section C</option>
        </select>
      </div>

      {/* Student List */}
      <div className="grid gap-3">
        {filtered.length === 0 ? (
          <div className="glass-card text-center py-12 rounded-2xl">
            <GraduationCap className="w-12 h-12 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-200">No students found</p>
          </div>
        ) : (
          <>
            {user.role === 'staff' && timetable.length > 0 && (
              <div className="glass-card rounded-2xl p-5 mb-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-800">Department Timetable</h2>
                    <p className="text-sm text-slate-500 mt-1">Class schedule for your department</p>
                  </div>
                  <div className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                    <Calendar size={16} /> Staff view
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left border-separate border-spacing-y-2">
                    <thead>
                      <tr className="text-xs uppercase tracking-wide text-slate-500">
                        <th className="px-3 py-2.5">Day</th>
                        <th className="px-3 py-2.5">Period 1</th>
                        <th className="px-3 py-2.5">Period 2</th>
                        <th className="px-3 py-2.5">Period 3</th>
                        <th className="px-3 py-2.5">Period 4</th>
                        <th className="px-3 py-2.5">Period 5</th>
                        <th className="px-3 py-2.5">Period 6</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timetable.map((row) => {
                        const isSunday = row.day === 'Sunday' || row.is_holiday;
                        const isSaturday = row.day === 'Saturday' || row.is_random_day_order;

                        if (isSunday) {
                          return (
                            <tr key={`${row.day}-${row.id}`} className="bg-amber-50 border border-amber-200">
                              <td className="px-3 py-3 text-sm font-semibold text-amber-700">Sunday</td>
                              <td colSpan={6} className="px-3 py-3 text-center text-xs font-semibold text-amber-700">
                                🌴 Sunday Leave / Weekly Holiday
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <tr key={`${row.day}-${row.id}`} className={`bg-white/90 border border-slate-200 ${isSaturday ? 'bg-purple-50/50' : ''}`}>
                            <td className="px-3 py-3 text-sm font-medium text-slate-800">
                              {row.day}
                              {isSaturday && <span className="ml-1 text-[10px] bg-purple-100 text-purple-700 px-1 py-0.5 rounded font-bold">Day Order</span>}
                            </td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period1}</td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period2}</td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period3}</td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period4}</td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period5}</td>
                            <td className="px-3 py-3 text-sm text-slate-600">{row.period6}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {filtered.map((s, i) => {
              const attendancePct = getAttendancePercentage(s.id);
              return (
                <div key={s.id} className="glass-card rounded-xl p-4 hover:shadow-md transition-all animate-slide-in" style={{ animationDelay: `${i * 30}ms` }}>
                  <div className="flex items-center gap-4">
                    {s.photo ? (
                      <img src={s.photo} alt={s.name} className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-blue-500/20">
                        {s.name.charAt(0)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-800">{s.name}</h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                        <span className="text-xs text-slate-500">@{s.email}</span>
                        {s.phone && (
                          <span className="flex items-center gap-1 text-xs text-slate-500">
                            <Phone size={12} /> {s.phone}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {s.rollNo && <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 text-xs font-medium">{s.rollNo}</span>}
                        {s.year && <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-600 text-xs font-medium">{s.year}</span>}
                        {s.section && <span className="px-2 py-0.5 rounded-md bg-orange-50 text-orange-600 text-xs font-medium">Sec {s.section}</span>}
                            {s.dateOfBirth && <span className="px-2 py-0.5 rounded-md bg-pink-50 text-pink-600 text-xs font-medium">DOB: {s.dateOfBirth}</span>}
                            {s.gender && <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-600 text-xs font-medium">{s.gender}</span>}
                            {s.isClassRep && <span className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-yellow-50 text-yellow-700 text-xs font-semibold"><Star size={11} fill="currentColor" /> Class Representative</span>}
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${attendancePct >= 75 ? 'bg-emerald-50 text-emerald-600' :
                          attendancePct >= 50 ? 'bg-yellow-50 text-yellow-600' :
                            'bg-red-50 text-red-600'
                          }`}>
                          <Percent size={10} /> {attendancePct}% Attendance
                        </span>
                      </div>
                    </div>
                    {canEdit && (
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(s)} className="p-2 rounded-lg hover:bg-blue-50 text-blue-500 transition-colors">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(s.id)} className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors">
                          <Trash2 size={16} />
                        </button>
                        <button onClick={() => openParentModal(s)} title="Add parent for this student" className="p-2 rounded-lg hover:bg-green-50 text-emerald-500 transition-colors">
                          <UserPlus size={16} />
                        </button>
                        <button onClick={() => makeClassRep(s.id)} title={s.isClassRep ? 'Current class representative' : 'Make class representative'} className={`p-2 rounded-lg transition-colors ${s.isClassRep ? 'bg-yellow-100 text-yellow-600' : 'hover:bg-yellow-50 text-slate-400'}`}>
                          <Star size={16} fill={s.isClassRep ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingUser ? 'Edit Student' : 'Add New Student'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
            <input type="text" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Enter full name" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Username</label>
              <input type="text" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Username" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Roll Number</label>
              <input type="text" value={form.rollNo} onChange={e => setForm({ ...form, rollNo: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="CS2024001" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Year</label>
              <select value={form.year} onChange={e => setForm({ ...form, year: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Section</label>
              <select value={form.section} onChange={e => setForm({ ...form, section: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="text" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Phone" />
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
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
              <input type="date" value={form.dateOfBirth} onChange={e => setForm({ ...form, dateOfBirth: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
              <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="">Select</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Address</label>
            <textarea
              value={form.address}
              onChange={e => setForm({ ...form, address: e.target.value })}
              rows={2}
              placeholder="Student residential address"
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            />
          </div>
          <div className="flex items-center gap-3 p-3 rounded-xl bg-amber-50 border border-amber-200">
            <input
              type="checkbox"
              id="isClassRep"
              checked={form.isClassRep}
              onChange={e => setForm({ ...form, isClassRep: e.target.checked })}
              className="w-4 h-4 rounded accent-amber-500"
            />
            <label htmlFor="isClassRep" className="text-sm font-medium text-amber-800 cursor-pointer select-none">
              ⭐ Assign as Class Representative (CR)
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-orange-50 border border-orange-200 space-y-3">
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="isHostelStudent"
                checked={form.isHostelStudent}
                onChange={e => setForm({ ...form, isHostelStudent: e.target.checked })}
                className="w-4 h-4 rounded accent-orange-500"
              />
              <label htmlFor="isHostelStudent" className="text-sm font-medium text-orange-900 cursor-pointer select-none">
                🏠 Enrolled as Hostel Resident
              </label>
            </div>

            {form.isHostelStudent && (
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-xs font-semibold text-orange-800 mb-1">Hostel Block</label>
                  <select
                    value={form.hostelBlock}
                    onChange={e => setForm({ ...form, hostelBlock: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-orange-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-orange-400"
                  >
                    <option value="Block A - Kaveri Boys Hostel">Block A - Kaveri Boys Hostel</option>
                    <option value="Block B - Vaigai Boys Hostel">Block B - Vaigai Boys Hostel</option>
                    <option value="Block C - Bhavani Girls Hostel">Block C - Bhavani Girls Hostel</option>
                    <option value="Block D - Amaravathi Girls Hostel">Block D - Amaravathi Girls Hostel</option>
                    <option value="Polytechnic Diploma Hostel Block 1">Polytechnic Diploma Hostel Block 1</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-orange-800 mb-1">Room Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 204"
                    value={form.hostelRoomNo}
                    onChange={e => setForm({ ...form, hostelRoomNo: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg border border-orange-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-orange-400"
                  />
                </div>
              </div>
            )}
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
              {editingUser ? 'Save Changes' : 'Add Student'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={showParentModal} onClose={() => setShowParentModal(false)} title={selectedParentStudent ? `Add Parent for ${selectedParentStudent.name}` : 'Add Parent'}>
        <form onSubmit={handleParentSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Parent Name</label>
            <input type="text" value={parentForm.name} onChange={e => setParentForm({ ...parentForm, name: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Parent full name" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Parent Email</label>
            <input type="email" value={parentForm.email} onChange={e => setParentForm({ ...parentForm, email: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="parent@example.com" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <input type="text" value={parentForm.password} onChange={e => setParentForm({ ...parentForm, password: e.target.value })} required className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
              <input type="text" value={parentForm.phone} onChange={e => setParentForm({ ...parentForm, phone: e.target.value })} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400" placeholder="Parent phone" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowParentModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 text-white text-sm font-medium hover:from-emerald-600 hover:to-teal-600 transition-all shadow-lg shadow-emerald-500/20">Save Parent</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
