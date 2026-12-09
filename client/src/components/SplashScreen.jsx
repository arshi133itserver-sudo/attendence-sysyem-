import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SplashScreen() {
  const { loading: authLoading } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinDelayDone(true), 950);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (minDelayDone && !authLoading && !fadingOut) {
      setFadingOut(true);
      const unmountTimer = setTimeout(() => setDismissed(true), 450);
      return () => clearTimeout(unmountTimer);
    }
  }, [minDelayDone, authLoading, fadingOut]);

  if (dismissed) return null;

  return (
    <div
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-between px-6 py-10 pt-safe pb-safe bg-gradient-to-b from-[#0B1526] via-[#0B272A] to-[#063C30] text-white select-none transition-opacity duration-500 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden={fadingOut}
    >
      {/* Top subtle security badge */}
      <div className="pt-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300/90 backdrop-blur-md">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          Smart Workforce Suite
        </span>
      </div>

      {/* Center Emblem + Typography Lockup */}
      <div className="relative flex flex-col items-center text-center my-auto">
        <div className="absolute -inset-12 rounded-full bg-emerald-500/15 blur-3xl pointer-events-none animate-pulse" />

        <div className="relative p-1 rounded-[28px] bg-gradient-to-tr from-emerald-400/50 via-teal-300/20 to-amber-300/30 shadow-2xl shadow-emerald-950/80 mb-6 animate-fade-in">
          <img
            src="/arshi_logo.png"
            alt="Arshi Enterprises Logo"
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-[24px] object-cover block"
          />
        </div>

        <h1 className="text-xl sm:text-2xl font-black tracking-[0.22em] text-white uppercase">
          ARSHI ENTERPRISES
        </h1>
        <p className="text-[11px] sm:text-xs font-bold tracking-[0.26em] text-emerald-400 uppercase mt-1.5">
          Smart Attendance System
        </p>

        {/* Animated loading beam */}
        <div className="w-44 h-1 rounded-full bg-white/10 overflow-hidden mt-7">
          <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 animate-pulse" />
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="flex items-center gap-2 text-[11px] font-medium text-slate-300/80">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>RFID • Biometric • GPS Selfie Portal</span>
      </div>
    </div>
  );
}
