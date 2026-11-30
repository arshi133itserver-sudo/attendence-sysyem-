import React, { useState, useEffect, useRef } from 'react';
import { reportApi, employeeApi } from '../services/api';
import {
  exportMonthlyExcel,
  exportMonthlyPdf,
  exportAllStaffSummaryExcel
} from '../services/exportService';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  Users,
  Clock,
  CheckCircle,
  AlertTriangle,
  Award,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search
} from 'lucide-react';

export default function MonthlyReport() {
  // Tab: 'individual' (Default existing screen) or 'all' (Summary of all staff)
  const [activeTab, setActiveTab] = useState('individual');

  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  // All Staff Monthly Summary Data
  const [allStaffSummary, setAllStaffSummary] = useState([]);
  const [allStaffLoading, setAllStaffLoading] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');

  const cacheRef = useRef(new Map());

  useEffect(() => {
    employeeApi.getAll({ status: 'Active' }).then(res => {
      if (res.success && res.data.length > 0) {
        setEmployees(res.data);
        setSelectedEmployeeId(res.data[0]._id);
      }
    }).catch(() => {});
  }, []);

  // Fetch Individual Monthly Report
  const fetchMonthlyReport = async (forceRefresh = false) => {
    if (!selectedEmployeeId || !selectedMonth) return;
    const cacheKey = `${selectedEmployeeId}_${selectedMonth}`;

    if (!forceRefresh && cacheRef.current.has(cacheKey)) {
      setReportData(cacheRef.current.get(cacheKey));
      return;
    }

    setLoading(true);
    try {
      const res = await reportApi.getMonthly(selectedEmployeeId, selectedMonth);
      if (res.success) {
        cacheRef.current.set(cacheKey, res);
        setReportData(res);
      }
    } catch (err) {
      console.error('Failed to fetch monthly report:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch All Staff Summary (Pure Read-Only)
  const fetchAllStaffSummary = async (forceRefresh = false) => {
    if (!selectedMonth) return;
    const cacheKey = `all_staff_${selectedMonth}`;

    if (!forceRefresh && cacheRef.current.has(cacheKey)) {
      setAllStaffSummary(cacheRef.current.get(cacheKey));
      return;
    }

    setAllStaffLoading(true);
    try {
      const res = await reportApi.getAllMonthlySummary(selectedMonth);
      if (res.success && res.data) {
        cacheRef.current.set(cacheKey, res.data);
        setAllStaffSummary(res.data);
      }
    } catch (err) {
      console.error('Failed to fetch all staff summary:', err);
    } finally {
      setAllStaffLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'individual') {
      fetchMonthlyReport();
    } else {
      fetchAllStaffSummary();
    }
  }, [selectedEmployeeId, selectedMonth, activeTab]);

  const handleExportExcel = () => {
    if (!reportData) return;
    exportMonthlyExcel(
      reportData.employee,
      selectedMonth,
      reportData.summary,
      reportData.dailyRecords
    );
  };

  const handleExportPdf = () => {
    if (!reportData) return;
    exportMonthlyPdf(
      reportData.employee,
      reportData.month,
      reportData.summary,
      reportData.dailyRecords
    );
  };

  const handleExportAllSummaryExcel = () => {
    if (!allStaffSummary || allStaffSummary.length === 0) return;
    exportAllStaffSummaryExcel(allStaffSummary, selectedMonth);
  };

  const filteredAllStaff = allStaffSummary.filter((s) => {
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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Employee Monthly Attendance Report
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Individual timesheet, hours breakdown, overtime, and all-staff monthly presence summary
          </p>
        </div>

        {/* Tab Switcher & Refresh Button */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('individual')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'individual'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Single Staff Timesheet</span>
            </button>
            <button
              onClick={() => setActiveTab('all')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>All Staff Summary (सभी कर्मचारी)</span>
            </button>
          </div>

          <button
            onClick={() => (activeTab === 'individual' ? fetchMonthlyReport(true) : fetchAllStaffSummary(true))}
            disabled={activeTab === 'individual' ? loading : allStaffLoading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shadow-sm"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${(activeTab === 'individual' ? loading : allStaffLoading) ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: INDIVIDUAL EMPLOYEE TIMESHEET (ORIGINAL DEFAULT)  */}
      {/* ======================================================== */}
      {activeTab === 'individual' && (
        <div className="space-y-6">
          {/* Selectors Bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center gap-4">
            {/* Employee Selector */}
            <div className="flex-1 w-full md:w-auto">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Select Employee:
              </label>
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.fullName} ({emp.employeeId}) — {emp.department}
                  </option>
                ))}
              </select>
            </div>

            {/* Month Selector */}
            <div className="w-full md:w-60">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                Select Month:
              </label>
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>

            {/* Export Buttons */}
            <div className="flex items-center gap-2 self-end md:self-auto pt-2 md:pt-5">
              <button
                onClick={handleExportExcel}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Export Excel</span>
              </button>
              <button
                onClick={handleExportPdf}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileText className="w-4 h-4 text-rose-600" />
                <span>Export PDF</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Cards */}
          {reportData && reportData.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Working Days
                </span>
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {reportData.summary.totalWorkingDays}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                  Present Days
                </span>
                <span className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                  {reportData.summary.presentDays}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 block mb-1">
                  Absent Days
                </span>
                <span className="text-xl font-bold text-rose-700 dark:text-rose-300">
                  {reportData.summary.absentDays}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 block mb-1">
                  Late Arrivals
                </span>
                <span className="text-xl font-bold text-amber-700 dark:text-amber-300">
                  {reportData.summary.lateArrivals}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 block mb-1">
                  Total Hours
                </span>
                <span className="text-xl font-bold text-indigo-700 dark:text-indigo-300">
                  {reportData.summary.totalWorkingHours}
                </span>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-tr from-brand-600 to-emerald-500 text-white shadow-md shadow-brand-600/30 text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-100 block mb-1">
                  Attendance %
                </span>
                <span className="text-2xl font-black">
                  {reportData.summary.attendancePercentage}%
                </span>
              </div>
            </div>
          )}

          {/* Daily Records Timesheet Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  Daily Punch Timesheet ({selectedMonth})
                </h3>
                {reportData?.employee && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                      {reportData.employee.fullName}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      reportData.employee.gender === 'Female'
                        ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800'
                        : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800'
                    }`}>
                      {reportData.employee.gender === 'Female' ? '👩 Female' : '👨 Male'} • {reportData.summary?.expectedWorkingHours || 8}h Shift
                    </span>
                  </div>
                )}
              </div>
            </div>

            {loading ? (
              <div className="p-16 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
                <p className="font-bold text-sm">Loading Timesheet...</p>
              </div>
            ) : !reportData?.dailyRecords ? (
              <div className="p-16 text-center text-slate-400">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
                <p>No records found for this period.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Day</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-center">IN Time</th>
                      <th className="py-3 px-4 text-center">OUT Time</th>
                      <th className="py-3 px-4 text-center">Working Hours</th>
                      <th className="py-3 px-4 text-center">Late By</th>
                      <th className="py-3 px-4 text-center">Early Exit</th>
                      <th className="py-3 px-4 text-center">Late Exit</th>
                      <th className="py-3 px-4 text-center">Overtime</th>
                      <th className="py-3 px-4 text-center">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {reportData.dailyRecords.map((record) => {
                      const isWeekend = record.status === 'Weekend';
                      const isHoliday = record.status === 'Holiday';
                      const isPresent = record.status === 'Present' || record.status === 'Late';
                      const isHalfDay = record.status === 'Half-Day';
                      const isAbsent = record.status === 'Absent';
                      const isFuture = record.status === '--';

                      return (
                        <tr
                          key={record.date}
                          className={`hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors ${
                            isWeekend ? 'bg-slate-50/50 dark:bg-slate-900/40 text-slate-400' : ''
                          }`}
                        >
                          <td className="py-3 px-4 font-mono font-medium">{record.date}</td>
                          <td className="py-3 px-4 font-bold text-slate-500">{record.day}</td>
                          <td className="py-3 px-4 text-center">
                            {isWeekend ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-bold">
                                Weekend
                              </span>
                            ) : isHoliday ? (
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold">
                                Holiday
                              </span>
                            ) : isPresent ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[10px] font-bold">
                                {record.status}
                              </span>
                            ) : isHalfDay ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 text-[10px] font-bold">
                                Half-Day
                              </span>
                            ) : isAbsent ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 text-[10px] font-bold">
                                Absent
                              </span>
                            ) : isFuture ? (
                              <span className="text-slate-400">--</span>
                            ) : null}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {record.inTime}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-700 dark:text-slate-300">
                            {record.outTime}
                          </td>
                          <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                            {record.workingHours !== '0h 0m' ? record.workingHours : '--'}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {record.lateBy !== '--' ? (
                              <span className="text-amber-600 dark:text-amber-400 font-bold">
                                {record.lateBy}
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {record.earlyExitBy !== '--' ? (
                              <span className="text-rose-600 dark:text-rose-400 font-bold">
                                {record.earlyExitBy}
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {record.lateExitBy !== '--' ? (
                              <span className="text-purple-600 dark:text-purple-400 font-bold">
                                +{record.lateExitBy}
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {record.overtime !== '--' ? (
                              <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                                +{record.overtime}
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {record.isManual === 'Yes' ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold">
                                Manual Edit
                              </span>
                            ) : record.inTime !== '--:--' ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 font-semibold">
                                RFID Scan
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: ALL STAFF MONTHLY PRESENCE & DUTY SUMMARY TABLE   */}
      {/* ======================================================== */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          {/* Controls Bar for All Staff */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
              {/* Month Picker */}
              <div className="w-full sm:w-56">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Select Month:
                </label>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>

              {/* Quick Search */}
              <div className="w-full sm:w-64 pt-0 sm:pt-4">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search staff name or ID..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Export All Summary to Excel Button */}
            <div className="pt-0 md:pt-4 w-full md:w-auto">
              <button
                onClick={handleExportAllSummaryExcel}
                disabled={!allStaffSummary || allStaffSummary.length === 0}
                className="w-full md:w-auto flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Export All Staff Summary (.xlsx)</span>
              </button>
            </div>
          </div>

          {/* All Staff Summary Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-950/40">
              <h3 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base flex items-center gap-2">
                <span>All Staff Monthly Attendance Summary ({selectedMonth})</span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                  {filteredAllStaff.length} Staff
                </span>
              </h3>
            </div>

            {allStaffLoading ? (
              <div className="p-16 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
                <p className="font-bold text-sm">Calculating Staff Monthly Attendance...</p>
              </div>
            ) : filteredAllStaff.length === 0 ? (
              <div className="p-16 text-center text-slate-400">
                <AlertTriangle className="w-8 h-8 mx-auto mb-2 text-amber-500" />
                <p>No staff records found for {selectedMonth}.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="py-3 px-4">S.No</th>
                      <th className="py-3 px-4">Staff Name & ID</th>
                      <th className="py-3 px-4">Department</th>
                      <th className="py-3 px-4 text-center">Present Days (P)</th>
                      <th className="py-3 px-4 text-center">Absent Days (A)</th>
                      <th className="py-3 px-4 text-center">Half Days (HD)</th>
                      <th className="py-3 px-4 text-center">Total Duty Hours</th>
                      <th className="py-3 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAllStaff.map((staff, idx) => (
                      <tr
                        key={staff.employeeDbId}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-bold text-slate-400">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <span className="font-bold text-slate-900 dark:text-white block text-sm">
                            {staff.fullName}
                          </span>
                          <span className="font-mono text-[11px] text-slate-500 font-semibold">
                            {staff.employeeId}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 block">
                            {staff.department}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {staff.designation}
                          </span>
                        </td>
                        {/* Present Days */}
                        <td className="py-3 px-4 text-center">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-black border border-emerald-200 dark:border-emerald-800/60 text-xs">
                            {staff.presentDays} Days
                          </span>
                        </td>
                        {/* Absent Days */}
                        <td className="py-3 px-4 text-center">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-xl font-black text-xs border ${
                            staff.absentDays > 0
                              ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}>
                            {staff.absentDays} Days
                          </span>
                        </td>
                        {/* Half Days */}
                        <td className="py-3 px-4 text-center font-bold text-slate-600 dark:text-slate-400">
                          {staff.halfDays > 0 ? `${staff.halfDays} HD` : '--'}
                        </td>
                        {/* Duty Hours */}
                        <td className="py-3 px-4 text-center font-mono font-black text-slate-900 dark:text-white text-sm">
                          {staff.totalDutyHours}
                        </td>
                        {/* Jump to Individual */}
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedEmployeeId(staff.employeeDbId);
                              setActiveTab('individual');
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 text-brand-600 dark:text-brand-400 text-xs font-bold transition-all shadow-sm"
                          >
                            <span>Timesheet</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
