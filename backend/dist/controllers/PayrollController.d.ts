import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class PayrollController {
    static createEmployeeSettings(req: AuthRequest, res: Response): Promise<void>;
    static getAllEmployeeSettings(req: AuthRequest, res: Response): Promise<void>;
    static getEmployeeSettingsById(req: AuthRequest, res: Response): Promise<any>;
    static getEmployeeSettingsByEmployeeId(req: AuthRequest, res: Response): Promise<any>;
    static updateEmployeeSettings(req: AuthRequest, res: Response): Promise<void>;
    static deleteEmployeeSettings(req: AuthRequest, res: Response): Promise<void>;
    static createPayrollPeriod(req: AuthRequest, res: Response): Promise<void>;
    static getAllPayrollPeriods(req: AuthRequest, res: Response): Promise<void>;
    static getPayrollPeriodById(req: AuthRequest, res: Response): Promise<any>;
    static updatePayrollPeriod(req: AuthRequest, res: Response): Promise<void>;
    static deletePayrollPeriod(req: AuthRequest, res: Response): Promise<void>;
    static createPayrollEntry(req: AuthRequest, res: Response): Promise<void>;
    static getAllPayrollEntries(req: AuthRequest, res: Response): Promise<void>;
    static getPayrollEntryById(req: AuthRequest, res: Response): Promise<any>;
    static updatePayrollEntry(req: AuthRequest, res: Response): Promise<void>;
    static deletePayrollEntry(req: AuthRequest, res: Response): Promise<void>;
    static createPayrollBonus(req: AuthRequest, res: Response): Promise<void>;
    static getAllPayrollBonuses(req: AuthRequest, res: Response): Promise<void>;
    static getPayrollBonusById(req: AuthRequest, res: Response): Promise<any>;
    static updatePayrollBonus(req: AuthRequest, res: Response): Promise<void>;
    static deletePayrollBonus(req: AuthRequest, res: Response): Promise<void>;
    static createPayrollDeduction(req: AuthRequest, res: Response): Promise<void>;
    static getAllPayrollDeductions(req: AuthRequest, res: Response): Promise<void>;
    static getPayrollDeductionById(req: AuthRequest, res: Response): Promise<any>;
    static updatePayrollDeduction(req: AuthRequest, res: Response): Promise<void>;
    static deletePayrollDeduction(req: AuthRequest, res: Response): Promise<void>;
    static calculatePayroll(req: AuthRequest, res: Response): Promise<any>;
}
//# sourceMappingURL=PayrollController.d.ts.map