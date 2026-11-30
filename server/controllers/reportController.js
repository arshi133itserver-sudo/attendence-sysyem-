const Attendance = require('../models/Attendance');
const Employee = require('../models/Employee');
const Setting = require('../models/Setting');
const Holiday = require('../models/Holiday');
const { formatMinutes } = require('../services/attendanceCalculator');
const { formatTime } = require('../utils/dateUtils');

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

    // Get all days of the month
    const [year, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNum, 0).getDate();

    // In-memory calculation for any 0-hour closed records
    for (const att of attendances) {
      if (att.sessions && att.sessions.length > 0 && att.sessions[0].outTime && (!att.totalWorkingMinutes || att.totalWorkingMinutes === 0)) {
        const { recalculateAttendance } = require('../services/attendanceCalculator');
        recalculateAttendance(att, setting, employee);
      }
    }

    const attMap = new Map();
    attendances.forEach(att => {
      attMap.set(att.date, att);
    });

    let totalWorkingDays = 0;
    let presentDays = 0;
    let absentDays = 0;
    let halfDays = 0;
    let lateArrivals = 0;
    let earlyArrivals = 0;
    let lateExits = 0;
    let earlyExits = 0;
    let totalWorkingMinutes = 0;
    let totalOvertimeMinutes = 0;
    const dailyRecords = [];

    // Today's date to avoid marking future days as absent
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    for (let day = 1; day <= daysInMonth; day++) {
      const dateStr = `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const dayDate = new Date(year, monthNum - 1, day);
      const dayOfWeek = dayDate.getDay();
      const isWeeklyOff = (setting.weeklyHolidays || [0]).includes(dayOfWeek);
      const isPublicHoliday = holidayDates.has(dateStr);
      const isFuture = dateStr > todayStr;

      const att = attMap.get(dateStr);
      const hasWorked = att && att.sessions && att.sessions.length > 0;

      let dayStatus = 'Absent';
      let inTime = '--:--';
      let outTime = '--:--';
      let minutesWorked = 0;
      let lateBy = 0;
      let overtime = 0;

      if (!isFuture) {
        if (!isWeeklyOff && !isPublicHoliday) {
          totalWorkingDays++;
        } else if (hasWorked) {
          // Employee worked on a weekend / holiday
          totalWorkingDays++;
        }
      }

      if (hasWorked) {
        inTime = formatTime(att.firstInTime);
        outTime = formatTime(att.lastOutTime);
        minutesWorked = att.totalWorkingMinutes || 0;
        totalWorkingMinutes += minutesWorked;

        if (att.isEarlyIn) {
          earlyArrivals++;
        }

        if (att.isLate) {
          lateArrivals++;
          lateBy = att.lateByMinutes;
        }

        if (att.isLateExit) {
          lateExits++;
        }

        if (att.isEarlyExit) {
          earlyExits++;
        }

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
      } else if (isFuture) {
        dayStatus = '--';
      }

      dailyRecords.push({
        date: dateStr,
        day: dayDate.toLocaleDateString('en-US', { weekday: 'short' }),
        status: dayStatus,
        inTime,
        outTime,
        workingMinutes: minutesWorked,
        workingHours: formatMinutes(minutesWorked),
        isEarlyIn: att && att.isEarlyIn ? true : false,
        earlyBy: att && att.isEarlyIn && att.earlyByMinutes ? `${att.earlyByMinutes}m` : '--',
        lateBy: lateBy > 0 ? `${lateBy}m` : '--',
        isEarlyExit: att && att.isEarlyExit ? true : false,
        earlyExitBy: att && att.isEarlyExit && att.earlyExitMinutes ? `${att.earlyExitMinutes}m` : '--',
        isLateExit: att && att.isLateExit ? true : false,
        lateExitBy: att && att.isLateExit && att.lateExitMinutes ? `${att.lateExitMinutes}m` : '--',
        overtime: overtime > 0 ? `${overtime}m` : '--',
        isManual: att ? (att.isManualCorrection ? 'Yes' : 'No') : 'No'
      });
    }

    const averageWorkingMinutes = (presentDays + halfDays > 0)
      ? Math.round(totalWorkingMinutes / (presentDays + halfDays))
      : 0;

    const monthlyPercentage = totalWorkingDays > 0
      ? Math.min(100, Math.round(((presentDays + halfDays * 0.5) / totalWorkingDays) * 100))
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
        totalWorkingDays,
        presentDays,
        absentDays,
        halfDays,
        lateArrivals,
        earlyArrivals,
        lateExits,
        earlyExits,
        totalWorkingMinutes,
        totalWorkingHours: formatMinutes(totalWorkingMinutes),
        averageWorkingMinutes,
        averageWorkingHours: formatMinutes(averageWorkingMinutes),
        overtimeMinutes: totalOvertimeMinutes,
        overtimeHours: formatMinutes(totalOvertimeMinutes),
        attendancePercentage: monthlyPercentage
      },
      dailyRecords
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate monthly report.', error: error.message });
  }
};

// Company-Wide All Staff Monthly Attendance & Duty Summary Report
exports.getAllStaffMonthlySummary = async (req, res) => {
  try {
    const { month, department, search } = req.query; // month in format 'YYYY-MM'
    if (!month || !month.match(/^\d{4}-\d{2}$/)) {
      return res.status(400).json({ success: false, message: 'Valid month (YYYY-MM) is required.' });
    }

    // Security Check: Staff user can only see their own summary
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

    // Get days in month
    const [year, monthNum] = month.split('-').map(Number);
    const daysInMonth = new Date(year, monthNum, 0).getDate();

    // In-memory calculation for any uncalculated records
    const { recalculateAttendance } = require('../services/attendanceCalculator');
    for (const att of attendances) {
      if (att.sessions && att.sessions.length > 0 && att.sessions[0].outTime && (!att.totalWorkingMinutes || att.totalWorkingMinutes === 0)) {
        recalculateAttendance(att, setting, null);
      }
    }

    // Index attendances by employeeId -> date -> att
    const empAttMap = new Map();
    attendances.forEach(att => {
      const eIdStr = (att.employee?._id || att.employee)?.toString();
      if (!eIdStr) return;
      if (!empAttMap.has(eIdStr)) {
        empAttMap.set(eIdStr, new Map());
      }
      empAttMap.get(eIdStr).set(att.date, att);
    });

    // Today's date to avoid marking future days as absent
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    let totalCompanyDutyMinutes = 0;
    let totalCompanyOvertimeMinutes = 0;
    let totalCompanyPresentDays = 0;
    let totalCompanyAbsentDays = 0;
    let totalCompanyHalfDays = 0;
    let totalCompanyLateDays = 0;

    const staffReports = employees.map(emp => {
      const eIdStr = emp._id.toString();
      const attDatesMap = empAttMap.get(eIdStr) || new Map();
      const expectedHours = emp.customWorkingHours || (emp.gender === 'Female' ? (setting.femaleExpectedWorkingHours || 7) : (setting.maleExpectedWorkingHours || 8));

      let totalWorkingDays = 0;
      let presentDays = 0;
      let absentDays = 0;
      let halfDays = 0;
      let lateDays = 0;
      let earlyArrivals = 0;
      let earlyExits = 0;
      let lateExits = 0;
      let totalWorkingMinutes = 0;
      let totalOvertimeMinutes = 0;
      let holidayDays = 0;
      let weekendDays = 0;

      for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = `${year}-${String(monthNum).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayDate = new Date(year, monthNum - 1, day);
        const dayOfWeek = dayDate.getDay();
        const isWeeklyOff = weeklyHolidays.includes(dayOfWeek);
        const isPublicHoliday = holidayDates.has(dateStr);
        const isFuture = dateStr > todayStr;

        // Skip days before joining if joining date is specified
        if (emp.joiningDate && dateStr < emp.joiningDate) {
          continue;
        }

        const att = attDatesMap.get(dateStr);
        const hasWorked = att && att.sessions && att.sessions.length > 0;

        if (!isFuture) {
          if (!isWeeklyOff && !isPublicHoliday) {
            totalWorkingDays++;
          } else if (hasWorked) {
            totalWorkingDays++;
          }
        }

        if (hasWorked) {
          const minutesWorked = att.totalWorkingMinutes || 0;
          totalWorkingMinutes += minutesWorked;

          if (att.isLate) lateDays++;
          if (att.isEarlyIn) earlyArrivals++;
          if (att.isEarlyExit) earlyExits++;
          if (att.isLateExit) lateExits++;

          if (att.isOvertime) {
            totalOvertimeMinutes += (att.overtimeMinutes || 0);
          }

          if (att.status === 'Half-Day') {
            halfDays++;
          } else {
            presentDays++;
          }
        } else if (att && att.status === 'Absent') {
          absentDays++;
        } else if (att && att.status === 'Holiday') {
          holidayDays++;
        } else if (att && att.status === 'Weekend') {
          weekendDays++;
        } else if (isPublicHoliday) {
          holidayDays++;
        } else if (isWeeklyOff) {
          weekendDays++;
        } else if (!isFuture) {
          absentDays++;
        }
      }

      totalCompanyDutyMinutes += totalWorkingMinutes;
      totalCompanyOvertimeMinutes += totalOvertimeMinutes;
      totalCompanyPresentDays += presentDays;
      totalCompanyAbsentDays += absentDays;
      totalCompanyHalfDays += halfDays;
      totalCompanyLateDays += lateDays;

      const avgDailyMinutes = (presentDays + halfDays > 0)
        ? Math.round(totalWorkingMinutes / (presentDays + halfDays))
        : 0;

      const attendancePercentage = totalWorkingDays > 0
        ? Math.min(100, Math.round(((presentDays + halfDays * 0.5) / totalWorkingDays) * 100))
        : 0;

      return {
        employeeDbId: emp._id,
        employeeId: emp.employeeId,
        fullName: emp.fullName,
        department: emp.department,
        designation: emp.designation,
        gender: emp.gender || 'Male',
        expectedHours,
        totalWorkingDays,
        presentDays,
        absentDays,
        halfDays,
        lateDays,
        holidayDays,
        weekendDays,
        totalWorkingMinutes,
        totalWorkingHours: formatMinutes(totalWorkingMinutes),
        avgDailyMinutes,
        avgDailyHours: formatMinutes(avgDailyMinutes),
        overtimeMinutes: totalOvertimeMinutes,
        overtimeHours: formatMinutes(totalOvertimeMinutes),
        attendancePercentage
      };
    });

    const avgAttendancePercentage = staffReports.length > 0
      ? Math.round(staffReports.reduce((acc, cur) => acc + cur.attendancePercentage, 0) / staffReports.length)
      : 0;

    return res.status(200).json({
      success: true,
      month,
      daysInMonth,
      totalEmployees: staffReports.length,
      companySummary: {
        totalStaff: staffReports.length,
        totalWorkingDaysInMonth: staffReports.length > 0 ? staffReports[0].totalWorkingDays : 0,
        totalCompanyDutyMinutes,
        totalCompanyDutyHours: formatMinutes(totalCompanyDutyMinutes),
        totalCompanyOvertimeMinutes,
        totalCompanyOvertimeHours: formatMinutes(totalCompanyOvertimeMinutes),
        totalPresentDays: totalCompanyPresentDays,
        totalAbsentDays: totalCompanyAbsentDays,
        totalHalfDays: totalCompanyHalfDays,
        totalLateDays: totalCompanyLateDays,
        avgAttendancePercentage
      },
      data: staffReports
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to generate company monthly summary.', error: error.message });
  }
};
