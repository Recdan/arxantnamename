/**
 * ActivityLogController
 * Контроллер для работы с логами активности
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class ActivityLogController {
    /**
     * GET /api/activity-logs
     * Получить список логов активности с фильтрацией и пагинацией
     */
    static getAll(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/activity-logs/:id
     * Получить детальную информацию о логе
     */
    static getById(req: AuthRequest, res: Response): Promise<any>;
    /**
     * GET /api/activity-logs/stats
     * Получить статистику по логам
     */
    static getStats(req: AuthRequest, res: Response): Promise<any>;
}
//# sourceMappingURL=ActivityLogController.d.ts.map