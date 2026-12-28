import React, { useState, useEffect } from 'react';
import {
  Trophy, Calendar, Users, Award, Plus, Edit2, Trash2, CheckCircle2,
  XCircle, Clock, MapPin, UserCheck, ShieldAlert, Sparkles, Filter,
  ChevronRight, AlertCircle, Crown, Info, Eye, Layers
} from 'lucide-react';
import API from '../../api';
import { CollegeEvent, Competition, EventRegistration, CompetitionTeam, User } from '../../types';
import Modal from '../Modal';

interface Props {
  user: User;
}

export default function EventsManager({ user }: Props) {
  const [activeTab, setActiveTab] = useState<'events' | 'competitions' | 'registrations' | 'teams'>('events');
  
  // Data lists
  const [events, setEvents] = useState<CollegeEvent[]>([]);
  const [competitions, setCompetitions] = useState<Competition[]>([]);
  const [registrations, setRegistrations] = useState<EventRegistration[]>([]);
  const [teams, setTeams] = useState<CompetitionTeam[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCompId, setSelectedCompId] = useState<number | ''>('');

  // Modals state
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CollegeEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    event_type: 'cultural' as const,
    venue: 'Main Auditorium',
    event_date: '',
    registration_deadline: '',
    status: 'upcoming' as const,
    department: '',
    organizer: '',
    banner_url: ''
  });

  const [showCompModal, setShowCompModal] = useState(false);
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [compForm, setCompForm] = useState({
    event_id: 0,
    name: '',
    description: '',
    participation_type: 'individual' as 'individual' | 'group',
    min_team_size: 1,
    max_team_size: 1,
    max_participants: 50,
    prize_details: '',
    eligibility_criteria: 'Open to all departments',
    registration_open: true,
    result_summary: '',
    winner_info: ''
  });

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editingTeam, setEditingTeam] = useState<CompetitionTeam | null>(null);
  const [teamForm, setTeamForm] = useState({
    competition_id: 0,
    team_name: '',
    status: 'forming' as const,
    result_position: '',
    remarks: ''
  });

  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState<CompetitionTeam | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<number | ''>('');

  const [showResultModal, setShowResultModal] = useState(false);
  const [resultComp, setResultComp] = useState<Competition | null>(null);
  const [resultForm, setResultForm] = useState({
    result_summary: '',
    winner_info: ''
  });

  // Load initial data
  const fetchData = async () => {
    setLoading(true);
    try {
      const [evRes, compRes, regRes, teamRes, stdRes] = await Promise.all([
        API.get<CollegeEvent[]>('events/college/'),
        API.get<Competition[]>('events/competitions/'),
        API.get<EventRegistration[]>('events/registrations/'),
        API.get<CompetitionTeam[]>('events/teams/'),
        API.get<any[]>('students/')
      ]);
      setEvents(evRes.data);
      setCompetitions(compRes.data);
      setRegistrations(regRes.data);
      setTeams(teamRes.data);
      setStudents(stdRes.data);
      if (compRes.data.length > 0 && selectedCompId === '') {
        setSelectedCompId(compRes.data[0].id);
      }
    } catch (err) {
      console.error('Error loading events data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Event handlers
  const handleOpenEventModal = (event?: CollegeEvent) => {
    if (event) {
      setEditingEvent(event);
      setEventForm({
        title: event.title,
        description: event.description || '',
        event_type: event.event_type,
        venue: event.venue || 'Main Auditorium',
        event_date: event.event_date,
        registration_deadline: event.registration_deadline || '',
        status: event.status,
        department: event.department || '',
        organizer: event.organizer || '',
        banner_url: event.banner_url || ''
      });
    } else {
      setEditingEvent(null);
      setEventForm({
        title: '',
        description: '',
        event_type: 'cultural',
        venue: 'Main Auditorium',
        event_date: new Date().toISOString().split('T')[0],
        registration_deadline: '',
        status: 'upcoming',
        department: '',
        organizer: 'College Cultural Committee',
        banner_url: ''
      });
    }
    setShowEventModal(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEvent) {
        await API.put(`events/college/${editingEvent.id}/`, eventForm);
      } else {
        await API.post('events/college/', eventForm);
      }
      setShowEventModal(false);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to save event');
    }
  };

  const handleDeleteEvent = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this event and all its competitions?')) return;
    try {
      await API.delete(`events/college/${id}/`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to delete event');
    }
  };

  // Competition handlers
  const handleOpenCompModal = (comp?: Competition) => {
    if (comp) {
      setEditingComp(comp);
      setCompForm({
        event_id: comp.event,
        name: comp.name,
        description: comp.description || '',
        participation_type: comp.participation_type,
        min_team_size: comp.min_team_size,
        max_team_size: comp.max_team_size,
        max_participants: comp.max_participants,
        prize_details: comp.prize_details || '',
        eligibility_criteria: comp.eligibility_criteria || 'Open to all students',
        registration_open: comp.registration_open,
        result_summary: comp.result_summary || '',
        winner_info: comp.winner_info || ''
      });
    } else {
      setEditingComp(null);
      setCompForm({
        event_id: events[0]?.id || 0,
        name: '',
        description: '',
        participation_type: 'individual',
        min_team_size: 1,
        max_team_size: 1,
        max_participants: 50,
        prize_details: '1st Prize: Shield + Rs. 2000\n2nd Prize: Certificate + Rs. 1000',
        eligibility_criteria: 'All departments and years eligible',
        registration_open: true,
        result_summary: '',
        winner_info: ''
      });
    }
    setShowCompModal(true);
  };

  const handleSaveComp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingComp) {
        await API.put(`events/competitions/${editingComp.id}/`, compForm);
      } else {
        await API.post('events/competitions/', compForm);
      }
      setShowCompModal(false);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to save competition');
    }
  };

  const handleDeleteComp = async (id: number) => {
    if (!window.confirm('Delete this competition?')) return;
    try {
      await API.delete(`events/competitions/${id}/`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to delete');
    }
  };

  // Registration review
  const handleReviewReg = async (id: number, action: 'approve' | 'reject') => {
    const remarks = window.prompt(`Enter remarks for ${action}:`, action === 'approve' ? 'Approved for competition' : 'Prerequisites not met');
    if (remarks === null) return;
    try {
      await API.put(`events/registrations/${id}/`, { action, remarks });
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update registration');
    }
  };

  // Team Management
  const handleOpenTeamModal = (team?: CompetitionTeam) => {
    if (team) {
      setEditingTeam(team);
      setTeamForm({
        competition_id: team.competition,
        team_name: team.team_name,
        status: team.status,
        result_position: team.result_position || '',
        remarks: team.remarks || ''
      });
    } else {
      setEditingTeam(null);
      const groupComps = competitions.filter(c => c.participation_type === 'group');
      setTeamForm({
        competition_id: selectedCompId ? Number(selectedCompId) : (groupComps[0]?.id || 0),
        team_name: '',
        status: 'forming',
        result_position: '',
        remarks: ''
      });
    }
    setShowTeamModal(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingTeam) {
        await API.put(`events/teams/${editingTeam.id}/`, teamForm);
      } else {
        await API.post('events/teams/', teamForm);
      }
      setShowTeamModal(false);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to save team');
    }
  };

  const handleDeleteTeam = async (id: number) => {
    if (!window.confirm('Delete this team and remove assigned members?')) return;
    try {
      await API.delete(`events/teams/${id}/`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to delete team');
    }
  };

  // Member assignment
  const handleOpenAddMember = (team: CompetitionTeam) => {
    setSelectedTeam(team);
    setSelectedStudentId('');
    setShowAddMemberModal(true);
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeam || !selectedStudentId) return;
    try {
      await API.post(`events/teams/${selectedTeam.id}/members/`, {
        student_id: selectedStudentId
      });
      setShowAddMemberModal(false);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to add member');
    }
  };

  const handleRemoveMember = async (teamId: number, studentId: number) => {
    if (!window.confirm('Remove this student from the team?')) return;
    try {
      await API.delete(`events/teams/${teamId}/members/${studentId}/`);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to remove member');
    }
  };

  const handleSetCaptain = async (teamId: number, captainId: number | null) => {
    try {
      await API.put(`events/teams/${teamId}/`, {
        captain_id: captainId
      });
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to set captain');
    }
  };

  // Results & Winners
  const handleOpenResults = (comp: Competition) => {
    setResultComp(comp);
    setResultForm({
      result_summary: comp.result_summary || '',
      winner_info: comp.winner_info || ''
    });
    setShowResultModal(true);
  };

  const handleSaveResults = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resultComp) return;
    try {
      await API.put(`events/competitions/${resultComp.id}/`, resultForm);
      setShowResultModal(false);
      fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.error || 'Failed to update results');
    }
  };

  // Filters
  const filteredCompetitions = selectedCompId
    ? competitions.filter(c => c.id === Number(selectedCompId) || c.event === Number(selectedCompId))
    : competitions;

  const filteredRegistrations = selectedCompId
    ? registrations.filter(r => r.competition === Number(selectedCompId))
    : registrations;

  const filteredTeams = selectedCompId
    ? teams.filter(t => t.competition === Number(selectedCompId))
    : teams;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header banner */}
      <div className="rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 p-6 md:p-8 text-white shadow-xl shadow-orange-500/10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-white">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight">College Events & Competitions</h1>
              <p className="text-white/90 text-sm font-medium">Manage campus fests, sports, technical symposiums & team allocations</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleOpenEventModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white text-orange-600 font-bold text-sm shadow-md hover:bg-orange-50 transition active:scale-95"
          >
            <Plus size={16} /> New Event
          </button>
          <button
            onClick={() => handleOpenCompModal()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-orange-900/40 border border-white/30 text-white font-bold text-sm hover:bg-orange-900/60 transition active:scale-95"
          >
            <Sparkles size={16} /> New Competition
          </button>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Total Events</span>
            <Calendar className="w-5 h-5 text-indigo-500" />
          </div>
          <p className="text-3xl font-black text-slate-800 dark:text-white">{events.length}</p>
          <span className="text-xs text-emerald-500 font-medium">
            {events.filter(e => e.status === 'active' || e.status === 'upcoming').length} Active / Upcoming
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Competitions</span>
            <Award className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-3xl font-black text-slate-800 dark:text-white">{competitions.length}</p>
          <span className="text-xs text-amber-500 font-medium">
            {competitions.filter(c => c.participation_type === 'group').length} Group Contests
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Registrations</span>
            <Users className="w-5 h-5 text-cyan-500" />
          </div>
          <p className="text-3xl font-black text-slate-800 dark:text-white">{registrations.length}</p>
          <span className="text-xs text-blue-500 font-medium">
            {registrations.filter(r => r.status === 'approved').length} Approved
          </span>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Formed Teams</span>
            <Crown className="w-5 h-5 text-rose-500" />
          </div>
          <p className="text-3xl font-black text-slate-800 dark:text-white">{teams.length}</p>
          <span className="text-xs text-purple-500 font-medium">
            {teams.reduce((sum, t) => sum + (t.member_count || t.members?.length || 0), 0)} Assigned Members
          </span>
        </div>
      </div>

      {/* Tabs bar */}
      <div className="flex items-center justify-between flex-wrap gap-4 border-b border-slate-200 dark:border-slate-800 pb-2">
        <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl">
          {[
            { key: 'events', label: '1. College Events', count: events.length },
            { key: 'competitions', label: '2. Competitions & Rules', count: competitions.length },
            { key: 'registrations', label: '3. Registrations & Approvals', count: registrations.length },
            { key: 'teams', label: '4. Team Management (Group)', count: teams.length },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setActiveTab(t.key as any)}
              className={`px-4 py-2.5 rounded-xl font-bold text-xs md:text-sm transition flex items-center gap-2 ${
                activeTab === t.key
                  ? 'bg-white dark:bg-slate-900 text-orange-600 dark:text-orange-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
              <span className={`px-2 py-0.5 rounded-full text-[11px] ${
                activeTab === t.key ? 'bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
              }`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>

        {/* Global Competition Selector Filter */}
        {(activeTab === 'registrations' || activeTab === 'teams') && (
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-slate-400" />
            <select
              value={selectedCompId}
              onChange={e => setSelectedCompId(e.target.value ? Number(e.target.value) : '')}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <option value="">All Competitions</option>
              {competitions.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.participation_type.toUpperCase()})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* TAB 1: EVENTS */}
      {activeTab === 'events' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Active & Scheduled College Events</h2>
            <button
              onClick={() => handleOpenEventModal()}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-sm"
            >
              <Plus size={14} /> Add Event
            </button>
          </div>

          {events.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
              <Calendar className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-300">No events created yet</p>
              <p className="text-xs text-slate-400 mt-1">Click "Add Event" to schedule your first college fest or competition</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {events.map(ev => (
                <div key={ev.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:border-orange-300 dark:hover:border-orange-500/40 transition">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                        ev.status === 'active' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                        ev.status === 'upcoming' ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' :
                        ev.status === 'completed' ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300' :
                        'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}>
                        {ev.status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-lg bg-orange-100 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 text-xs font-bold">
                        {ev.event_type}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{ev.title}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-4">{ev.description || 'No description provided.'}</p>

                    <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 mb-6 bg-slate-50 dark:bg-slate-800/50 p-3.5 rounded-2xl">
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-orange-500" />
                        <span>Date: <strong>{ev.event_date}</strong></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-rose-500" />
                        <span>Venue: <strong>{ev.venue}</strong></span>
                      </div>
                      {ev.registration_deadline && (
                        <div className="flex items-center gap-2">
                          <Clock size={14} className="text-amber-500" />
                          <span>Deadline: <strong>{ev.registration_deadline}</strong></span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Award size={14} className="text-purple-500" />
                        <span>Competitions: <strong>{competitions.filter(c => c.event === ev.id).length}</strong></span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
                    <button
                      onClick={() => {
                        setSelectedCompId(ev.id);
                        setActiveTab('competitions');
                      }}
                      className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
                    >
                      View Competitions <ChevronRight size={14} />
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenEventModal(ev)}
                        className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                        title="Edit Event"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteEvent(ev.id)}
                        className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                        title="Delete Event"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: COMPETITIONS */}
      {activeTab === 'competitions' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-800 dark:text-white">Events Competitions & Rules</h2>
            <button
              onClick={() => handleOpenCompModal()}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-sm"
            >
              <Plus size={14} /> Create Competition
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {competitions.map(comp => {
              const ev = events.find(e => e.id === comp.event);
              const compTeams = teams.filter(t => t.competition === comp.id);
              const compRegs = registrations.filter(r => r.competition === comp.id);

              return (
                <div key={comp.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400 px-3 py-1 rounded-full">
                        {ev?.title || 'College Event'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          comp.participation_type === 'group'
                            ? 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300'
                            : 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                        }`}>
                          {comp.participation_type === 'group' ? `Group (${comp.min_team_size}-${comp.max_team_size} per team)` : 'Individual'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          comp.registration_open ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {comp.registration_open ? 'Reg Open' : 'Closed'}
                        </span>
                      </div>
                    </div>

                    <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{comp.name}</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">{comp.description || 'No description.'}</p>

                    <div className="grid grid-cols-2 gap-3 mb-4 text-xs">
                      <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl">
                        <span className="text-slate-400 block mb-0.5">Registrations</span>
                        <strong className="text-slate-800 dark:text-slate-200 text-sm">{compRegs.length} Students</strong>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-2xl">
                        <span className="text-slate-400 block mb-0.5">Teams Formed</span>
                        <strong className="text-slate-800 dark:text-slate-200 text-sm">
                          {comp.participation_type === 'group' ? `${compTeams.length} Teams` : 'N/A (Individual)'}
                        </strong>
                      </div>
                    </div>

                    {comp.prize_details && (
                      <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 p-3 rounded-2xl text-xs text-amber-800 dark:text-amber-300 mb-4">
                        <strong>🏆 Prizes:</strong> {comp.prize_details}
                      </div>
                    )}

                    {comp.result_summary && (
                      <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 p-3 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 mb-4">
                        <strong>🎉 Winners:</strong> {comp.winner_info || comp.result_summary}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 gap-2">
                    <button
                      onClick={() => handleOpenResults(comp)}
                      className="px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Trophy size={14} /> Winner & Results
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenCompModal(comp)}
                        className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 transition"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteComp(comp.id)}
                        className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: REGISTRATIONS */}
      {activeTab === 'registrations' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Student Registration Review</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Review student applications, approve eligible candidates, and view suggested team names</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">
                Total: {filteredRegistrations.length} Registrations
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 font-bold uppercase">
                  <th className="py-3 px-3">Student Name</th>
                  <th className="py-3 px-3">Roll / Reg No</th>
                  <th className="py-3 px-3">Department</th>
                  <th className="py-3 px-3">Competition</th>
                  <th className="py-3 px-3">Suggested Team Name</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRegistrations.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      No registrations found for this filter
                    </td>
                  </tr>
                ) : (
                  filteredRegistrations.map(reg => (
                    <tr key={reg.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-3 font-bold text-slate-900 dark:text-white">{reg.student_name}</td>
                      <td className="py-3.5 px-3 text-slate-500 font-mono">{reg.register_no}</td>
                      <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">{reg.department}</td>
                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-orange-600 dark:text-orange-400">{reg.competition_name}</span>
                        <span className="ml-1.5 text-[10px] text-slate-400">({reg.participation_type})</span>
                      </td>
                      <td className="py-3.5 px-3">
                        {reg.team_name ? (
                          <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-semibold">
                            {reg.team_name}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          reg.status === 'approved' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' :
                          reg.status === 'rejected' ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' :
                          reg.status === 'withdrawn' ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400' :
                          'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}>
                          {reg.status.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {reg.status === 'pending' ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleReviewReg(reg.id, 'approve')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] transition shadow-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleReviewReg(reg.id, 'reject')}
                              className="px-2.5 py-1 rounded-lg bg-red-600 hover:bg-red-700 text-white font-bold text-[11px] transition shadow-sm"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            {reg.reviewed_by ? `By: ${reg.reviewed_by}` : 'Reviewed'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: TEAM MANAGEMENT */}
      {activeTab === 'teams' && (
        <div className="space-y-6">
          {/* Admin guidelines alert */}
          <div className="p-4 rounded-3xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200/80 dark:border-blue-800/60 flex items-start gap-3">
            <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-blue-900 dark:text-blue-200 leading-relaxed">
              <strong>Admin Team Formation & Allocation Rules:</strong> Students enter their suggested team name upon registration, but <strong>only Admin assigns eligible approved students</strong> to teams to ensure fair competition. A student can only belong to one team per competition. Team captains can be designated from assigned members.
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Competition Teams</h2>
            <button
              onClick={() => handleOpenTeamModal()}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition shadow-sm"
            >
              <Plus size={14} /> Create New Team
            </button>
          </div>

          {filteredTeams.length === 0 ? (
            <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-dashed border-slate-300 dark:border-slate-800">
              <Users className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <p className="font-bold text-slate-700 dark:text-slate-300">No teams formed yet</p>
              <p className="text-xs text-slate-400 mt-1">Click "Create New Team" to assemble a group squad</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredTeams.map(team => {
                const comp = competitions.find(c => c.id === team.competition);
                const members = team.members || [];
                const isFull = comp ? members.length >= comp.max_team_size : false;

                return (
                  <div key={team.id} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition">
                    <div>
                      {/* Team header */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[11px] font-bold text-orange-600 bg-orange-50 dark:bg-orange-950/40 dark:text-orange-400 px-2.5 py-0.5 rounded-full">
                          {comp?.name || 'Group Contest'}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          team.status === 'ready' ? 'bg-emerald-100 text-emerald-700' :
                          team.status === 'competing' ? 'bg-blue-100 text-blue-700' :
                          team.status === 'disqualified' ? 'bg-red-100 text-red-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {team.status.toUpperCase()}
                        </span>
                      </div>

                      <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 mb-1">
                        <Crown className="w-4 h-4 text-amber-500" />
                        {team.team_name}
                      </h3>

                      {team.result_position && (
                        <span className="inline-block mb-3 px-2.5 py-1 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shadow-sm">
                          🏆 {team.result_position}
                        </span>
                      )}

                      <div className="text-xs text-slate-500 mb-4 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-xl">
                        <span>Capacity: <strong>{members.length} / {comp?.max_team_size || 5}</strong></span>
                        <span>Captain: <strong>{team.captain_name || 'None Set'}</strong></span>
                      </div>

                      {/* Members list */}
                      <div className="space-y-2 mb-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                          Assigned Members ({members.length})
                        </span>
                        {members.length === 0 ? (
                          <p className="text-xs text-slate-400 italic py-2">No students assigned to this team yet.</p>
                        ) : (
                          members.map(m => (
                            <div key={m.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                              <div className="flex items-center gap-2">
                                {team.captain === m.student ? (
                                  <Crown size={14} className="text-amber-500 shrink-0" />
                                ) : (
                                  <div className="w-2 h-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                                )}
                                <div>
                                  <span className="font-bold text-slate-800 dark:text-slate-200 block">{m.student_name}</span>
                                  <span className="text-[10px] text-slate-400">{m.register_no} • {m.department}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                {team.captain !== m.student && (
                                  <button
                                    onClick={() => handleSetCaptain(team.id, m.student)}
                                    className="p-1 text-[10px] font-bold text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 rounded"
                                    title="Make Captain"
                                  >
                                    👑 Make Captain
                                  </button>
                                )}
                                <button
                                  onClick={() => handleRemoveMember(team.id, m.student)}
                                  className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
                                  title="Remove from team"
                                >
                                  <XCircle size={14} />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <button
                        onClick={() => handleOpenAddMember(team)}
                        disabled={isFull}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <UserCheck size={14} /> {isFull ? 'Team Full' : '+ Add Member'}
                      </button>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleOpenTeamModal(team)}
                          className="p-2 rounded-xl text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                          title="Edit Team"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTeam(team.id)}
                          className="p-2 rounded-xl text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Delete Team"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* EVENT MODAL */}
      <Modal isOpen={showEventModal} onClose={() => setShowEventModal(false)} title={editingEvent ? 'Edit College Event' : 'Create New College Event'}>
        <form onSubmit={handleSaveEvent} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Event Title</label>
            <input
              type="text"
              required
              value={eventForm.title}
              onChange={e => setEventForm({ ...eventForm, title: e.target.value })}
              placeholder="e.g. GTPC TechFest 2026 / Annual Sports Day"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Event Type</label>
              <select
                value={eventForm.event_type}
                onChange={e => setEventForm({ ...eventForm, event_type: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="cultural">Cultural Fest</option>
                <option value="technical">Technical Symposium</option>
                <option value="sports">Sports Tournament</option>
                <option value="academic">Academic Contest</option>
                <option value="workshop">Hands-on Workshop</option>
                <option value="other">Other Campus Event</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Status</label>
              <select
                value={eventForm.status}
                onChange={e => setEventForm({ ...eventForm, status: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="draft">Draft</option>
                <option value="upcoming">Upcoming</option>
                <option value="active">Active (Registration Open)</option>
                <option value="ongoing">Ongoing</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Event Date</label>
              <input
                type="date"
                required
                value={eventForm.event_date}
                onChange={e => setEventForm({ ...eventForm, event_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Reg Deadline</label>
              <input
                type="date"
                value={eventForm.registration_deadline}
                onChange={e => setEventForm({ ...eventForm, registration_deadline: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Venue</label>
            <input
              type="text"
              value={eventForm.venue}
              onChange={e => setEventForm({ ...eventForm, venue: e.target.value })}
              placeholder="e.g. College Grounds / Main Auditorium / Seminar Hall"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Description</label>
            <textarea
              rows={3}
              value={eventForm.description}
              onChange={e => setEventForm({ ...eventForm, description: e.target.value })}
              placeholder="Event background, schedule and instructions..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowEventModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md transition"
            >
              Save Event
            </button>
          </div>
        </form>
      </Modal>

      {/* COMPETITION MODAL */}
      <Modal isOpen={showCompModal} onClose={() => setShowCompModal(false)} title={editingComp ? 'Edit Competition' : 'Add New Competition'}>
        <form onSubmit={handleSaveComp} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Parent Event</label>
            <select
              required
              value={compForm.event_id}
              onChange={e => setCompForm({ ...compForm, event_id: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold"
            >
              {events.map(ev => (
                <option key={ev.id} value={ev.id}>{ev.title} ({ev.event_date})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Competition Name</label>
            <input
              type="text"
              required
              value={compForm.name}
              onChange={e => setCompForm({ ...compForm, name: e.target.value })}
              placeholder="e.g. Hackathon, Cricket Tournament, Debate, Solo Singing"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Participation Type</label>
              <select
                value={compForm.participation_type}
                onChange={e => setCompForm({ ...compForm, participation_type: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold"
              >
                <option value="individual">Individual (1 Person)</option>
                <option value="group">Group / Team Contest</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Registration Status</label>
              <select
                value={compForm.registration_open ? 'open' : 'closed'}
                onChange={e => setCompForm({ ...compForm, registration_open: e.target.value === 'open' })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold"
              >
                <option value="open">Open for Student Registration</option>
                <option value="closed">Closed / Finished</option>
              </select>
            </div>
          </div>

          {compForm.participation_type === 'group' && (
            <div className="grid grid-cols-2 gap-3 bg-purple-50 dark:bg-purple-950/30 p-3.5 rounded-2xl border border-purple-200/60 dark:border-purple-800/40">
              <div>
                <label className="block text-xs font-bold uppercase text-purple-700 dark:text-purple-300 mb-1">Min Team Size</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={compForm.min_team_size}
                  onChange={e => setCompForm({ ...compForm, min_team_size: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-purple-700 dark:text-purple-300 mb-1">Max Team Size</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={compForm.max_team_size}
                  onChange={e => setCompForm({ ...compForm, max_team_size: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-white dark:bg-slate-900 text-sm font-bold"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Prize Details</label>
            <input
              type="text"
              value={compForm.prize_details}
              onChange={e => setCompForm({ ...compForm, prize_details: e.target.value })}
              placeholder="e.g. 1st: Trophy + 5000 INR, 2nd: 2500 INR"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Eligibility / Rules</label>
            <textarea
              rows={2}
              value={compForm.eligibility_criteria}
              onChange={e => setCompForm({ ...compForm, eligibility_criteria: e.target.value })}
              placeholder="Who is eligible to participate, duration, rules..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowCompModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-600 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md transition"
            >
              Save Competition
            </button>
          </div>
        </form>
      </Modal>

      {/* TEAM CREATE/EDIT MODAL */}
      <Modal isOpen={showTeamModal} onClose={() => setShowTeamModal(false)} title={editingTeam ? 'Edit Team Details' : 'Create Group Competition Team'}>
        <form onSubmit={handleSaveTeam} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Group Competition</label>
            <select
              required
              disabled={!!editingTeam}
              value={teamForm.competition_id}
              onChange={e => setTeamForm({ ...teamForm, competition_id: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold"
            >
              {competitions.filter(c => c.participation_type === 'group').map(c => (
                <option key={c.id} value={c.id}>{c.name} (Max {c.max_team_size} members)</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Team Name</label>
            <input
              type="text"
              required
              value={teamForm.team_name}
              onChange={e => setTeamForm({ ...teamForm, team_name: e.target.value })}
              placeholder="e.g. GTPC CyberKnights / Thunder Hawks"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Team Status</label>
              <select
                value={teamForm.status}
                onChange={e => setTeamForm({ ...teamForm, status: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              >
                <option value="forming">Forming / Assigning</option>
                <option value="ready">Ready to Compete</option>
                <option value="competing">Currently Competing</option>
                <option value="disqualified">Disqualified</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Result / Rank (Optional)</label>
              <input
                type="text"
                value={teamForm.result_position}
                onChange={e => setTeamForm({ ...teamForm, result_position: e.target.value })}
                placeholder="e.g. 1st Place / Runner Up"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowTeamModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md transition"
            >
              Save Team
            </button>
          </div>
        </form>
      </Modal>

      {/* ADD MEMBER MODAL */}
      <Modal isOpen={showAddMemberModal} onClose={() => setShowAddMemberModal(false)} title={`Assign Member to: ${selectedTeam?.team_name}`}>
        <form onSubmit={handleAddMember} className="space-y-4">
          <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-800 dark:text-amber-300">
            <strong>Admin Allocation Rule:</strong> Select an eligible student. Students can only belong to one team in this competition.
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Select Student</label>
            <select
              required
              value={selectedStudentId}
              onChange={e => setSelectedStudentId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-semibold"
            >
              <option value="">-- Choose Eligible Student --</option>
              {students.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.register_no || s.rollNo || s.email}) - {s.department}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowAddMemberModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-sm font-bold shadow-md transition"
            >
              Add Student to Team
            </button>
          </div>
        </form>
      </Modal>

      {/* RESULTS & WINNER MODAL */}
      <Modal isOpen={showResultModal} onClose={() => setShowResultModal(false)} title={`Winner & Results: ${resultComp?.name}`}>
        <form onSubmit={handleSaveResults} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Winner Information</label>
            <textarea
              rows={2}
              value={resultForm.winner_info}
              onChange={e => setResultForm({ ...resultForm, winner_info: e.target.value })}
              placeholder="e.g. 1st: Team CyberKnights (Score: 98), 2nd: Solo Dev (Alex)"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-slate-500 mb-1">Competition Result Summary / Remarks</label>
            <textarea
              rows={3}
              value={resultForm.result_summary}
              onChange={e => setResultForm({ ...resultForm, result_summary: e.target.value })}
              placeholder="Overall stats, judge remarks, certificates distribution status..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowResultModal(false)}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-sm font-bold shadow-md transition"
            >
              Publish Winners
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
