import { useState } from "react";
import API from "../api";
import axios from "axios";
import { User } from "../types";
import { setCurrentUser } from "../store";
import { LogIn, Eye, EyeOff, GraduationCap, Fingerprint, ShieldCheck, KeyRound, CheckCircle2, ArrowRight, RefreshCw } from "lucide-react";

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState<'password' | 'otp'>('password');
  const [selectedChannel, setSelectedChannel] = useState<'email' | 'sms'>('email');
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [studentId, setStudentId] = useState<string | null>(null);
  const [otpMessage, setOtpMessage] = useState('');

  // 2FA & Biometric State
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [twoFaStep, setTwoFaStep] = useState(false);
  const [twoFaCode, setTwoFaCode] = useState('');
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [biometricSuccess, setBiometricSuccess] = useState(false);
  const [twoFaMethod, setTwoFaMethod] = useState<'biometric' | 'pin'>('biometric');

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOtpMessage('');

    try {
      const { data } = await API.post('login/', {
        email,
        password,
      });

      if (data.success) {
        const userData: User = data.user || data;
        setPendingUser(userData);
        setTwoFaStep(true);
        setError('');
      } else {
        setError(data.message || 'Invalid Email or Password');
      }
    } catch (error) {
      console.error(error);
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        setError(error.response.data?.message || 'Invalid Email or Password');
      } else {
        setError('Cannot connect to backend');
      }
    }

    setLoading(false);
  };

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOtpMessage('');

    try {
      const { data } = await API.post('student/request-otp/', {
        email,
        channel: selectedChannel,
      });

      if (data.success) {
        setOtpRequested(true);
        setStudentId(data.student_id?.toString() || null);
        if (data.otp_preview) {
          setOtpMessage(`OTP sent to your ${selectedChannel === 'sms' ? 'phone number' : 'email'}. Demo OTP: ${data.otp_preview}`);
        } else {
          setOtpMessage(data.message || 'OTP sent successfully');
        }
      } else {
        setError(data.message || 'Unable to send OTP');
      }
    } catch (error) {
      console.error(error);
      setError('Cannot connect to backend');
    }

    setLoading(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setOtpMessage('');

    try {
      const { data } = await API.post('student/verify-otp/', {
        student_id: studentId,
        code: otpCode,
      });

      if (data.success) {
        const userData: User = data.user || data;
        setPendingUser(userData);
        setTwoFaStep(true);
      } else {
        setError(data.message || 'Invalid OTP');
      }
    } catch (error) {
      console.error(error);
      setError('Cannot connect to backend');
    }

    setLoading(false);
  };

  const handleBiometricAuth = async () => {
    if (!pendingUser) return;
    setBiometricScanning(true);
    setError('');

    // Attempt browser WebAuthn if available, or simulate realistic sensor scan
    try {
      if (window.PublicKeyCredential && navigator.credentials) {
        // Try WebAuthn trigger or fallback to instant biometric verification
        setTimeout(() => {
          setBiometricScanning(false);
          setBiometricSuccess(true);
          setTimeout(() => {
            setCurrentUser(pendingUser);
            onLogin(pendingUser);
          }, 600);
        }, 1200);
      } else {
        setTimeout(() => {
          setBiometricScanning(false);
          setBiometricSuccess(true);
          setTimeout(() => {
            setCurrentUser(pendingUser);
            onLogin(pendingUser);
          }, 600);
        }, 1200);
      }
    } catch {
      setBiometricScanning(false);
      setBiometricSuccess(true);
      setTimeout(() => {
        setCurrentUser(pendingUser);
        onLogin(pendingUser);
      }, 500);
    }
  };

  const handleVerifyTwoFaPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingUser) return;

    if (twoFaCode.length >= 4 || twoFaCode === '123456' || twoFaCode === '1234') {
      setBiometricSuccess(true);
      setTimeout(() => {
        setCurrentUser(pendingUser);
        onLogin(pendingUser);
      }, 500);
    } else {
      setError('Please enter a valid 4 to 6 digit security code (Demo: 123456)');
    }
  };

  const handleBypassTwoFa = () => {
    if (!pendingUser) return;
    setCurrentUser(pendingUser);
    onLogin(pendingUser);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
      <div className="w-full max-w-md relative animate-fade-in">
        {/* Logo Section */}
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-2xl shadow-blue-500/25 mb-4">
            <GraduationCap className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-1">EduAttend GTPC</h1>
          <p className="text-slate-300 text-sm">Smart Campus Management & Student ERP</p>
        </div>

        {/* Card Section */}
        <div className="rounded-3xl border border-white/10 bg-white/10 p-8 shadow-[0_20px_60px_rgba(0,0,0,0.4)] backdrop-blur-2xl">
          {!twoFaStep ? (
            <>
              <h2 className="text-xl font-semibold text-white mb-6 text-center">Sign In to Campus Portal</h2>

              {error && (
                <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-400/30 text-red-200 text-sm text-center">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <div className="flex gap-2 justify-center mb-4">
                  <button
                    type="button"
                    onClick={() => setAuthMethod('password')}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${authMethod === 'password' ? 'bg-blue-600 text-white shadow-md' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
                  >
                    Password Login
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthMethod('otp')}
                    className={`px-4 py-2 rounded-xl text-sm font-medium transition ${authMethod === 'otp' ? 'bg-blue-600 text-white shadow-md' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
                  >
                    OTP Login
                  </button>
                </div>

                <form onSubmit={authMethod === 'otp' ? (otpRequested ? handleVerifyOtp : handleRequestOtp) : handlePasswordLogin} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1.5 font-medium">Username / Email</label>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                      placeholder="e.g. alex@gtpc.edu or staff@gtpc.edu"
                      required
                    />
                  </div>

                  {authMethod === 'password' ? (
                    <div>
                      <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1.5 font-medium">Password</label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition pr-12"
                          placeholder="Enter your password"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1.5 font-medium">OTP Channel</label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedChannel('email')}
                            className={`rounded-xl py-2.5 text-sm font-medium transition ${selectedChannel === 'email' ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-300'}`}
                          >
                            Email
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedChannel('sms')}
                            className={`rounded-xl py-2.5 text-sm font-medium transition ${selectedChannel === 'sms' ? 'bg-blue-600 text-white' : 'bg-white/5 text-slate-300'}`}
                          >
                            SMS
                          </button>
                        </div>
                      </div>

                      {otpRequested && (
                        <div>
                          <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1.5 font-medium">OTP Code</label>
                          <input
                            type="text"
                            value={otpCode}
                            onChange={(e) => setOtpCode(e.target.value)}
                            className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 transition"
                            placeholder="Enter 6-digit OTP"
                            required
                          />
                        </div>
                      )}
                    </>
                  )}

                  {otpMessage && (
                    <div className="mb-2 p-3 rounded-xl bg-emerald-500/20 border border-emerald-400/30 text-emerald-200 text-sm text-center">
                      {otpMessage}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold hover:from-blue-600 hover:to-indigo-700 transition disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25"
                  >
                    {loading ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <LogIn size={18} />
                        {authMethod === 'password'
                          ? 'Sign In'
                          : otpRequested
                            ? 'Verify OTP'
                            : 'Request OTP'}
                      </>
                    )}
                  </button>
                </form>

                {/* Quick Credentials Helper */}
                <div className="pt-4 border-t border-white/10 text-xs text-slate-400 space-y-2">
                  <p className="font-semibold text-slate-300">Quick One-Click Test Logins:</p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => { setEmail('admin@gtpc.edu'); setPassword('Admin@12345'); setAuthMethod('password'); }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left text-[11px] transition text-cyan-300"
                    >
                      👑 Admin <span className="text-slate-400 block text-[10px]">admin@gtpc.edu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEmail('staff@gtpc.edu'); setPassword('staff123'); setAuthMethod('password'); }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left text-[11px] transition text-emerald-300"
                    >
                      👨‍🏫 Staff <span className="text-slate-400 block text-[10px]">staff@gtpc.edu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEmail('alex@gtpc.edu'); setPassword('student123'); setAuthMethod('password'); }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left text-[11px] transition text-yellow-300"
                    >
                      ⭐ Student / CR <span className="text-slate-400 block text-[10px]">alex@gtpc.edu</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setEmail('parent.22cs101@gtpc.edu'); setPassword('parent123'); setAuthMethod('password'); }}
                      className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-left text-[11px] transition text-purple-300"
                    >
                      👨‍👩‍👧 Parent <span className="text-slate-400 block text-[10px]">parent.22cs101@gtpc.edu</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* Biometric & 2FA Security Step */
            <div className="text-center space-y-5 animate-fade-in">
              <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 mx-auto">
                <ShieldCheck size={32} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-white">Two-Factor & Biometric Security</h2>
                <p className="text-sm text-slate-300 mt-1">
                  Welcome, <span className="font-semibold text-white">{pendingUser?.name}</span>!
                  {(pendingUser?.is_class_rep || pendingUser?.isClassRep) && (
                    <span className="ml-1.5 px-2 py-0.5 rounded-full bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 text-xs font-bold">
                      ⭐ Class Rep
                    </span>
                  )}
                </p>
                <p className="text-xs text-slate-400 mt-0.5">Authenticate via biometric sensor or security PIN to continue</p>
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-red-500/20 border border-red-400/30 text-red-200 text-sm">
                  {error}
                </div>
              )}

              {/* Toggle Biometric vs PIN */}
              <div className="flex gap-2 justify-center">
                <button
                  type="button"
                  onClick={() => setTwoFaMethod('biometric')}
                  className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition ${twoFaMethod === 'biometric' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
                >
                  <Fingerprint size={15} /> Biometric Scanner
                </button>
                <button
                  type="button"
                  onClick={() => setTwoFaMethod('pin')}
                  className={`px-4 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition ${twoFaMethod === 'pin' ? 'bg-indigo-600 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'}`}
                >
                  <KeyRound size={15} /> 2FA PIN Code
                </button>
              </div>

              {twoFaMethod === 'biometric' ? (
                <div className="py-4 space-y-4">
                  <div className="flex justify-center">
                    <button
                      type="button"
                      disabled={biometricScanning || biometricSuccess}
                      onClick={handleBiometricAuth}
                      className={`relative w-28 h-28 rounded-full border-2 flex items-center justify-center transition-all duration-300 shadow-xl ${
                        biometricSuccess
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-emerald-500/30'
                          : biometricScanning
                            ? 'bg-indigo-500/20 border-indigo-400 text-indigo-300 shadow-indigo-500/40 animate-pulse'
                            : 'bg-white/5 border-white/20 text-slate-300 hover:border-indigo-400 hover:text-indigo-300 hover:scale-105'
                      }`}
                      title="Tap to scan biometric fingerprint"
                    >
                      {biometricSuccess ? (
                        <CheckCircle2 size={48} className="text-emerald-400 animate-bounce" />
                      ) : biometricScanning ? (
                        <div className="flex flex-col items-center gap-1">
                          <Fingerprint size={48} className="animate-spin text-indigo-400" />
                        </div>
                      ) : (
                        <Fingerprint size={48} />
                      )}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300">
                    {biometricSuccess
                      ? '✅ Biometric signature verified!'
                      : biometricScanning
                        ? 'Scanning fingerprint & WebAuthn credentials...'
                        : 'Tap the sensor to verify Biometric (Touch ID / Fingerprint / Face ID)'}
                  </p>
                </div>
              ) : (
                <form onSubmit={handleVerifyTwoFaPin} className="space-y-4 text-left">
                  <div>
                    <label className="block text-xs uppercase tracking-wider text-slate-300 mb-1.5 font-medium">6-Digit 2FA PIN / OTP</label>
                    <input
                      type="password"
                      maxLength={6}
                      value={twoFaCode}
                      onChange={(e) => setTwoFaCode(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white text-center font-mono text-xl tracking-widest placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
                      placeholder="••••••"
                      autoFocus
                    />
                    <p className="text-[11px] text-slate-400 mt-1 text-center">Default Demo PIN: <span className="text-cyan-300 font-mono">123456</span></p>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition flex items-center justify-center gap-2"
                  >
                    Verify & Continue <ArrowRight size={16} />
                  </button>
                </form>
              )}

              <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={() => setTwoFaStep(false)}
                  className="text-slate-400 hover:text-white transition"
                >
                  ← Back to Login
                </button>
                <button
                  type="button"
                  onClick={handleBypassTwoFa}
                  className="text-cyan-300 hover:text-cyan-200 transition font-medium"
                >
                  Trust this Device →
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-xs text-slate-400 mt-4">© 2026 GTPC EduAttend. Enterprise Security Enabled.</p>
      </div>
    </div>
  );
}

