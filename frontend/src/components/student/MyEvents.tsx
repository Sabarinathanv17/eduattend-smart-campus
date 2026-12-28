import React, { useState, useEffect } from 'react';
import {
  Trophy, Calendar, Users, Award, Sparkles, CheckCircle2,
  Clock, MapPin, AlertCircle, Crown, Info, Layers, Check, ArrowRight
} from 'lucide-react';
import API from '../../api';
import { CollegeEvent, Competition, EventRegistration, CompetitionTeam, User } from '../../types';
import Modal from '../Modal';

interface Props {
  user: User;
}

export default function MyEvents({ user }: Props) {
  const [activeTab, setActiveTab] = useState<'available' | 'my-registrations'>('available');
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [myRegistrations, setMyRegistrations] = useState<EventRegistration[]>([]);
  const [allTeams, setAllTeams] = useState<CompetitionTeam[]>([]);
  const [loading, setLoading] = useState(true);

  // Registration Modal
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null);
  const [showRegModal, setShowRegModal] = useState(false);
  const [suggestedTeamName, setSuggestedTeamName] = useState('');
  const [regLoading, setRegLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [evRes, compRes, regRes, teamRes] = await Promise.all([
        API.get<CollegeEvent[]>('events/college/'),
        API.get<Competition[]>('events/competitions/'),
        API.get<EventRegistration[]>('events/registrations/'),
        API.get<CompetitionTeam[]>('events/teams/')
      ]);
      setEvents(evRes.data);
      setCompetitions(compRes.data);
      setMyRegistrations(regRes.data);
      setAllTeams(teamRes.data);
    } catch (err) {
      console.error('Error fetching events:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleOpenRegister = (comp: Competition) => {
    setSelectedComp(comp);
    setSuggestedTeamName('');
    setShowRegModal(true);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp) return;

    setRegLoading(true);
    try {
      await API.post('events/registrations/', {
        competition_id: selectedComp.id,
        team_name: selectedComp.participation_type === 'group' ? suggestedTeamName.trim() : ''
      });
      setShowRegModal(false);
      setSuccessMessage(`Successfully applied for "${selectedComp.name}"!`);
      setTimeout(() => setSuccessMessage(''), 4000);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Registration failed');
    } finally {
      setRegLoading(false);
    }
  };

  const handleWithdraw = async (regId: number) => {
    if (!window.confirm('Are you sure you want to withdraw your registration?')) return;
    try {
      await API.put(`events/registrations/${regId}/`, { action: 'withdraw' });
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to withdraw');
    }
  };

  // Find team this student belongs to
  const getStudentTeam = (compId: number) => {
    const studentNumericId = Number(user.id || (user as any).student_id);
    return allTeams.find(t =>
      t.competition === compId &&
      (t.members?.some(m => m.student === studentNumericId) || t.captain === studentNumericId)
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header banner */}
      <div className="rounded-3xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 p-6 md:p-8 text-white shadow-xl shadow-indigo-500/10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">College Events & Competitions</h1>
              <p className="text-white/90 text-sm font-medium">Explore campus fests, register for contests, and view your assigned teams</p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 text-center">
            <span className="text-[11px] font-bold uppercase tracking-wider text-white/70 block">My Contests</span>
            <span className="text-xl font-black text-white">{myRegistrations.length}</span>
          </div>
        </div>
      </div>

      {successMessage && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 text-sm font-bold flex items-center gap-2 animate-fade-in">
          <CheckCircle2 size={18} />
          {successMessage}
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl w-fit">
        <button
          onClick={() => setActiveTab('available')}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs md:text-sm transition flex items-center gap-2 ${
            activeTab === 'available'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Sparkles size={16} />
          Explore Events & Competitions
        </button>
        <button
          onClick={() => setActiveTab('my-registrations')}
          className={`px-5 py-2.5 rounded-xl font-bold text-xs md:text-sm transition flex items-center gap-2 ${
            activeTab === 'my-registrations'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Trophy size={16} />
          My Registrations & Teams
          <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 text-[11px]">
            {myRegistrations.length}
          </span>
        </button>
      </div>

      {/* TAB 1: AVAILABLE EVENTS & COMPETITIONS */}
      {activeTab === 'available' && (
        <div className="space-y-8">
          {events.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
              <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-300">No active events right now</p>
              <p className="text-xs text-slate-400 mt-1">Check back later when college authorities announce new events</p>
            </div>
          ) : (
            events.map(ev => {
              const evComps = competitions.filter(c => c.event === ev.id);

              return (
                <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 md:p-8 shadow-sm space-y-6">
                  {/* Event summary header */}
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                          {ev.event_type}
                        </span>
                        <span className="text-xs font-semibold text-slate-400">Organized by {ev.organizer || 'College'}</span>
                      </div>
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white">{ev.title}</h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{ev.description}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl">
                      <div className="flex items-center gap-1.5">
                        <Calendar size={15} className="text-indigo-500" />
                        <span>Date: <strong>{ev.event_date}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin size={15} className="text-rose-500" />
                        <span>Venue: <strong>{ev.venue}</strong></span>
                      </div>
                      {ev.registration_deadline && (
                        <div className="flex items-center gap-1.5">
                          <Clock size={15} className="text-amber-500" />
                          <span>Deadline: <strong>{ev.registration_deadline}</strong></span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Competitions grid */}
                  <div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">
                      Competitions & Contests ({evComps.length})
                    </h3>

                    {evComps.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">No specific competitions listed under this event yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {evComps.map(comp => {
                          const isRegistered = myRegistrations.some(r => r.competition === comp.id && r.status !== 'withdrawn');
                          const myReg = myRegistrations.find(r => r.competition === comp.id);

                          return (
                            <div key={comp.id} className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-800 rounded-3xl p-5 flex flex-col justify-between hover:border-indigo-300 transition">
                              <div>
                                <div className="flex items-start justify-between gap-2 mb-2">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                    comp.participation_type === 'group'
                                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                                      : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                  }`}>
                                    {comp.participation_type === 'group' ? `Group (${comp.min_team_size}-${comp.max_team_size} members)` : 'Individual'}
                                  </span>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    comp.registration_open ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                  }`}>
                                    {comp.registration_open ? 'Open' : 'Closed'}
                                  </span>
                                </div>

                                <h4 className="text-base font-bold text-slate-900 dark:text-white mb-1.5">{comp.name}</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3 line-clamp-2">{comp.description || 'No description.'}</p>

                                {comp.prize_details && (
                                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 text-[11px] text-amber-800 dark:text-amber-300 mb-3">
                                    🏆 <strong>Prizes:</strong> {comp.prize_details}
                                  </div>
                                )}

                                {comp.eligibility_criteria && (
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-4">
                                    <strong>Rules:</strong> {comp.eligibility_criteria}
                                  </p>
                                )}
                              </div>

                              <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                                {isRegistered ? (
                                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                    <CheckCircle2 size={16} />
                                    <span>Registered ({myReg?.status?.toUpperCase()})</span>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => handleOpenRegister(comp)}
                                    disabled={!comp.registration_open}
                                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 active:scale-95"
                                  >
                                    Register Now <ArrowRight size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: MY REGISTRATIONS & TEAMS */}
      {activeTab === 'my-registrations' && (
        <div className="space-y-6">
          {myRegistrations.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
              <Trophy className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-300">You haven't registered for any competitions yet</p>
              <p className="text-xs text-slate-400 mt-1">Switch to the "Explore Events" tab to find contests to join!</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myRegistrations.map(reg => {
                const comp = competitions.find(c => c.id === reg.competition);
                const ev = comp ? events.find(e => e.id === comp.event) : null;
                const assignedTeam = getStudentTeam(reg.competition);
                const studentNumericId = Number(user.id || (user as any).student_id);
                const isCaptain = assignedTeam?.captain === studentNumericId;

                return (
                  <div key={reg.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                    <div>
                      {/* Header */}
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <span className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-400 px-3 py-1 rounded-full">
                          {ev?.title || 'College Event'}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          reg.status === 'approved' ? 'bg-emerald-100 text-emerald-700' :
                          reg.status === 'rejected' ? 'bg-red-100 text-red-700' :
                          reg.status === 'withdrawn' ? 'bg-slate-100 text-slate-600' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {reg.status.toUpperCase()}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-1">{reg.competition_name || comp?.name}</h3>
                      <p className="text-xs text-slate-500 mb-4">
                        Type: <strong>{comp?.participation_type === 'group' ? 'Group Contest' : 'Individual Contest'}</strong>
                      </p>

                      {/* Group & Team Details */}
                      {comp?.participation_type === 'group' && (
                        <div className="mb-4 bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200/60 dark:border-purple-800/40 p-4 rounded-2xl space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-purple-900 dark:text-purple-200">Suggested Team Name:</span>
                            <span className="text-xs font-semibold text-purple-700 dark:text-purple-300">{reg.team_name || 'None submitted'}</span>
                          </div>

                          {assignedTeam ? (
                            <div className="pt-2 border-t border-purple-200/60 dark:border-purple-800/40">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                                  <Crown className="w-4 h-4 text-amber-500" />
                                  Assigned Squad: <strong>{assignedTeam.team_name}</strong>
                                </span>
                                {isCaptain && (
                                  <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-black shadow-sm">
                                    ⭐ YOU ARE CAPTAIN
                                  </span>
                                )}
                              </div>

                              <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
                                <p className="font-semibold text-slate-500">Team Members ({assignedTeam.members?.length || 0}):</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {assignedTeam.members?.map(m => (
                                    <span key={m.id} className="px-2 py-0.5 rounded-lg bg-white dark:bg-slate-900 border border-purple-200 text-xs font-medium">
                                      {m.student_name} {assignedTeam.captain === m.student ? '👑' : ''}
                                    </span>
                                  ))}
                                </div>
                              </div>

                              {assignedTeam.result_position && (
                                <div className="mt-3 p-2 rounded-xl bg-amber-500 text-slate-950 font-black text-xs text-center shadow-sm">
                                  🎉 Result: {assignedTeam.result_position}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div className="text-[11px] text-purple-800 dark:text-purple-300 italic pt-1">
                              ⏳ Admin is reviewing registrations and assembling balanced teams. Your team allocation will appear here soon!
                            </div>
                          )}
                        </div>
                      )}

                      {/* Winners banner if declared */}
                      {comp?.winner_info && (
                        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 p-3 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 mb-3">
                          🏆 <strong>Declared Winners:</strong> {comp.winner_info}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
                      <span className="text-slate-400">Applied: {new Date(reg.registered_at).toLocaleDateString()}</span>
                      {reg.status === 'pending' && (
                        <button
                          onClick={() => handleWithdraw(reg.id)}
                          className="text-red-500 hover:text-red-600 font-semibold"
                        >
                          Withdraw
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* REGISTRATION MODAL */}
      <Modal
        isOpen={showRegModal}
        onClose={() => setShowRegModal(false)}
        title={`Register for: ${selectedComp?.name}`}
      >
        <form onSubmit={handleRegisterSubmit} className="space-y-4">
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-xs text-indigo-900 dark:text-indigo-200 space-y-1">
            <p className="font-bold">Applicant Details:</p>
            <p>{user.name} ({user.register_no || user.rollNo || 'Student'}) • Department: {user.department}</p>
          </div>

          {selectedComp?.participation_type === 'group' ? (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                <Info className="w-4 h-4 text-amber-600 inline mr-1 -mt-0.5" />
                <strong>Group Contest Guidelines:</strong> You can propose your desired team name. As per college guidelines to maintain fair team balancing, <strong>the Admin will assign and finalize eligible team members</strong>.
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                  Proposed Team Name (Optional)
                </label>
                <input
                  type="text"
                  value={suggestedTeamName}
                  onChange={e => setSuggestedTeamName(e.target.value)}
                  placeholder="e.g. GTPC Coders / CyberSquad"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium"
                />
              </div>
            </div>
          ) : (
            <div className="text-xs text-slate-600 dark:text-slate-400">
              This is an <strong>Individual</strong> competition. Your registration will be submitted directly to the event coordinators.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowRegModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={regLoading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md transition disabled:opacity-50"
            >
              {regLoading ? 'Submitting...' : 'Confirm Registration'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
