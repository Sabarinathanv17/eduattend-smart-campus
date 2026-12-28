import { useState } from 'react';
import { User, Notification } from '../types';
import { getNotificationsForRole, addNotification, deleteNotification, getAllNotifications, getUserById } from '../store';
import Modal from './Modal';
import { Bell, Plus, Trash2, PartyPopper, FileText, AlertTriangle, Megaphone, Calendar } from 'lucide-react';

interface Props {
  user: User;
}

export default function Notifications({ user }: Props) {
  const [notifications, setNotifications] = useState<Notification[]>(
    user.role === 'admin' ? getAllNotifications() : getNotificationsForRole(user.role)
  );
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '', message: '', type: 'general' as Notification['type'], targetRole: 'all' as Notification['targetRole']
  });

  const refresh = () => {
    setNotifications(user.role === 'admin' ? getAllNotifications() : getNotificationsForRole(user.role));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addNotification({
      ...form,
      createdBy: user.id,
      createdByRole: user.role,
    });
    refresh();
    setShowModal(false);
    setForm({ title: '', message: '', type: 'general', targetRole: 'all' });
  };

  const handleDelete = (id: string) => {
    if (confirm('Delete this notification?')) {
      deleteNotification(id);
      refresh();
    }
  };

  const typeIcons: Record<string, typeof Bell> = {
    festival: PartyPopper,
    exam: FileText,
    urgent: AlertTriangle,
    general: Megaphone,
  };

  const typeColors: Record<string, string> = {
    festival: 'bg-pink-100 text-pink-600 border-pink-200',
    exam: 'bg-blue-100 text-blue-600 border-blue-200',
    urgent: 'bg-red-100 text-red-600 border-red-200',
    general: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  const canCreate = user.role === 'admin' || user.role === 'staff';
  const canDelete = user.role === 'admin' || user.role === 'staff';

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Notifications</h1>
          <p className="text-sm text-slate-500 mt-1">
            {user.role === 'student' ? 'Updates from your institution' : 'Create and manage notifications'}
          </p>
        </div>
        {canCreate && (
          <button onClick={() => setShowModal(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 text-white font-medium text-sm hover:from-orange-600 hover:to-pink-600 transition-all shadow-lg shadow-orange-500/20">
            <Plus size={18} /> Create Notification
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl">
            <Bell className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">No notifications yet</p>
          </div>
        ) : (
          [...notifications].reverse().map((n, i) => {
            const Icon = typeIcons[n.type] || Bell;
            const creator = getUserById(n.createdBy);
            return (
              <div key={n.id} className="bg-white rounded-xl p-5 shadow-sm border border-slate-100 hover:shadow-md transition-all animate-slide-in" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${typeColors[n.type]}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-slate-800">{n.title}</h3>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`px-2 py-0.5 rounded-md text-xs font-medium capitalize ${typeColors[n.type]}`}>
                          {n.type}
                        </span>
                        {canDelete && (
                          <button onClick={() => handleDelete(n.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400 hover:text-red-500 transition-colors">
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{n.message}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-3">
                      <span className="flex items-center gap-1 text-xs text-slate-400">
                        <Calendar size={12} />
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                      <span className="text-xs text-slate-400">
                        By: {creator?.name || 'Unknown'} ({n.createdByRole})
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-500 text-xs">
                        For: {n.targetRole === 'all' ? 'Everyone' : n.targetRole}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Create Notification Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Create Notification">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm({...form, title: e.target.value})}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              placeholder="e.g., Exam Schedule Update"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Message</label>
            <textarea
              value={form.message}
              onChange={e => setForm({...form, message: e.target.value})}
              required
              rows={4}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
              placeholder="Write your notification message..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Type</label>
              <select value={form.type} onChange={e => setForm({...form, type: e.target.value as Notification['type']})} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="general">📢 General</option>
                <option value="exam">📝 Exam</option>
                <option value="festival">🎉 Festival</option>
                <option value="urgent">⚠️ Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Target Audience</label>
              <select value={form.targetRole} onChange={e => setForm({...form, targetRole: e.target.value as Notification['targetRole']})} className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="all">All</option>
                <option value="students">Students Only</option>
                <option value="staff">Staff Only</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">Cancel</button>
            <button type="submit" className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-pink-500 text-white text-sm font-medium hover:from-orange-600 hover:to-pink-600 transition-all shadow-lg shadow-orange-500/20">
              Send Notification
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
