import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Lock,
  Mail,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  Cpu,
  Camera,
  FileSpreadsheet
} from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user.role === 'staff') {
        navigate('/my-attendance');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const highlights = [
    {
      icon: Cpu,
      title: '13.56MHz RFID & ZKTeco Sync',
      desc: 'Real-time gate punch logs with automatic shift calculations'
    },
    {
      icon: Camera,
      title: 'GPS Selfie & WhatsApp Alerts',
      desc: 'Instant watermarked photo punches directly to company group'
    },
    {
      icon: FileSpreadsheet,
      title: 'Monthly Payroll & Sandwich Rules',
      desc: 'One-click Excel & PDF duty day reports for every employee'
    }
  ];

  return (
    <div className="relative overflow-x-hidden min-h-[100dvh] w-full flex flex-col lg:items-center lg:justify-center bg-gradient-to-br from-[#0B1526] via-[#0B272A] to-[#063C30] lg:p-6">
      {/* Ambient decorative glows */}
      <div className="pointer-events-none hidden lg:block fixed -top-32 -left-32 w-[420px] h-[420px] rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="pointer-events-none hidden lg:block fixed -bottom-32 -right-32 w-[420px] h-[420px] rounded-full bg-teal-400/15 blur-3xl" />

      {/* Mobile Top Brand Banner (Visible on phone/tablet < lg) */}
      <div className="lg:hidden relative pt-10 pb-8 px-6 pt-safe text-center text-white shrink-0">
        <div className="relative inline-block p-1 rounded-[24px] bg-gradient-to-tr from-emerald-400/50 to-teal-300/20 shadow-xl shadow-black/40 mb-3.5">
          <img
            src="/arshi_logo.png"
            alt="Arshi Enterprises Logo"
            className="w-20 h-20 rounded-[20px] object-cover block"
            onError={(e) => {
              e.target.style.display = 'none';
              if (e.target.nextElementSibling) {
                e.target.nextElementSibling.style.display = 'flex';
              }
            }}
          />
          <div className="w-20 h-20 rounded-[20px] bg-gradient-to-tr from-emerald-600 to-teal-400 items-center justify-center text-white font-black text-3xl hidden">
            A
          </div>
        </div>

        <h1 className="text-2xl font-black tracking-[0.14em] uppercase text-white">
          ARSHI ENTERPRISES
        </h1>
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-emerald-300 mt-1">
          Smart Attendance Portal
        </p>

        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-semibold text-emerald-200 backdrop-blur-sm">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Staff APK & Admin Portal</span>
        </div>
      </div>

      {/* Main Container: Full bottom sheet on mobile, Split Showcase Card on desktop */}
      <div className="relative flex-1 lg:flex-none w-full lg:max-w-5xl bg-white dark:bg-slate-900 rounded-t-[32px] lg:rounded-3xl shadow-2xl shadow-black/50 lg:border lg:border-white/15 dark:lg:border-slate-800 grid grid-cols-1 lg:grid-cols-12 overflow-hidden animate-fade-in">
        {/* Desktop Left Showcase Panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-10 bg-gradient-to-br from-slate-950 via-[#0B2428] to-emerald-950 text-white relative overflow-hidden">
          <div className="absolute -right-20 -bottom-20 w-72 h-72 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3.5 mb-8">
              <div className="p-0.5 rounded-2xl bg-gradient-to-tr from-emerald-400/50 to-teal-300/20 shadow-lg">
                <img
                  src="/arshi_logo.png"
                  alt="Arshi Enterprises Logo"
                  className="w-14 h-14 rounded-[14px] object-cover block"
                />
              </div>
              <div>
                <h2 className="text-lg font-black tracking-[0.16em] uppercase text-white">
                  ARSHI ENTERPRISES
                </h2>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-400">
                  Smart Attendance Suite
                </p>
              </div>
            </div>

            <h3 className="text-3xl font-black tracking-tight leading-tight text-white">
              Workforce Attendance,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300">
                Engineered for Speed.
              </span>
            </h3>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed max-w-md">
              Unified portal for staff live selfie punches, hardware RFID readers, biometric terminals, and automated monthly duty-day reporting.
            </p>
          </div>

          <div className="relative z-10 space-y-3 my-8">
            {highlights.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-sm"
                >
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 text-emerald-300 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-400 pt-4 border-t border-white/10">
            <span>Arshi Enterprises Attendance</span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 font-mono font-bold text-[10px]">
              v1.0 Pro
            </span>
          </div>
        </div>

        {/* Form Column (Full-width bottom sheet on mobile, right half on desktop) */}
        <div className="lg:col-span-6 px-6 py-8 sm:p-10 flex flex-col justify-between bg-white dark:bg-slate-900">
          <div className="w-full max-w-md mx-auto flex-1 flex flex-col justify-center">
            {/* Heading */}
            <div className="mb-6">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider mb-3">
                Secure Sign In
              </span>
              <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Welcome Back
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Apna Staff ID (jaise <span className="font-mono font-bold text-slate-700 dark:text-slate-300">ARS-001</span>) ya Admin email daalkar login karein
              </p>
            </div>

            {error && (
              <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Employee ID / Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    placeholder="e.g. ARS-001 or admin@arshi.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-semibold placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-11 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white font-semibold placeholder:font-normal placeholder:text-slate-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-2.5 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50 mt-2 active:scale-[0.98]"
              >
                <span>{loading ? 'Authenticating...' : 'Sign In to Portal'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Bottom Footer Security Badge */}
          <div className="pt-6 mt-8 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center gap-2 text-slate-400 dark:text-slate-500 text-[11px] pb-safe">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Encrypted Session • Official Staff & Admin Portal</span>
          </div>
        </div>
      </div>
    </div>
  );
}
