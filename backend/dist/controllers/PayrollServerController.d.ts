/**
 * PayrollServerController
 * REST API контроллеры для зарплатного модуля (серверная версия)
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class PayrollServerController {
    /**
     * GET /api/payroll-server/periods
     * Получить все периоды зарплаты
     */
    static getAllPeriods(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/payroll-server/periods
     * Создать новый период зарплаты
     */
    static createPeriod(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/payroll-server/entries
     * Получить все записи зарплаты
     */
    static getAllEntries(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/payroll-server/entries
     * Создать запись зарплаты
     */
    static createEntry(req: AuthRequest, res: Response): Promise<any>;
    /**
     * PUT /api/payroll-server/entries/:id
     * Обновить запись зарплаты
     */
    static updateEntry(req: AuthRequest, res: Response): Promise<any>;
    /**
     * DELETE /api/payroll-server/entries/:id
     * Удалить запись зарплаты
     */
    static deleteEntry(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/payroll-server/bonuses
     * Получить все бонусы
     */
    static getAllBonuses(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/payroll-server/bonuses
     * Создать бонус
     */
    static createBonus(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/payroll-server/deductions
     * Получить все удержания
     */
    static getAllDeductions(req: AuthRequest, res: Response): Promise<any>;
    /**
     * POST /api/payroll-server/deductions
     * Создать удержание
     */
    static createDeduction(req: AuthRequest, res: Response): Promise<any>;
}
//# sourceMappingURL=PayrollServerController.d.ts.map