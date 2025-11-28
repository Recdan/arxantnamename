/**
 * Payroll Routes - Маршруты для модуля зарплаты
 * Полноценная серверная реализация для VPS
 */

import { Router } from 'express';
import { PayrollController } from '../controllers/PayrollController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Employee Payroll Settings
router.post('/settings', requireAuth, PayrollController.createEmployeeSettings);
router.get('/settings', requireAuth, PayrollController.getAllEmployeeSettings);
router.get('/settings/:id', requireAuth, PayrollController.getEmployeeSettingsById);
router.get('/settings/employee/:employeeId', requireAuth, PayrollController.getEmployeeSettingsByEmployeeId);
router.put('/settings/:id', requireAuth, PayrollController.updateEmployeeSettings);
router.delete('/settings/:id', requireAuth, PayrollController.deleteEmployeeSettings);

// Payroll Periods
router.post('/periods', requireAuth, PayrollController.createPayrollPeriod);
router.get('/periods', requireAuth, PayrollController.getAllPayrollPeriods);
router.get('/periods/:id', requireAuth, PayrollController.getPayrollPeriodById);
router.put('/periods/:id', requireAuth, PayrollController.updatePayrollPeriod);
router.delete('/periods/:id', requireAuth, PayrollController.deletePayrollPeriod);

// Payroll Entries
router.post('/entries', requireAuth, PayrollController.createPayrollEntry);
router.get('/entries', requireAuth, PayrollController.getAllPayrollEntries);
router.get('/entries/:id', requireAuth, PayrollController.getPayrollEntryById);
router.put('/entries/:id', requireAuth, PayrollController.updatePayrollEntry);
router.delete('/entries/:id', requireAuth, PayrollController.deletePayrollEntry);

// Payroll Bonuses
router.post('/bonuses', requireAuth, PayrollController.createPayrollBonus);
router.get('/bonuses', requireAuth, PayrollController.getAllPayrollBonuses);
router.get('/bonuses/:id', requireAuth, PayrollController.getPayrollBonusById);
router.put('/bonuses/:id', requireAuth, PayrollController.updatePayrollBonus);
router.delete('/bonuses/:id', requireAuth, PayrollController.deletePayrollBonus);

// Payroll Deductions
router.post('/deductions', requireAuth, PayrollController.createPayrollDeduction);
router.get('/deductions', requireAuth, PayrollController.getAllPayrollDeductions);
router.get('/deductions/:id', requireAuth, PayrollController.getPayrollDeductionById);
router.put('/deductions/:id', requireAuth, PayrollController.updatePayrollDeduction);
router.delete('/deductions/:id', requireAuth, PayrollController.deletePayrollDeduction);

// Payroll Calculation
router.post('/calculate', requireAuth, PayrollController.calculatePayroll);

export default router;