import { User } from '../types';
import {
  LayoutDashboard, Users, ClipboardList, BookOpen,
  Bell, LogOut, GraduationCap, CheckCircle, BarChart3,
  Settings, FileText, Calendar, Shield, X, Menu, Trophy, Building2, UserPlus, DollarSign, Sparkles, MessageCircle, Home
} from 'lucide-react';
import { useState } from 'react';

interface SidebarProps {
  user: User;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
}

export default function Sidebar({ user, activeTab, onTabChange, onLogout }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const getMenuItems = () => {
    switch (user.role) {
      case 'admin':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'events', label: 'Events & Contests', icon: Trophy },
          { id: 'manage-staff', label: 'Manage Staff', icon: Users },
          { id: 'manage-students', label: 'Manage Students', icon: GraduationCap },
          { id: 'manage-parents', label: 'Manage Parents', icon: UserPlus },
          { id: 'manage-departments', label: 'Manage Departments', icon: Building2 },
          { id: 'manage-subjects', label: 'Subjects', icon: BookOpen },
          { id: 'attendance', label: 'Attendance', icon: ClipboardList },
          { id: 'ca-marks', label: 'CA Marks', icon: FileText },
          { id: 'results', label: 'Results', icon: BarChart3 },
          { id: 'fees', label: 'Fees', icon: DollarSign },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'chat', label: 'Campus Chat', icon: MessageCircle },
          { id: 'manage-hostel', label: 'Hostel Manager', icon: Home },
          { id: 'smart-campus', label: 'Smart Campus', icon: Sparkles },
          { id: 'polytechnic-graduation', label: 'Graduation', icon: Shield },
          { id: 'settings', label: 'Settings', icon: Settings },
        ];
      case 'staff':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'events', label: 'Events & Contests', icon: Trophy },
          { id: 'manage-students', label: 'Students', icon: GraduationCap },
          { id: 'manage-parents', label: 'Parents', icon: UserPlus },
          { id: 'attendance', label: 'Attendance', icon: ClipboardList },
          { id: 'upload-ca', label: 'Upload CA Marks', icon: BookOpen },
          { id: 'upload-results', label: 'Upload Results', icon: BarChart3 },
          { id: 'fees', label: 'Fees & Payments', icon: DollarSign },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'chat', label: 'Campus Chat', icon: MessageCircle },
          { id: 'manage-hostel', label: 'Hostel', icon: Home },
          { id: 'smart-campus', label: 'Smart Campus', icon: Sparkles },
        ];
      case 'student':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'events', label: 'Events & Contests', icon: Trophy },
          { id: 'mark-attendance', label: 'Mark Attendance', icon: CheckCircle },
          { id: 'my-attendance', label: 'My Attendance', icon: Calendar },
          { id: 'my-ca-marks', label: 'CA Marks', icon: BookOpen },
          { id: 'my-results', label: 'Results', icon: BarChart3 },
          { id: 'ranking-board', label: 'Ranking Board', icon: Trophy },
          { id: 'fees', label: 'Fees & Payments', icon: DollarSign },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'chat', label: 'Student Chat', icon: MessageCircle },
          { id: 'smart-campus', label: 'Smart Campus', icon: Sparkles },
        ];

      case 'parent':
        return [
          { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { id: 'fees', label: 'Fees & Payments', icon: DollarSign },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'chat', label: 'Campus Chat', icon: MessageCircle },
          { id: 'smart-campus', label: 'Smart Campus', icon: Sparkles },
        ];
      default:
        return [];
    }
  };

  const menuItems = getMenuItems();
  const roleColors = {
    admin: 'from-red-500 to-orange-500',
    staff: 'from-emerald-500 to-teal-500',
    student: 'from-blue-500 to-indigo-500',
    parent: 'from-indigo-500 to-violet-500',
  };

  const roleIcons = {
    admin: Shield,
    staff: Users,
    student: GraduationCap,
    parent: Users,
  };

  const RoleIcon = roleIcons[user.role] || Users;

  const sidebarContent = (
    <>
      {/* Profile Section */}
      <div className="p-4 mx-3 mt-3 rounded-2xl border border-white/10 bg-white/10 backdrop-blur-xl shadow-[0_8px_30px_rgba(15,23,42,0.18)]">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={user.photo || '/images/profile-placeholder.svg'}
              alt={user.name}
              className="w-11 h-11 rounded-xl object-cover border border-white/20 shadow-sm"
            />
            <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-gradient-to-br ${roleColors[user.role]} flex items-center justify-center border border-white/30`}>
              <RoleIcon size={11} className="text-white" />
            </div>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h3 className="text-sm font-semibold text-white truncate">{user.name}</h3>
            </div>
            <p className="text-xs text-slate-300 capitalize">{user.role} • {user.department}</p>
            {(user.is_class_rep || user.isClassRep) && (
              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold tracking-wide shadow-sm">
                ⭐ Class Rep (CR)
              </span>
            )}
          </div>
          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden p-1.5 rounded-lg bg-white/10 text-slate-200 hover:bg-white/20"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3 space-y-2 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => { onTabChange(item.id); setMobileOpen(false); }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl border text-sm font-medium transition-all duration-200 backdrop-blur-md ${isActive
                ? 'bg-cyan-500/15 border-cyan-400/20 text-cyan-100 shadow-[0_6px_16px_rgba(34,211,238,0.08)]'
                : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10 hover:border-white/20 hover:text-white'
                }`}
            >
              <Icon size={18} className={isActive ? 'text-cyan-300' : 'text-slate-300/80'} />
              {item.label}
              {isActive && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-cyan-300"></div>}
            </button>
          );
        })}
      </nav>

      {/* Logout */}
      <div className="p-3 mx-3 mb-3 rounded-2xl border border-white/10 bg-white/10 backdrop-blur-xl shadow-[0_6px_16px_rgba(15,23,42,0.12)]">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-200 hover:bg-red-500/15 transition-all"
        >
          <LogOut size={18} />
          Sign Out
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setMobileOpen(true)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl bg-slate-900/70 text-white shadow-lg border border-white/10 backdrop-blur-xl"
      >
        <Menu size={20} />
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-slate-900/45 backdrop-blur-2xl border border-white/10 flex flex-col transition-transform duration-300 lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} shadow-[0_16px_40px_rgba(2,6,23,0.22)] lg:shadow-[0_16px_40px_rgba(2,6,23,0.16)]`}>
        {sidebarContent}
      </aside>
    </>
  );
}
