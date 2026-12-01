const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const { verifyToken } = require('../middleware/auth');

router.get('/date-wise', verifyToken, reportController.getDateWiseReport);
router.get('/monthly', verifyToken, reportController.getEmployeeMonthlyReport);
router.get('/all-monthly-summary', verifyToken, reportController.getAllStaffMonthlySummary);

module.exports = router;
