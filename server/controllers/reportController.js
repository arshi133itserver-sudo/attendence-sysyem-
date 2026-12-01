const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Setting = require('../models/Setting');
const Holiday = require('../models/Holiday');
const { formatMinutes, recalculateAttendance } = require('../services/attendanceCalculator');
const { formatTime, getLocalDateString } = require('../utils/dateUtils');

// Date-Wise Comprehensive Report
exports.getDateWiseReport = async (req, res) => {
  try {
    const { date, department, search } = req.query;
    if (!date) {
      return res.status(400).json({ success: false, message: 'Date is required (YYYY-MM-DD).' });
    }

    let empQuery = { status: 'Active' };
    if (req.user && req.user.role === 'staff') {
      const staffEmpId = req.user.employee?._id || req.user.employee;
      empQuery._id = staffEmpId;
    } else {
      if (department && department !== 'All') {
        empQuery.department = department;
      }
      if (search) {
        const regex = new RegExp(search.trim(), 'i');
        empQuery.$or = [{ fullName: regex }, { employeeId: regex }, { department: regex }];
      }
    }

    const employees = await Employee.find(empQuery).sort({ employeeId: 1 }).select('-profilePhoto').lean();
    const empIds = employees.map(e => e._id);

    const [settingDoc, holidayRecord, attendances] = await Promise.all([
      Setting.findOne().lean(),
      Holiday.findOne({ date }).lean(),
      Attendance.find({
        date,
        employee: { $in: empIds }
      }).populate('employee', 'employeeId fullName department designation').lean()
    ]);

    const setting = settingDoc || {};

    // In-memory calculation for any 0-hour closed records
    for (const att of attendances) {
      if (att.sessions && att.sessions.length > 0 && att.sessions[0].outTime && (!att.totalWorkingMinutes || att.totalWorkingMinutes === 0)) {
        const { recalculateAttendance } = require('../services/attendanceCalculator');
        recalculateAttendance(att, setting, att.employee);
      }
    }

    const attMap = new Map();
    attendances.forEach(att => {
      const empIdStr = (att.employee?._id || att.employee)?.toString();
      if (empIdStr) {
        attMap.set(empIdStr, att);
      }
    });

    // Check if the requested date is a Sunday, weekly off, or registered holiday
    const dayOfWeek = new Date(`${date}T12:00:00+05:30`).getDay();
    const isSunday = dayOfWeek === 0;
    const isWeeklyOff = (setting.weeklyHolidays || [0]).includes(dayOfWeek);
    const isHoliday = !!holidayRecord;
    const defaultNonWorkingStatus = isHoliday ? 'Holiday' : ((isSunday || isWeeklyOff) ? 'Weekend' : 'Absent');

    const report = employees.map(emp => {
      const att = attMap.get(emp._id.toString());
      const defaultExpectedHours = emp.customWorkingHours || (emp.gender === 'Female' ? (setting.femaleExpectedWorkingHours || 7) : (setting.maleExpectedWorkingHours || 8));

      if (att && (att.sessions?.length > 0 || att.status === 'Holiday' || att.status === 'Weekend')) {
        return {
          _id: att._id,
          attendanceId: att._id,
          employeeDbId: emp._id,
          employee: {
            _id: emp._id,
            employeeId: emp.employeeId,
            fullName: emp.fullName,
            department: emp.department,
            gender: emp.gender || 'Male'
          },
          employeeId: emp.employeeId,
          fullName: emp.fullName,
          gender: emp.gender || 'Male',
          department: emp.department,
          designation: emp.designation,
          expectedWorkingHours: att.expectedWorkingHours || defaultExpectedHours,
          date,
          status: att.status || defaultNonWorkingStatus,
          inTime: formatTime(att.firstInTime),
          outTime: formatTime(att.lastOutTime),
          firstInRaw: att.firstInTime,
          lastOutRaw: att.lastOutTime,
          sessions: att.sessions || [],
          totalWorkingMinutes: att.totalWorkingMinutes || 0,
          totalWorkingHours: formatMinutes(att.totalWorkingMinutes || 0),
          breakDuration: formatMinutes(att.breakMinutes || 0),
          isEarlyIn: att.isEarlyIn ? 'Yes' : 'No',
          earlyInBy: att.isEarlyIn ? `${att.earlyByMinutes}m` : '--',
          isLate: att.isLate ? 'Yes' : 'No',
          lateBy: att.isLate ? `${att.lateByMinutes}m` : '--',
          isEarlyExit: att.isEarlyExit ? 'Yes' : 'No',
          earlyExitBy: att.isEarlyExit ? `${att.earlyExitMinutes}m` : '--',
          isLateExit: att.isLateExit ? 'Yes' : 'No',
          lateExitBy: att.isLateExit ? `${att.lateExitMinutes}m` : '--',
          isOvertime: att.isOvertime ? 'Yes' : 'No',
          overtime: att.isOvertime ? `${att.overtimeMinutes}m` : '--',
          sessionsCount: (att.sessions || []).length,
          isManualCorrection: att.isManualCorrection ? 'Yes' : 'No'
        };
      } else {
        const existingStatus = att?.status;
        const nonWorkingStatus = (existingStatus && existingStatus !== 'Present') ? existingStatus : defaultNonWorkingStatus;
        return {
          _id: att ? att._id : null,
          attendanceId: att ? att._id : null,
          employeeDbId: emp._id,
          employee: {
            _id: emp._id,
            employeeId: emp.employeeId,
            fullName: emp.fullName,
            department: emp.department,
            gender: emp.gender || 'Male'
          },
          employeeId: emp.employeeId,
          fullName: emp.fullName,
          gender: emp.gender || 'Male',
          department: emp.department,
          designation: emp.designation,
          expectedWorkingHours: defaultExpectedHours,
          date,
          status: nonWorkingStatus,
          inTime: '--:--',
          outTime: '--:--',
          firstInRaw: null,
          lastOutRaw: null,
          sessions: [],
          totalWorkingMinutes: 0,
          totalWorkingHours: '0h 0m',
          breakDuration: '0h 0m',
          isEarlyIn: 'No',
          earlyInBy: '--',
          isLate: 'No',
          lateBy: '--',
          isEarlyExit: 'No',
          earlyExitBy: '--',
          isLateExit: 'No',
          lateExitBy: '--',
          isOvertime: 'No',
          overtime: '--',
          sessionsCount: 0,
          isManualCorrection: att?.isManualCorrection ? 'Yes' : 'No'
        };
      }
    });

    return res.status(200).json({
      success: true,
      date,
      count: report.length,
      data: report
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate date report.', error: error.message });
  }
};

// Shared Read-Only Helper: Computes monthly metrics & daily records with Sandwich Leave Rule
function computeEmployeeMonthMetrics({ year, monthNum, daysInMonth, todayStr, weeklyHolidays, holidayDates, attMap }) {
  const daySlots = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const dayDate = new Date(year, monthNum - 1, day);
    const isWeeklyOff = weeklyHolidays.includes(dayDate.getDay());
    const isPublicHoliday = holidayDates.has(dateStr);
    const isFuture = dateStr > todayStr;

    const att = attMap.get(dateStr);
    const hasWorked = !!(att && att.sessions && att.sessions.length > 0);
    const isMarkedOff = !hasWorked && (att?.status === 'Holiday' || att?.status === 'Weekend');
    const isScheduledOff = isWeeklyOff || isPublicHoliday || isMarkedOff;

    // Holiday / Weekend day where employee did not work and wasn't explicitly marked Absent
    const isOffUnworked = !isFuture && !hasWorked && isScheduledOff && att?.status !== 'Absent';
    // Regular non-future working day where employee did not work (Absent)
    const isRegularAbsent =
      !isFuture &&
      !hasWorked &&
      !isScheduledOff &&
      att?.status !== 'Present' &&
      att?.status !== 'Late' &&
      att?.status !== 'Half-Day';

    daySlots.push({
      day,
      dateStr,
      dayDate,
      isWeeklyOff,
      isPublicHoliday,
      isFuture,
      att,
      hasWorked,
      isScheduledOff,
      isOffUnworked,
      isRegularAbsent,
      isSandwiched: false,
      isPaidHoliday: false
    });
  }

  // Evaluate contiguous Holiday/Weekend off-blocks:
  // 1) Absent BEFORE & AFTER -> Sandwich Cut (counts as Absent, does NOT count in Duty Days)
  // 2) Present BEFORE & AFTER (or not sandwiched with adjacent day present) -> Paid Holiday (counts in Duty Days)
  let i = 0;
  while (i < daySlots.length) {
    if (daySlots[i].isOffUnworked) {
      let j = i;
      while (j + 1 < daySlots.length && daySlots[j + 1].isOffUnworked) {
        j++;
      }
      const prevIdx = i - 1;
      const nextIdx = j + 1;
      const hasPrev = prevIdx >= 0 && !daySlots[prevIdx].isFuture;
      const hasNext = nextIdx < daySlots.length && !daySlots[nextIdx].isFuture;

      const prevAbsent = hasPrev && daySlots[prevIdx].isRegularAbsent;
      const nextAbsent = hasNext && daySlots[nextIdx].isRegularAbsent;
      const prevPresent = hasPrev && !daySlots[prevIdx].isRegularAbsent;
      const nextPresent = hasNext && !daySlots[nextIdx].isRegularAbsent;

      if (hasPrev && hasNext && prevAbsent && nextAbsent) {
        // Sandwich Absent: Absent both before and after
        for (let k = i; k <= j; k++) {
          daySlots[k].isSandwiched = true;
        }
      } else if ((hasPrev && hasNext && !(prevAbsent && nextAbsent)) || (!hasPrev && nextPresent) || (!hasNext && prevPresent)) {
        // Holiday / Weekend counts in Duty Days (unless boundary employee was absent on the only known adjacent day)
        for (let k = i; k <= j; k++) {
          daySlots[k].isPaidHoliday = true;
        }
      }
      i = j + 1;
    } else {
      i++;
    }
  }

  let totalElapsedDays = 0;
  let totalWorkingDays = 0;
  let presentDays = 0;
  let absentDays = 0;
  let sandwichDays = 0;
  let paidHolidayDays = 0;
  let halfDays = 0;
  let lateArrivals = 0;
  let earlyArrivals = 0;
  let lateExits = 0;
  let earlyExits = 0;
  let totalWorkingMinutes = 0;
  let totalOvertimeMinutes = 0;
  const dailyRecords = [];

  for (const slot of daySlots) {
    const { dateStr, dayDate, isWeeklyOff, isPublicHoliday, isFuture, att, hasWorked, isScheduledOff, isSandwiched, isPaidHoliday } = slot;

    let dayStatus = 'Absent';
    let inTime = '--:--';
    let outTime = '--:--';
    let minutesWorked = 0;
    let lateBy = 0;
    let overtime = 0;

    if (!isFuture) {
      totalElapsedDays++;
      if (!isScheduledOff || hasWorked || isSandwiched) {
        totalWorkingDays++;
      }
    }

    if (hasWorked) {
      inTime = formatTime(att.firstInTime);
      outTime = formatTime(att.lastOutTime);
      minutesWorked = att.totalWorkingMinutes || 0;
      totalWorkingMinutes += minutesWorked;

      if (att.isEarlyIn) earlyArrivals++;
      if (att.isLate) {
        lateArrivals++;
        lateBy = att.lateByMinutes;
      }
      if (att.isLateExit) lateExits++;
      if (att.isEarlyExit) earlyExits++;
      if (att.isOvertime) {
        totalOvertimeMinutes += (att.overtimeMinutes || 0);
        overtime = att.overtimeMinutes;
      }

      if (att.status === 'Half-Day') {
        halfDays++;
        dayStatus = 'Half-Day';
      } else {
        presentDays++;
        dayStatus = att.isLate ? 'Late' : 'Present';
      }
    } else if (isSandwiched) {
      absentDays++;
      sandwichDays++;
      dayStatus = 'Absent';
    } else if (isPaidHoliday) {
      paidHolidayDays++;
      dayStatus = (att && att.status === 'Holiday') || isPublicHoliday ? 'Holiday' : 'Weekend';
    } else if (att && att.status === 'Absent') {
      absentDays++;
      dayStatus = 'Absent';
    } else if (att && att.status === 'Holiday') {
      dayStatus = 'Holiday';
    } else if (att && att.status === 'Weekend') {
      dayStatus = 'Weekend';
    } else if (isPublicHoliday) {
      dayStatus = 'Holiday';
    } else if (isWeeklyOff) {
      dayStatus = 'Weekend';
    } else if (!isFuture) {
      absentDays++;
      dayStatus = 'Absent';
    } else {
      dayStatus = '--';
    }

    dailyRecords.push({
      date: dateStr,
      day: dayDate.toLocaleDateString('en-US', { weekday: 'short' }),
      status: dayStatus,
      isSandwich: isSandwiched,
      isPaidHoliday,
      inTime,
      outTime,
      workingMinutes: minutesWorked,
      workingHours: formatMinutes(minutesWorked),
      isEarlyIn: !!(att && att.isEarlyIn),
      earlyBy: att && att.isEarlyIn && att.earlyByMinutes ? `${att.earlyByMinutes}m` : '--',
      lateBy: lateBy > 0 ? `${lateBy}m` : '--',
      isEarlyExit: !!(att && att.isEarlyExit),
      earlyExitBy: att && att.isEarlyExit && att.earlyExitMinutes ? `${att.earlyExitMinutes}m` : '--',
      isLateExit: !!(att && att.isLateExit),
      lateExitBy: att && att.isLateExit && att.lateExitMinutes ? `${att.lateExitMinutes}m` : '--',
      overtime: overtime > 0 ? `${overtime}m` : '--',
      isManual: att ? (att.isManualCorrection ? 'Yes' : 'No') : 'No'
    });
  }

  // Total Duty Days = Present + Half-Day (0.5) + Paid Holidays/Weekends earned
  const totalDutyDays = Number((presentDays + halfDays * 0.5 + paidHolidayDays).toFixed(1));

  const attendancePercentage = totalElapsedDays > 0
    ? Math.min(100, Math.round((totalDutyDays / totalElapsedDays) * 100))
    : 0;

  return {
    totalElapsedDays,
    totalWorkingDays,
    presentDays,
    paidHolidayDays,
    totalDutyDays,
    absentDays,
    sandwichDays,
    halfDays,
    lateArrivals,
    earlyArrivals,
    lateExits,
    earlyExits,
    totalWorkingMinutes,
    totalOvertimeMinutes,
    attendancePercentage,
    dailyRecords
  };
}

// Employee Monthly Report
exports.getEmployeeMonthlyReport = async (req, res) => {
  try {
    const { employeeId, month } = req.query; // month in format 'YYYY-MM'
    if (!employeeId || !month) {
      return res.status(400).json({ success: false, message: 'employeeId and month (YYYY-MM) are required.' });
    }

    // Security Check: Staff user can strictly ONLY view their own monthly report!
    if (req.user && req.user.role === 'staff') {
      const staffEmpId = String(req.user.employee?._id || req.user.employee);
      if (String(employeeId) !== staffEmpId) {
        return res.status(403).json({
          success: false,
          message: 'Access denied: You can only view your own monthly attendance report.'
        });
      }
    }

    let employee = null;
    if (employeeId.match(/^[0-9a-fA-F]{24}$/)) {
      employee = await Employee.findById(employeeId).lean();
    }
    if (!employee) {
      employee = await Employee.findOne({ employeeId }).lean();
    }
    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee not found.' });
    }

    const [settingDoc, holidays, attendances] = await Promise.all([
      Setting.findOne().lean(),
      Holiday.find({ date: { $regex: `^${month}` } }).lean(),
      Attendance.find({
        employee: employee._id,
        date: { $regex: `^${month}` }
      }).sort({ date: 1 }).lean()
    ]);

    const setting = settingDoc || { weeklyHolidays: [0], expectedWorkingHours: 8 };
    const holidayDates = new Set(holidays.map(h => h.date));
    const weeklyHolidays = setting.weeklyHolidays || [0];

    const [year, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNum, 0).getDate();

    for (const att of attendances) {
      if (att.sessions && att.sessions.length > 0 && att.sessions[0].outTime && (!att.totalWorkingMinutes || att.totalWorkingMinutes === 0)) {
        recalculateAttendance(att, setting, employee);
      }
    }

    const attMap = new Map();
    attendances.forEach(att => {
      attMap.set(att.date, att);
    });

    const todayStr = getLocalDateString();
    const metrics = computeEmployeeMonthMetrics({
      year,
      monthNum,
      daysInMonth,
      todayStr,
      weeklyHolidays,
      holidayDates,
      attMap
    });

    const averageWorkingMinutes = (metrics.presentDays + metrics.halfDays > 0)
      ? Math.round(metrics.totalWorkingMinutes / (metrics.presentDays + metrics.halfDays))
      : 0;

    return res.status(200).json({
      success: true,
      employee: {
        _id: employee._id,
        employeeId: employee.employeeId,
        fullName: employee.fullName,
        gender: employee.gender || 'Male',
        department: employee.department,
        designation: employee.designation,
        email: employee.email,
        mobileNumber: employee.mobileNumber,
        dob: employee.dob,
        bloodGroup: employee.bloodGroup,
        emergencyContact: employee.emergencyContact,
        address: employee.address,
        joiningDate: employee.joiningDate,
        rfidCardUid: employee.rfidCardUid,
        profilePhoto: employee.profilePhoto
      },
      month,
      summary: {
        gender: employee.gender || 'Male',
        expectedWorkingHours: employee.customWorkingHours || (employee.gender === 'Female' ? (setting.femaleExpectedWorkingHours || 7) : (setting.maleExpectedWorkingHours || 8)),
        totalWorkingDays: metrics.totalWorkingDays,
        presentDays: metrics.presentDays,
        absentDays: metrics.absentDays,
        sandwichDays: metrics.sandwichDays,
        halfDays: metrics.halfDays,
        lateArrivals: metrics.lateArrivals,
        earlyArrivals: metrics.earlyArrivals,
        lateExits: metrics.lateExits,
        earlyExits: metrics.earlyExits,
        totalWorkingMinutes: metrics.totalWorkingMinutes,
        totalWorkingHours: formatMinutes(metrics.totalWorkingMinutes),
        averageWorkingMinutes,
        averageWorkingHours: formatMinutes(averageWorkingMinutes),
        overtimeMinutes: metrics.totalOvertimeMinutes,
        overtimeHours: formatMinutes(metrics.totalOvertimeMinutes),
        attendancePercentage: metrics.attendancePercentage
      },
      dailyRecords: metrics.dailyRecords
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate monthly report.', error: error.message });
  }
};

// Read-Only: All Staff Monthly Working Days & Attendance Summary (with Sandwich Rule)
exports.getAllStaffMonthlySummary = async (req, res) => {
  try {
    const { month, department, search } = req.query; // YYYY-MM
    if (!month || !month.match(/^\d{4}-\d{2}$/)) {
      return res.status(400).json({ success: false, message: 'Valid month (YYYY-MM) is required.' });
    }

    let empQuery = { status: 'Active' };
    if (req.user && req.user.role === 'staff') {
      const staffEmpId = req.user.employee?._id || req.user.employee;
      empQuery._id = staffEmpId;
    } else {
      if (department && department !== 'All') {
        empQuery.department = department;
      }
      if (search && search.trim()) {
        const regex = new RegExp(search.trim(), 'i');
        empQuery.$or = [{ fullName: regex }, { employeeId: regex }, { department: regex }];
      }
    }

    const employees = await Employee.find(empQuery)
      .sort({ employeeId: 1 })
      .select('employeeId fullName department designation gender customWorkingHours')
      .lean();
    const empIds = employees.map(e => e._id);

    const [settingDoc, holidays, attendances] = await Promise.all([
      Setting.findOne().lean(),
      Holiday.find({ date: { $regex: `^${month}` } }).lean(),
      Attendance.find({
        employee: { $in: empIds },
        date: { $regex: `^${month}` }
      }).lean()
    ]);

    const setting = settingDoc || { weeklyHolidays: [0], expectedWorkingHours: 8 };
    const holidayDates = new Set(holidays.map(h => h.date));
    const weeklyHolidays = setting.weeklyHolidays || [0];

    const [year, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNum, 0).getDate();
    const todayStr = getLocalDateString();

    const empMap = new Map();
    employees.forEach(emp => empMap.set(emp._id.toString(), emp));

    for (const att of attendances) {
      if (att.sessions && att.sessions.length > 0 && att.sessions[0].outTime && (!att.totalWorkingMinutes || att.totalWorkingMinutes === 0)) {
        const empObj = empMap.get((att.employee?._id || att.employee)?.toString());
        recalculateAttendance(att, setting, empObj || null);
      }
    }

    const empAttMap = new Map();
    attendances.forEach(att => {
      const eIdStr = (att.employee?._id || att.employee)?.toString();
      if (!eIdStr) return;
      if (!empAttMap.has(eIdStr)) empAttMap.set(eIdStr, new Map());
      empAttMap.get(eIdStr).set(att.date, att);
    });

    const staffSummaryList = employees.map(emp => {
      const attDatesMap = empAttMap.get(emp._id.toString()) || new Map();
      const metrics = computeEmployeeMonthMetrics({
        year,
        monthNum,
        daysInMonth,
        todayStr,
        weeklyHolidays,
        holidayDates,
        attMap: attDatesMap
      });

      return {
        employeeDbId: emp._id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        department: emp.department || 'General',
        designation: emp.designation || 'Staff',
        totalElapsedDays: metrics.totalElapsedDays,
        totalWorkingDays: metrics.totalWorkingDays,
        presentDays: metrics.presentDays,
        halfDays: metrics.halfDays,
        paidHolidayDays: metrics.paidHolidayDays,
        totalDutyDays: metrics.totalDutyDays,
        absentDays: metrics.absentDays,
        sandwichDays: metrics.sandwichDays,
        lateDays: metrics.lateArrivals,
        totalDutyMinutes: metrics.totalWorkingMinutes,
        totalDutyHours: formatMinutes(metrics.totalWorkingMinutes),
        attendancePercentage: metrics.attendancePercentage,
        dailyRecords: metrics.dailyRecords.map(d => ({
          date: d.date,
          day: d.day,
          status: d.status,
          isSandwich: d.isSandwich,
          isPaidHoliday: d.isPaidHoliday,
          inTime: d.inTime,
          outTime: d.outTime,
          workingHours: d.workingHours
        }))
      };
    });

    return res.status(200).json({
      success: true,
      month,
      daysInMonth,
      count: staffSummaryList.length,
      data: staffSummaryList
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch summary.', error: error.message });
  }
};
