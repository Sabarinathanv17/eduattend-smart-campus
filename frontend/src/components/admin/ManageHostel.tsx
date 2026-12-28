import React, { useEffect, useState } from 'react';
import API from '../../api';
import { User } from '../../types';
import Modal from '../Modal';
import {
  Building2, Users, UserPlus, Home, Bed, Shield, Plus,
  Search, Edit2, Trash2, CheckCircle2, AlertCircle, Phone, Mail,
  RefreshCw, Filter, CheckSquare, Square
} from 'lucide-react';

interface Props {
  user: User;
}

interface Warden {
  id: number;
  name: string;
  staffId?: string;
  email: string;
  phone?: string;
  department?: string;
  designation?: string;
  is_warden?: boolean;
  hostel_block_assigned?: string;
  photo?: string;
}

interface StudentItem {
  id: number;
  name: string;
  register_no: string;
  email: string;
  phone?: string;
  department: string;
  year: number;
  section: string;
  is_hostel_student?: boolean;
  hostel_block?: string;
  hostel_room_no?: string;
  warden_id?: number | null;
  warden_name?: string;
}

const DEFAULT_BLOCKS = [
  'Block A - Kaveri Boys Hostel',
  'Block B - Vaigai Boys Hostel',
  'Block C - Bhavani Girls Hostel',
  'Block D - Amaravathi Girls Hostel',
  'Polytechnic Diploma Hostel Block 1',
];

export default function ManageHostel({ user }: Props) {
  const [activeTab, setActiveTab] = useState<'students' | 'wardens'>('students');
  const [wardens, setWardens] = useState<Warden[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters & Search
  const [studentSearch, setStudentSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [hostelStatusFilter, setHostelStatusFilter] = useState<'all' | 'hostel' | 'dayscholar'>('all');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);

  // Modals
  const [showWardenModal, setShowWardenModal] = useState(false);
  const [editingWarden, setEditingWarden] = useState<Warden | null>(null);
  const [wardenForm, setWardenForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    hostel_block_assigned: DEFAULT_BLOCKS[0],
  });

  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignForm, setAssignForm] = useState({
    hostel_block: DEFAULT_BLOCKS[0],
    hostel_room_no: '',
    warden_id: '',
    is_hostel_student: true,
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Fetch Wardens
  const fetchWardens = async () => {
    try {
      const res = await API.get<Warden[]>('hostel/wardens/');
      setWardens(res.data || []);
      if (res.data && res.data.length > 0 && !assignForm.warden_id) {
        setAssignForm(prev => ({ ...prev, warden_id: String(res.data[0].id) }));
      }
    } catch (e) {
      console.error('Failed to fetch wardens:', e);
    }
  };

  // Fetch Students
  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await API.get<StudentItem[]>('hostel/students/');
      setStudents(res.data || []);
    } catch (e) {
      console.error('Failed to fetch hostel students:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWardens();
    fetchStudents();
  }, []);

  // Handle Warden Submit (Add/Edit)
  const handleWardenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    try {
      if (editingWarden) {
        await API.put(`hostel/wardens/${editingWarden.id}/`, wardenForm);
        setMessage({ type: 'success', text: 'Hostel Warden updated successfully!' });
      } else {
        await API.post('hostel/wardens/', wardenForm);
        setMessage({ type: 'success', text: 'New Hostel Warden added successfully!' });
      }
      setShowWardenModal(false);
      setEditingWarden(null);
      setWardenForm({ name: '', email: '', phone: '', password: '', hostel_block_assigned: DEFAULT_BLOCKS[0] });
      await fetchWardens();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save warden.' });
    }
  };

  // Handle Remove Warden
  const handleDeleteWarden = async (wardenId: number) => {
    if (!confirm('Are you sure you want to remove this Hostel Warden?')) return;
    try {
      await API.delete(`hostel/wardens/${wardenId}/`);
      setMessage({ type: 'success', text: 'Hostel Warden removed.' });
      await fetchWardens();
    } catch {
      setMessage({ type: 'error', text: 'Failed to remove warden.' });
    }
  };

  // Bulk Selection Toggle
  const toggleSelectStudent = (id: number) => {
    setSelectedStudentIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const selectAllFiltered = () => {
    if (selectedStudentIds.length === filteredStudents.length) {
      setSelectedStudentIds([]);
    } else {
      setSelectedStudentIds(filteredStudents.map(s => s.id));
    }
  };

  // Assign Selected Students to Hostel
  const handleAssignHostel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedStudentIds.length === 0) return;

    setMessage(null);
    try {
      const res = await API.post('hostel/students/', {
        student_ids: selectedStudentIds,
        is_hostel_student: assignForm.is_hostel_student,
        hostel_block: assignForm.hostel_block,
        hostel_room_no: assignForm.hostel_room_no,
        warden_id: assignForm.warden_id ? Number(assignForm.warden_id) : undefined,
      });

      setMessage({ type: 'success', text: res.data?.message || 'Students updated successfully!' });
      setShowAssignModal(false);
      setSelectedStudentIds([]);
      setAssignForm({ hostel_block: DEFAULT_BLOCKS[0], hostel_room_no: '', warden_id: wardens[0]?.id ? String(wardens[0].id) : '', is_hostel_student: true });
      await fetchStudents();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to update students.' });
    }
  };

  // Quick Remove from Hostel
  const handleRemoveFromHostel = async (studentId: number) => {
    if (!confirm('Remove this student from the hostel resident list?')) return;
    try {
      await API.post('hostel/students/', {
        student_ids: [studentId],
        is_hostel_student: false,
      });
      setMessage({ type: 'success', text: 'Student removed from hostel.' });
      await fetchStudents();
    } catch {
      setMessage({ type: 'error', text: 'Failed to remove student from hostel.' });
    }
  };

  // Filtered Students
  const filteredStudents = students.filter(s => {
    const matchSearch =
      s.name.toLowerCase().includes(studentSearch.toLowerCase()) ||
      s.register_no.toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.hostel_room_no || '').toLowerCase().includes(studentSearch.toLowerCase()) ||
      (s.hostel_block || '').toLowerCase().includes(studentSearch.toLowerCase());

    const matchDept = !deptFilter || s.department === deptFilter;
    const matchHostel =
      hostelStatusFilter === 'all' ||
      (hostelStatusFilter === 'hostel' && s.is_hostel_student) ||
      (hostelStatusFilter === 'dayscholar' && !s.is_hostel_student);

    return matchSearch && matchDept && matchHostel;
  });

  const departments = [...new Set(students.map(s => s.department))].filter(Boolean);
  const hostelCount = students.filter(s => s.is_hostel_student).length;
  const dayScholarCount = students.length - hostelCount;

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white shadow-inner">
            <Home size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Hostel & Warden Administration</h1>
            <p className="text-xs text-amber-100 mt-0.5">
              Manage hostel wardens, resident student enrollments, room allocations, and hostel communications
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => { fetchWardens(); fetchStudents(); }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center mb-2">
            <Bed size={18} />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{hostelCount}</p>
          <p className="text-xs text-slate-500">Hostel Residents</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center mb-2">
            <Shield size={18} />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{wardens.length}</p>
          <p className="text-xs text-slate-500">Active Wardens</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mb-2">
            <Building2 size={18} />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">4 Blocks</p>
          <p className="text-xs text-slate-500">Hostel Buildings</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center mb-2">
            <Users size={18} />
          </div>
          <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{dayScholarCount}</p>
          <p className="text-xs text-slate-500">Day Scholars</p>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`p-3.5 rounded-xl text-sm font-medium flex items-center gap-2 ${
          message.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {message.text}
        </div>
      )}

      {/* Tabs Switcher */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('students')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
            activeTab === 'students'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/25'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Users size={16} /> Student Hostel Allocation ({students.length})
        </button>
        <button
          onClick={() => setActiveTab('wardens')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition ${
            activeTab === 'wardens'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/25'
              : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
          }`}
        >
          <Shield size={16} /> Hostel Wardens ({wardens.length})
        </button>
      </div>

      {/* Tab 1: Student Allocation */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          {/* Action Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              {/* Search */}
              <div className="relative flex-1 min-w-[200px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search student name, roll no, room..."
                  value={studentSearch}
                  onChange={e => setStudentSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              {/* Status Filter */}
              <select
                value={hostelStatusFilter}
                onChange={e => setHostelStatusFilter(e.target.value as any)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
              >
                <option value="all">All Students</option>
                <option value="hostel">🏠 Hostel Residents Only</option>
                <option value="dayscholar">🚶 Day Scholars Only</option>
              </select>

              {/* Department Filter */}
              <select
                value={deptFilter}
                onChange={e => setDeptFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none"
              >
                <option value="">All Departments</option>
                {departments.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {/* Bulk Action Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  if (selectedStudentIds.length === 0) {
                    alert('Please select at least one student from the list using checkboxes.');
                    return;
                  }
                  setShowAssignModal(true);
                }}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md shadow-amber-600/25 transition disabled:opacity-40"
              >
                <Bed size={14} /> Assign to Hostel ({selectedStudentIds.length})
              </button>
            </div>
          </div>

          {/* Students Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="p-3.5 w-10 text-center">
                      <button onClick={selectAllFiltered} className="text-slate-500 hover:text-slate-800">
                        {selectedStudentIds.length === filteredStudents.length && filteredStudents.length > 0 ? (
                          <CheckSquare size={16} className="text-amber-600" />
                        ) : (
                          <Square size={16} />
                        )}
                      </button>
                    </th>
                    <th className="p-3.5">Student Details</th>
                    <th className="p-3.5">Department</th>
                    <th className="p-3.5">Hostel Status</th>
                    <th className="p-3.5">Block & Room</th>
                    <th className="p-3.5">Assigned Warden</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                        Loading student records...
                      </td>
                    </tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-12 text-slate-400">
                        <Home size={32} className="mx-auto mb-2 opacity-30" />
                        No students match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredStudents.map(student => {
                      const isSelected = selectedStudentIds.includes(student.id);
                      return (
                        <tr
                          key={student.id}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition ${
                            isSelected ? 'bg-amber-50/50 dark:bg-amber-950/20' : ''
                          }`}
                        >
                          <td className="p-3.5 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleSelectStudent(student.id)}
                              className="rounded border-slate-300 text-amber-600 focus:ring-amber-400"
                            />
                          </td>
                          <td className="p-3.5">
                            <p className="font-bold text-slate-800 dark:text-slate-100">{student.name}</p>
                            <p className="text-[11px] text-slate-400">{student.register_no} • {student.email}</p>
                          </td>
                          <td className="p-3.5">
                            <p className="font-semibold text-slate-700 dark:text-slate-300">{student.department}</p>
                            <p className="text-[11px] text-slate-400">Year {student.year} • Sec {student.section}</p>
                          </td>
                          <td className="p-3.5">
                            {student.is_hostel_student ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold text-[10px]">
                                🏠 Hostel Resident
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-[10px]">
                                🚶 Day Scholar
                              </span>
                            )}
                          </td>
                          <td className="p-3.5">
                            {student.is_hostel_student ? (
                              <div>
                                <p className="font-semibold text-slate-800 dark:text-slate-200">{student.hostel_block || 'Block A'}</p>
                                <p className="text-[11px] text-amber-600 font-bold">{student.hostel_room_no ? `Room ${student.hostel_room_no}` : 'Room unassigned'}</p>
                              </div>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="p-3.5">
                            {student.is_hostel_student ? (
                              <span className="text-slate-700 dark:text-slate-300 font-medium">
                                {student.warden_name || 'Hostel Warden'}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                          <td className="p-3.5 text-right space-x-1.5">
                            {student.is_hostel_student ? (
                              <button
                                onClick={() => handleRemoveFromHostel(student.id)}
                                className="px-2 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-[11px] font-semibold transition"
                              >
                                Remove
                              </button>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedStudentIds([student.id]);
                                  setShowAssignModal(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold transition shadow-sm"
                              >
                                + Enroll
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Wardens Management */}
      {activeTab === 'wardens' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">Hostel Wardens & In-Charges</h2>
            <button
              onClick={() => {
                setEditingWarden(null);
                setWardenForm({ name: '', email: '', phone: '', password: '', hostel_block_assigned: DEFAULT_BLOCKS[0] });
                setShowWardenModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold shadow-md shadow-amber-600/25 transition"
            >
              <Plus size={15} /> Add Hostel Warden
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {wardens.map(w => (
              <div key={w.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 font-bold flex items-center justify-center text-base">
                      {w.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">{w.name}</h3>
                      <p className="text-[11px] text-amber-600 font-semibold">{w.designation || 'Hostel Warden'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setEditingWarden(w);
                        setWardenForm({
                          name: w.name,
                          email: w.email,
                          phone: w.phone || '',
                          password: '',
                          hostel_block_assigned: w.hostel_block_assigned || DEFAULT_BLOCKS[0],
                        });
                        setShowWardenModal(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
                      title="Edit warden"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteWarden(w.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition"
                      title="Remove warden"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-3">
                  <div className="flex items-center gap-2">
                    <Building2 size={14} className="text-amber-500 shrink-0" />
                    <span className="font-medium truncate">{w.hostel_block_assigned || 'Block A - Kaveri Hostel'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail size={14} className="text-slate-400 shrink-0" />
                    <span className="truncate">{w.email}</span>
                  </div>
                  {w.phone && (
                    <div className="flex items-center gap-2">
                      <Phone size={14} className="text-slate-400 shrink-0" />
                      <span>{w.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Add/Edit Warden */}
      <Modal
        isOpen={showWardenModal}
        onClose={() => setShowWardenModal(false)}
        title={editingWarden ? 'Edit Hostel Warden' : 'Add New Hostel Warden'}
      >
        <form onSubmit={handleWardenSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Warden Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Dr. K. Murugan"
              value={wardenForm.name}
              onChange={e => setWardenForm({ ...wardenForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                placeholder="warden@gtpc.edu"
                value={wardenForm.email}
                onChange={e => setWardenForm({ ...wardenForm, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                placeholder="9876543210"
                value={wardenForm.phone}
                onChange={e => setWardenForm({ ...wardenForm, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Assigned Hostel Block
            </label>
            <select
              value={wardenForm.hostel_block_assigned}
              onChange={e => setWardenForm({ ...wardenForm, hostel_block_assigned: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {DEFAULT_BLOCKS.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          {!editingWarden && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Initial Password
              </label>
              <input
                type="password"
                placeholder="Default: warden123"
                value={wardenForm.password}
                onChange={e => setWardenForm({ ...wardenForm, password: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowWardenModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-lg shadow-amber-600/30 transition"
            >
              {editingWarden ? 'Update Warden' : 'Save Warden'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Assign Students to Hostel */}
      <Modal
        isOpen={showAssignModal}
        onClose={() => setShowAssignModal(false)}
        title={`Assign ${selectedStudentIds.length} Student(s) to Hostel`}
      >
        <form onSubmit={handleAssignHostel} className="space-y-4">
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
            Selected students will be enrolled in the hostel and granted access to the <strong>Hostel Residents Lounge</strong> and <strong>Warden Council</strong> chat boxes.
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Hostel Block
            </label>
            <select
              value={assignForm.hostel_block}
              onChange={e => setAssignForm({ ...assignForm, hostel_block: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            >
              {DEFAULT_BLOCKS.map(b => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Room Number
              </label>
              <input
                type="text"
                placeholder="e.g. 204"
                value={assignForm.hostel_room_no}
                onChange={e => setAssignForm({ ...assignForm, hostel_room_no: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Assigned Warden
              </label>
              <select
                value={assignForm.warden_id}
                onChange={e => setAssignForm({ ...assignForm, warden_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="">Select Warden</option>
                {wardens.map(w => (
                  <option key={w.id} value={w.id}>{w.name} ({w.hostel_block_assigned || 'Warden'})</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAssignModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-bold shadow-lg shadow-amber-600/30 transition"
            >
              Confirm Enrollment
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
