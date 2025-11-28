/**
 * Business Metrics Controller
 * Контроллер для получения бизнес-метрик
 */
import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
export declare class BusinessMetricsController {
    /**
     * Получить все бизнес-метрики
     */
    static getAll(req: AuthRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=BusinessMetricsController.d.ts.map