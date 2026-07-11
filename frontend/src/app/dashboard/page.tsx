'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import {
  Calendar,
  Users,
  Clock,
  Shield,
  Plus,
  Trash2,
  Edit2,
  FileSpreadsheet,
  Download,
  Settings,
  User,
  LogOut,
  Sliders,
  CheckCircle,
  AlertTriangle,
  XCircle,
  ExternalLink,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../../store/index';
import { logoutUser } from '../../store/authSlice';

const BACKEND_URL = 'http://localhost:5000';

export default function Dashboard() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, isAuthenticated } = useAppSelector((state) => state.auth);

  // Active sub-tab for Teacher: 'meetings' | 'availability' | 'reports' | 'audit'
  const [activeTab, setActiveTab] = useState<'meetings' | 'availability' | 'reports' | 'audit'>('meetings');

  // Backend state arrays
  const [meetings, setMeetings] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({
    totalMeetings: 0,
    upcomingMeetings: 0,
    completedMeetings: 0,
    cancelledMeetings: 0,
    attendanceRate: 0,
    noShowRate: 0,
    averageDurationMinutes: 0,
    statsByType: [],
  });
  const [availability, setAvailability] = useState<any>({
    workingHours: { start: '09:00', end: '18:00' },
    workingDays: [1, 2, 3, 4, 5],
    holidays: [],
    blockedSlots: [],
  });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [detailedReports, setDetailedReports] = useState<any[]>([]);

  // Modals & Form states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState<string | null>(null);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [type, setType] = useState('Interview');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [participantEmails, setParticipantEmails] = useState('');
  const [notes, setNotes] = useState('');

  // Availability Fields
  const [workingStart, setWorkingStart] = useState('09:00');
  const [workingEnd, setWorkingEnd] = useState('18:00');
  const [blockedTitle, setBlockedTitle] = useState('');
  const [blockedStart, setBlockedStart] = useState('');
  const [blockedEnd, setBlockedEnd] = useState('');

  // Candidate Specific actions
  const [candidateLogs, setCandidateLogs] = useState<any[]>([]);

  // Axios request config
  const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.push('/');
      return;
    }

    fetchData();
  }, [isAuthenticated, user, activeTab]);

  const fetchData = async () => {
    try {
      if (user?.role === 'Teacher') {
        const meetingsRes = await axios.get(`${BACKEND_URL}/api/meetings`, getHeaders());
        setMeetings(meetingsRes.data);

        const analyticsRes = await axios.get(`${BACKEND_URL}/api/reports/analytics`, getHeaders());
        setAnalytics(analyticsRes.data);

        if (activeTab === 'availability') {
          const availRes = await axios.get(`${BACKEND_URL}/api/teachers/availability`, getHeaders());
          setAvailability(availRes.data);
          setWorkingStart(availRes.data.workingHours?.start || '09:00');
          setWorkingEnd(availRes.data.workingHours?.end || '18:00');
        } else if (activeTab === 'reports') {
          const repRes = await axios.get(`${BACKEND_URL}/api/reports/detailed`, getHeaders());
          setDetailedReports(repRes.data);
        } else if (activeTab === 'audit') {
          const logRes = await axios.get(`${BACKEND_URL}/api/audit-logs`, getHeaders());
          setAuditLogs(logRes.data);
        }
      } else {
        // Candidate Data
        const meetingsRes = await axios.get(`${BACKEND_URL}/api/meetings`, getHeaders());
        setMeetings(meetingsRes.data);

        const logRes = await axios.get(`${BACKEND_URL}/api/attendance/records`, getHeaders());
        setCandidateLogs(logRes.data);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    }
  };

  const handleLogout = async () => {
    try {
      await axios.post(`${BACKEND_URL}/api/auth/logout`);
      localStorage.removeItem('token');
      dispatch(logoutUser());
      router.push('/');
    } catch (err) {
      console.error('Logout error:', err);
    }
  };

  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);

    const emails = participantEmails
      .split(',')
      .map((e) => e.trim())
      .filter((e) => e !== '');

    try {
      await axios.post(
        `${BACKEND_URL}/api/meetings`,
        {
          title,
          description,
          type,
          startTime,
          endTime,
          participantEmails: emails,
          notes,
        },
        getHeaders()
      );

      setSuccessMsg('Meeting created successfully! Invitations sent.');
      setShowCreateModal(false);
      resetMeetingForm();
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setConflictError(err.response?.data?.message || 'Failed to create meeting');
    }
  };

  const handleRescheduleMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    setConflictError(null);

    try {
      await axios.put(
        `${BACKEND_URL}/api/meetings/${showEditModal}`,
        {
          title,
          description,
          type,
          startTime,
          endTime,
          notes,
        },
        getHeaders()
      );

      setSuccessMsg('Meeting details updated successfully.');
      setShowEditModal(null);
      resetMeetingForm();
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setConflictError(err.response?.data?.message || 'Failed to update meeting');
    }
  };

  const handleCancelMeeting = async (meetingId: string) => {
    if (!confirm('Are you sure you want to cancel this meeting? Participants will be notified immediately.')) return;

    try {
      await axios.delete(`${BACKEND_URL}/api/meetings/${meetingId}`, getHeaders());
      setSuccessMsg('Meeting cancelled successfully.');
      fetchData();
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      console.error('Cancel meeting error:', err);
    }
  };

  const handleUpdateAvailability = async () => {
    try {
      await axios.put(
        `${BACKEND_URL}/api/teachers/availability`,
        {
          workingHours: { start: workingStart, end: workingEnd },
        },
        getHeaders()
      );
      setSuccessMsg('Working hours updated.');
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Update availability error:', err);
    }
  };

  const handleAddBlockedSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockedStart || !blockedEnd) return;

    const newBlocked = [
      ...availability.blockedSlots.map((s: any) => ({
        title: s.title,
        start: s.start,
        end: s.end,
      })),
      {
        title: blockedTitle || 'Blocked Time',
        start: blockedStart,
        end: blockedEnd,
      },
    ];

    try {
      await axios.put(
        `${BACKEND_URL}/api/teachers/availability`,
        { blockedSlots: newBlocked },
        getHeaders()
      );
      setBlockedTitle('');
      setBlockedStart('');
      setBlockedEnd('');
      setSuccessMsg('Blocked slot added successfully.');
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Add blocked slot error:', err);
    }
  };

  const handleDeleteBlockedSlot = async (index: number) => {
    const newBlocked = availability.blockedSlots
      .filter((_: any, i: number) => i !== index)
      .map((s: any) => ({
        title: s.title,
        start: s.start,
        end: s.end,
      }));

    try {
      await axios.put(
        `${BACKEND_URL}/api/teachers/availability`,
        { blockedSlots: newBlocked },
        getHeaders()
      );
      setSuccessMsg('Blocked slot removed.');
      fetchData();
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
      console.error('Delete blocked slot error:', err);
    }
  };

  const handleExport = (format: 'excel' | 'pdf') => {
    const token = localStorage.getItem('token');
    window.open(`${BACKEND_URL}/api/reports/export?format=${format}&token=${token}`, '_blank');
  };

  // Candidate Gateways
  const handleJoinMeeting = async (meetingId: string, meetLink: string) => {
    try {
      // Record join check-in
      await axios.post(`${BACKEND_URL}/api/attendance/check-in`, { meetingId }, getHeaders());
      fetchData();
      // Redirect to meet link
      window.open(meetLink || 'https://meet.google.com', '_blank');
    } catch (err) {
      console.error('Check-in join error:', err);
    }
  };

  const handleSimulateCheckout = async (meetingId: string) => {
    try {
      await axios.post(`${BACKEND_URL}/api/attendance/check-out`, { meetingId }, getHeaders());
      alert('Mock check-out completed successfully! Attendance log generated.');
      fetchData();
    } catch (err) {
      console.error('Simulated checkout error:', err);
    }
  };

  const resetMeetingForm = () => {
    setTitle('');
    setDescription('');
    setType('Interview');
    setStartTime('');
    setEndTime('');
    setParticipantEmails('');
    setNotes('');
  };

  const openRescheduleModal = (m: any) => {
    setTitle(m.title);
    setDescription(m.description || '');
    setType(m.type);
    setStartTime(new Date(m.startTime).toISOString().slice(0, 16));
    setEndTime(new Date(m.endTime).toISOString().slice(0, 16));
    setNotes(m.notes || '');
    setShowEditModal(m._id);
  };

  return (
    <div className="min-h-screen bg-black text-zinc-100 flex flex-col font-sans">
      
      {/* Top Banner Navigation */}
      <header className="sticky top-0 bg-zinc-950/80 border-b border-zinc-900 backdrop-blur-md px-6 py-4 flex items-center justify-between z-40">
        <div className="flex items-center space-x-3">
          <Calendar className="w-6 h-6 text-indigo-500" />
          <h2 className="text-lg font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400">
            Aegis Scheduler
          </h2>
        </div>

        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-3 bg-zinc-900 border border-zinc-800 rounded-full px-3.5 py-1.5">
            {user?.profileImage ? (
              <img src={user.profileImage} alt="" className="w-5 h-5 rounded-full object-cover" />
            ) : (
              <User className="w-4 h-4 text-zinc-400" />
            )}
            <span className="text-xs font-semibold text-zinc-300">{user?.name}</span>
            <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
              user?.role === 'Teacher' ? 'bg-indigo-900/60 text-indigo-300' : 'bg-emerald-900/60 text-emerald-300'
            }`}>
              {user?.role}
            </span>
          </div>

          <button onClick={handleLogout} className="text-zinc-400 hover:text-rose-400 transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Grid Content */}
      <div className="flex-1 max-w-7xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 p-6">
        
        {/* SUCCESS NOTIFICATION TOAST */}
        {successMsg && (
          <div className="lg:col-span-12 bg-emerald-950/80 border border-emerald-800 rounded-xl p-4 flex items-center space-x-3 text-emerald-300 animate-pulse">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            <span className="text-sm font-semibold">{successMsg}</span>
          </div>
        )}

        {/* TEACHER CORE VIEW */}
        {user?.role === 'Teacher' && (
          <>
            {/* Sidebar Navigation */}
            <aside className="lg:col-span-3 flex flex-col space-y-2">
              <button
                onClick={() => setActiveTab('meetings')}
                className={`flex items-center space-x-3 w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'meetings'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Meeting Desk</span>
              </button>

              <button
                onClick={() => setActiveTab('availability')}
                className={`flex items-center space-x-3 w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'availability'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <Sliders className="w-4 h-4" />
                <span>Availability Center</span>
              </button>

              <button
                onClick={() => setActiveTab('reports')}
                className={`flex items-center space-x-3 w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'reports'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Reports & Analytics</span>
              </button>

              <button
                onClick={() => setActiveTab('audit')}
                className={`flex items-center space-x-3 w-full py-3 px-4 rounded-xl text-sm font-semibold transition-all ${
                  activeTab === 'audit'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/10'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Administrative Logs</span>
              </button>

              {/* Performance Cards */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 mt-6 flex flex-col space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">Live Health</h4>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="grid grid-cols-2 gap-2 text-center">
                  <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                    <p className="text-zinc-500 text-[10px] font-medium">Attend. Rate</p>
                    <p className="text-lg font-bold text-indigo-400 mt-1">{analytics.attendanceRate}%</p>
                  </div>
                  <div className="bg-zinc-950 border border-zinc-800 rounded-lg p-2.5">
                    <p className="text-zinc-500 text-[10px] font-medium">Avg Duration</p>
                    <p className="text-lg font-bold text-emerald-400 mt-1">{analytics.averageDurationMinutes}m</p>
                  </div>
                </div>
              </div>
            </aside>

            {/* Main Center Panel */}
            <main className="lg:col-span-9 flex flex-col space-y-8">
              
              {/* TAB 1: MEETINGS DESK */}
              {activeTab === 'meetings' && (
                <>
                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col">
                      <span className="text-zinc-500 text-xs font-semibold">Total Scheduled</span>
                      <span className="text-2xl font-bold mt-1 text-zinc-100">{analytics.totalMeetings}</span>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col">
                      <span className="text-zinc-500 text-xs font-semibold">Upcoming</span>
                      <span className="text-2xl font-bold mt-1 text-indigo-400">{analytics.upcomingMeetings}</span>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col">
                      <span className="text-zinc-500 text-xs font-semibold">Completed</span>
                      <span className="text-2xl font-bold mt-1 text-emerald-400">{analytics.completedMeetings}</span>
                    </div>
                    <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col">
                      <span className="text-zinc-500 text-xs font-semibold">Cancelled</span>
                      <span className="text-2xl font-bold mt-1 text-rose-500">{analytics.cancelledMeetings}</span>
                    </div>
                  </div>

                  {/* Header Actions */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold">Scheduled Classes & Interviews</h3>
                      <p className="text-xs text-zinc-500 mt-1">Configure meeting pipelines and check conflicts.</p>
                    </div>
                    <button
                      onClick={() => setShowCreateModal(true)}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center space-x-1.5 shadow-lg shadow-indigo-600/10 hover:scale-[1.01] transition-transform"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Schedule Meeting</span>
                    </button>
                  </div>

                  {/* Meeting List */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                    {meetings.length === 0 ? (
                      <div className="py-16 text-center">
                        <Calendar className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                        <h4 className="text-zinc-400 font-semibold text-sm">No scheduled meetings</h4>
                        <p className="text-zinc-600 text-xs mt-1">Get started by clicking the "Schedule Meeting" button.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-zinc-800">
                        {meetings.map((meeting) => (
                          <div key={meeting._id} className="p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6 hover:bg-zinc-900/50 transition-colors">
                            <div className="flex flex-col space-y-2">
                              <div className="flex items-center space-x-2">
                                <span className={`text-[9px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-full ${
                                  meeting.status === 'Upcoming'
                                    ? 'bg-indigo-900/60 text-indigo-300 border border-indigo-700/50'
                                    : meeting.status === 'Completed'
                                    ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-700/50'
                                    : 'bg-rose-900/60 text-rose-300 border border-rose-700/50'
                                }`}>
                                  {meeting.status}
                                </span>
                                <span className="bg-zinc-800 text-zinc-400 text-[10px] font-semibold px-2 py-0.5 rounded-md">
                                  {meeting.type}
                                </span>
                              </div>
                              <h4 className="font-bold text-zinc-100 text-base leading-snug">{meeting.title}</h4>
                              <p className="text-xs text-zinc-500 max-w-lg">{meeting.description || 'No description provided.'}</p>
                              
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-2">
                                <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                  <Clock className="w-3.5 h-3.5 text-zinc-500" />
                                  <span>{new Date(meeting.startTime).toLocaleString()}</span>
                                </div>
                                <div className="flex items-center space-x-2 text-xs text-zinc-400">
                                  <Users className="w-3.5 h-3.5 text-zinc-500" />
                                  <span>{meeting.participants?.length || 0} Candidate(s) invited</span>
                                </div>
                              </div>

                              {meeting.googleMeetLink && meeting.status !== 'Cancelled' && (
                                <a
                                  href={meeting.googleMeetLink}
                                  target="_blank"
                                  className="inline-flex items-center space-x-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-semibold pt-1"
                                >
                                  <span>Launch Meet Room</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )}
                            </div>

                            <div className="flex items-center space-x-3 w-full md:w-auto border-t md:border-t-0 border-zinc-800 pt-4 md:pt-0">
                              {meeting.status === 'Upcoming' && (
                                <>
                                  <button
                                    onClick={() => openRescheduleModal(meeting)}
                                    className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 hover:border-zinc-600 rounded-lg p-2.5 transition-colors flex-1 md:flex-none flex justify-center items-center"
                                    title="Reschedule"
                                  >
                                    <Edit2 className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => handleCancelMeeting(meeting._id)}
                                    className="bg-rose-950/20 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 border border-rose-900/50 rounded-lg p-2.5 transition-colors flex-1 md:flex-none flex justify-center items-center"
                                    title="Cancel Meeting"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: AVAILABILITY CENTER */}
              {activeTab === 'availability' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  
                  {/* Left: General settings */}
                  <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col space-y-6">
                    <div>
                      <h3 className="text-base font-bold">Working Hours</h3>
                      <p className="text-xs text-zinc-500 mt-1">Configure standard daily limits.</p>
                    </div>

                    <div className="flex flex-col space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-zinc-400 text-xs font-semibold mb-1">Start Time</label>
                          <input
                            type="time"
                            value={workingStart}
                            onChange={(e) => setWorkingStart(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-zinc-700 text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-zinc-400 text-xs font-semibold mb-1">End Time</label>
                          <input
                            type="time"
                            value={workingEnd}
                            onChange={(e) => setWorkingEnd(e.target.value)}
                            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-zinc-700 text-white"
                          />
                        </div>
                      </div>

                      <button
                        onClick={handleUpdateAvailability}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 rounded-lg w-full"
                      >
                        Save Working Hours
                      </button>
                    </div>
                  </div>

                  {/* Right: Block time slots */}
                  <div className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col space-y-6">
                    <div>
                      <h3 className="text-base font-bold">Custom Blocked Slots</h3>
                      <p className="text-xs text-zinc-500 mt-1">Block specific schedules (breaks, leaves, exams).</p>
                    </div>

                    <form onSubmit={handleAddBlockedSlot} className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                      <div className="sm:col-span-3">
                        <label className="block text-zinc-400 text-xs font-semibold mb-1">Description Label</label>
                        <input
                          type="text"
                          placeholder="Department Review"
                          value={blockedTitle}
                          onChange={(e) => setBlockedTitle(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-zinc-700 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 text-xs font-semibold mb-1">Start DateTime</label>
                        <input
                          type="datetime-local"
                          value={blockedStart}
                          onChange={(e) => setBlockedStart(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-zinc-700 text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-zinc-400 text-xs font-semibold mb-1">End DateTime</label>
                        <input
                          type="datetime-local"
                          value={blockedEnd}
                          onChange={(e) => setBlockedEnd(e.target.value)}
                          className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-sm focus:outline-none focus:border-zinc-700 text-white"
                        />
                      </div>
                      <button
                        type="submit"
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 py-2.5 rounded-lg text-xs font-bold w-full"
                      >
                        Block Slot
                      </button>
                    </form>

                    {/* Blocked Slots List */}
                    <div className="pt-4 border-t border-zinc-800">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-500 mb-3">Active Blocked Slots</h4>
                      {availability.blockedSlots?.length === 0 ? (
                        <p className="text-xs text-zinc-600">No blocked slots currently configured.</p>
                      ) : (
                        <div className="space-y-2.5 max-h-60 overflow-y-auto pr-2">
                          {availability.blockedSlots?.map((slot: any, index: number) => (
                            <div key={index} className="flex justify-between items-center bg-zinc-950 border border-zinc-800 p-3 rounded-lg">
                              <div>
                                <h5 className="text-xs font-bold text-zinc-300">{slot.title}</h5>
                                <p className="text-[10px] text-zinc-500 mt-1">
                                  {new Date(slot.start).toLocaleString()} - {new Date(slot.end).toLocaleTimeString()}
                                </p>
                              </div>
                              <button
                                onClick={() => handleDeleteBlockedSlot(index)}
                                className="text-rose-500 hover:text-rose-400 transition-colors p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: REPORTS & EXPORTS */}
              {activeTab === 'reports' && (
                <div className="flex flex-col space-y-6">
                  
                  {/* Export Header */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                    <div>
                      <h3 className="font-bold text-lg">Attendance Export Center</h3>
                      <p className="text-xs text-zinc-500 mt-1">Download compliance reports directly in CSV or printable HTML formats.</p>
                    </div>

                    <div className="flex items-center space-x-3 w-full sm:w-auto">
                      <button
                        onClick={() => handleExport('excel')}
                        className="bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-zinc-700 font-bold text-xs py-2.5 px-4 rounded-lg flex items-center space-x-1.5 flex-1 sm:flex-none justify-center"
                      >
                        <Download className="w-4 h-4" />
                        <span>Export CSV (Excel)</span>
                      </button>
                      <button
                        onClick={() => handleExport('pdf')}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-2.5 px-4 rounded-lg flex items-center space-x-1.5 flex-1 sm:flex-none justify-center"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Print PDF (HTML)</span>
                      </button>
                    </div>
                  </div>

                  {/* Logs Table */}
                  <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                    <div className="px-6 py-4 border-b border-zinc-800">
                      <h4 className="text-sm font-bold text-zinc-300">Detailed Attendance History Logs</h4>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-zinc-950 text-zinc-400 font-semibold border-b border-zinc-800">
                            <th className="p-4">Meeting</th>
                            <th className="p-4">Type</th>
                            <th className="p-4">Candidate</th>
                            <th className="p-4">Join Time</th>
                            <th className="p-4">Leave Time</th>
                            <th className="p-4">Duration</th>
                            <th className="p-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-zinc-800">
                          {detailedReports.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="p-8 text-center text-zinc-600">No attendance data currently logged.</td>
                            </tr>
                          ) : (
                            detailedReports.map((record) => (
                              <tr key={record._id} className="hover:bg-zinc-950/40 transition-colors">
                                <td className="p-4 font-bold text-zinc-200">{record.meeting?.title}</td>
                                <td className="p-4">{record.meeting?.type}</td>
                                <td className="p-4">{record.user?.name}</td>
                                <td className="p-4 text-zinc-400">{record.joinTime ? new Date(record.joinTime).toLocaleTimeString() : '-'}</td>
                                <td className="p-4 text-zinc-400">{record.leaveTime ? new Date(record.leaveTime).toLocaleTimeString() : '-'}</td>
                                <td className="p-4 font-semibold">{record.duration || 0} mins</td>
                                <td className="p-4">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                    record.status === 'Present'
                                      ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-800'
                                      : record.status === 'Late'
                                      ? 'bg-amber-950/80 text-amber-400 border border-amber-800'
                                      : 'bg-zinc-950 border border-zinc-800 text-zinc-400'
                                  }`}>
                                    {record.status}
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 4: ADMINISTRATIVE LOGS */}
              {activeTab === 'audit' && (
                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                  <div className="px-6 py-4 border-b border-zinc-800">
                    <h3 className="font-bold text-base">System Audit Trail</h3>
                    <p className="text-xs text-zinc-500 mt-1">Real-time log of security actions, scheduling events, and reports access.</p>
                  </div>

                  <div className="divide-y divide-zinc-800 max-h-[500px] overflow-y-auto">
                    {auditLogs.length === 0 ? (
                      <p className="p-6 text-center text-zinc-600 text-xs">No audit logs logged in system.</p>
                    ) : (
                      auditLogs.map((log) => (
                        <div key={log._id} className="p-4 flex items-start space-x-4 text-xs hover:bg-zinc-950/30 transition-colors">
                          <span className={`text-[9px] uppercase font-extrabold tracking-wider px-2 py-0.5 rounded-md ${
                            log.action === 'LOGIN'
                              ? 'bg-indigo-950/50 text-indigo-400 border border-indigo-900/50'
                              : log.action === 'MEETING_CREATE'
                              ? 'bg-emerald-950/50 text-emerald-400 border border-emerald-900/50'
                              : 'bg-zinc-950 text-zinc-500 border border-zinc-850'
                          }`}>
                            {log.action}
                          </span>
                          <div className="flex-1">
                            <p className="text-zinc-200">
                              User <strong>{log.user?.name}</strong> ({log.user?.email}) executed action.
                            </p>
                            <div className="bg-zinc-950 rounded-lg p-2.5 font-mono text-[10px] text-zinc-500 mt-2 border border-zinc-850 max-w-xl">
                              {JSON.stringify(log.details)}
                            </div>
                          </div>
                          <span className="text-[10px] text-zinc-600 whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleTimeString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </main>
          </>
        )}

        {/* CANDIDATE CORE VIEW */}
        {user?.role === 'Candidate' && (
          <main className="lg:col-span-12 flex flex-col space-y-8">
            
            {/* Split layout: Assigned meetings & Check-in history */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Panel: My Upcoming Classes */}
              <div className="lg:col-span-7 flex flex-col space-y-6">
                <div>
                  <h3 className="text-xl font-bold">Assigned Class Schedule</h3>
                  <p className="text-xs text-zinc-500 mt-1">Review upcoming meetings and join using the secure Meet links.</p>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl">
                  {meetings.length === 0 ? (
                    <div className="py-16 text-center">
                      <Calendar className="w-10 h-10 text-zinc-700 mx-auto mb-3" />
                      <h4 className="text-zinc-400 font-semibold text-sm">No assigned meetings</h4>
                      <p className="text-zinc-600 text-xs mt-1">Once a teacher schedules a class, it will reflect here.</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-800">
                      {meetings.map((meeting) => {
                        const activeLog = candidateLogs.find((l) => l.meeting?._id === meeting._id);

                        return (
                          <div key={meeting._id} className="p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 hover:bg-zinc-900/40 transition-colors">
                            <div className="flex flex-col space-y-1.5">
                              <span className="bg-zinc-800 text-zinc-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full w-fit">
                                {meeting.type}
                              </span>
                              <h4 className="font-bold text-zinc-100 text-base leading-snug">{meeting.title}</h4>
                              <p className="text-xs text-zinc-500">{meeting.description || 'No description provided.'}</p>
                              
                              <div className="flex flex-col space-y-1.5 pt-2">
                                <p className="text-xs text-zinc-400 flex items-center space-x-1.5">
                                  <Clock className="w-3.5 h-3.5 text-zinc-600" />
                                  <span>Time: {new Date(meeting.startTime).toLocaleString()}</span>
                                </p>
                                <p className="text-xs text-zinc-400">
                                  Organized by: <strong className="text-zinc-300">{meeting.organizer?.name}</strong>
                                </p>
                              </div>
                            </div>

                            {meeting.status !== 'Cancelled' && (
                              <div className="flex flex-col space-y-2 w-full sm:w-auto">
                                {!activeLog?.joinTime ? (
                                  <button
                                    onClick={() => handleJoinMeeting(meeting._id, meeting.googleMeetLink)}
                                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center space-x-1.5 w-full sm:w-48 shadow-lg shadow-indigo-600/10 hover:scale-[1.01]"
                                  >
                                    <span>Join Google Meet</span>
                                    <ExternalLink className="w-4 h-4" />
                                  </button>
                                ) : !activeLog?.leaveTime ? (
                                  <button
                                    onClick={() => handleSimulateCheckout(meeting._id)}
                                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-3 px-4 rounded-xl flex items-center justify-center space-x-1.5 w-full sm:w-48 shadow-lg shadow-emerald-600/10 hover:scale-[1.01]"
                                  >
                                    <span>Leave Meeting (Checkout)</span>
                                  </button>
                                ) : (
                                  <span className="bg-zinc-800 text-zinc-400 text-xs font-semibold px-4 py-3 rounded-xl border border-zinc-700 text-center w-full sm:w-48 flex items-center justify-center space-x-1.5">
                                    <CheckCircle className="w-4 h-4 text-emerald-400" />
                                    <span>Session Completed</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Panel: Attendance Logs */}
              <div className="lg:col-span-5 flex flex-col space-y-6">
                <div>
                  <h3 className="text-xl font-bold">My Attendance Records</h3>
                  <p className="text-xs text-zinc-500 mt-1">Review check-in history and participation metrics.</p>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden shadow-xl p-5 flex flex-col space-y-4">
                  {candidateLogs.length === 0 ? (
                    <p className="text-zinc-500 text-xs text-center py-6">No attendance logs available.</p>
                  ) : (
                    <div className="space-y-3.5 max-h-[450px] overflow-y-auto pr-1">
                      {candidateLogs.map((log) => (
                        <div key={log._id} className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl flex items-start justify-between gap-4">
                          <div className="flex flex-col space-y-1">
                            <h4 className="font-bold text-zinc-300 text-xs">{log.meeting?.title}</h4>
                            <p className="text-[10px] text-zinc-500">
                              {log.joinTime ? `Checked in: ${new Date(log.joinTime).toLocaleTimeString()}` : 'Absent'}
                            </p>
                            <p className="text-[10px] text-zinc-500">
                              {log.duration ? `Duration: ${log.duration} mins` : ''}
                            </p>
                          </div>
                          
                          <span className={`px-2.5 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider ${
                            log.status === 'Present'
                              ? 'bg-emerald-950/80 text-emerald-400 border border-emerald-900/50'
                              : log.status === 'Late'
                              ? 'bg-amber-950/80 text-amber-400 border border-amber-900/50'
                              : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                          }`}>
                            {log.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </main>
        )}
      </div>

      {/* CREATE MEETING SCHEDULER MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl p-8 flex flex-col relative shadow-2xl">
            <h3 className="text-lg font-bold">Schedule New Meeting</h3>
            <p className="text-zinc-500 text-xs mt-1">Check availability conflicts automatically upon scheduling.</p>

            <form onSubmit={handleCreateMeeting} className="flex flex-col space-y-4 pt-6">
              <div>
                <label className="block text-zinc-400 text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  placeholder="Data Structure Review Session"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2.5 px-3.5 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-700"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Reviewing binary search trees and trees traversal."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-700 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">Type</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                  >
                    <option value="Interview">Interview</option>
                    <option value="Technical Assessment">Technical Assessment</option>
                    <option value="Training">Training</option>
                    <option value="Classroom">Classroom</option>
                    <option value="Mentorship">Mentorship</option>
                    <option value="Mock Interview">Mock Interview</option>
                    <option value="Group Discussion">Group Discussion</option>
                  </select>
                </div>

                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">Invite Candidates (Emails, Comma separated)</label>
                  <input
                    type="text"
                    required
                    placeholder="candidate1@email.com, candidate2@email.com"
                    value={participantEmails}
                    onChange={(e) => setParticipantEmails(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white placeholder-zinc-700 focus:outline-none focus:border-zinc-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                  />
                </div>
              </div>

              {conflictError && (
                <div className="bg-rose-950/60 border border-rose-800 rounded-lg p-3.5 flex items-start space-x-2 text-rose-300 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>{conflictError}</span>
                </div>
              )}

              <div className="flex items-center space-x-3 pt-4 border-t border-zinc-800 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateModal(false);
                    setConflictError(null);
                  }}
                  className="bg-zinc-800 hover:bg-zinc-750 text-zinc-300 py-2 px-4 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-5 rounded-xl text-xs font-bold shadow-lg"
                >
                  Confirm & Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT/RESCHEDULE MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex justify-center items-center p-4 z-50 overflow-y-auto">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl w-full max-w-xl p-8 flex flex-col relative shadow-2xl">
            <h3 className="text-lg font-bold">Reschedule Meeting</h3>
            <p className="text-zinc-500 text-xs mt-1">Rescheduling will update invite calendars and re-queue email updates.</p>

            <form onSubmit={handleRescheduleMeeting} className="flex flex-col space-y-4 pt-6">
              <div>
                <label className="block text-zinc-400 text-xs font-semibold mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2.5 px-3.5 text-xs text-white focus:outline-none focus:border-zinc-700"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700 resize-none"
                />
              </div>

              <div>
                <label className="block text-zinc-400 text-xs font-semibold mb-1">Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                >
                  <option value="Interview">Interview</option>
                  <option value="Technical Assessment">Technical Assessment</option>
                  <option value="Training">Training</option>
                  <option value="Classroom">Classroom</option>
                  <option value="Mentorship">Mentorship</option>
                  <option value="Mock Interview">Mock Interview</option>
                  <option value="Group Discussion">Group Discussion</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">Start Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 text-xs font-semibold mb-1">End Time</label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 px-3 text-xs text-white focus:outline-none focus:border-zinc-700"
                  />
                </div>
              </div>

              {conflictError && (
                <div className="bg-rose-950/60 border border-rose-800 rounded-lg p-3.5 flex items-start space-x-2 text-rose-300 text-xs">
                  <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0 mt-0.5" />
                  <span>{conflictError}</span>
                </div>
              )}

              <div className="flex items-center space-x-3 pt-4 border-t border-zinc-800 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditModal(null);
                    setConflictError(null);
                  }}
                  className="bg-zinc-800 hover:bg-zinc-750 text-zinc-300 py-2 px-4 rounded-xl text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-5 rounded-xl text-xs font-bold shadow-lg"
                >
                  Update Meeting
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
