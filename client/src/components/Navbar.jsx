import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { Sun, Moon, Radio, LogOut, Cpu, Clock, Tablet, Menu } from 'lucide-react';

const ROUTE_TITLES = {
  '/': 'Executive Dashboard',
  '/employees': 'Employees & RFID',
  '/date-wise': 'Date Attendance',
  '/monthly': 'Monthly Reports',
  '/staff-working-days': 'Working Days Summary',
  '/raw-scans': 'Raw RFID Audit',
  '/settings': 'System Settings',
  '/my-attendance': 'Staff Portal'
};

export default function Navbar({ onOpenSimulator, onOpenSidebar }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [time, setTime] = useState(new Date());

  const pageTitle = ROUTE_TITLES[location.pathname] || (isAdmin ? 'Admin Portal' : 'Staff Portal');
  const avatarPhoto = user?.employee?.profilePhoto;

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-16 pt-safe bg-white/85 dark:bg-slate-900/85 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 px-3 sm:px-6 flex items-center justify-between sticky top-0 z-30 transition-colors shadow-sm shadow-slate-900/[0.03]">
      <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
        {/* Mobile Hamburger Menu Toggle Button */}
        <button
          onClick={onOpenSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-95 transition-all"
          title="Open Menu"
          aria-label="Open Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Mobile Compact Brand / Page Title */}
        <div className="flex sm:hidden items-center gap-2 min-w-0">
          <img
            src="/arshi_logo.png"
            alt=""
            className="w-7 h-7 rounded-lg object-cover border border-emerald-500/30 shrink-0"
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <span className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
            {pageTitle}
          </span>
        </div>

        {/* Live Clock Display (Visible on sm+) */}
        <div className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/70 dark:border-slate-700/60 text-slate-700 dark:text-slate-300 font-mono text-xs font-semibold">
          <Clock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>
            {time.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
          <span className="text-slate-400 dark:text-slate-500">|</span>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold tabular-nums">
            {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </span>
        </div>

        {/* ESP32 Hardware Status (Admin Only) */}
        {isAdmin && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <Cpu className="w-3.5 h-3.5" />
            <span>ESP32: Online</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Admin Only: Test RFID Scan Button */}
        {isAdmin && (
          <button
            onClick={onOpenSimulator}
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-all shadow-sm"
            title="Open virtual RFID card reader to simulate card scans"
          >
            <Radio className="w-4 h-4 text-emerald-600 dark:text-emerald-400 animate-pulse" />
            <span>Simulate RFID</span>
          </button>
        )}

        {/* Admin Only: Tablet Kiosk Mode Button (NEVER shown to Staff) */}
        {isAdmin && (
          <button
            onClick={() => navigate('/kiosk')}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-all shadow-sm"
            title="Open Fullscreen Gate Kiosk for Tablet / Gate Terminal"
          >
            <Tablet className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span className="hidden sm:inline">Tablet Kiosk</span>
          </button>
        )}

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
        >
          {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        </button>

        {/* User Badge */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 text-white flex items-center justify-center font-black text-xs shadow-md shadow-emerald-500/25 ring-2 ring-emerald-500/20 overflow-hidden shrink-0">
            {avatarPhoto ? (
              <img src={avatarPhoto} alt="" className="w-full h-full object-cover" />
            ) : (
              user?.name ? user.name.charAt(0).toUpperCase() : 'U'
            )}
          </div>
          <div className="hidden md:block text-left text-xs">
            <p className="font-semibold text-slate-900 dark:text-white leading-tight max-w-[120px] truncate">
              {user?.name || 'User'}
            </p>
            <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400">
              {isAdmin ? 'Administrator' : 'Staff Employee'}
            </span>
          </div>
        </div>

        {/* Logout */}
        <button
          onClick={logout}
          className="p-2 rounded-xl text-rose-500 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
