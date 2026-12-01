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
  Users,
  Clock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search
} from 'lucide-react';

export default function MonthlyReport() {
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'individual'
  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  // All Staff Summary state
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

  const fetchAllStaffSummary = async (forceRefresh = false) => {
    if (!selectedMonth) return;
    const cacheKey = `all_${selectedMonth}`;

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
    if (activeTab === 'all') {
      fetchAllStaffSummary();
    } else {
      fetchMonthlyReport();
    }
  }, [selectedEmployeeId, selectedMonth, activeTab]);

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

  const handleExportAllExcel = () => {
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

  const isBusy = activeTab === 'all' ? allStaffLoading : loading;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Monthly Attendance Report
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            All staff working days summary in one place & individual daily timesheet
          </p>
        </div>

        {/* Tab Switcher + Action Buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setActiveTab('all')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'all'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>All Staff Working Days</span>
            </button>
            <button
              onClick={() => setActiveTab('individual')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'individual'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Single Staff Timesheet</span>
            </button>
          </div>

          <button
            onClick={() => (activeTab === 'all' ? fetchAllStaffSummary(true) : fetchMonthlyReport(true))}
            disabled={isBusy}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shadow-sm"
            title="Refresh Latest Report Data"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${isBusy ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {activeTab === 'all' ? (
            <button
              onClick={handleExportAllExcel}
              disabled={!allStaffSummary.length}
              className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
              <span>Export Excel</span>
            </button>
          ) : (
            <>
              <button
                onClick={handleExportExcel}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Export Excel</span>
              </button>
              <button
                onClick={handleExportPdf}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileText className="w-4 h-4 text-rose-600" />
                <span>Export PDF</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB 1: ALL STAFF WORKING DAYS (EK JAGAH SABHI STAFF)     */}
      {/* ======================================================== */}
      {activeTab === 'all' && (
        <div className="space-y-4">
          {/* Controls Bar */}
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
              <div>
                <h3 className="font-bold text-slate-900 dark:text-white text-base">
                  All Staff Working Days ({selectedMonth})
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Sabhi staff ka Present, Half-Day, Absent aur Total Working Days ek jagah
                </p>
              </div>
              <span className="text-xs font-bold px-3 py-1 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 border border-brand-200 dark:border-brand-800">
                {filteredAllStaff.length} Staff
              </span>
            </div>

            {allStaffLoading ? (
              <div className="p-16 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
                <p className="font-bold text-sm">Loading Staff Working Days...</p>
              </div>
            ) : filteredAllStaff.length === 0 ? (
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
                      <th className="py-3 text-center">Working Days</th>
                      <th className="py-3 text-center">Present (P)</th>
                      <th className="py-3 text-center">Half-Day (HD)</th>
                      <th className="py-3 text-center">Absent (A)</th>
                      <th className="py-3 text-center">Total Duty Hours</th>
                      <th className="py-3 text-center">Attendance %</th>
                      <th className="py-3 pr-6 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                    {filteredAllStaff.map((staff, idx) => (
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
                        <td className="py-3 text-center font-mono font-bold text-slate-700 dark:text-slate-200">
                          {staff.totalWorkingDays} Days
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
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-bold border ${
                            staff.absentDays > 0
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                          }`}>
                            {staff.absentDays}
                          </span>
                        </td>
                        <td className="py-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200">
                          {staff.totalDutyHours}
                        </td>
                        <td className="py-3 text-center font-bold">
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
                        <td className="py-3 pr-6 text-right">
                          <button
                            onClick={() => {
                              setSelectedEmployeeId(staff.employeeDbId);
                              setActiveTab('individual');
                            }}
                            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 text-brand-600 dark:text-brand-400 font-bold text-xs transition-all"
                          >
                            Timesheet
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

      {/* ======================================================== */}
      {/* TAB 2: INDIVIDUAL EMPLOYEE MONTHLY TIMESHEET             */}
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
                    <span className="text-xs text-slate-500">
                      • {reportData.employee.designation} ({reportData.employee.department})
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4 text-xs font-mono">
                <span className="text-slate-500">
                  Avg Daily Hours:{' '}
                  <strong className="text-slate-800 dark:text-white">
                    {reportData?.summary?.averageWorkingHours || '0h 00m'}
                  </strong>
                </span>
                <span className="text-slate-500">
                  Overtime:{' '}
                  <strong className="text-brand-600">
                    {reportData?.summary?.overtimeHours || '0h 00m'}
                  </strong>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider text-[10px] font-bold">
                    <th className="py-3 pl-6">Date</th>
                    <th className="py-3">Day</th>
                    <th className="py-3">IN Time</th>
                    <th className="py-3">OUT Time</th>
                    <th className="py-3">Working Hours</th>
                    <th className="py-3">Late Arrival</th>
                    <th className="py-3">Overtime</th>
                    <th className="py-3 pr-6">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
                  {reportData?.dailyRecords?.map((r) => (
                    <tr
                      key={r.date}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                        r.status === 'Weekend'
                          ? 'bg-slate-50/40 dark:bg-slate-950/40 opacity-70'
                          : r.status === 'Holiday'
                          ? 'bg-blue-50/40 dark:bg-blue-950/20'
                          : ''
                      }`}
                    >
                      <td className="py-3 pl-6 font-mono font-bold text-slate-900 dark:text-white">
                        {r.date}
                      </td>
                      <td className="py-3 font-semibold text-slate-500">
                        {r.day}
                      </td>
                      <td className="py-3 font-mono font-bold">
                        <span className="text-emerald-600 dark:text-emerald-400">{r.inTime}</span>
                        {r.isEarlyIn && (
                          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold block">
                            Early (-{r.earlyBy})
                          </span>
                        )}
                        {r.lateBy !== '--' && (
                          <span className="text-[10px] text-amber-600 font-bold block">
                            Late (+{r.lateBy})
                          </span>
                        )}
                      </td>
                      <td className="py-3 font-mono font-bold">
                        <span className="text-blue-600 dark:text-blue-400">{r.outTime}</span>
                        {r.isLateExit && (
                          <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold block">
                            Late (+{r.lateExitBy})
                          </span>
                        )}
                        {r.isEarlyExit && (
                          <span className="text-[10px] text-rose-500 dark:text-rose-400 font-bold block">
                            Early (-{r.earlyExitBy})
                          </span>
                        )}
                      </td>
                      <td className="py-3 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {r.workingHours}
                      </td>
                      <td className="py-3 font-mono text-amber-600">
                        {r.lateBy}
                      </td>
                      <td className="py-3 font-mono text-brand-600 font-bold">
                        {r.overtime}
                      </td>
                      <td className="py-3 pr-6">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            r.status === 'Present'
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                              : r.status === 'Late'
                              ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                              : r.status === 'Half-Day'
                              ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800'
                              : r.status === 'Absent'
                              ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                              : r.status === 'Weekend'
                              ? 'bg-slate-100 dark:bg-slate-800 text-slate-500 border-slate-200 dark:border-slate-700'
                              : 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 border-blue-200'
                          }`}
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
