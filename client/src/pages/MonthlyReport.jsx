import React, { useState, useEffect, useRef } from 'react';
import { reportApi, employeeApi } from '../services/api';
import {
  exportMonthlyExcel,
  exportMonthlyPdf,
  exportAllStaffMonthlyExcel
} from '../services/exportService';
import {
  FileSpreadsheet,
  FileText,
  Calendar,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Award,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Search,
  Filter,
  Eye,
  TrendingUp,
  UserCheck,
  Zap,
  ArrowRight
} from 'lucide-react';

export default function MonthlyReport() {
  // View Mode: 'all' (Master All Staff Summary) or 'individual' (Single Employee 31-Day Breakdown)
  const [viewMode, setViewMode] = useState('all');

  const [employees, setEmployees] = useState([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // All Staff Monthly Data
  const [allStaffData, setAllStaffData] = useState(null);
  const [allStaffLoading, setAllStaffLoading] = useState(false);

  // Individual Monthly Report Data
  const [reportData, setReportData] = useState(null);
  const [individualLoading, setIndividualLoading] = useState(false);

  const cacheRef = useRef(new Map());

  // Load Employees List for dropdown and department filter
  useEffect(() => {
    employeeApi.getAll({ status: 'Active' }).then(res => {
      if (res.success && res.data.length > 0) {
        setEmployees(res.data);
        if (!selectedEmployeeId) {
          setSelectedEmployeeId(res.data[0]._id);
        }
      }
    }).catch(() => {});
  }, []);

  // Fetch All-Staff Company Monthly Summary
  const fetchAllStaffReport = async (forceRefresh = false) => {
    if (!selectedMonth) return;
    const cacheKey = `all_${selectedMonth}_${selectedDepartment}_${searchQuery.trim()}`;

    if (!forceRefresh && cacheRef.current.has(cacheKey)) {
      setAllStaffData(cacheRef.current.get(cacheKey));
      return;
    }

    setAllStaffLoading(true);
    try {
      const res = await reportApi.getAllMonthlySummary(selectedMonth, selectedDepartment, searchQuery);
      if (res.success) {
        cacheRef.current.set(cacheKey, res);
        setAllStaffData(res);
      }
    } catch (err) {
      console.error('Failed to fetch all staff monthly summary:', err);
    } finally {
      setAllStaffLoading(false);
    }
  };

  // Fetch Single Employee Detailed Monthly Report
  const fetchIndividualReport = async (forceRefresh = false) => {
    if (!selectedEmployeeId || !selectedMonth) return;
    const cacheKey = `ind_${selectedEmployeeId}_${selectedMonth}`;

    if (!forceRefresh && cacheRef.current.has(cacheKey)) {
      setReportData(cacheRef.current.get(cacheKey));
      return;
    }

    setIndividualLoading(true);
    try {
      const res = await reportApi.getMonthly(selectedEmployeeId, selectedMonth);
      if (res.success) {
        cacheRef.current.set(cacheKey, res);
        setReportData(res);
      }
    } catch (err) {
      console.error('Failed to fetch individual monthly report:', err);
    } finally {
      setIndividualLoading(false);
    }
  };

  // Trigger fetch depending on active view mode
  useEffect(() => {
    if (viewMode === 'all') {
      fetchAllStaffReport();
    } else {
      fetchIndividualReport();
    }
  }, [viewMode, selectedMonth, selectedDepartment, searchQuery, selectedEmployeeId]);

  // Month navigation helpers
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

  // Export All Staff to Excel
  const handleExportAllStaffExcel = () => {
    if (!allStaffData || !allStaffData.data) return;
    exportAllStaffMonthlyExcel(
      allStaffData.data,
      selectedMonth,
      allStaffData.companySummary || {},
      selectedDepartment
    );
  };

  // Export Individual to Excel
  const handleExportIndividualExcel = () => {
    if (!reportData) return;
    exportMonthlyExcel(
      reportData.employee,
      selectedMonth,
      reportData.summary,
      reportData.dailyRecords
    );
  };

  // Export Individual to PDF
  const handleExportIndividualPdf = () => {
    if (!reportData) return;
    exportMonthlyPdf(
      reportData.employee,
      reportData.month,
      reportData.summary,
      reportData.dailyRecords
    );
  };

  // Quick switch to view single employee from the all staff table
  const handleViewIndividual = (empDbId) => {
    setSelectedEmployeeId(empDbId);
    setViewMode('individual');
  };

  // Available unique departments
  const departments = ['All', ...new Set(employees.map(e => e.department).filter(Boolean))];

  // Month label (e.g. November 2026)
  const monthDisplayStr = (() => {
    try {
      const [y, m] = selectedMonth.split('-').map(Number);
      return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } catch {
      return selectedMonth;
    }
  })();

  const isLoading = viewMode === 'all' ? allStaffLoading : individualLoading;

  return (
    <div className="space-y-6">
      {/* Top Header & View Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Monthly Attendance & Duty Reports
            </h1>
            <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20">
              {monthDisplayStr}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Month-end duty hours, present & absent summary, timesheet logs, and payroll export
          </p>
        </div>

        {/* View Mode Tabs & Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tab Pill Switcher */}
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
            <button
              onClick={() => setViewMode('all')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                viewMode === 'all'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>All Staff Summary (सभी कर्मचारी)</span>
            </button>
            <button
              onClick={() => setViewMode('individual')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black transition-all ${
                viewMode === 'individual'
                  ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Individual Timesheet (एकल टाइमशीट)</span>
            </button>
          </div>

          {/* Refresh Button */}
          <button
            onClick={() => (viewMode === 'all' ? fetchAllStaffReport(true) : fetchIndividualReport(true))}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold transition-all shadow-sm"
            title="Refresh Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          {/* Export Buttons */}
          {viewMode === 'all' ? (
            <button
              onClick={handleExportAllStaffExcel}
              disabled={!allStaffData?.data?.length}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black transition-all shadow-sm shadow-emerald-600/30 disabled:opacity-50"
              title="Download Master Excel for All Staff"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export All Staff Excel (.xlsx)</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleExportIndividualExcel}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <span>Export Excel</span>
              </button>
              <button
                onClick={handleExportIndividualPdf}
                disabled={!reportData}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
              >
                <FileText className="w-4 h-4 text-rose-600" />
                <span>Export PDF</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filter & Controls Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* Month Selector with Prev / Next Arrow Quick Jumps */}
          <div className="w-full md:w-auto flex items-center gap-1.5">
            <button
              onClick={handlePrevMonth}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
              title="Previous Month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="relative flex-1 md:w-48">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              />
            </div>
            <button
              onClick={handleNextMonth}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
              title="Next Month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* All Staff View: Department Filter & Search */}
          {viewMode === 'all' ? (
            <>
              {/* Department Selector */}
              <div className="w-full md:w-52">
                <select
                  value={selectedDepartment}
                  onChange={(e) => setSelectedDepartment(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                >
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      Dept: {dept === 'All' ? 'All Departments' : dept}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search Bar */}
              <div className="w-full md:flex-1 relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search staff by name or employee ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
                />
              </div>
            </>
          ) : (
            /* Individual View: Employee Dropdown Selector */
            <div className="flex-1 w-full">
              <select
                value={selectedEmployeeId}
                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-900 dark:text-white focus:ring-2 focus:ring-brand-500 focus:outline-none"
              >
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.fullName} ({emp.employeeId}) — {emp.department || 'Staff'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* VIEW 1: ALL STAFF COMPANY-WIDE MONTHLY MASTER REPORT     */}
      {/* ======================================================== */}
      {viewMode === 'all' && (
        <div className="space-y-6">
          {/* Executive Company Summary KPI Cards */}
          {allStaffData?.companySummary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              {/* Total Staff */}
              <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-slate-400 block mb-1">
                  Total Staff
                </span>
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {allStaffData.companySummary.totalStaff}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">Active Staff</span>
              </div>

              {/* Total Duty Hours Logged */}
              <div className="p-4 rounded-3xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-indigo-600 dark:text-indigo-400 block mb-1">
                  Total Duty Hours
                </span>
                <span className="text-xl font-black text-indigo-700 dark:text-indigo-300">
                  {allStaffData.companySummary.totalCompanyDutyHours}
                </span>
                <span className="text-[10px] text-indigo-500 block mt-0.5">Company Total</span>
              </div>

              {/* Total Present Days */}
              <div className="p-4 rounded-3xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-emerald-600 dark:text-emerald-400 block mb-1">
                  Present Days (P)
                </span>
                <span className="text-2xl font-black text-emerald-700 dark:text-emerald-300">
                  {allStaffData.companySummary.totalPresentDays}
                </span>
                <span className="text-[10px] text-emerald-600 block mt-0.5">Cumulative</span>
              </div>

              {/* Total Absent Days */}
              <div className="p-4 rounded-3xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-rose-600 dark:text-rose-400 block mb-1">
                  Absent Days (A)
                </span>
                <span className="text-2xl font-black text-rose-700 dark:text-rose-300">
                  {allStaffData.companySummary.totalAbsentDays}
                </span>
                <span className="text-[10px] text-rose-500 block mt-0.5">Cumulative</span>
              </div>

              {/* Total Half Days */}
              <div className="p-4 rounded-3xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-amber-600 dark:text-amber-400 block mb-1">
                  Half Days (HD)
                </span>
                <span className="text-2xl font-black text-amber-700 dark:text-amber-300">
                  {allStaffData.companySummary.totalHalfDays}
                </span>
                <span className="text-[10px] text-amber-600 block mt-0.5">Count</span>
              </div>

              {/* Total Late Count */}
              <div className="p-4 rounded-3xl bg-orange-50/70 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-black text-orange-600 dark:text-orange-400 block mb-1">
                  Late Arrivals (L)
                </span>
                <span className="text-2xl font-black text-orange-700 dark:text-orange-300">
                  {allStaffData.companySummary.totalLateDays}
                </span>
                <span className="text-[10px] text-orange-600 block mt-0.5">Late Logins</span>
              </div>

              {/* Average Company Attendance % */}
              <div className="p-4 rounded-3xl bg-gradient-to-tr from-brand-600 to-emerald-600 text-white shadow-lg shadow-brand-600/20 text-center">
                <span className="text-[10px] uppercase font-black text-emerald-100 block mb-1">
                  Avg Attendance
                </span>
                <span className="text-2xl font-black">
                  {allStaffData.companySummary.avgAttendancePercentage}%
                </span>
                <span className="text-[10px] text-emerald-100/90 block mt-0.5">Overall Performance</span>
              </div>
            </div>
          )}

          {/* Master Staff Monthly Duty & Attendance Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
            <div className="p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50 dark:bg-slate-950/40">
              <div>
                <h3 className="font-black text-slate-900 dark:text-white text-base flex items-center gap-2">
                  <span>All Staff Monthly Duty & Attendance Ledger</span>
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {allStaffData?.data?.length || 0} Staff
                  </span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Click "View 31-Day Detail" on any staff row to inspect their full day-by-day punches & GPS logs
                </p>
              </div>
            </div>

            {allStaffLoading ? (
              <div className="p-16 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
                <p className="font-bold text-sm">Generating Monthly Attendance Summary...</p>
                <p className="text-xs text-slate-500 mt-1">Calculating duty hours, attendance & overtime metrics</p>
              </div>
            ) : !allStaffData?.data || allStaffData.data.length === 0 ? (
              <div className="p-16 text-center text-slate-400">
                <AlertTriangle className="w-10 h-10 mx-auto mb-3 text-amber-500 opacity-60" />
                <p className="font-bold text-base text-slate-700 dark:text-slate-300">No Staff Records Found</p>
                <p className="text-xs text-slate-500 mt-1">Try changing the month or department filter</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      <th className="py-3.5 px-4">Staff Member</th>
                      <th className="py-3.5 px-3">Dept & Role</th>
                      <th className="py-3.5 px-3 text-center">Working Days</th>
                      <th className="py-3.5 px-3 text-center">Present (P)</th>
                      <th className="py-3.5 px-3 text-center">Absent (A)</th>
                      <th className="py-3.5 px-3 text-center">Half-Day (HD)</th>
                      <th className="py-3.5 px-3 text-center">Late (L)</th>
                      <th className="py-3.5 px-4 text-center">Total Duty Hours</th>
                      <th className="py-3.5 px-3 text-center">Avg / Day</th>
                      <th className="py-3.5 px-3 text-center">Overtime (OT)</th>
                      <th className="py-3.5 px-4 text-center">Attendance %</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {allStaffData.data.map((staff, idx) => {
                      const isHighAttendance = staff.attendancePercentage >= 85;
                      const isMediumAttendance = staff.attendancePercentage >= 70 && staff.attendancePercentage < 85;

                      return (
                        <tr
                          key={staff.employeeDbId}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                        >
                          {/* Staff Identity */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-brand-500 to-emerald-500 text-white font-black text-xs flex items-center justify-center shrink-0 shadow-sm">
                                {staff.fullName?.charAt(0)?.toUpperCase() || 'S'}
                              </div>
                              <div>
                                <span className="font-extrabold text-slate-900 dark:text-white block text-sm">
                                  {staff.fullName}
                                </span>
                                <span className="font-mono text-[11px] text-slate-500 font-semibold">
                                  {staff.employeeId} • {staff.gender === 'Female' ? '👩 Female' : '👨 Male'}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* Department & Designation */}
                          <td className="py-3.5 px-3">
                            <span className="font-bold text-slate-800 dark:text-slate-200 block">
                              {staff.department || 'General'}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              {staff.designation || 'Staff'}
                            </span>
                          </td>

                          {/* Working Days */}
                          <td className="py-3.5 px-3 text-center font-bold text-slate-700 dark:text-slate-300">
                            {staff.totalWorkingDays}
                          </td>

                          {/* Present Days (P) */}
                          <td className="py-3.5 px-3 text-center">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 font-black border border-emerald-200 dark:border-emerald-800/60">
                              {staff.presentDays}
                            </span>
                          </td>

                          {/* Absent Days (A) */}
                          <td className="py-3.5 px-3 text-center">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-xl font-black border ${
                              staff.absentDays > 0
                                ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60'
                                : 'bg-slate-50 dark:bg-slate-800 text-slate-400 border-slate-200 dark:border-slate-700'
                            }`}>
                              {staff.absentDays}
                            </span>
                          </td>

                          {/* Half Days */}
                          <td className="py-3.5 px-3 text-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-lg font-bold ${
                              staff.halfDays > 0
                                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60'
                                : 'text-slate-400'
                            }`}>
                              {staff.halfDays > 0 ? staff.halfDays : '--'}
                            </span>
                          </td>

                          {/* Late Arrivals */}
                          <td className="py-3.5 px-3 text-center">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-lg font-bold ${
                              staff.lateDays > 0
                                ? 'bg-orange-50 dark:bg-orange-950/50 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800/60'
                                : 'text-slate-400'
                            }`}>
                              {staff.lateDays > 0 ? staff.lateDays : '--'}
                            </span>
                          </td>

                          {/* Total Duty Hours (The core metric requested!) */}
                          <td className="py-3.5 px-4 text-center">
                            <div className="inline-block px-3 py-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                              <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                                {staff.totalWorkingHours}
                              </span>
                            </div>
                          </td>

                          {/* Average Daily Duty */}
                          <td className="py-3.5 px-3 text-center font-mono font-bold text-slate-600 dark:text-slate-300">
                            {staff.avgDailyHours}
                          </td>

                          {/* Overtime */}
                          <td className="py-3.5 px-3 text-center">
                            {staff.overtimeMinutes > 0 ? (
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                +{staff.overtimeHours}
                              </span>
                            ) : (
                              <span className="text-slate-400">--</span>
                            )}
                          </td>

                          {/* Attendance Rate */}
                          <td className="py-3.5 px-4 text-center">
                            <div className="w-24 mx-auto space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-black">
                                <span className={
                                  isHighAttendance
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : isMediumAttendance
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }>
                                  {staff.attendancePercentage}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    isHighAttendance
                                      ? 'bg-emerald-500'
                                      : isMediumAttendance
                                      ? 'bg-amber-500'
                                      : 'bg-rose-500'
                                  }`}
                                  style={{ width: `${Math.min(100, staff.attendancePercentage)}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Action: View 31-day detail */}
                          <td className="py-3.5 px-4 text-right">
                            <button
                              onClick={() => handleViewIndividual(staff.employeeDbId)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-950/40 text-slate-700 dark:text-slate-300 hover:text-brand-600 text-xs font-bold transition-all shadow-sm"
                              title="Inspect 31-day timestamps and punches"
                            >
                              <span>Timesheet</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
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
      {/* VIEW 2: INDIVIDUAL STAFF DETAILED 31-DAY BREAKDOWN       */}
      {/* ======================================================== */}
      {viewMode === 'individual' && (
        <div className="space-y-6">
          {/* Back to All Staff Quick Action */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setViewMode('all')}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 text-xs font-bold transition-all"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>← Back to All Staff Summary (सभी कर्मचारियों पर वापस जाएं)</span>
            </button>
          </div>

          {/* Individual Summary KPI Cards */}
          {reportData && reportData.summary && (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              <div className="p-4 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">
                  Working Days
                </span>
                <span className="text-xl font-bold text-slate-900 dark:text-white">
                  {reportData.summary.totalWorkingDays}
                </span>
              </div>

              <div className="p-4 rounded-3xl bg-emerald-50/60 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-emerald-600 dark:text-emerald-400 block mb-1">
                  Present Days
                </span>
                <span className="text-xl font-bold text-emerald-700 dark:text-emerald-300">
                  {reportData.summary.presentDays}
                </span>
              </div>

              <div className="p-4 rounded-3xl bg-rose-50/60 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-rose-600 dark:text-rose-400 block mb-1">
                  Absent Days
                </span>
                <span className="text-xl font-bold text-rose-700 dark:text-rose-300">
                  {reportData.summary.absentDays}
                </span>
              </div>

              <div className="p-4 rounded-3xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-amber-600 dark:text-amber-400 block mb-1">
                  Late Arrivals
                </span>
                <span className="text-xl font-bold text-amber-700 dark:text-amber-300">
                  {reportData.summary.lateArrivals}
                </span>
              </div>

              <div className="p-4 rounded-3xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 shadow-sm text-center">
                <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 block mb-1">
                  Total Duty Hours
                </span>
                <span className="text-xl font-bold text-indigo-700 dark:text-indigo-300">
                  {reportData.summary.totalWorkingHours}
                </span>
              </div>

              <div className="p-4 rounded-3xl bg-gradient-to-tr from-brand-600 to-emerald-500 text-white shadow-md shadow-brand-600/30 text-center">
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
                  Daily Punch Timesheet ({monthDisplayStr})
                </h3>
                {reportData?.employee && (
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-semibold text-xs text-slate-700 dark:text-slate-300">
                      {reportData.employee.fullName} ({reportData.employee.employeeId})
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

            {individualLoading ? (
              <div className="p-16 text-center text-slate-400">
                <RefreshCw className="w-8 h-8 mx-auto animate-spin mb-3 text-brand-500" />
                <p className="font-bold text-sm">Loading Individual Timesheet...</p>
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
                      <th className="py-3 px-4 text-center">Duty Hours</th>
                      <th className="py-3 px-4 text-center">Late By</th>
                      <th className="py-3 px-4 text-center">Early Exit</th>
                      <th className="py-3 px-4 text-center">Late Exit</th>
                      <th className="py-3 px-4 text-center">Overtime</th>
                      <th className="py-3 px-4 text-center">Source</th>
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
                          <td className="py-3 px-4 text-center font-mono font-black text-slate-900 dark:text-white">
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
                                RFID / Selfie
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
    </div>
  );
}
