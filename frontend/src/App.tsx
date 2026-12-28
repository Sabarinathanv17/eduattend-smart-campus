import { useState, useEffect } from 'react';
import { User } from './types';
import { getCurrentUser, logoutUser, refreshData } from './store';
import Login from './components/Login';
import Sidebar from './components/Sidebar';

// Admin components
import AdminDashboard from './components/admin/AdminDashboard';
import EventsManager from './components/admin/EventsManager';
import ManageStaff from './components/admin/ManageStaff';
import AdminAttendance from './components/admin/AdminAttendance';
import AdminCAMarks from './components/admin/AdminCAMarks';
import AdminResults from './components/admin/AdminResults';
import Settings from './components/admin/Settings';
import ManageDepartments from './components/admin/ManageDepartments';
import ManageSubjects from './components/admin/ManageSubjects';
import ManageFees from './components/admin/ManageFees';
import PolytechnicGraduation from './components/admin/PolytechnicGraduation';
import ManageHostel from './components/admin/ManageHostel';

// Staff components
import StaffDashboard from './components/staff/StaffDashboard';
import AttendanceManager from './components/staff/AttendanceManager';
import UploadCAMarks from './components/staff/UploadCAMarks';
import UploadResults from './components/staff/UploadResults';

// Student components
import StudentDashboard from './components/student/StudentDashboard';
import ParentDashboard from './components/parent/ParentDashboard';
import MarkAttendance from './components/student/MarkAttendance';
import MyAttendance from './components/student/MyAttendance';
import MyCAMarks from './components/student/MyCAMarks';
import MyResults from './components/student/MyResults';
import RankingBoard from './components/student/RankingBoard';
import MyEvents from './components/student/MyEvents';

// Shared components

import ManageStudents from './components/ManageStudents';
import ManageParents from './components/ManageParents';
import Notifications from './components/Notifications';
import FeesPayments from './components/FeesPayments';
import SmartCampusHub from './components/SmartCampusHub';
import CampusChat from './components/CampusChat';

import { Bell, GraduationCap, RefreshCw, Sun, Moon } from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(getCurrentUser());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('eduattend-dark') === '1');

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    const refreshApp = () => setCurrentTime(new Date());
    window.addEventListener('sams-data-changed', refreshApp);
    return () => {
      clearInterval(timer);
      window.removeEventListener('sams-data-changed', refreshApp);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark-theme', darkMode);
    localStorage.setItem('eduattend-dark', darkMode ? '1' : '0');
  }, [darkMode]);

  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setActiveTab('dashboard');
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const renderContent = () => {
    switch (user.role) {
      case 'admin':
        switch (activeTab) {
          case 'dashboard': return <AdminDashboard />;
          case 'events': return <EventsManager user={user} />;
          case 'manage-staff': return <ManageStaff />;
          case 'manage-departments': return <ManageDepartments />;
          case 'manage-subjects': return <ManageSubjects />;
          case 'manage-students': return <ManageStudents canEdit={true} user={user} />;
          case 'manage-parents': return <ManageParents user={user} />;
          case 'attendance': return <AdminAttendance />;
          case 'ca-marks': return <AdminCAMarks />;
          case 'results': return <AdminResults />;
          case 'fees': return <ManageFees />;
          case 'notifications': return <Notifications user={user} />;
          case 'chat': return <CampusChat user={user} />;
          case 'manage-hostel': return <ManageHostel user={user} />;
          case 'smart-campus': return <SmartCampusHub user={user} />;
          case 'settings': return <Settings />;
          case 'polytechnic-graduation': return <PolytechnicGraduation />;
          default: return <AdminDashboard />;
        }
      case 'staff':
        switch (activeTab) {
          case 'dashboard': return <StaffDashboard user={user} />;
          case 'events': return <EventsManager user={user} />;
          case 'manage-students': return <ManageStudents canEdit={true} user={user} />;
          case 'manage-parents': return <ManageParents user={user} />;
          case 'attendance': return <AttendanceManager user={user} />;
          case 'upload-ca': return <UploadCAMarks user={user} />;
          case 'upload-results': return <UploadResults user={user} />;
          case 'notifications': return <Notifications user={user} />;
          case 'chat': return <CampusChat user={user} />;
          case 'manage-hostel': return <ManageHostel user={user} />;
          case 'smart-campus': return <SmartCampusHub user={user} />;
          case 'fees': return <FeesPayments user={user} />;
          default: return <StaffDashboard user={user} />;
        }
      case 'student':
        switch (activeTab) {
          case 'dashboard': return <StudentDashboard user={user} />;
          case 'events': return <MyEvents user={user} />;
          case 'mark-attendance': return <MarkAttendance user={user} />;
          case 'my-attendance': return <MyAttendance user={user} />;
          case 'my-ca-marks': return <MyCAMarks user={user} />;
          case 'my-results': return <MyResults user={user} />;
          case 'ranking-board': return <RankingBoard user={user} />;
          case 'fees': return <FeesPayments user={user} />;
          case 'notifications': return <Notifications user={user} />;
          case 'chat': return <CampusChat user={user} />;
          case 'smart-campus': return <SmartCampusHub user={user} />;
          default: return <StudentDashboard user={user} />;
        }

      case 'parent':
        switch (activeTab) {
          case 'dashboard': return <ParentDashboard user={user} />;
          case 'fees': return <FeesPayments user={user} />;
          case 'notifications': return <Notifications user={user} />;
          case 'chat': return <CampusChat user={user} />;
          case 'smart-campus': return <SmartCampusHub user={user} />;
          default: return <ParentDashboard user={user} />;
        }
      default:
        return <div>Unknown role</div>;
    }
  };

  const roleLabels = {
    admin: 'Administrator',
    staff: 'Faculty Member',
    student: 'Student',
    parent: 'Parent / Guardian',
  };

  return (
    <div className="min-h-screen flex bg-transparent">
      <Sidebar user={user} activeTab={activeTab} onTabChange={setActiveTab} onLogout={handleLogout} />

      <main className="flex-1 min-w-0">
        {/* Top Bar */}
        <header className="bg-white/80 backdrop-blur-xl border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3 pl-12 lg:pl-0">
            <div className="hidden sm:flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-cyan-600" />
              <span className="text-sm font-semibold text-slate-800">GTPC Attendance</span>
            </div>
            <span className="hidden sm:block text-slate-400">|</span>
            <span className="text-sm text-slate-600">{roleLabels[user.role]}</span>
            {(user.is_class_rep || user.isClassRep) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold shadow-sm">
                ⭐ Class Representative
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              onClick={() => refreshData()}
              className="relative p-2 rounded-xl glass-btn"
              title="Reload page data"
            >
              <RefreshCw size={20} />
            </button>
            <button
              onClick={() => setDarkMode(v => !v)}
              className="relative p-2 rounded-xl glass-btn"
              title="Toggle dark mode"
            >
              {darkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <div className="hidden sm:block text-right">
              <p className="text-xs text-slate-400">
                {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })}
              </p>
              <p className="text-xs font-mono text-slate-400">
                {currentTime.toLocaleTimeString()}
              </p>
            </div>
            <button
              onClick={() => setActiveTab('notifications')}
              className="relative p-2 rounded-xl glass-btn"
            >
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500"></span>
            </button>
            <div className="flex items-center gap-2">
              <img
                src={user.photo || '/images/profile-placeholder.svg'}
                alt={user.name}
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 shadow-sm"
              />
              <div className="hidden md:block text-left">
                <span className="text-sm font-medium text-slate-700 block">{user.name}</span>
                {(user.is_class_rep || user.isClassRep) && (
                  <span className="text-[10px] text-amber-600 font-bold block">⭐ Class Rep</span>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 lg:p-6 min-h-[calc(100vh-92px)]">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
