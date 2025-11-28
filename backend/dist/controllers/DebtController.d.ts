/**
 * Debt Controller
 * Контроллер для работы с задолженностями
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class DebtController {
    /**
     * Получить все задолженности
     */
    static getAll(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Получить статистику по задолженностям
     */
    static getStatistics(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Отправить напоминание вручную
     */
    static sendReminder(req: AuthRequest, res: Response): Promise<void>;
    /**
     * Отправить напоминания для всех задолженностей
     */
    static sendAllReminders(req: AuthRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=DebtController.d.ts.map