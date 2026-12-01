import React, { useState, useEffect } from 'react';
import { reportApi, clearApiCache, getCachedData } from '../services/api';
import { exportAllStaffSummaryExcel, exportAllStaffSummaryPdf } from '../services/exportService';
import {
  FileSpreadsheet,
  FileText,
  Users,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search
} from 'lucide-react';

export default function StaffWorkingDays() {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const cachedInit = getCachedData(`/reports/all-monthly-summary?month=${selectedMonth}`);
  const [staffSummary, setStaffSummary] = useState(cachedInit?.data || []);
  const [loadedMonth, setLoadedMonth] = useState(cachedInit?.month || '');
  const [loading, setLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  const fetchSummary = async (forceRefresh = false) => {
    if (!selectedMonth) return;
    if (forceRefresh) {
      clearApiCache('/reports/all-monthly-summary');
    } else {
      const cached = getCachedData(`/reports/all-monthly-summary?month=${selectedMonth}`);
      if (cached && cached.data) {
        setStaffSummary(cached.data);
        setLoadedMonth(cached.month || selectedMonth);
        return;
      }
    }

    setLoading(true);
    try {
      const res = await reportApi.getAllMonthlySummary(selectedMonth);
      if (res.success && res.data) {
        setStaffSummary(res.data);
        setLoadedMonth(res.month || selectedMonth);
      }
    } catch (err) {
      console.error('Failed to fetch staff working days summary:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, [selectedMonth]);

  const handlePrevMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const prevDate = new Date(y, m - 2, 1);
    setSelectedMonth(`${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleNextMonth = () => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const nextDate = new Date(y, m, 1);
    setSelectedMonth(`${nextDate.getFullYear()}-${String(nextDate.getMonth() + 1).padStart(2, '0')}`);
  };

  const handleExportExcel = () => {
    if (!staffSummary || staffSummary.length === 0) return;
    exportAllStaffSummaryExcel(filteredStaff, loadedMonth || selectedMonth);
  };

  const handleExportPdf = () => {
    if (!staffSummary || staffSummary.length === 0) return;
    exportAllStaffSummaryPdf(filteredStaff, loadedMonth || selectedMonth);
  };

  const filteredStaff = staffSummary.filter((s) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      (s.fullName || '').toLowerCase().includes(q) ||
      (s.employeeId || '').toLowerCase().includes(q) ||
      (s.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-brand-500" />
            <span>Staff Working Days</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Sabhi staff ke Working Days, Present, Half-Day, Sandwich Holiday Cut aur Absent ek jagah
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => fetchSummary(true)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleExportExcel}
            disabled={loading || !staffSummary.length || loadedMonth !== selectedMonth}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>Export Month Excel</span>
          </button>
          <button
            onClick={handleExportPdf}
            disabled={loading || !staffSummary.length || loadedMonth !== selectedMonth}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
          >
            <FileText className="w-4 h-4 text-rose-600" />
            <span>Export Month PDF</span>
          </button>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center gap-4">
        <div className="w-full md:w-72">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Select Month:
          </label>
          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrevMonth}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
            <button
              onClick={handleNextMonth}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 w-full">
          <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
            Search Staff:
          </label>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Name, Employee ID, or Department..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* All Staff Working Days Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 dark:text-white text-base">
            All Staff Working Days ({selectedMonth})
          </h3>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
            {filteredStaff.length} Staff
          </span>
        </div>

        {loading ? (
          <div className="p-16 text-center text-slate-400">
            <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
            <p className="font-bold text-sm">Loading Staff Working Days...</p>
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="p-16 text-center text-slate-400">
            <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
            <p className="font-bold text-sm">No staff records found for {selectedMonth}.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px] font-bold">
                  <th className="py-3 pl-6">S.No</th>
                  <th className="py-3">Staff Name & ID</th>
                  <th className="py-3">Department</th>
                  <th className="py-3 text-center">Present (P)</th>
                  <th className="py-3 text-center">Half-Day (HD)</th>
                  <th className="py-3 text-center">Paid Holidays</th>
                  <th className="py-3 text-center">Sandwich Cut</th>
                  <th className="py-3 text-center">Absent (A)</th>
                  <th className="py-3 text-center">Total Duty Days</th>
                  <th className="py-3 text-center">Total Duty Hours</th>
                  <th className="py-3 pr-6 text-center">Attendance %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                {filteredStaff.map((staff, idx) => (
                  <tr
                    key={staff.employeeDbId}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 pl-6 font-bold text-slate-400">{idx + 1}</td>
                    <td className="py-3">
                      <span className="font-bold text-slate-900 dark:text-white block">
                        {staff.fullName}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">
                        {staff.employeeId}
                      </span>
                    </td>
                    <td className="py-3">
                      <span className="text-slate-700 dark:text-slate-300 font-semibold block">
                        {staff.department}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {staff.designation}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-bold">
                        {staff.presentDays}
                      </span>
                    </td>
                    <td className="py-3 text-center font-bold text-purple-600 dark:text-purple-400">
                      {staff.halfDays > 0 ? staff.halfDays : '--'}
                    </td>
                    <td className="py-3 text-center">
                      <span
                        className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 font-bold"
                        title="Holidays & Weekends counted in Duty Days"
                      >
                        +{staff.paidHolidayDays ?? 0}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      {staff.sandwichDays > 0 ? (
                        <span
                          className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-bold"
                          title="Holiday / Weekend deducted due to Absent before and after"
                        >
                          -{staff.sandwichDays} Holiday
                        </span>
                      ) : (
                        <span className="text-slate-400">--</span>
                      )}
                    </td>
                    <td className="py-3 text-center">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold border ${
                        staff.absentDays > 0
                          ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                      }`}>
                        {staff.absentDays}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="inline-flex items-center px-3 py-1 rounded-xl bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800 font-black">
                        {staff.totalDutyDays ?? staff.presentDays} / {staff.totalElapsedDays ?? staff.totalWorkingDays} Days
                      </span>
                    </td>
                    <td className="py-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                      {staff.totalDutyHours}
                    </td>
                    <td className="py-3 pr-6 text-center font-bold">
                      <span className={
                        staff.attendancePercentage >= 80
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : staff.attendancePercentage >= 50
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }>
                        {staff.attendancePercentage}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
