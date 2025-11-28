/**
 * Business Metrics Controller
 * Контроллер для получения бизнес-метрик
 */

import { Request, Response } from 'express';
import { BusinessMetricsService } from '../services/BusinessMetricsService';
import { logger } from '../utils/Logger';
import { AuthRequest } from '../middleware/auth';

export class BusinessMetricsController {
    /**
     * Получить все бизнес-метрики
     */
    static async getAll(req: AuthRequest, res: Response): Promise<void> {
        try {
            const { startDate, endDate } = req.query;
            
            let metrics;
            if (startDate && endDate) {
                const start = new Date(startDate as string);
                const end = new Date(endDate as string);
                metrics = await BusinessMetricsService.getMetricsByPeriod(start, end);
            } else {
                metrics = await BusinessMetricsService.getMetrics();
            }
            
            res.json({
                success: true,
                data: metrics
            });
        } catch (error: any) {
            logger.error('Ошибка при получении бизнес-метрик:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении бизнес-метрик',
                message: error.message
            });
        }
    }
}

