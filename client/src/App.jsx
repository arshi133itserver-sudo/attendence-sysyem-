import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import MobileBottomNav from './components/MobileBottomNav';
import LiveScanSimulator from './components/LiveScanSimulator';
import AttendanceModal from './components/AttendanceModal';
import SplashScreen from './components/SplashScreen';
import { clearApiCache } from './services/api';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import DateWiseAttendance from './pages/DateWiseAttendance';
import MonthlyReport from './pages/MonthlyReport';
import StaffWorkingDays from './pages/StaffWorkingDays';
import RawScans from './pages/RawScans';
import Settings from './pages/Settings';
import StaffPortal from './pages/StaffPortal';
import KioskMode from './pages/KioskMode';

function ProtectedLayout() {
  const { user, loading, isAdmin } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
  const [recordToEdit, setRecordToEdit] = useState(null);

  if (loading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 text-white px-6">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="relative">
            <img
              src="/arshi_logo.png"
              alt="Arshi Enterprises"
              className="w-14 h-14 rounded-2xl object-cover shadow-xl shadow-emerald-500/25 border border-emerald-500/30"
              onError={(e) => { e.target.style.display = 'none'; }}
            />
            <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-950 animate-ping" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-black tracking-wider uppercase text-white">Arshi Enterprises</p>
            <p className="text-[11px] font-mono tracking-wider uppercase text-emerald-300/80">
              Loading Smart Attendance System...
            </p>
          </div>
          <div className="w-40 h-1 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full w-1/2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const handleOpenAttendanceModal = (record = null) => {
    setRecordToEdit(record);
    setAttendanceModalOpen(true);
  };

  const handleScanComplete = () => {
    clearApiCache();
    window.dispatchEvent(new CustomEvent('arshi:data-updated'));
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex transition-colors">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      {/* Main Content Area (pt-16 matches fixed top Navbar; pb-20 lg:pb-0 clears MobileBottomNav) */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64 pt-[60px] sm:pt-16 pb-20 lg:pb-0">
        <Navbar
          onOpenSidebar={() => setIsSidebarOpen(true)}
          onOpenSimulator={() => setIsSimulatorOpen(true)}
        />

        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Routes>
            <Route
              path="/"
              element={
                isAdmin ? (
                  <Dashboard
                    onOpenSimulator={() => setIsSimulatorOpen(true)}
                    onOpenAttendanceModal={handleOpenAttendanceModal}
                  />
                ) : (
                  <Navigate to="/my-attendance" replace />
                )
              }
            />
            <Route
              path="/employees"
              element={isAdmin ? <Employees /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/date-wise"
              element={isAdmin ? <DateWiseAttendance /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/monthly"
              element={isAdmin ? <MonthlyReport /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/staff-working-days"
              element={isAdmin ? <StaffWorkingDays /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/raw-scans"
              element={isAdmin ? <RawScans /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/settings"
              element={isAdmin ? <Settings /> : <Navigate to="/my-attendance" replace />}
            />
            <Route
              path="/my-attendance"
              element={<StaffPortal onOpenSimulator={() => setIsSimulatorOpen(true)} />}
            />
            <Route path="*" element={<Navigate to={isAdmin ? "/" : "/my-attendance"} replace />} />
          </Routes>
        </main>
      </div>

      {/* Mobile Viewport Bottom Navigation Bar (Outside any transform container) */}
      <MobileBottomNav onOpenSidebar={() => setIsSidebarOpen(true)} />

      {/* Interactive RFID Simulator Modal */}
      <LiveScanSimulator
        isOpen={isSimulatorOpen}
        onClose={() => setIsSimulatorOpen(false)}
        onScanComplete={handleScanComplete}
      />

      {/* Manual / Correct Attendance Modal */}
      <AttendanceModal
        isOpen={attendanceModalOpen}
        onClose={() => setAttendanceModalOpen(false)}
        recordToEdit={recordToEdit}
        onSaved={handleScanComplete}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SplashScreen />
        <Router>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/kiosk" element={<KioskMode />} />
            <Route path="/*" element={<ProtectedLayout />} />
          </Routes>
        </Router>
      </AuthProvider>
    </ThemeProvider>
  );
}
