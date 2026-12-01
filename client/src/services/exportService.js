import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

/**
 * Format Indian Standard Time timestamp for export reports
 */
function getReportTimestamp() {
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(new Date());
}

/**
 * Generic Fallback Export data array to an Excel file with auto column widths
 */
export function exportToExcel(data, filename, sheetName = 'Attendance') {
  if (!data || data.length === 0) return;
  const ws = XLSX.utils.json_to_sheet(data);

  // Auto-calculate comfortable column widths
  const colWidths = Object.keys(data[0] || {}).map(key => {
    const maxLen = Math.max(
      key.length,
      ...data.map(row => (row[key] !== undefined && row[key] !== null ? String(row[key]).length : 0))
    );
    return { wch: Math.min(36, Math.max(12, maxLen + 3)) };
  });
  ws['!cols'] = colWidths;

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

/**
 * Super Executive Date-Wise Daily Attendance Excel Report
 * Includes Company Header, Executive KPI Cards, Complete Data Table, and Totals
 */
export function exportDateWiseExcel(records = [], selectedDate = '', department = 'All') {
  const timestamp = getReportTimestamp();
  const deptLabel = department === 'All' ? 'All Departments' : department;

  // Calculate Executive KPIs
  const totalEmployees = records.length;
  let presentCount = 0;
  let absentCount = 0;
  let halfDayCount = 0;
  let lateCount = 0;
  let lateExitCount = 0;
  let earlyExitCount = 0;
  let totalDutyMinutes = 0;

  records.forEach(r => {
    const st = (r.status || '').toLowerCase();
    if (st.includes('present')) presentCount++;
    else if (st.includes('absent')) absentCount++;
    else if (st.includes('half')) halfDayCount++;

    if (r.isLate) lateCount++;
    if (r.isEarlyExit) earlyExitCount++;
    if (r.isLateExit === 'Yes' || r.isLateExit === true) lateExitCount++;

    // Calculate duty minutes if available
    if (r.totalWorkingMinutes) {
      totalDutyMinutes += Number(r.totalWorkingMinutes) || 0;
    } else if (r.totalWorkingHours) {
      const match = String(r.totalWorkingHours).match(/(\d+)\s*h(?:rs?)?\s*(?:(\d+)\s*m)?/i);
      if (match) {
        const h = parseInt(match[1], 10) || 0;
        const m = parseInt(match[2], 10) || 0;
        totalDutyMinutes += h * 60 + m;
      }
    }
  });

  const totalDutyHoursStr = `${Math.floor(totalDutyMinutes / 60)}h ${totalDutyMinutes % 60}m`;

  // Build Sheet Rows (AOA)
  const rows = [
    // 1. Company Banner
    ['ARSHI ENTERPRISES — SMART RFID ATTENDANCE SYSTEM'],
    // 2. Company Subtitle & Address
    ['Official Daily Employee Attendance Report | NH-31, Maranga, Purnia (Bihar) — Helpline: +91 7782808063'],
    // 3. Metadata
    [
      `Report Date: ${selectedDate}`,
      '',
      `Department: ${deptLabel}`,
      '',
      `Generated: ${timestamp}`,
      '',
      `System: Arshi Biometric Core v2.0`,
      '',
      `Total Staff Listed: ${totalEmployees}`
    ],
    [], // Blank Row 4

    // 5. Executive Summary Header
    ['📊 EXECUTIVE SUMMARY OVERVIEW'],
    // 6. Executive Summary KPIs
    [
      'Total Staff',
      totalEmployees,
      'Present Today',
      presentCount,
      'Absent',
      absentCount,
      'Half Day',
      halfDayCount,
      'Late Arrivals',
      lateCount,
      'Early Exits',
      earlyExitCount,
      'Total Duty Logged',
      totalDutyHoursStr
    ],
    [], // Blank Row 7

    // 8. Main Data Table Headers
    [
      'S.No',
      'Employee ID',
      'Staff Full Name',
      'Gender',
      'Department',
      'Designation',
      'Target Duty',
      'Attendance Status',
      'IN Time',
      'OUT Time',
      'Total Duty Hours',
      'Break Time',
      'Late Arrival',
      'Late By (Mins)',
      'Early Departure',
      'Late Checkout',
      'Overtime',
      'Punch Count',
      'Verification'
    ]
  ];

  // 9. Append Records
  records.forEach((r, idx) => {
    rows.push([
      idx + 1,
      r.employeeId || '--',
      r.fullName || '--',
      r.gender || 'Male',
      r.department || '--',
      r.designation || '--',
      `${r.expectedWorkingHours || 8}h`,
      r.status || 'Absent',
      r.inTime || '--:--',
      r.outTime || '--:--',
      r.totalWorkingHours || '0h 0m',
      r.breakDuration || '--',
      r.isLate ? 'YES (LATE)' : 'ON TIME',
      r.lateBy || '--',
      r.isEarlyExit === 'Yes' || r.isEarlyExit === true ? `YES (${r.earlyExitBy || ''})` : 'NO',
      r.isLateExit === 'Yes' || r.isLateExit === true ? `YES (+${r.lateExitBy || ''})` : 'NO',
      r.overtime || '--',
      r.sessionsCount || (r.inTime ? 1 : 0),
      r.isManualCorrection ? 'Manual Admin Edit' : 'RFID Smart Tap'
    ]);
  });

  // 10. Summary Totals Row at the bottom
  rows.push([]);
  rows.push([
    'TOTAL / SUMMARY',
    `Total: ${totalEmployees}`,
    '',
    '',
    '',
    '',
    '',
    `P: ${presentCount} | A: ${absentCount} | HD: ${halfDayCount}`,
    '',
    '',
    totalDutyHoursStr,
    '',
    `Late: ${lateCount}`,
    '',
    `Early: ${earlyExitCount}`,
    '',
    '',
    'Arshi Enterprises Verified'
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Merges for Banners
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 17 } }, // Banner merged
    { s: { r: 1, c: 0 }, e: { r: 1, c: 17 } }, // Subtitle merged
    { s: { r: 4, c: 0 }, e: { r: 4, c: 17 } }  // Summary title merged
  ];

  // Professional Column Widths
  ws['!cols'] = [
    { wch: 6 },  // S.No
    { wch: 14 }, // Emp ID
    { wch: 26 }, // Full Name
    { wch: 10 }, // Gender
    { wch: 18 }, // Department
    { wch: 20 }, // Designation
    { wch: 12 }, // Target Duty
    { wch: 16 }, // Status
    { wch: 12 }, // IN Time
    { wch: 12 }, // OUT Time
    { wch: 16 }, // Total Duty
    { wch: 12 }, // Break
    { wch: 14 }, // Late Arrival
    { wch: 14 }, // Late By
    { wch: 16 }, // Early Exit
    { wch: 12 }, // Overtime
    { wch: 12 }, // Punches
    { wch: 20 }  // Verification
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `Daily_${selectedDate}`);
  XLSX.writeFile(wb, `Arshi_Attendance_${selectedDate}.xlsx`);
}

/**
 * Super Executive Monthly Employee Timesheet & Attendance Excel Report
 * Includes Company Banner, Profile Information, KPI Stats, and 31-Day Complete Matrix
 */
export function exportMonthlyExcel(employee, month, summary = {}, dailyRecords = []) {
  const timestamp = getReportTimestamp();

  // Sheet 1: Monthly Attendance Timesheet
  const rows = [
    // 1. Banner
    ['ARSHI ENTERPRISES — MONTHLY EMPLOYEE ATTENDANCE TIMESHEET'],
    ['Official Timesheet & Payroll Attendance Record | NH-31, Maranga, Purnia (Bihar) — Contact: +91 7782808063'],
    [],
    // 3. Employee Profile Info Box
    ['EMPLOYEE INFORMATION', '', '', '', 'ATTENDANCE SUMMARY & PAYROLL METRICS'],
    [
      'Employee ID:',
      employee.employeeId,
      '',
      '',
      'Total Calendar Days:',
      dailyRecords.length,
      'Total Working Days:',
      summary.totalWorkingDays || dailyRecords.length
    ],
    [
      'Full Name:',
      employee.fullName,
      '',
      '',
      'Present Days:',
      summary.presentDays || 0,
      'Absent Days:',
      summary.absentDays || 0
    ],
    [
      'Department:',
      employee.department,
      '',
      '',
      'Half Days:',
      summary.halfDays || 0,
      'Late Arrivals:',
      summary.lateArrivals || 0
    ],
    [
      'Designation:',
      employee.designation,
      '',
      '',
      'Total Duty Hours:',
      summary.totalWorkingHours || '0h 0m',
      'Average Daily Hours:',
      summary.averageWorkingHours || '0h 0m'
    ],
    [
      'Gender / Target:',
      `${employee.gender || 'Male'} (${employee.gender === 'Female' ? '7h Shift' : '8h Shift'})`,
      '',
      '',
      'Overtime Hours:',
      summary.overtimeHours || '0h 0m',
      'Attendance Score:',
      `${summary.attendancePercentage || 0}%`
    ],
    [
      'Report Month:',
      month,
      '',
      '',
      'Generated On:',
      timestamp,
      'Status:',
      summary.attendancePercentage >= 90 ? 'EXCELLENT' : (summary.attendancePercentage >= 75 ? 'GOOD' : 'NEEDS IMPROVEMENT')
    ],
    [], // Blank Row 11

    // 12. Main Timesheet Header
    ['📅 DAILY ATTENDANCE & PUNCH TIMESHEET'],
    [
      'Date',
      'Day',
      'Attendance Status',
      'IN Time',
      'OUT Time',
      'Working Hours',
      'Late IN',
      'Late OUT',
      'Early Exit',
      'Overtime',
      'Audit / Adjustment Notes'
    ]
  ];

  // 14. Append Daily Records
  dailyRecords.forEach(r => {
    rows.push([
      r.date,
      r.day,
      r.status,
      r.inTime || '--:--',
      r.outTime || '--:--',
      r.workingHours || '0h 0m',
      r.lateBy || '--',
      r.lateExitBy || (r.isLateExit ? 'YES' : '--'),
      r.earlyExitBy || r.earlyExit || '--',
      r.overtime || '--',
      (r.isManual === 'Yes' || r.isManual === true) ? 'Manual Admin Adjustment' : 'RFID / Selfie Scan'
    ]);
  });

  // Summary Row at Bottom
  rows.push([]);
  rows.push([
    'MONTH TOTALS',
    `${dailyRecords.length} Days`,
    `Present: ${summary.presentDays || 0} | Absent: ${summary.absentDays || 0}`,
    '',
    '',
    summary.totalWorkingHours || '0h 0m',
    `Late: ${summary.lateArrivals || 0}`,
    '',
    summary.overtimeHours || '0h 0m',
    'Certified by Arshi Enterprises HR'
  ]);

  const ws = XLSX.utils.aoa_to_sheet(rows);

  // Merges
  ws['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }, // Banner
    { s: { r: 1, c: 0 }, e: { r: 1, c: 9 } }, // Subtitle
    { s: { r: 3, c: 0 }, e: { r: 3, c: 2 } }, // Emp info title
    { s: { r: 3, c: 4 }, e: { r: 3, c: 8 } }, // Summary title
    { s: { r: 11, c: 0 }, e: { r: 11, c: 9 } } // Timesheet title
  ];

  // Column Widths
  ws['!cols'] = [
    { wch: 14 }, // Date
    { wch: 12 }, // Day
    { wch: 18 }, // Status
    { wch: 12 }, // IN Time
    { wch: 12 }, // OUT Time
    { wch: 16 }, // Working Hours
    { wch: 14 }, // Late By
    { wch: 14 }, // Early Exit
    { wch: 14 }, // Overtime
    { wch: 28 }  // Audit Notes
  ];

  // Sheet 2: Company HR Attendance Policy & Shift Timings Reference
  const policyRows = [
    ['ARSHI ENTERPRISES — ATTENDANCE & SHIFT POLICY REFERENCE'],
    ['Official Working Hours, Overtime, and Grace Period Rules'],
    [],
    ['Parameter', 'Male Staff', 'Female Staff', 'Policy Description'],
    ['Office Start Time', '09:00 AM', '09:30 AM', 'Standard morning punch-in time'],
    ['Office End Time', '06:00 PM', '05:30 PM', 'Standard evening punch-out time'],
    ['Standard Working Hours', '8.0 Hours', '7.0 Hours', 'Expected duty time per working day'],
    ['Grace Period Allowed', '15 Minutes', '15 Minutes', 'Arrival after grace period is marked as Late'],
    ['Half Day Threshold', '< 4.0 Hours', '< 3.5 Hours', 'Less than threshold counts as Half Day'],
    ['Overtime Qualification', '> 8.5 Hours', '> 7.5 Hours', 'Duty beyond threshold counts toward overtime'],
    [],
    ['Attendance Status Codes & Explanations:'],
    ['Status Code', 'Meaning', 'Impact on Salary'],
    ['Present', 'Staff completed full shift hours', 'Full Day Pay'],
    ['Late', 'Staff clocked in after grace cutoff', 'Late marked (3 lates = half day deduction option)'],
    ['Half Day', 'Duty between 4 to 8 hours', '0.5 Day Pay'],
    ['Absent', 'No punch recorded or < 2 hours', 'No Pay / Leave without pay'],
    ['On Leave', 'Pre-approved leave by admin', 'Paid / Casual leave according to policy'],
    ['Holiday / Weekend', 'Company holiday or Sunday', 'Paid Weekly Off']
  ];

  const wsPolicy = XLSX.utils.aoa_to_sheet(policyRows);
  wsPolicy['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 3 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 3 } },
    { s: { r: 11, c: 0 }, e: { r: 11, c: 3 } }
  ];
  wsPolicy['!cols'] = [
    { wch: 24 },
    { wch: 16 },
    { wch: 16 },
    { wch: 50 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Monthly_Timesheet');
  XLSX.utils.book_append_sheet(wb, wsPolicy, 'Company_Policy_Rules');

  const filename = `Monthly_Report_${employee.employeeId}_${month}.xlsx`;

  // On Mobile / Android WebView, use Web Share API to directly save/share Excel file
  try {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const file = new File([blob], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: `Attendance Report - ${employee.fullName || employee.employeeId}`,
        text: `Arshi Enterprises Monthly Timesheet (${month})`
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          XLSX.writeFile(wb, filename);
        }
      });
      return;
    }
  } catch (e) {
    console.warn('Web share Excel fallback to writeFile:', e);
  }

  XLSX.writeFile(wb, filename);
}

/**
 * Export Date-Wise Attendance to formatted PDF
 */
export function exportDateWisePdf(data, date, department = 'All') {
  const doc = new jsPDF('landscape');

  // Header Branding
  doc.setFontSize(18);
  doc.setTextColor(21, 128, 61); // brand-700
  doc.text('ARSHI ENTERPRISES', 14, 18);

  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text('Smart RFID Employee Attendance Management System', 14, 25);

  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text(`Daily Attendance Report — Date: ${date} | Department: ${department}`, 14, 32);
  doc.text(`Generated on: ${getReportTimestamp()}`, 200, 32);

  // Table Columns
  const tableColumn = [
    'Emp ID',
    'Employee Name',
    'Department',
    'Status',
    'IN Time',
    'OUT Time',
    'Working Hours',
    'Break',
    'Late',
    'Early Exit',
    'Overtime'
  ];

  const tableRows = data.map(item => [
    item.employeeId,
    item.fullName,
    item.department,
    item.status,
    item.inTime,
    item.outTime,
    item.totalWorkingHours,
    item.breakDuration || '--',
    item.lateBy || '--',
    item.earlyExitBy || '--',
    item.overtime || '--'
  ]);

  doc.autoTable({
    startY: 38,
    head: [tableColumn],
    body: tableRows,
    theme: 'grid',
    styles: {
      fontSize: 9,
      cellPadding: 3
    },
    headStyles: {
      fillColor: [22, 163, 74], // brand-600
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  doc.save(`Arshi_Attendance_Report_${date}.pdf`);
}

/**
 * Export Monthly Employee Report to formatted PDF
 */
export function exportMonthlyPdf(employee, month, summary, dailyRecords) {
  const doc = new jsPDF('portrait');

  // Company Header
  doc.setFontSize(18);
  doc.setTextColor(21, 128, 61);
  doc.text('ARSHI ENTERPRISES', 14, 18);

  doc.setFontSize(12);
  doc.setTextColor(51, 65, 85);
  doc.text('Monthly Employee Attendance & Timesheet Report', 14, 25);

  // Employee & Summary Details Box
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text(`Employee: ${employee.fullName} (${employee.employeeId})`, 14, 34);
  doc.text(`Department: ${employee.department} | Designation: ${employee.designation}`, 14, 40);
  doc.text(`Month: ${month} | Attendance: ${summary.attendancePercentage}%`, 14, 46);

  // Summary Metrics Bar
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Working Days: ${summary.totalWorkingDays} | Present: ${summary.presentDays} | Absent: ${summary.absentDays} | Half: ${summary.halfDays} | Late: ${summary.lateArrivals}`,
    14,
    53
  );
  doc.text(
    `Total Hours: ${summary.totalWorkingHours} | Avg Hours/Day: ${summary.averageWorkingHours} | Overtime: ${summary.overtimeHours}`,
    14,
    59
  );

  const tableColumn = ['Date', 'Day', 'Status', 'IN Time', 'OUT Time', 'Working Hours', 'Late', 'Overtime'];
  const tableRows = dailyRecords.map(r => [
    r.date,
    r.day,
    r.status,
    r.inTime,
    r.outTime,
    r.workingHours,
    r.lateBy,
    r.overtime
  ]);

  doc.autoTable({
    startY: 65,
    head: [tableColumn],
    body: tableRows,
    theme: 'striped',
    styles: {
      fontSize: 8,
      cellPadding: 2.5
    },
    headStyles: {
      fillColor: [22, 163, 74],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    }
  });

  const pdfFilename = `Monthly_Report_${employee.employeeId}_${month}.pdf`;
  savePdfFile(
    doc,
    pdfFilename,
    `Attendance PDF - ${employee.fullName || employee.employeeId}`,
    `Arshi Enterprises Monthly Timesheet PDF (${month})`
  );
}

/**
 * Helper to save/share PDF reliably across Desktop & Android WebView
 */
function savePdfFile(doc, pdfFilename, shareTitle, shareText) {
  try {
    const pdfBlob = doc.output('blob');
    const file = new File([pdfBlob], pdfFilename, { type: 'application/pdf' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: shareTitle,
        text: shareText
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          doc.save(pdfFilename);
        }
      });
      return;
    }
  } catch (e) {
    console.warn('Web share PDF fallback to save:', e);
  }

  doc.save(pdfFilename);
}

/**
 * Helper to get 1-2 char attendance code from daily record
 */
function getDailyCode(rec) {
  if (!rec) return '--';
  if (rec.isSandwich) return 'S';
  switch (rec.status) {
    case 'Present': return 'P';
    case 'Late': return 'L';
    case 'Half-Day': return 'HD';
    case 'Weekend': return 'WO';
    case 'Holiday': return 'H';
    case 'Absent': return 'A';
    default: return '--';
  }
}

/**
 * All-Staff Monthly Working Days & Complete Month Attendance PDF Export
 * Page 1: Executive Summary Table
 * Page 2: Complete Month Muster Roll (1..30/31 Day Grid)
 */
export function exportAllStaffSummaryPdf(records = [], month = '') {
  const doc = new jsPDF('landscape');
  const timestamp = getReportTimestamp();

  // Header Branding
  doc.setFontSize(17);
  doc.setTextColor(21, 128, 61);
  doc.text('ARSHI ENTERPRISES', 14, 16);

  doc.setFontSize(11);
  doc.setTextColor(51, 65, 85);
  doc.text(`All Staff Monthly Working Days & Attendance Report — Month: ${month}`, 14, 23);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Total Staff: ${records.length} | Generated: ${timestamp}`, 14, 29);

  const summaryCols = [
    'S.No',
    'Emp ID',
    'Staff Name',
    'Department',
    'Present (P)',
    'Half-Day',
    'Paid Hol',
    'Sandwich',
    'Absent (A)',
    'Total Duty Days',
    'Duty Hours',
    'Attendance %'
  ];

  const summaryRows = records.map((r, idx) => [
    idx + 1,
    r.employeeId || '--',
    r.fullName || '--',
    r.department || '--',
    r.presentDays ?? 0,
    r.halfDays > 0 ? r.halfDays : '--',
    `+${r.paidHolidayDays ?? 0}`,
    r.sandwichDays > 0 ? `-${r.sandwichDays}` : '--',
    r.absentDays ?? 0,
    `${r.totalDutyDays ?? r.presentDays ?? 0} / ${r.totalElapsedDays ?? r.totalWorkingDays ?? 0}`,
    r.totalDutyHours || '0h 0m',
    `${r.attendancePercentage ?? 0}%`
  ]);

  doc.autoTable({
    startY: 34,
    head: [summaryCols],
    body: summaryRows,
    theme: 'grid',
    styles: {
      fontSize: 8,
      cellPadding: 2.5,
      halign: 'center'
    },
    columnStyles: {
      1: { halign: 'left', fontStyle: 'bold' },
      2: { halign: 'left', fontStyle: 'bold' },
      3: { halign: 'left' }
    },
    headStyles: {
      fillColor: [22, 163, 74],
      textColor: [255, 255, 255],
      fontStyle: 'bold'
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    }
  });

  // Page 2: Daily Attendance Register Grid (1..30/31) if dailyRecords available
  const sampleDaily = (records.find(r => Array.isArray(r.dailyRecords) && r.dailyRecords.length > 0)?.dailyRecords) || [];
  if (sampleDaily.length > 0) {
    doc.addPage('a4', 'landscape');
    doc.setFontSize(14);
    doc.setTextColor(21, 128, 61);
    doc.text(`ARSHI ENTERPRISES — DAILY ATTENDANCE REGISTER (${month})`, 10, 14);
    doc.setFontSize(8);
    doc.setTextColor(71, 85, 105);
    doc.text('Legend: P=Present | L=Late | HD=Half-Day | WO=Paid Weekend | H=Paid Holiday | S=Sandwich Cut (Absent) | A=Absent', 10, 20);

    const dayHeaders = sampleDaily.map(d => d.date.slice(8));
    const gridHead = ['ID', 'Staff Name', ...dayHeaders, 'Duty', 'Abs'];
    const gridRows = records.map((r) => [
      r.employeeId || '--',
      (r.fullName || '--').slice(0, 18),
      ...sampleDaily.map((_, dayIdx) => getDailyCode(r.dailyRecords?.[dayIdx])),
      r.totalDutyDays ?? 0,
      r.absentDays ?? 0
    ]);

    doc.autoTable({
      startY: 24,
      margin: { left: 8, right: 8 },
      head: [gridHead],
      body: gridRows,
      theme: 'grid',
      styles: {
        fontSize: 6.5,
        cellPadding: 1.2,
        halign: 'center'
      },
      columnStyles: {
        0: { halign: 'left', cellWidth: 13, fontStyle: 'bold' },
        1: { halign: 'left', cellWidth: 28, fontStyle: 'bold' }
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontSize: 6.5,
        fontStyle: 'bold'
      }
    });
  }

  const pdfFilename = `Arshi_Monthly_Attendance_${month}.pdf`;
  savePdfFile(
    doc,
    pdfFilename,
    `All Staff Attendance PDF - ${month}`,
    `Arshi Enterprises All Staff Working Days Report (${month})`
  );
}

/**
 * Helper to save/share Excel workbook reliably across Desktop & Android WebView
 */
function saveWorkbookFile(wb, filename, shareTitle, shareText) {
  try {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const file = new File([blob], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({
        files: [file],
        title: shareTitle,
        text: shareText
      }).catch((err) => {
        if (err.name !== 'AbortError') {
          XLSX.writeFile(wb, filename);
        }
      });
      return;
    }
  } catch (e) {
    console.warn('Web share Excel fallback to writeFile:', e);
  }

  XLSX.writeFile(wb, filename);
}

/**
 * All-Staff Monthly Working Days & Complete Month Attendance Excel Export
 * Sheet 1: Monthly Summary Totals
 * Sheet 2: Full Month Daily Attendance Register (Date 1..30/31 Muster Roll)
 * Sheet 3: Full Month Detailed IN/OUT Timings for All Staff
 */
export function exportAllStaffSummaryExcel(records = [], month = '') {
  const timestamp = getReportTimestamp();

  // ---------------- Sheet 1: Monthly Summary ----------------
  const wsSummaryData = [
    ['ARSHI ENTERPRISES — ALL STAFF MONTHLY WORKING DAYS & ATTENDANCE REPORT'],
    [`Month: ${month}`, '', '', `Total Staff: ${records.length}`, '', '', `Exported: ${timestamp}`],
    [],
    [
      'S.No',
      'Employee ID',
      'Staff Name',
      'Department',
      'Designation',
      'Calendar Days',
      'Present Days (P)',
      'Half Days (HD)',
      'Paid Holidays',
      'Sandwich Holiday Cut',
      'Absent Days (A)',
      'Total Duty Days',
      'Total Duty Hours',
      'Attendance %'
    ]
  ];

  records.forEach((r, idx) => {
    wsSummaryData.push([
      idx + 1,
      r.employeeId || '--',
      r.fullName || '--',
      r.department || '--',
      r.designation || '--',
      r.totalElapsedDays ?? r.totalWorkingDays ?? 0,
      r.presentDays ?? 0,
      r.halfDays ?? 0,
      r.paidHolidayDays ?? 0,
      r.sandwichDays ?? 0,
      r.absentDays ?? 0,
      r.totalDutyDays ?? r.presentDays ?? 0,
      r.totalDutyHours || '0h 0m',
      `${r.attendancePercentage ?? 0}%`
    ]);
  });

  const wsSummary = XLSX.utils.aoa_to_sheet(wsSummaryData);
  wsSummary['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 13 } }
  ];
  wsSummary['!cols'] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 26 },
    { wch: 18 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 20 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 14 }
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsSummary, `Summary_${month}`);

  // ---------------- Sheet 2: Full Month Muster Roll (Day 1..30/31 Grid) ----------------
  const sampleDaily = (records.find(r => Array.isArray(r.dailyRecords) && r.dailyRecords.length > 0)?.dailyRecords) || [];
  if (sampleDaily.length > 0) {
    const dateHeaders = sampleDaily.map(d => `${d.date.slice(8)} (${d.day})`);
    const musterRows = [
      [`ARSHI ENTERPRISES — DAILY ATTENDANCE REGISTER (${month})`],
      ['Legend: P = Present | L = Late | HD = Half-Day | WO = Paid Weekend | H = Paid Holiday | S = Sandwich Cut (Absent) | A = Absent'],
      [],
      [
        'S.No',
        'Employee ID',
        'Staff Name',
        'Department',
        ...dateHeaders,
        'Present (P)',
        'Half (HD)',
        'Paid Hol',
        'Sandwich',
        'Absent (A)',
        'Total Duty Days',
        'Duty Hours'
      ]
    ];

    records.forEach((r, idx) => {
      const dayCodes = sampleDaily.map((_, dayIdx) => getDailyCode(r.dailyRecords?.[dayIdx]));

      musterRows.push([
        idx + 1,
        r.employeeId || '--',
        r.fullName || '--',
        r.department || '--',
        ...dayCodes,
        r.presentDays ?? 0,
        r.halfDays ?? 0,
        r.paidHolidayDays ?? 0,
        r.sandwichDays ?? 0,
        r.absentDays ?? 0,
        r.totalDutyDays ?? 0,
        r.totalDutyHours || '0h 0m'
      ]);
    });

    const totalCols = 4 + dateHeaders.length + 7;
    const wsMuster = XLSX.utils.aoa_to_sheet(musterRows);
    wsMuster['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } },
      { s: { r: 1, c: 0 }, e: { r: 1, c: totalCols - 1 } }
    ];
    wsMuster['!cols'] = [
      { wch: 6 },
      { wch: 12 },
      { wch: 24 },
      { wch: 16 },
      ...dateHeaders.map(() => ({ wch: 9 })),
      { wch: 11 },
      { wch: 10 },
      { wch: 10 },
      { wch: 10 },
      { wch: 11 },
      { wch: 15 },
      { wch: 14 }
    ];
    XLSX.utils.book_append_sheet(wb, wsMuster, `Attendance_${month}`);

    // ---------------- Sheet 3: Full Month Detailed IN/OUT Logs ----------------
    const detailRows = [
      [`ARSHI ENTERPRISES — DETAILED DAILY ATTENDANCE LOG (${month})`],
      [`Month: ${month}`, '', '', `Exported: ${timestamp}`],
      [],
      ['Employee ID', 'Staff Name', 'Department', 'Date', 'Day', 'Status', 'Remarks', 'IN Time', 'OUT Time', 'Working Hours']
    ];

    records.forEach((r) => {
      (r.dailyRecords || []).forEach((d) => {
        if (d.status === '--') return; // skip future dates
        const remark = d.isSandwich
          ? 'Sandwich Holiday Cut (Absent Before & After)'
          : d.isPaidHoliday
          ? 'Paid Holiday / Weekend (Counted in Duty Days)'
          : '--';
        detailRows.push([
          r.employeeId || '--',
          r.fullName || '--',
          r.department || '--',
          d.date,
          d.day,
          d.status,
          remark,
          d.inTime || '--:--',
          d.outTime || '--:--',
          d.workingHours || '0h 0m'
        ]);
      });
    });

    const wsDetails = XLSX.utils.aoa_to_sheet(detailRows);
    wsDetails['!merges'] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: 9 } }
    ];
    wsDetails['!cols'] = [
      { wch: 14 },
      { wch: 24 },
      { wch: 18 },
      { wch: 13 },
      { wch: 8 },
      { wch: 12 },
      { wch: 38 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 }
    ];
    XLSX.utils.book_append_sheet(wb, wsDetails, `Daily_Logs_${month}`);
  }

  const filename = `Arshi_Monthly_Attendance_${month}.xlsx`;
  saveWorkbookFile(wb, filename, `Monthly Attendance - ${month}`, `Arshi Enterprises All Staff Attendance (${month})`);
}
