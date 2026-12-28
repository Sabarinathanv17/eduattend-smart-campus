import { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import API from '../../api';
import { User, COLLEGE_CONFIG } from '../../types';
import {
  isAttendanceWindowOpen, openAttendanceWindow, closeAttendanceWindow,
  getAttendanceWindow, getAllAttendance, getStudentsForUser, markAttendance,
  refreshData
} from '../../store';
import Modal from '../Modal';
import {
  Clock, Play, StopCircle, Users, CheckCircle, XCircle, AlertCircle,
  MapPin, Navigation, QrCode, Maximize2, Minimize2, Sparkles,
  CheckCircle2, RefreshCw, Filter, ShieldCheck, UserCheck, Calendar,
  Download, Award
} from 'lucide-react';

interface Props {
  user: User;
}

export default function AttendanceManager({ user }: Props) {
  // Tabs: 'live-qr' vs 'manual-rollcall'
  const [activeTab, setActiveTab] = useState<'live-qr' | 'manual-rollcall'>('live-qr');

  // Live Session Controls
  const [windowOpen, setWindowOpen] = useState(isAttendanceWindowOpen());
  const [currentWindow, setCurrentWindow] = useState(getAttendanceWindow());
  const [subject, setSubject] = useState('Data Structures');
  const [duration, setDuration] = useState('15');
  const [year, setYear] = useState('3rd Year');
  const [section, setSection] = useState('A');
  const [latitude, setLatitude] = useState(COLLEGE_CONFIG.defaultLatitude.toString());
  const [longitude, setLongitude] = useState(COLLEGE_CONFIG.defaultLongitude.toString());
  const [radius, setRadius] = useState(COLLEGE_CONFIG.defaultRadius.toString());
  const [gettingLocation, setGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState('');

  // QR Code Data URL & Projector Modal
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showProjectorModal, setShowProjectorModal] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string>('');

  // Manual Roll Call States
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualSubject, setManualSubject] = useState('Data Structures');
  const [manualPeriod, setManualPeriod] = useState(1);
  const [manualYear, setManualYear] = useState('3rd Year');
  const [manualSection, setManualSection] = useState('A');
  const [manualRoster, setManualRoster] = useState<Record<string, 'present' | 'absent' | 'late'>>({});
  const [manualSaving, setManualSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [attendance, setAttendance] = useState(getAllAttendance());
  const allStudents = getStudentsForUser(user);
  const todayDate = new Date().toISOString().split('T')[0];

  // Listen for store data changes (e.g. when qr_token arrives from server after session creation)
  useEffect(() => {
    const onDataChange = () => {
      const win = getAttendanceWindow();
      setCurrentWindow(win);
      setWindowOpen(isAttendanceWindowOpen());
      setAttendance(getAllAttendance());
    };
    window.addEventListener('sams-data-changed', onDataChange);
    return () => window.removeEventListener('sams-data-changed', onDataChange);
  }, []);

  // Generate QR Code data URL when session is active
  useEffect(() => {
    if (windowOpen && currentWindow?.qr_token) {
      const qrPayload = JSON.stringify({
        app: 'EduAttend',
        type: 'LIVE_ATTENDANCE_SESSION',
        session_id: currentWindow.id,
        qr_token: currentWindow.qr_token,
        subject: currentWindow.subject,
        department: currentWindow.department || user.department,
        year: currentWindow.year,
        section: currentWindow.section,
        expires_at: currentWindow.expiresAt || currentWindow.expires_at,
      });

      QRCode.toDataURL(qrPayload, {
        width: 400,
        margin: 2,
        color: {
          dark: '#0f172a',
          light: '#ffffff',
        },
      })
        .then(url => setQrDataUrl(url))
        .catch(err => console.error('QR Generation error:', err));
    } else {
      setQrDataUrl('');
    }
  }, [windowOpen, currentWindow]);

  // Countdown timer — runs every second (local only, no network calls)
  useEffect(() => {
    const timerInterval = setInterval(() => {
      const open = isAttendanceWindowOpen();
      setWindowOpen(open);
      const cur = getAttendanceWindow();
      setCurrentWindow(cur);

      if (open && cur) {
        const exp = cur.expiresAt || cur.expires_at;
        if (exp) {
          const rem = new Date(exp).getTime() - Date.now();
          if (rem > 0) {
            const m = Math.floor(rem / 60000);
            const s = Math.floor((rem % 60000) / 1000);
            setTimeLeft(`${m}:${s.toString().padStart(2, '0')}`);
          } else {
            setTimeLeft('0:00');
          }
        }
      }
    }, 1000);
    return () => clearInterval(timerInterval);
  }, []);

  // Network polling — every 5 seconds only (prevents server flood)
  useEffect(() => {
    const pollInterval = setInterval(() => {
      void refreshData().catch(() => {});
      setAttendance(getAllAttendance());
    }, 5000);
    return () => clearInterval(pollInterval);
  }, []);

  const getCurrentLocation = () => {
    setGettingLocation(true);
    setLocationError('');

    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by your browser');
      setGettingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLatitude(position.coords.latitude.toFixed(6));
        setLongitude(position.coords.longitude.toFixed(6));
        setGettingLocation(false);
      },
      (error) => {
        setLocationError('Unable to get location: ' + error.message);
        setGettingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleOpen = () => {
    const durationMins = parseInt(duration) || 15;
    const expiresAt = new Date(Date.now() + durationMins * 60 * 1000).toISOString();
    openAttendanceWindow({
      isOpen: true,
      subject,
      openedBy: user.name || user.id,
      openedAt: new Date().toISOString(),
      expiresAt,
      department: user.department || 'CSE',
      year,
      section,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      radius: parseFloat(radius),
    });
    setWindowOpen(true);
    setCurrentWindow(getAttendanceWindow());
  };

  const handleClose = () => {
    closeAttendanceWindow();
    setWindowOpen(false);
    setCurrentWindow(null);
    setShowProjectorModal(false);
  };

  // Filter students by section / year for current live session
  const activeClassStudents = allStudents.filter(s => {
    if (!currentWindow) return true;
    const matchYear = !currentWindow.year || String(s.year).includes(String(currentWindow.year).replace(/\D/g, ''));
    const matchSec = !currentWindow.section || s.section === currentWindow.section;
    return matchYear && matchSec;
  });

  const departmentStudentIds = new Set(allStudents.map(student => student.id));
  const todayAttendance = attendance.filter(a => a.date === todayDate && departmentStudentIds.has(a.studentId));

  // Count present in current live session
  const markedStudentIds = new Set(
    todayAttendance
      .filter(a => a.subject === (currentWindow?.subject || subject) && a.status === 'present')
      .map(a => String(a.studentId))
  );

  // Manual Roll Call Actions
  const filteredManualStudents = allStudents.filter(s => {
    const matchYear = !manualYear || String(s.year).includes(manualYear.replace(/\D/g, ''));
    const matchSec = !manualSection || s.section === manualSection;
    return matchYear && matchSec;
  });

  const setAllManualStatus = (status: 'present' | 'absent' | 'late') => {
    const updated: Record<string, 'present' | 'absent' | 'late'> = {};
    filteredManualStudents.forEach(s => {
      updated[s.id] = status;
    });
    setManualRoster(prev => ({ ...prev, ...updated }));
  };

  const toggleStudentStatus = (studentId: string, status: 'present' | 'absent' | 'late') => {
    setManualRoster(prev => ({
      ...prev,
      [studentId]: prev[studentId] === status ? (status === 'present' ? 'absent' : 'present') : status,
    }));
  };

  const saveManualAttendance = async () => {
    setManualSaving(true);
    setMessage(null);
    try {
      let savedCount = 0;
      for (const student of filteredManualStudents) {
        const stat = manualRoster[student.id] || 'present';
        await API.post('attendance/mark/', {
          student: student.id,
          subject: manualSubject,
          date: manualDate,
          hour: manualPeriod,
          status: stat,
          staff: user.name || 'Faculty',
        });
        savedCount++;
      }
      setMessage({ type: 'success', text: `Successfully saved attendance for ${savedCount} students!` });
      await refreshData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.response?.data?.message || 'Failed to save attendance.' });
    } finally {
      setManualSaving(false);
    }
  };

  const subjects = ['Data Structures', 'DBMS', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Mathematics', 'Physics', 'Digital Electronics', 'Cloud Computing', 'Web Development'];

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-blue-700 via-indigo-700 to-blue-800 text-white shadow-xl">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-xl bg-white/20 border border-white/30 flex items-center justify-center text-white shadow-inner">
            <QrCode size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Smart Attendance Command Center</h1>
            <p className="text-xs text-blue-100 mt-0.5">
              Generate dynamic live QR codes with GPS geofencing or take manual class roll call
            </p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-black/20 backdrop-blur-sm rounded-xl">
          <button
            onClick={() => setActiveTab('live-qr')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'live-qr' ? 'bg-white text-blue-700 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <QrCode size={14} /> Live QR Session
          </button>
          <button
            onClick={() => setActiveTab('manual-rollcall')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition ${
              activeTab === 'manual-rollcall' ? 'bg-white text-blue-700 shadow-sm' : 'text-white/80 hover:text-white'
            }`}
          >
            <UserCheck size={14} /> Manual Roll Call
          </button>
        </div>
      </div>

      {/* TAB 1: LIVE QR CODE SESSION */}
      {activeTab === 'live-qr' && (
        <div className="space-y-6">
          {windowOpen && currentWindow ? (
            /* ACTIVE LIVE SESSION CARD & PROJECTOR VIEW */
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-300 dark:border-emerald-800/60 p-6 shadow-xl space-y-6">
              {/* Top Status Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="relative flex items-center justify-center">
                    <span className="w-4 h-4 rounded-full bg-emerald-500 animate-ping absolute"></span>
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-600 relative"></span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">Live Attendance Session Active</h2>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-extrabold text-xs">
                        🔴 LIVE
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {currentWindow.subject} • {currentWindow.department || 'CSE'} • {currentWindow.year} • Sec {currentWindow.section}
                    </p>
                  </div>
                </div>

                {/* Countdown & Action Buttons */}
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white font-mono font-bold text-sm shadow-inner">
                    <Clock size={16} className="text-emerald-400" />
                    <span>Time Remaining: <strong className="text-emerald-400">{timeLeft || '15:00'}</strong></span>
                  </div>

                  <button
                    onClick={() => setShowProjectorModal(true)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 transition"
                  >
                    <Maximize2 size={15} /> Projector Mode (Fullscreen)
                  </button>

                  <button
                    onClick={handleClose}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 transition"
                  >
                    <StopCircle size={15} /> Close Session
                  </button>
                </div>
              </div>

              {/* Main Session Content: QR Code & Live Attendance Feed */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left: Dynamic QR Code Box */}
                <div className="lg:col-span-5 bg-gradient-to-b from-slate-50 to-indigo-50/40 dark:from-slate-800 dark:to-slate-800/40 p-6 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-col items-center text-center space-y-4">
                  <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-100 flex items-center justify-center">
                    {qrDataUrl ? (
                      <img src={qrDataUrl} alt="Live Attendance QR" className="w-56 h-56 object-contain" />
                    ) : (
                      <div className="w-56 h-56 flex items-center justify-center text-slate-400">
                        <RefreshCw size={24} className="animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="w-full space-y-2">
                    <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                      <p className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">Dynamic QR Token</p>
                      <p className="font-mono text-base text-indigo-600 dark:text-indigo-400 font-extrabold tracking-widest">{currentWindow.qr_token || 'GTPC2026'}</p>
                    </div>
                    <p className="text-xs text-slate-500">
                      📱 Ask students to scan this QR code using the <strong>Mark Attendance</strong> screen on their phones.
                    </p>
                  </div>
                </div>

                {/* Right: Live Metrics & Checked-in Student Roster */}
                <div className="lg:col-span-7 space-y-4">
                  {/* Live Count Metrics */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <p className="text-xs text-slate-500 font-medium">Total In Class</p>
                      <p className="text-2xl font-bold text-slate-800 dark:text-slate-100">{activeClassStudents.length || allStudents.length}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                      <p className="text-xs text-emerald-700 dark:text-emerald-300 font-medium">Checked In (Present)</p>
                      <p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{markedStudentIds.size}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-orange-50 dark:bg-orange-950/40 border border-orange-200 dark:border-orange-800">
                      <p className="text-xs text-orange-700 dark:text-orange-300 font-medium">Pending / Absent</p>
                      <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                        {Math.max(0, (activeClassStudents.length || allStudents.length) - markedStudentIds.size)}
                      </p>
                    </div>
                  </div>

                  {/* Student Live Attendance List */}
                  <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                    <div className="px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                        Live Class Roster ({activeClassStudents.length} Students)
                      </h3>
                      <span className="text-xs text-slate-400">Updates in real-time</span>
                    </div>

                    <div className="divide-y divide-slate-100 dark:divide-slate-700 max-h-80 overflow-y-auto">
                      {(activeClassStudents.length > 0 ? activeClassStudents : allStudents).map(student => {
                        const isMarked = markedStudentIds.has(String(student.id));
                        return (
                          <div key={student.id} className="px-4 py-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/40 transition">
                            <div className="flex items-center gap-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                                isMarked ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {student.name.charAt(0)}
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100">{student.name}</p>
                                <p className="text-[10px] text-slate-400">{student.rollNo || student.register_no} • Sec {student.section}</p>
                              </div>
                            </div>

                            <div>
                              {isMarked ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 text-xs font-bold">
                                  <CheckCircle2 size={12} /> Present
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300 text-xs font-semibold">
                                  Pending
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* START NEW LIVE ATTENDANCE SESSION FORM */
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <Play className="w-5 h-5 text-indigo-600" /> Start Live QR Attendance Session
                </h2>
                <span className="text-xs text-slate-400">Classroom GPS Geofencing Active</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                  <select
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">Session Duration</label>
                  <select
                    value={duration}
                    onChange={e => setDuration(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="5">5 Minutes</option>
                    <option value="10">10 Minutes</option>
                    <option value="15">15 Minutes</option>
                    <option value="30">30 Minutes</option>
                    <option value="45">45 Minutes</option>
                    <option value="60">60 Minutes</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">Target Year</label>
                  <select
                    value={year}
                    onChange={e => setYear(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">Section</label>
                  <select
                    value={section}
                    onChange={e => setSection(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>

              {/* GPS Geofence Settings */}
              <div className="p-5 rounded-2xl bg-indigo-50/60 dark:bg-slate-800/80 border border-indigo-100 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <MapPin size={15} /> Classroom Geofence Coordinates
                  </h3>
                  <button
                    onClick={getCurrentLocation}
                    disabled={gettingLocation}
                    className="flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition"
                  >
                    <Navigation size={13} /> {gettingLocation ? 'Acquiring...' : 'Use My GPS Location'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Latitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={latitude}
                      onChange={e => setLatitude(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Longitude</label>
                    <input
                      type="number"
                      step="0.000001"
                      value={longitude}
                      onChange={e => setLongitude(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Radius (Meters)</label>
                    <input
                      type="number"
                      value={radius}
                      onChange={e => setRadius(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs"
                    />
                  </div>
                </div>

                {locationError && (
                  <p className="text-xs text-red-600">{locationError}</p>
                )}
              </div>

              <button
                onClick={handleOpen}
                className="flex items-center justify-center gap-2 w-full sm:w-auto px-8 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-sm shadow-xl shadow-blue-600/25 transition-all"
              >
                <Play size={18} /> Launch Live Attendance Session & Generate QR Code
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MANUAL ROLL CALL ROSTER */}
      {activeTab === 'manual-rollcall' && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-indigo-600" /> Manual Roll Call Register
              </h2>
              <p className="text-xs text-slate-500">Take attendance directly for the selected class period</p>
            </div>

            {/* Quick Bulk Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setAllManualStatus('present')}
                className="px-3 py-1.5 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold hover:bg-emerald-200 transition"
              >
                ✅ Mark All Present
              </button>
              <button
                onClick={() => setAllManualStatus('absent')}
                className="px-3 py-1.5 rounded-xl bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 text-xs font-bold hover:bg-red-200 transition"
              >
                ❌ Mark All Absent
              </button>
            </div>
          </div>

          {/* Filters Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
            <div>
              <label className="block text-slate-500 font-bold mb-1">Date</label>
              <input
                type="date"
                value={manualDate}
                onChange={e => setManualDate(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Subject</label>
              <select
                value={manualSubject}
                onChange={e => setManualSubject(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none"
              >
                {subjects.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Period / Hour</label>
              <select
                value={manualPeriod}
                onChange={e => setManualPeriod(Number(e.target.value))}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none"
              >
                {[1, 2, 3, 4, 5, 6].map(p => <option key={p} value={p}>Period {p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Year</label>
              <select
                value={manualYear}
                onChange={e => setManualYear(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 font-bold mb-1">Section</label>
              <select
                value={manualSection}
                onChange={e => setManualSection(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white dark:bg-slate-900 focus:outline-none"
              >
                <option value="A">Section A</option>
                <option value="B">Section B</option>
                <option value="C">Section C</option>
              </select>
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

          {/* Student Roster Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold uppercase tracking-wider">
                <tr>
                  <th className="p-3.5">Student Details</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Year & Section</th>
                  <th className="p-3.5 text-center">Status Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredManualStudents.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-12 text-slate-400">
                      No students found for {manualYear} Section {manualSection}
                    </td>
                  </tr>
                ) : (
                  filteredManualStudents.map(s => {
                    const currentStatus = manualRoster[s.id] || 'present';
                    return (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                        <td className="p-3.5">
                          <p className="font-bold text-slate-800 dark:text-slate-100">{s.name}</p>
                          <p className="text-[11px] text-slate-400">{s.rollNo || s.register_no}</p>
                        </td>
                        <td className="p-3.5 font-medium text-slate-600 dark:text-slate-300">{s.department}</td>
                        <td className="p-3.5 text-slate-500">Year {s.year} • Sec {s.section}</td>
                        <td className="p-3.5 text-center space-x-2">
                          <button
                            type="button"
                            onClick={() => toggleStudentStatus(s.id, 'present')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              currentStatus === 'present'
                                ? 'bg-emerald-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            P (Present)
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStudentStatus(s.id, 'absent')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              currentStatus === 'absent'
                                ? 'bg-red-600 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            A (Absent)
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStudentStatus(s.id, 'late')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                              currentStatus === 'late'
                                ? 'bg-amber-500 text-white shadow-sm'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            L (Late)
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end">
            <button
              onClick={saveManualAttendance}
              disabled={manualSaving || filteredManualStudents.length === 0}
              className="flex items-center gap-2 px-8 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-xl shadow-indigo-600/30 transition disabled:opacity-50"
            >
              <CheckCircle size={16} /> {manualSaving ? 'Saving...' : 'Save Manual Attendance Records'}
            </button>
          </div>
        </div>
      )}

      {/* FULLSCREEN PROJECTOR DISPLAY MODAL */}
      <Modal
        isOpen={showProjectorModal}
        onClose={() => setShowProjectorModal(false)}
        title="📽️ Classroom Projector Display Mode"
      >
        <div className="p-4 flex flex-col items-center text-center space-y-6">
          <div className="space-y-1">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-xs">
              🔴 SCAN LIVE QR FOR ATTENDANCE
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-2">{currentWindow?.subject}</h2>
            <p className="text-xs text-slate-500">
              {currentWindow?.department || user.department} • {currentWindow?.year} • Section {currentWindow?.section}
            </p>
          </div>

          {/* Huge QR Code Box */}
          <div className="bg-white p-6 rounded-3xl border-4 border-indigo-600 shadow-2xl flex items-center justify-center">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Projector QR" className="w-72 h-72 object-contain" />
            ) : (
              <div className="w-72 h-72 flex items-center justify-center">
                <RefreshCw size={32} className="animate-spin text-indigo-600" />
              </div>
            )}
          </div>

          {/* Dynamic Token & Timer */}
          <div className="grid grid-cols-2 gap-4 w-full max-w-md">
            <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200">
              <p className="text-[10px] uppercase font-bold text-slate-400">QR Token</p>
              <p className="font-mono text-xl font-black text-indigo-600 tracking-widest">{currentWindow?.qr_token || 'GTPC2026'}</p>
            </div>
            <div className="p-3 rounded-2xl bg-slate-900 text-white">
              <p className="text-[10px] uppercase font-bold text-slate-400">Remaining Time</p>
              <p className="font-mono text-xl font-black text-emerald-400">{timeLeft || '15:00'}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 size={16} className="text-emerald-500" />
            <span><strong>{markedStudentIds.size}</strong> Students Successfully Scanned & Marked Present</span>
          </div>

          <button
            onClick={() => setShowProjectorModal(false)}
            className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-50 transition"
          >
            Close Fullscreen View
          </button>
        </div>
      </Modal>
    </div>
  );
}
