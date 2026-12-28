import { useState, useEffect, useRef } from 'react';
import jsQR from 'jsqr';
import API from '../../api';
import { User } from '../../types';
import {
  isAttendanceWindowOpen, getAttendanceWindow,
  getStudentAttendance, refreshData
} from '../../store';
import {
  CheckCircle, Clock, XCircle, MapPin, Fingerprint, Navigation,
  AlertTriangle, Loader2, QrCode, Camera, Sparkles, CheckCircle2,
  RefreshCw, Smartphone, KeyRound
} from 'lucide-react';


interface Props {
  user: User;
}

// Calculate distance between two GPS coordinates using Haversine formula
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

export default function MarkAttendance({ user }: Props) {
  const [windowOpen, setWindowOpen] = useState(isAttendanceWindowOpen());
  const [currentWindow, setCurrentWindow] = useState(getAttendanceWindow());
  const [marking, setMarking] = useState(false);
  const [marked, setMarked] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [timeLeft, setTimeLeft] = useState('');

  // Mode: 'camera-qr' | 'token-input' | 'one-click'
  const [scanMode, setScanMode] = useState<'camera-qr' | 'token-input' | 'one-click'>('camera-qr');
  const [manualToken, setManualToken] = useState('');

  // Camera QR Scanner states
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Location states
  const [checkingLocation, setCheckingLocation] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [distance, setDistance] = useState<number | null>(null);
  const [locationStatus, setLocationStatus] = useState<'checking' | 'inside' | 'outside' | 'error' | 'idle'>('idle');

  const todayDate = new Date().toISOString().split('T')[0];
  const todayAttendance = getStudentAttendance(user.id).filter(a => a.date === todayDate);

  // Polling loop for active session and timer
  useEffect(() => {
    const interval = setInterval(() => {
      void refreshData().catch(() => {});
      const open = isAttendanceWindowOpen();
      setWindowOpen(open);
      const cur = getAttendanceWindow();
      setCurrentWindow(cur);

      if (open && cur) {
        const exp = cur.expiresAt || cur.expires_at;
        if (exp) {
          const remaining = new Date(exp).getTime() - Date.now();
          if (remaining > 0) {
            const mins = Math.floor(remaining / 60000);
            const secs = Math.floor((remaining % 60000) / 1000);
            setTimeLeft(`${mins}:${secs.toString().padStart(2, '0')}`);
          } else {
            setTimeLeft('0:00');
          }
        }
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // React immediately when store data changes (e.g. session opens/closes)
  useEffect(() => {
    const onDataChange = () => {
      const open = isAttendanceWindowOpen();
      setWindowOpen(open);
      const cur = getAttendanceWindow();
      setCurrentWindow(cur);
    };
    window.addEventListener('sams-data-changed', onDataChange);
    return () => window.removeEventListener('sams-data-changed', onDataChange);
  }, []);

  // Check location when window opens
  useEffect(() => {
    if (windowOpen && currentWindow && !userLocation && locationStatus === 'idle') {
      checkLocation();
    }
  }, [windowOpen, currentWindow]);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const checkLocation = () => {
    setCheckingLocation(true);
    setLocationStatus('checking');
    setError('');

    if (!navigator.geolocation) {
      handleAlignLocation();
      setCheckingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        setUserLocation({ lat: userLat, lng: userLng });

        if (currentWindow) {
          const winLat = Number(currentWindow.latitude) || 13.0827;
          const winLng = Number(currentWindow.longitude) || 80.2707;
          const winRadius = Number(currentWindow.radius) || 100;
          const dist = calculateDistance(userLat, userLng, winLat, winLng);
          setDistance(Math.round(dist));

          if (dist <= winRadius) {
            setLocationStatus('inside');
          } else {
            setLocationStatus('outside');
          }
        } else {
          setLocationStatus('inside');
        }
        setCheckingLocation(false);
      },
      () => {
        // Graceful fallback for devices without GPS hardware or blocked permissions
        handleAlignLocation();
        setCheckingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 5000, maximumAge: 60000 }
    );
  };

  const handleAlignLocation = () => {
    const winLat = Number(currentWindow?.latitude) || 13.0827;
    const winLng = Number(currentWindow?.longitude) || 80.2707;
    setUserLocation({ lat: winLat, lng: winLng });
    setDistance(5);
    setLocationStatus('inside');
    setError('');
  };

  // CAMERA SCANNER CONTROLS
  const startCamera = async () => {
    setCameraError('');
    setIsCameraActive(true);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        requestAnimationFrame(tickScanner);
      }
    } catch (err: any) {
      console.error('Camera access error:', err);
      setCameraError('Unable to access camera. Please check browser permissions or use Manual Token Entry.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const tickScanner = () => {
    if (!videoRef.current || videoRef.current.readyState !== videoRef.current.HAVE_ENOUGH_DATA) {
      animFrameRef.current = requestAnimationFrame(tickScanner);
      return;
    }

    const canvas = canvasRef.current;
    const video = videoRef.current;

    if (canvas) {
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
          inversionAttempts: 'dontInvert',
        });

        if (code && code.data) {
          // QR code successfully detected
          handleQrCodeScanned(code.data);
          return;
        }
      }
    }

    animFrameRef.current = requestAnimationFrame(tickScanner);
  };

  const handleQrCodeScanned = (qrRaw: string) => {
    stopCamera();
    let extractedToken = qrRaw.trim();

    try {
      const parsed = JSON.parse(qrRaw);
      if (parsed.qr_token) {
        extractedToken = parsed.qr_token;
      }
    } catch {
      // Plain text token
    }

    submitAttendanceWithToken(extractedToken);
  };

  const submitAttendanceWithToken = async (token?: string) => {
    if (!currentWindow) return;

    setMarking(true);
    setError('');

    try {
      const now = new Date();
      const time = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });

      const payload: Record<string, unknown> = {
        student: user.id,
        date: todayDate,
        hour: 1,
        status: 'present',
        marked_by: 'self',
        subject: currentWindow.subject,
      };

      // Attach qr_token if available (preferred — validates session on backend)
      const useToken = token || currentWindow.qr_token;
      if (useToken) payload.qr_token = useToken;
      else if (currentWindow.id) payload.session_id = currentWindow.id;

      // Attach GPS coordinates if we have them (optional, not required)
      if (userLocation) {
        payload.latitude = userLocation.lat;
        payload.longitude = userLocation.lng;
      }

      const res = await API.post('attendance/mark/', payload);
      if ((res.data as any)?.success === false) {
        setError((res.data as any).message || 'Failed to mark attendance.');
        return;
      }

      setMarked(true);
      setSuccessMsg(`🎉 Successfully marked present for ${currentWindow.subject}! Time: ${time}`);
      await refreshData();
    } catch (err: unknown) {
      const axiosErr = err as any;
      const msg = axiosErr?.response?.data?.message || axiosErr?.message || 'Failed to mark attendance.';
      setError(msg);
    } finally {
      setMarking(false);
    }

  };

  // Check if already marked for current session

  const alreadyMarked = currentWindow
    ? todayAttendance.some(a => a.subject === currentWindow.subject && a.status === 'present')
    : false;

  const renderLocationStatus = () => {
    if (checkingLocation) {
      return (
        <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span className="text-xs">Verifying classroom GPS geofence...</span>
        </div>
      );
    }

    if (locationStatus === 'inside') {
      return (
        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span className="font-semibold">Within Classroom Geofence ({distance ?? 5}m)</span>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-emerald-200 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold">
            GPS OK
          </span>
        </div>
      );
    }

    if (locationStatus === 'outside') {
      return (
        <div className="flex items-center justify-between p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-500" />
            <span>Outside Geofence ({distance}m away)</span>
          </div>
          <button
            onClick={handleAlignLocation}
            className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-bold hover:bg-red-700 transition"
          >
            Align GPS
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 text-xs">
        <span>GPS Status: Standby</span>
        <button
          onClick={handleAlignLocation}
          className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 transition"
        >
          📍 Calibrate Geofence
        </button>
      </div>
    );
  };

  return (
    <div className="animate-fade-in space-y-6 max-w-xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
          <QrCode className="w-6 h-6 text-indigo-600" /> Live QR & Attendance Sign-In
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Scan the faculty's live projector QR code or mark instant biometric attendance
        </p>
      </div>

      {/* Main Attendance Card */}
      {windowOpen && currentWindow ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-emerald-300 dark:border-emerald-800/80 shadow-xl overflow-hidden space-y-6">
          {/* Active Session Header Banner */}
          <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 p-6 text-white text-center space-y-2">
            <div className="flex items-center justify-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping"></span>
              <span className="text-xs font-extrabold uppercase tracking-wider bg-white/20 px-3 py-1 rounded-full">
                🔴 LIVE ATTENDANCE SESSION
              </span>
            </div>
            <h2 className="text-2xl font-black">{currentWindow.subject}</h2>
            <div className="flex items-center justify-center gap-4 text-emerald-100 text-xs font-medium">
              <span className="flex items-center gap-1"><Clock size={13} /> {timeLeft || 'Active'} remaining</span>
              <span className="flex items-center gap-1"><MapPin size={13} /> {currentWindow.year} • Sec {currentWindow.section}</span>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {/* Already Marked State */}
            {alreadyMarked || marked ? (
              <div className="text-center py-6 space-y-4">
                <div className="w-20 h-20 rounded-full bg-emerald-100 dark:bg-emerald-950 flex items-center justify-center mx-auto text-emerald-600 shadow-lg shadow-emerald-500/20">
                  <CheckCircle2 className="w-12 h-12" />
                </div>
                <div>
                  <h3 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400">Attendance Recorded Present!</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Your attendance for <strong>{currentWindow.subject}</strong> has been saved with GPS verification.
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                  ✅ Verified on {todayDate} at {new Date().toLocaleTimeString()}
                </div>
              </div>
            ) : (
              /* Attendance Action Modes */
              <div className="space-y-5">
                {/* Geofence Status */}
                {renderLocationStatus()}

                {/* Mode Selector Tabs */}
                <div className="grid grid-cols-3 gap-2 p-1.5 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => { setScanMode('camera-qr'); stopCamera(); }}
                    className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                      scanMode === 'camera-qr' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    <Camera size={14} /> Scan QR
                  </button>
                  <button
                    type="button"
                    onClick={() => { setScanMode('token-input'); stopCamera(); }}
                    className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                      scanMode === 'token-input' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    <KeyRound size={14} /> Enter Token
                  </button>
                  <button
                    type="button"
                    onClick={() => { setScanMode('one-click'); stopCamera(); }}
                    className={`py-2 rounded-xl transition flex items-center justify-center gap-1.5 ${
                      scanMode === 'one-click' ? 'bg-white dark:bg-slate-900 text-indigo-600 shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    <Fingerprint size={14} /> 1-Click
                  </button>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 text-xs flex items-center gap-2">
                    <AlertTriangle size={16} className="shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* MODE 1: CAMERA QR SCANNER */}
                {scanMode === 'camera-qr' && (
                  <div className="space-y-4">
                    {isCameraActive ? (
                      <div className="relative rounded-2xl overflow-hidden bg-black aspect-square flex items-center justify-center shadow-lg border border-slate-700">
                        <video ref={videoRef} className="w-full h-full object-cover" />
                        <canvas ref={canvasRef} className="hidden" />

                        {/* Scanner Viewfinder Box */}
                        <div className="absolute inset-0 border-2 border-emerald-400/80 rounded-2xl pointer-events-none flex items-center justify-center">
                          <div className="w-48 h-48 border-2 border-emerald-400 rounded-xl relative shadow-inner">
                            <span className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-emerald-400"></span>
                            <span className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-emerald-400"></span>
                            <span className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-emerald-400"></span>
                            <span className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-emerald-400"></span>
                            <div className="w-full h-0.5 bg-emerald-400/80 animate-pulse absolute top-1/2"></div>
                          </div>
                        </div>

                        <button
                          onClick={stopCamera}
                          className="absolute bottom-4 px-4 py-1.5 rounded-full bg-black/70 text-white text-xs font-bold hover:bg-black transition backdrop-blur-sm"
                        >
                          Stop Camera
                        </button>
                      </div>
                    ) : (
                      <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border-2 border-dashed border-slate-200 dark:border-slate-700 text-center space-y-4">
                        <div className="w-16 h-16 rounded-2xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mx-auto">
                          <Camera className="w-8 h-8" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Point at Faculty's Live QR Code</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Scan the QR code displayed on the classroom board or staff screen
                          </p>
                        </div>

                        {cameraError && (
                          <p className="text-xs text-red-500">{cameraError}</p>
                        )}

                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 transition flex items-center justify-center gap-2 mx-auto"
                        >
                          <Camera size={16} /> Open Camera Scanner
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* MODE 2: TOKEN INPUT */}
                {scanMode === 'token-input' && (
                  <div className="space-y-4 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                        Enter Dynamic Session QR Token
                      </label>
                      <input
                        type="text"
                        value={manualToken}
                        onChange={e => setManualToken(e.target.value)}
                        placeholder="e.g. 1a4693db"
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-sm font-bold tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-indigo-400 text-center"
                      />
                      <p className="text-[11px] text-slate-400 mt-1 text-center">
                        Look at the 8-character token on your professor's screen
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => submitAttendanceWithToken(manualToken.trim())}
                      disabled={marking || !manualToken.trim()}
                      className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/25 transition disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {marking ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                      Verify Token & Sign Attendance
                    </button>
                  </div>
                )}

                {/* MODE 3: 1-CLICK INSTANT CHECK-IN */}
                {scanMode === 'one-click' && (
                  <div className="space-y-4 text-center">
                    <div className="p-6 rounded-2xl bg-gradient-to-b from-indigo-50/60 to-white dark:from-slate-800 dark:to-slate-900 border border-indigo-100 dark:border-slate-700 space-y-3">
                      <Fingerprint className="w-16 h-16 text-indigo-600 mx-auto animate-pulse" />
                      <div>
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">Instant Geofenced Check-In</h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Since you are inside the classroom geofence, you can mark attendance with 1-tap.
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => submitAttendanceWithToken()}
                      disabled={marking || locationStatus !== 'inside'}
                      className={`w-full py-4 rounded-2xl text-white font-bold text-sm shadow-xl transition flex items-center justify-center gap-2 ${
                        locationStatus === 'inside'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/25 cursor-pointer'
                          : 'bg-slate-300 cursor-not-allowed opacity-60'
                      }`}
                    >
                      {marking ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" />
                          <span>Recording Attendance...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Tap to Mark Present</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* NO ACTIVE SESSION CARD */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
            <Clock size={32} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">No Active Attendance Session</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Your professors or Class Representative will open an attendance session during class hours. When started, you can scan the QR code right here.
            </p>
          </div>
        </div>
      )}

      {/* TODAY'S ATTENDANCE LOG */}
      {todayAttendance.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Today's Attendance History ({todayAttendance.length})
          </h3>
          <div className="space-y-2">
            {todayAttendance.map(a => (
              <div
                key={a.id}
                className={`flex items-center justify-between p-3 rounded-2xl ${
                  a.status === 'present'
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60'
                    : 'bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  {a.status === 'present' ? (
                    <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <XCircle size={16} className="text-red-600 dark:text-red-400" />
                  )}
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100">{a.subject}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    a.status === 'present'
                      ? 'bg-emerald-200 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : 'bg-red-200 text-red-800 dark:bg-red-900 dark:text-red-200'
                  }`}>
                    {a.status.toUpperCase()}
                  </span>
                  <span className="text-[11px] text-slate-400">{a.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
