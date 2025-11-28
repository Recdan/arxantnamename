"use strict";
/**
 * Payroll Routes - Маршруты для модуля зарплаты
 * Полноценная серверная реализация для VPS
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PayrollController_1 = require("../controllers/PayrollController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Employee Payroll Settings
router.post('/settings', auth_1.requireAuth, PayrollController_1.PayrollController.createEmployeeSettings);
router.get('/settings', auth_1.requireAuth, PayrollController_1.PayrollController.getAllEmployeeSettings);
router.get('/settings/:id', auth_1.requireAuth, PayrollController_1.PayrollController.getEmployeeSettingsById);
router.get('/settings/employee/:employeeId', auth_1.requireAuth, PayrollController_1.PayrollController.getEmployeeSettingsByEmployeeId);
router.put('/settings/:id', auth_1.requireAuth, PayrollController_1.PayrollController.updateEmployeeSettings);
router.delete('/settings/:id', auth_1.requireAuth, PayrollController_1.PayrollController.deleteEmployeeSettings);
// Payroll Periods
router.post('/periods', auth_1.requireAuth, PayrollController_1.PayrollController.createPayrollPeriod);
router.get('/periods', auth_1.requireAuth, PayrollController_1.PayrollController.getAllPayrollPeriods);
router.get('/periods/:id', auth_1.requireAuth, PayrollController_1.PayrollController.getPayrollPeriodById);
router.put('/periods/:id', auth_1.requireAuth, PayrollController_1.PayrollController.updatePayrollPeriod);
router.delete('/periods/:id', auth_1.requireAuth, PayrollController_1.PayrollController.deletePayrollPeriod);
// Payroll Entries
router.post('/entries', auth_1.requireAuth, PayrollController_1.PayrollController.createPayrollEntry);
router.get('/entries', auth_1.requireAuth, PayrollController_1.PayrollController.getAllPayrollEntries);
router.get('/entries/:id', auth_1.requireAuth, PayrollController_1.PayrollController.getPayrollEntryById);
router.put('/entries/:id', auth_1.requireAuth, PayrollController_1.PayrollController.updatePayrollEntry);
router.delete('/entries/:id', auth_1.requireAuth, PayrollController_1.PayrollController.deletePayrollEntry);
// Payroll Bonuses
router.post('/bonuses', auth_1.requireAuth, PayrollController_1.PayrollController.createPayrollBonus);
router.get('/bonuses', auth_1.requireAuth, PayrollController_1.PayrollController.getAllPayrollBonuses);
router.get('/bonuses/:id', auth_1.requireAuth, PayrollController_1.PayrollController.getPayrollBonusById);
router.put('/bonuses/:id', auth_1.requireAuth, PayrollController_1.PayrollController.updatePayrollBonus);
router.delete('/bonuses/:id', auth_1.requireAuth, PayrollController_1.PayrollController.deletePayrollBonus);
// Payroll Deductions
router.post('/deductions', auth_1.requireAuth, PayrollController_1.PayrollController.createPayrollDeduction);
router.get('/deductions', auth_1.requireAuth, PayrollController_1.PayrollController.getAllPayrollDeductions);
router.get('/deductions/:id', auth_1.requireAuth, PayrollController_1.PayrollController.getPayrollDeductionById);
router.put('/deductions/:id', auth_1.requireAuth, PayrollController_1.PayrollController.updatePayrollDeduction);
router.delete('/deductions/:id', auth_1.requireAuth, PayrollController_1.PayrollController.deletePayrollDeduction);
// Payroll Calculation
router.post('/calculate', auth_1.requireAuth, PayrollController_1.PayrollController.calculatePayroll);
exports.default = router;
//# sourceMappingURL=payroll.routes.js.map