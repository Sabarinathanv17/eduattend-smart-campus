import React, { useEffect, useState, useRef } from 'react';
import API from '../api';
import { User, ChatGroup, ChatMessage } from '../types';
import Modal from './Modal';
import {
  MessageCircle, Send, Paperclip, Image, FileText, Download,
  Pin, Plus, Search, RefreshCw, X, Shield, Star, Users,
  CheckCircle2, AlertCircle, Eye, Sparkles, Hash, Lock, Globe, Home
} from 'lucide-react';

interface Props {
  user: User;
}

export default function CampusChat({ user }: Props) {
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [activeGroup, setActiveGroup] = useState<ChatGroup | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [fileType, setFileType] = useState<'image' | 'file' | null>(null);

  // Filters & Modals
  const [activeCategory, setActiveCategory] = useState<'all' | 'students_only' | 'hostel' | 'coordination'>('all');
  const [groupSearch, setGroupSearch] = useState('');
  const [messageSearch, setMessageSearch] = useState('');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newGroupForm, setNewGroupForm] = useState({
    name: '',
    department: user.department || '',
    year: user.year ? String(user.year) : '1',
    section: user.section || 'A',
    group_type: 'students_only',
    description: '',
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const isClassRep = Boolean(user.isClassRep || user.is_class_rep);
  const userRole = isClassRep ? 'class_rep' : user.role;
  const canCreateGroup = user.role === 'admin' || user.role === 'staff' || isClassRep;

  // 1. Fetch Groups
  const fetchGroups = async () => {
    try {
      const res = await API.get<ChatGroup[]>('chat/groups/', {
        params: {
          role: userRole,
          department: user.department || '',
        },
      });
      const list = res.data || [];
      setGroups(list);
      if (!activeGroup && list.length > 0) {
        // Default to Students Lounge if student, or first group
        const defaultG = (user.role === 'student' && !isClassRep)
          ? list.find(g => g.group_type === 'students_only') || list[0]
          : list[0];
        setActiveGroup(defaultG);
      }
    } catch (err) {
      console.error('Failed to load chat groups:', err);
    }
  };

  // 2. Fetch Messages for active group
  const fetchMessages = async (isBackground = false) => {
    if (!activeGroup) return;
    if (!isBackground) setLoading(true);
    try {
      const res = await API.get<ChatMessage[]>(`chat/groups/${activeGroup.id}/messages/`);
      setMessages(res.data || []);
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      if (!isBackground) setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [user.role, user.department]);

  useEffect(() => {
    if (activeGroup) {
      fetchMessages(false);
    }
  }, [activeGroup?.id]);

  // Live Auto-Polling every 3.5s
  useEffect(() => {
    if (!activeGroup) return;
    const interval = setInterval(() => {
      fetchMessages(true);
    }, 3500);
    return () => clearInterval(interval);
  }, [activeGroup?.id]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle File/Image Selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, isImage: boolean) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setFileType(isImage ? 'image' : 'file');
    if (isImage) {
      const reader = new FileReader();
      reader.onload = () => setFilePreview(reader.result as string);
      reader.readAsDataURL(file);
    } else {
      setFilePreview(null);
    }
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    setFilePreview(null);
    setFileType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (imageInputRef.current) imageInputRef.current.value = '';
  };

  // 3. Send Message (Text + File/Image)
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!messageText.trim() && !selectedFile) || !activeGroup || sending) return;

    setSending(true);
    try {
      const formData = new FormData();
      formData.append('sender_id', String(user.id));
      formData.append('sender_name', user.name);
      formData.append('role', userRole);
      formData.append('is_class_rep', String(isClassRep));
      formData.append('message', messageText.trim());

      if (selectedFile) {
        formData.append('file', selectedFile);
        formData.append('file_name', selectedFile.name);
        formData.append('message_type', fileType === 'image' ? 'image' : 'file');
      } else {
        formData.append('message_type', 'text');
      }

      await API.post(`chat/groups/${activeGroup.id}/messages/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setMessageText('');
      clearSelectedFile();
      await fetchMessages(true);
    } catch (err: any) {
      const errorMsg = err?.response?.data?.message || 'Failed to send message.';
      alert(errorMsg);
    } finally {
      setSending(false);
    }
  };

  // 4. Toggle Pin Message
  const handleTogglePin = async (messageId: number) => {
    try {
      await API.post(`chat/messages/${messageId}/pin/`);
      await fetchMessages(true);
    } catch {
      alert('Could not pin message.');
    }
  };

  // 5. Create Group
  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupForm.name.trim()) return;

    try {
      const res = await API.post('chat/groups/', {
        ...newGroupForm,
        role: userRole,
      });
      if (res.data?.group) {
        await fetchGroups();
        setActiveGroup(res.data.group);
        setShowCreateModal(false);
        setNewGroupForm({
          name: '',
          department: user.department || '',
          year: '1',
          section: 'A',
          group_type: 'students_only',
          description: '',
        });
      }
    } catch (err: any) {
      alert(err?.response?.data?.message || 'Failed to create channel.');
    }
  };

  // Filter groups by category & search
  // Filter groups by category & search
  const filteredGroups = groups.filter(g => {
    let matchCategory = true;
    if (activeCategory === 'students_only') {
      matchCategory = g.group_type === 'students_only';
    } else if (activeCategory === 'hostel') {
      matchCategory = g.group_type === 'hostel_students' || g.group_type === 'warden_students';
    } else if (activeCategory === 'coordination') {
      matchCategory = g.group_type === 'coordination';
    }
    const matchSearch = g.name.toLowerCase().includes(groupSearch.toLowerCase()) ||
      (g.description || '').toLowerCase().includes(groupSearch.toLowerCase());
    return matchCategory && matchSearch;
  });

  // Filter messages by search / pinned
  const filteredMessages = messages.filter(m => {
    const matchPin = !showPinnedOnly || m.is_pinned;
    const matchSearch = !messageSearch ||
      (m.message || '').toLowerCase().includes(messageSearch.toLowerCase()) ||
      (m.sender_name || (m as any).display_sender || '').toLowerCase().includes(messageSearch.toLowerCase()) ||
      (m.file_name || '').toLowerCase().includes(messageSearch.toLowerCase());
    return matchPin && matchSearch;
  });

  const pinnedMessages = messages.filter(m => m.is_pinned);

  // Group Type Badges
  const getGroupBadge = (g: ChatGroup) => {
    if (g.group_type === 'students_only') {
      return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold"><Users size={10} /> Students Only</span>;
    }
    if (g.group_type === 'hostel_students') {
      return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 text-[10px] font-bold"><Home size={10} /> Hostel Lounge</span>;
    }
    if (g.group_type === 'warden_students') {
      return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-100 dark:bg-orange-950/60 text-orange-700 dark:text-orange-300 text-[10px] font-bold"><Shield size={10} /> Warden Council</span>;
    }
    if (g.group_type === 'coordination') {
      return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px] font-bold"><Shield size={10} /> Admin & CR Council</span>;
    }
    return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[10px] font-bold"><Globe size={10} /> Open Channel</span>;
  };

  // Sender Role Badge
  const getSenderBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 text-white text-[9px] font-bold tracking-wide">👑 ADMIN</span>;
      case 'staff':
        return <span className="px-1.5 py-0.5 rounded bg-indigo-500 text-white text-[9px] font-bold tracking-wide">👨‍🏫 FACULTY</span>;
      case 'class_rep':
        return <span className="px-1.5 py-0.5 rounded bg-yellow-400 text-slate-900 text-[9px] font-extrabold tracking-wide flex items-center gap-0.5"><Star size={8} fill="currentColor" /> CLASS REP</span>;
      case 'warden':
        return <span className="px-1.5 py-0.5 rounded bg-orange-500 text-white text-[9px] font-bold tracking-wide">🏨 WARDEN</span>;
      default:
        return <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 text-[9px] font-bold">🎓 STUDENT</span>;
    }
  };

  return (
    <div className="animate-fade-in space-y-4">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-indigo-900 via-slate-900 to-indigo-950 text-white border border-indigo-500/20 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shadow-inner">
            <MessageCircle size={26} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">Campus Discussion & Coordination Hub</h1>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-semibold flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span> Live
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-0.5">
              Instant messaging, document sharing, and announcements for Students, Hostel Residents, Faculty & Wardens
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {canCreateGroup && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/30 transition"
            >
              <Plus size={15} /> New Channel
            </button>
          )}
          <button
            onClick={() => { fetchGroups(); fetchMessages(); }}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
            title="Refresh chat"
          >
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {/* Main Chat Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[620px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        {/* Left Sidebar: Channels List */}
        <div className="lg:col-span-4 border-r border-slate-200 dark:border-slate-800 p-4 flex flex-col space-y-3">
          {/* Category Tabs */}
          <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-800/60 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setActiveCategory('all')}
              className={`py-1.5 rounded-lg text-center transition ${activeCategory === 'all' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              All
            </button>
            <button
              onClick={() => setActiveCategory('students_only')}
              className={`py-1.5 rounded-lg text-center transition ${activeCategory === 'students_only' ? 'bg-white dark:bg-slate-900 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              🎓 Student
            </button>
            <button
              onClick={() => setActiveCategory('hostel')}
              className={`py-1.5 rounded-lg text-center transition ${activeCategory === 'hostel' ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              🏠 Hostel
            </button>
            <button
              onClick={() => setActiveCategory('coordination')}
              className={`py-1.5 rounded-lg text-center transition ${activeCategory === 'coordination' ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
            >
              🏛️ Staff
            </button>
          </div>

          {/* Search Channels */}
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search channels..."
              value={groupSearch}
              onChange={e => setGroupSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          {/* Channels Scrollable List */}
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {filteredGroups.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-xs">
                <Hash size={24} className="mx-auto mb-2 opacity-30" />
                <p>No channels found</p>
              </div>
            ) : (
              filteredGroups.map(g => {
                const isActive = activeGroup?.id === g.id;
                return (
                  <button
                    key={g.id}
                    onClick={() => setActiveGroup(g)}
                    className={`w-full text-left p-3 rounded-xl border transition flex flex-col gap-1.5 ${
                      isActive
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-300 dark:border-indigo-700 shadow-sm'
                        : 'border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className={`text-sm font-bold truncate ${isActive ? 'text-indigo-900 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-200'}`}>
                        {g.name}
                      </p>
                      {getGroupBadge(g)}
                    </div>
                    {g.description && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                        {g.description}
                      </p>
                    )}
                    <div className="flex items-center gap-2 text-[10px] text-slate-400">
                      {g.department && <span>🏢 {g.department}</span>}
                      {g.year ? <span>• Year {g.year}</span> : null}
                      {g.section && <span>• Sec {g.section}</span>}
                      {g.message_count ? <span className="ml-auto font-mono text-indigo-500 font-bold">{g.message_count} msgs</span> : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Main Chat Area */}
        <div className="lg:col-span-8 flex flex-col h-full p-4">
          {activeGroup ? (
            <>
              {/* Active Channel Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                      {activeGroup.name}
                    </h2>
                    {getGroupBadge(activeGroup)}
                  </div>
                  {activeGroup.description && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {activeGroup.description}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Search inside messages */}
                  <div className="relative">
                    <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search msgs..."
                      value={messageSearch}
                      onChange={e => setMessageSearch(e.target.value)}
                      className="pl-7 pr-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs focus:outline-none w-32 sm:w-40"
                    />
                  </div>
                  {pinnedMessages.length > 0 && (
                    <button
                      onClick={() => setShowPinnedOnly(!showPinnedOnly)}
                      className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
                        showPinnedOnly
                          ? 'bg-amber-500 text-white border-amber-600'
                          : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}
                      title="Show pinned messages"
                    >
                      <Pin size={12} /> {pinnedMessages.length} Pinned
                    </button>
                  )}
                </div>
              </div>

              {/* Pinned Messages Banner */}
              {pinnedMessages.length > 0 && !showPinnedOnly && (
                <div className="my-2 p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <Pin size={14} className="text-amber-600 shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-[11px] text-amber-800 dark:text-amber-300 uppercase tracking-wide">PINNED NOTICE</p>
                    <p className="truncate">{pinnedMessages[pinnedMessages.length - 1].message || 'Pinned attachment'}</p>
                  </div>
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-slate-50/70 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800/80 my-3 min-h-[360px] max-h-[460px]">
                {loading ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : filteredMessages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs space-y-2">
                    <MessageCircle size={32} className="opacity-25" />
                    <p className="font-medium">No messages yet in this channel.</p>
                    <p className="text-[11px] opacity-75">Start the conversation below by sending a message, file, or image!</p>
                  </div>
                ) : (
                  filteredMessages.map(m => {
                    const isSelf = String(m.sender_id) === String(user.id);
                    const senderName = m.sender_name || (m as any).display_sender || m.sender_role;
                    const senderPhoto = (m as any).sender_photo;
                    const isImage = m.message_type === 'image' || (m.file_url && (m.file_url.includes('.jpg') || m.file_url.includes('.jpeg') || m.file_url.includes('.png') || m.file_url.includes('.webp') || m.file_url.startsWith('data:image')));
                    const isFile = m.message_type === 'file' || (m.file_url && !isImage);

                    return (
                      <div
                        key={m.id}
                        className={`flex items-start gap-2.5 animate-slide-in ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}
                      >
                        {/* Avatar */}
                        {senderPhoto ? (
                          <img src={senderPhoto} alt="" className="w-8 h-8 rounded-full object-cover border border-slate-300 dark:border-slate-700 shrink-0 mt-0.5" />
                        ) : (
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold shrink-0 mt-0.5 ${
                            m.sender_role === 'admin' ? 'bg-amber-500' :
                            m.sender_role === 'staff' ? 'bg-indigo-600' :
                            m.sender_role === 'class_rep' ? 'bg-yellow-500' : 'bg-emerald-600'
                          }`}>
                            {senderName.charAt(0).toUpperCase()}
                          </div>
                        )}

                        {/* Message Bubble Container */}
                        <div className={`max-w-[82%] sm:max-w-[70%] space-y-1 ${isSelf ? 'items-end' : 'items-start'}`}>
                          <div className={`flex items-center gap-1.5 text-[11px] ${isSelf ? 'justify-end' : 'justify-start'}`}>
                            <span className="font-bold text-slate-700 dark:text-slate-300">{isSelf ? 'You' : senderName}</span>
                            {getSenderBadge(m.sender_role)}
                            <span className="text-[10px] text-slate-400">{new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            {(user.role === 'admin' || user.role === 'staff') && (
                              <button
                                onClick={() => handleTogglePin(m.id)}
                                className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition ${m.is_pinned ? 'text-amber-500' : 'text-slate-300'}`}
                                title={m.is_pinned ? 'Unpin message' : 'Pin message'}
                              >
                                <Pin size={11} fill={m.is_pinned ? 'currentColor' : 'none'} />
                              </button>
                            )}
                          </div>

                          {/* Message Bubble */}
                          <div
                            className={`p-3.5 rounded-2xl text-sm shadow-sm relative ${
                              isSelf
                                ? 'bg-indigo-600 text-white rounded-tr-none'
                                : m.sender_role === 'admin'
                                  ? 'bg-amber-50 dark:bg-amber-950/40 text-slate-800 dark:text-slate-100 border border-amber-200 dark:border-amber-800/80 rounded-tl-none'
                                  : m.sender_role === 'staff'
                                    ? 'bg-indigo-50 dark:bg-indigo-950/40 text-slate-800 dark:text-slate-100 border border-indigo-200 dark:border-indigo-800/80 rounded-tl-none'
                                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-tl-none'
                            }`}
                          >
                            {/* Text Body */}
                            {m.message && (
                              <p className="whitespace-pre-wrap break-words leading-relaxed">{m.message}</p>
                            )}

                            {/* Image Attachment Preview */}
                            {isImage && m.file_url && (
                              <div className="mt-2 group relative rounded-xl overflow-hidden border border-black/10 dark:border-white/10 max-w-sm">
                                <img
                                  src={m.file_url}
                                  alt={m.file_name || 'Attached Image'}
                                  className="w-full max-h-64 object-cover cursor-pointer hover:scale-105 transition duration-300"
                                  onClick={() => setPreviewImage(m.file_url || null)}
                                />
                                <div className="absolute bottom-2 right-2 flex items-center gap-1.5 opacity-90 group-hover:opacity-100">
                                  <button
                                    onClick={() => setPreviewImage(m.file_url || null)}
                                    className="p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition"
                                    title="View image"
                                  >
                                    <Eye size={13} />
                                  </button>
                                  <a
                                    href={m.file_url}
                                    download={m.file_name || 'download_image'}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="p-1.5 rounded-lg bg-black/60 text-white hover:bg-black/80 transition"
                                    title="Download image"
                                  >
                                    <Download size={13} />
                                  </a>
                                </div>
                              </div>
                            )}

                            {/* Document / File Attachment */}
                            {isFile && m.file_url && (
                              <div className={`mt-2 p-3 rounded-xl border flex items-center justify-between gap-3 ${
                                isSelf ? 'bg-white/10 border-white/20' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                              }`}>
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                                    <FileText size={18} />
                                  </div>
                                  <div className="truncate">
                                    <p className="text-xs font-semibold truncate">{m.file_name || 'Attached Document'}</p>
                                    <p className="text-[10px] opacity-75">Click to view or download</p>
                                  </div>
                                </div>
                                <a
                                  href={m.file_url}
                                  download={m.file_name || 'attached_document'}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={`p-2 rounded-lg transition shrink-0 ${
                                    isSelf ? 'bg-white/20 hover:bg-white/30 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                                  }`}
                                  title="Download file"
                                >
                                  <Download size={14} />
                                </a>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Selected File / Image Preview Strip */}
              {selectedFile && (
                <div className="mb-2 p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex items-center justify-between animate-fade-in">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {filePreview ? (
                      <img src={filePreview} alt="Preview" className="w-10 h-10 rounded-lg object-cover border border-indigo-300 shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                        <FileText size={20} />
                      </div>
                    )}
                    <div className="truncate">
                      <p className="text-xs font-bold text-indigo-900 dark:text-indigo-200 truncate">{selectedFile.name}</p>
                      <p className="text-[10px] text-indigo-600 dark:text-indigo-400">
                        {(selectedFile.size / 1024).toFixed(1)} KB • Ready to send
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={clearSelectedFile}
                    className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 transition"
                  >
                    <X size={16} />
                  </button>
                </div>
              )}

              {/* Message Input Form */}
              <form onSubmit={handleSendMessage} className="flex items-center gap-2 pt-1">
                {/* Hidden File Inputs */}
                <input
                  type="file"
                  ref={imageInputRef}
                  accept="image/*"
                  onChange={e => handleFileChange(e, true)}
                  className="hidden"
                />
                <input
                  type="file"
                  ref={fileInputRef}
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt,.csv"
                  onChange={e => handleFileChange(e, false)}
                  className="hidden"
                />

                {/* Upload Buttons */}
                <button
                  type="button"
                  onClick={() => imageInputRef.current?.click()}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 transition"
                  title="Attach Photo / Image"
                >
                  <Image size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 transition"
                  title="Attach PDF / File / Notes"
                >
                  <Paperclip size={18} />
                </button>

                {/* Text Input */}
                <input
                  type="text"
                  placeholder={
                    activeGroup.group_type === 'students_only'
                      ? 'Message fellow students or share notes...'
                      : activeGroup.group_type === 'coordination'
                      ? 'Type coordination message (Admin, Faculty, CR)...'
                      : 'Type a message...'
                  }
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  className="flex-1 text-sm px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
                />

                {/* Send Button */}
                <button
                  type="submit"
                  disabled={sending || (!messageText.trim() && !selectedFile)}
                  className="p-3 bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 text-white rounded-xl font-bold transition shadow-md shadow-indigo-600/30 disabled:opacity-40 flex items-center justify-center"
                >
                  {sending ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  ) : (
                    <Send size={18} />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400 space-y-3">
              <MessageCircle size={48} className="opacity-30" />
              <p className="text-sm font-medium">Select a channel from the left sidebar to start chatting</p>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox Modal for Image Fullscreen Preview */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl max-h-[90vh] flex flex-col items-center" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute -top-12 right-0 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white transition"
            >
              <X size={22} />
            </button>
            <img
              src={previewImage}
              alt="Fullscreen Preview"
              className="max-w-full max-h-[80vh] rounded-2xl object-contain border border-white/20 shadow-2xl"
            />
            <div className="mt-3 flex gap-3">
              <a
                href={previewImage}
                download="campus_chat_image"
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg transition"
              >
                <Download size={14} /> Download Full Image
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Channel */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create New Campus Channel"
      >
        <form onSubmit={handleCreateGroup} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Channel Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Mechanical 2nd Year Study Hub"
              value={newGroupForm.name}
              onChange={e => setNewGroupForm({ ...newGroupForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Channel Type
            </label>
            <select
              value={newGroupForm.group_type}
              onChange={e => setNewGroupForm({ ...newGroupForm, group_type: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="students_only">🎓 Students Only (Peer chat, files & images)</option>
              <option value="coordination">🏛️ Coordination Council (Admin, Staff & Class Reps)</option>
              <option value="general">📢 Open Campus Hub (All members)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
              Description / Topic
            </label>
            <input
              type="text"
              placeholder="e.g. Daily lectures, assignments, and exam prep"
              value={newGroupForm.description}
              onChange={e => setNewGroupForm({ ...newGroupForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Department
              </label>
              <input
                type="text"
                placeholder="Leave blank for all depts"
                value={newGroupForm.department}
                onChange={e => setNewGroupForm({ ...newGroupForm, department: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                Year
              </label>
              <select
                value={newGroupForm.year}
                onChange={e => setNewGroupForm({ ...newGroupForm, year: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year (Polytechnic Final)</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-lg shadow-indigo-600/30 transition"
            >
              Create Channel
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
