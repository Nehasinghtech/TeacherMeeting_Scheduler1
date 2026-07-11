'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { Calendar, Users, Shield, Clock, BookOpen, ChevronRight } from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/index';
import { loginStart, loginSuccess, loginFailure } from '../store/authSlice';

const BACKEND_URL = 'http://localhost:5000';

export default function Home() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { isAuthenticated, loading, error } = useAppSelector((state) => state.auth);

  const [role, setRole] = useState<'Teacher' | 'Candidate'>('Teacher');
  const [mockEmail, setMockEmail] = useState('');
  const [mockName, setMockName] = useState('');

  useEffect(() => {
    // If already authenticated, redirect to dashboard
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleMockLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(loginStart());

    const email = mockEmail.trim() || `${role.toLowerCase()}_demo@scheduler.com`;
    const name = mockName.trim() || `${role} User`;

    try {
      const res = await axios.post(`${BACKEND_URL}/api/auth/mock-login`, {
        email,
        name,
        role,
      });

      dispatch(loginSuccess(res.data.user));
      // Save token in LocalStorage (fallback helper for APIs)
      localStorage.setItem('token', res.data.token);
      router.push('/dashboard');
    } catch (err: any) {
      dispatch(loginFailure(err.response?.data?.message || 'Login failed'));
    }
  };

  const handleGoogleLogin = () => {
    // Redirect to backend OAuth route
    window.location.href = `${BACKEND_URL}/api/auth/google/callback?code=mock_code`;
  };

  return (
    <div className="relative min-height-screen bg-black text-white flex flex-col items-center justify-center px-4 overflow-hidden py-12">
      {/* Background Neon Glow Circles */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-indigo-600/10 blur-[100px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 rounded-full bg-emerald-600/10 blur-[100px] pointer-events-none"></div>

      {/* Container */}
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-12 items-center z-10">
        
        {/* Left Side: Product Intro */}
        <div className="lg:col-span-7 flex flex-col space-y-6">
          <div className="inline-flex items-center space-x-2 bg-zinc-900 border border-zinc-800 rounded-full px-3 py-1.5 text-xs text-indigo-400 font-medium w-fit">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <span>AI-Driven Classroom Sync</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-zinc-200 to-zinc-400 leading-tight">
            Teacher Meeting <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-emerald-400">
              Scheduler & Analytics
            </span>
          </h1>

          <p className="text-zinc-400 text-base sm:text-lg max-w-xl leading-relaxed">
            Eliminate scheduling conflicts, automate Google Calendar invites, and dynamically track candidate attendance analytics all in one single, high-fidelity platform.
          </p>

          {/* Feature Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
            <div className="flex items-start space-x-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-4">
              <Calendar className="w-6 h-6 text-indigo-400 mt-1" />
              <div>
                <h4 className="font-semibold text-sm">Auto-Meet Generation</h4>
                <p className="text-zinc-500 text-xs mt-0.5">Instant integration with Google Calendar API.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-4">
              <Clock className="w-6 h-6 text-emerald-400 mt-1" />
              <div>
                <h4 className="font-semibold text-sm">Background Reminders</h4>
                <p className="text-zinc-500 text-xs mt-0.5">Automated notifications at 24h, 1h, and 15m intervals.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-4">
              <Users className="w-6 h-6 text-indigo-400 mt-1" />
              <div>
                <h4 className="font-semibold text-sm">Attendance Logging</h4>
                <p className="text-zinc-500 text-xs mt-0.5">Precision tracking of join, leave, and durations.</p>
              </div>
            </div>

            <div className="flex items-start space-x-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-4">
              <Shield className="w-6 h-6 text-emerald-400 mt-1" />
              <div>
                <h4 className="font-semibold text-sm">Audit Trails & RBAC</h4>
                <p className="text-zinc-500 text-xs mt-0.5">Secure dashboard logs for administrative checks.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Glassmorphic Login Form Card */}
        <div className="lg:col-span-5 w-full bg-zinc-900/70 border border-zinc-800 rounded-2xl p-8 backdrop-blur-xl shadow-2xl flex flex-col">
          <div className="mb-6">
            <h3 className="text-xl font-bold">Portal Access</h3>
            <p className="text-zinc-500 text-xs mt-1">Authenticate via Google OAuth or utilize developer mode.</p>
          </div>

          {/* Google Sign-in */}
          <button
            onClick={handleGoogleLogin}
            className="w-full flex items-center justify-center space-x-2 bg-white hover:bg-zinc-100 text-black py-3 rounded-lg font-semibold text-sm transition-all duration-300 shadow-md mb-6 hover:scale-[1.01]"
          >
            {/* Google Icon SVG */}
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          {/* Divider */}
          <div className="relative flex py-2 items-center mb-6">
            <div className="flex-grow border-t border-zinc-800"></div>
            <span className="flex-shrink mx-4 text-zinc-600 text-xs font-semibold uppercase tracking-wider">
              Or Developer Mode
            </span>
            <div className="flex-grow border-t border-zinc-800"></div>
          </div>

          {/* Mock Login Form */}
          <form onSubmit={handleMockLogin} className="flex flex-col space-y-4">
            <div>
              <label className="block text-zinc-400 text-xs font-medium mb-1.5">Select Role</label>
              <div className="grid grid-cols-2 gap-2 bg-zinc-950 p-1.5 border border-zinc-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setRole('Teacher')}
                  className={`py-2 text-xs font-semibold rounded-md transition-all duration-300 ${
                    role === 'Teacher'
                      ? 'bg-zinc-800 text-indigo-400'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Teacher (Organizer)
                </button>
                <button
                  type="button"
                  onClick={() => setRole('Candidate')}
                  className={`py-2 text-xs font-semibold rounded-md transition-all duration-300 ${
                    role === 'Candidate'
                      ? 'bg-zinc-800 text-emerald-400'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  Candidate (Participant)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-zinc-400 text-xs font-medium mb-1.5">Name</label>
              <input
                type="text"
                placeholder={role === 'Teacher' ? 'Dr. Sarah Jenkins' : 'Alex Mercer'}
                value={mockName}
                onChange={(e) => setMockName(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2.5 px-3.5 text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-zinc-700 transition-all"
              />
            </div>

            <div>
              <label className="block text-zinc-400 text-xs font-medium mb-1.5">Email Address</label>
              <input
                type="email"
                placeholder={role === 'Teacher' ? 'jenkins@university.edu' : 'alex@candidate.com'}
                value={mockEmail}
                onChange={(e) => setMockEmail(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2.5 px-3.5 text-sm text-zinc-200 placeholder-zinc-700 focus:outline-none focus:border-zinc-700 transition-all"
              />
            </div>

            {error && <p className="text-xs text-rose-500 font-semibold">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className={`w-full flex items-center justify-center space-x-1 py-3 rounded-lg font-bold text-sm text-white transition-all duration-300 mt-2 ${
                role === 'Teacher'
                  ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20'
                  : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
              } hover:scale-[1.01]`}
            >
              <span>Access {role} Dashboard</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
