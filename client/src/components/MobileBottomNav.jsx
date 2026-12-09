import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Home,
  Camera,
  CreditCard,
  CalendarDays,
  LayoutDashboard,
  Users,
  CalendarCheck,
  Menu
} from 'lucide-react';

export function dispatchStaffAction(action) {
  window.dispatchEvent(new CustomEvent('arshi:staff-action', { detail: action }));
}

export default function MobileBottomNav({ onOpenSidebar }) {
  const { isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (!isAdmin) {
    return (
      <nav
        aria-label="Mobile Staff Navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800/90 px-2 pt-1.5 pb-safe shadow-[0_-8px_30px_rgba(15,23,42,0.10)]"
      >
        <div className="max-w-md mx-auto grid grid-cols-4 items-center gap-1">
          <button
            type="button"
            onClick={() => dispatchStaffAction('overview')}
            className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-emerald-600 dark:text-emerald-400 font-bold active:scale-95 transition-transform"
          >
            <Home className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Home</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchStaffAction('selfie')}
            className="flex flex-col items-center justify-center py-1.5 px-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-extrabold shadow-md shadow-emerald-600/30 active:scale-95 transition-transform"
          >
            <Camera className="w-5 h-5 mb-0.5" />
            <span className="text-[10px] whitespace-nowrap">Selfie Punch</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchStaffAction('id-card')}
            className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold active:scale-95 transition-transform"
          >
            <CreditCard className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">ID Card</span>
          </button>

          <button
            type="button"
            onClick={() => dispatchStaffAction('timesheet')}
            className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold active:scale-95 transition-transform"
          >
            <CalendarDays className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">Timesheet</span>
          </button>
        </div>
      </nav>
    );
  }

  const adminTabs = [
    { name: 'Home', path: '/', icon: LayoutDashboard },
    { name: 'Staff', path: '/employees', icon: Users },
    { name: 'Attendance', path: '/date-wise', icon: CalendarCheck }
  ];

  return (
    <nav
      aria-label="Mobile Admin Navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border-t border-slate-200/90 dark:border-slate-800/90 px-2 pt-1.5 pb-safe shadow-[0_-8px_30px_rgba(15,23,42,0.10)]"
    >
      <div className="max-w-md mx-auto grid grid-cols-4 items-center gap-1">
        {adminTabs.map((tab) => {
          const Icon = tab.icon;
          const active = location.pathname === tab.path;
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl font-bold active:scale-95 transition-all ${
                active
                  ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50/80 dark:bg-emerald-950/40'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px]">{tab.name}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenSidebar}
          className="flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-slate-600 dark:text-slate-300 font-semibold active:scale-95 transition-transform"
        >
          <Menu className="w-5 h-5 mb-0.5" />
          <span className="text-[10px]">Menu</span>
        </button>
      </div>
    </nav>
  );
}
