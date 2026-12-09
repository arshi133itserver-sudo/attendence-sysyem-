import React from 'react';

export default function StatsCard({ title, value, subtext, icon: Icon, color = 'brand', badge }) {
  const colorMap = {
    brand: {
      icon: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25',
      bar: 'from-emerald-500 to-teal-400',
      glow: 'bg-emerald-500/10'
    },
    blue: {
      icon: 'bg-gradient-to-br from-blue-500 to-indigo-600 text-white shadow-lg shadow-blue-500/25',
      bar: 'from-blue-500 to-sky-400',
      glow: 'bg-blue-500/10'
    },
    amber: {
      icon: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25',
      bar: 'from-amber-500 to-yellow-400',
      glow: 'bg-amber-500/10'
    },
    rose: {
      icon: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-lg shadow-rose-500/25',
      bar: 'from-rose-500 to-pink-400',
      glow: 'bg-rose-500/10'
    },
    purple: {
      icon: 'bg-gradient-to-br from-purple-500 to-violet-600 text-white shadow-lg shadow-purple-500/25',
      bar: 'from-purple-500 to-fuchsia-400',
      glow: 'bg-purple-500/10'
    },
    indigo: {
      icon: 'bg-gradient-to-br from-indigo-500 to-blue-600 text-white shadow-lg shadow-indigo-500/25',
      bar: 'from-indigo-500 to-violet-400',
      glow: 'bg-indigo-500/10'
    }
  };

  const theme = colorMap[color] || colorMap.brand;

  return (
    <div className="relative overflow-hidden bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border border-slate-200/80 dark:border-slate-800/80 rounded-3xl p-5 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 group">
      {/* Top gradient accent strip */}
      <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${theme.bar}`} />
      {/* Subtle ambient corner glow */}
      <div className={`absolute -right-6 -top-6 w-24 h-24 rounded-full ${theme.glow} blur-2xl opacity-60 group-hover:opacity-100 transition-opacity pointer-events-none`} />

      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
            {title}
          </p>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight tabular-nums">
            {value}
          </h3>
          {subtext && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 font-medium">
              {subtext}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-2xl shrink-0 ${theme.icon} group-hover:scale-105 transition-transform`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      {badge && (
        <div className="relative mt-3.5 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs">
          <span className="text-slate-500 dark:text-slate-400 font-medium">{badge.label}</span>
          <span className={`font-bold ${badge.color || 'text-emerald-600 dark:text-emerald-400'}`}>{badge.value}</span>
        </div>
      )}
    </div>
  );
}
