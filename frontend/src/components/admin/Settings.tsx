import { useState } from 'react';
import { Settings as SettingsIcon, Database, Shield, RefreshCw, MapPin, Navigation } from 'lucide-react';
import { COLLEGE_CONFIG } from '../../types';

export default function Settings() {
  const [latitude, setLatitude] = useState(COLLEGE_CONFIG.defaultLatitude.toString());
  const [longitude, setLongitude] = useState(COLLEGE_CONFIG.defaultLongitude.toString());
  const [radius, setRadius] = useState(COLLEGE_CONFIG.defaultRadius.toString());
  const [gettingLocation, setGettingLocation] = useState(false);
  const [saved, setSaved] = useState(false);

  const clearData = () => {
    alert('Data is managed by the Django/MySQL backend. Use the Django admin or database migration tools to reset it safely.');
  };

  const getCurrentLocation = () => {
    setGettingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLatitude(position.coords.latitude.toFixed(6));
          setLongitude(position.coords.longitude.toFixed(6));
          setGettingLocation(false);
        },
        () => {
          alert('Unable to get location');
          setGettingLocation(false);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const saveLocationConfig = () => {
    // In a real app, this would save to backend
    // For now, we'll update the config object
    COLLEGE_CONFIG.defaultLatitude = parseFloat(latitude);
    COLLEGE_CONFIG.defaultLongitude = parseFloat(longitude);
    COLLEGE_CONFIG.defaultRadius = parseFloat(radius);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Settings</h1>
        <p className="text-sm text-slate-500 mt-1">System configuration and management</p>
      </div>

      <div className="max-w-2xl space-y-4">
        {/* General Settings */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">General Settings</h2>
              <p className="text-xs text-slate-500">System configuration</p>
            </div>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <span className="text-sm text-slate-700">Institution Name</span>
              <span className="text-sm font-medium text-slate-800">GTPC College</span>
            </div>
            <div className="flex items-center justify-between py-3 border-b border-slate-100">
              <span className="text-sm text-slate-700">Academic Year</span>
              <span className="text-sm font-medium text-slate-800">2025-2026</span>
            </div>
            <div className="flex items-center justify-between py-3">
              <span className="text-sm text-slate-700">Minimum Attendance %</span>
              <span className="text-sm font-medium text-emerald-600">75%</span>
            </div>
          </div>
        </div>

        {/* GPS Location Settings */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">GPS Location Settings</h2>
              <p className="text-xs text-slate-500">Default college location for attendance</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-4">
            Set the default GPS coordinates for your college. Students must be within the specified radius to mark attendance.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Latitude</label>
              <input
                type="number"
                step="0.000001"
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Longitude</label>
              <input
                type="number"
                step="0.000001"
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Radius (meters)</label>
              <input
                type="number"
                value={radius}
                onChange={(e) => setRadius(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={getCurrentLocation}
              disabled={gettingLocation}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-200 text-emerald-600 text-sm font-medium hover:bg-emerald-50 transition-colors disabled:opacity-50"
            >
              {gettingLocation ? (
                <div className="w-4 h-4 border-2 border-emerald-300 border-t-emerald-600 rounded-full animate-spin"></div>
              ) : (
                <Navigation size={16} />
              )}
              Use Current Location
            </button>
            <button
              onClick={saveLocationConfig}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-white text-sm font-medium hover:bg-emerald-600 transition-colors"
            >
              {saved ? '✓ Saved!' : 'Save Settings'}
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-3">
            💡 Tip: Stand at the center of your college campus when setting the location
          </p>
        </div>

        {/* Data Storage */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-purple-100 flex items-center justify-center">
              <Database className="w-5 h-5 text-purple-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Data Storage</h2>
              <p className="text-xs text-slate-500">Django and MySQL database</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-4">Students, staff, attendance, and marks are loaded from the Django API and stored in MySQL.</p>
          <div className="flex items-center gap-2 p-3 rounded-xl bg-yellow-50 border border-yellow-200 text-sm text-yellow-700">
            <Shield size={16} className="shrink-0" />
            Clearing browser data will remove all records
          </div>
        </div>

        {/* Reset Data */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-red-100 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">Reset Data</h2>
              <p className="text-xs text-slate-500">Clear all data and start fresh</p>
            </div>
          </div>
          <p className="text-sm text-slate-600 mb-4">This will reset all users, attendance records, marks, results, and notifications to default values.</p>
          <button onClick={clearData} className="px-4 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-colors">
            Reset All Data
          </button>
        </div>
      </div>
    </div>
  );
}
