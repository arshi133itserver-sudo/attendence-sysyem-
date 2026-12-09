import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function SplashScreen() {
  const { loading: authLoading } = useAuth();
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    const p1 = setTimeout(() => setProgress(58), 180);
    const p2 = setTimeout(() => setProgress(92), 550);
    const timer = setTimeout(() => {
      setProgress(100);
      setMinDelayDone(true);
    }, 1050);
    return () => {
      clearTimeout(p1);
      clearTimeout(p2);
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (minDelayDone && !authLoading && !fadingOut) {
      setFadingOut(true);
      const unmountTimer = setTimeout(() => setDismissed(true), 420);
      return () => clearTimeout(unmountTimer);
    }
  }, [minDelayDone, authLoading, fadingOut]);

  if (dismissed) return null;

  return (
    <div
      className={`fixed inset-0 w-screen h-[100dvh] z-[9999] flex flex-col items-center justify-between px-6 pt-safe pb-safe py-10 bg-gradient-to-b from-[#0B1526] via-[#0B272A] to-[#063C30] text-white select-none overflow-hidden transition-opacity duration-400 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-hidden={fadingOut}
    >
      {/* Full-bleed decorative radial ambient fills */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-80 h-80 rounded-full bg-emerald-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-teal-400/15 blur-3xl" />

      {/* Top badge */}
      <div className="relative z-10 pt-2">
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-extrabold uppercase tracking-[0.22em] text-emerald-300 backdrop-blur-md shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Smart Workforce Suite
        </span>
      </div>

      {/* Center Emblem + Full Lockup */}
      <div className="relative z-10 flex flex-col items-center text-center w-full max-w-xs my-auto">
        <div className="absolute -inset-16 rounded-full bg-emerald-500/20 blur-3xl pointer-events-none animate-pulse" />

        <div className="relative p-1.5 rounded-[32px] bg-gradient-to-tr from-emerald-400/60 via-teal-300/25 to-amber-300/40 shadow-2xl shadow-black/60 mb-7">
          <img
            src="/arshi_logo.png"
            alt="Arshi Enterprises Logo"
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-[26px] object-cover block"
          />
        </div>

        <h1 className="text-2xl sm:text-3xl font-black tracking-[0.2em] text-white uppercase">
          ARSHI ENTERPRISES
        </h1>
        <p className="text-xs sm:text-sm font-bold tracking-[0.24em] text-emerald-400 uppercase mt-2">
          Smart Attendance System
        </p>

        {/* Smooth Real-Time Fill Progress Bar */}
        <div className="w-full max-w-[230px] mt-8 space-y-2">
          <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-500 transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
          <p className="text-[10px] font-mono font-bold tracking-widest uppercase text-slate-300/80">
            Loading Live Attendance • {progress}%
          </p>
        </div>
      </div>

      {/* Bottom Footer */}
      <div className="relative z-10 flex items-center gap-2 text-xs font-semibold text-slate-300/85 pb-2">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
        <span>RFID • Biometric • GPS Selfie Portal</span>
      </div>
    </div>
  );
}
