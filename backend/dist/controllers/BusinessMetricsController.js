"use strict";
/**
 * Business Metrics Controller
 * Контроллер для получения бизнес-метрик
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BusinessMetricsController = void 0;
const BusinessMetricsService_1 = require("../services/BusinessMetricsService");
const Logger_1 = require("../utils/Logger");
class BusinessMetricsController {
    /**
     * Получить все бизнес-метрики
     */
    static async getAll(req, res) {
        try {
            const { startDate, endDate } = req.query;
            let metrics;
            if (startDate && endDate) {
                const start = new Date(startDate);
                const end = new Date(endDate);
                metrics = await BusinessMetricsService_1.BusinessMetricsService.getMetricsByPeriod(start, end);
            }
            else {
                metrics = await BusinessMetricsService_1.BusinessMetricsService.getMetrics();
            }
            res.json({
                success: true,
                data: metrics
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении бизнес-метрик:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении бизнес-метрик',
                message: error.message
            });
        }
    }
}
exports.BusinessMetricsController = BusinessMetricsController;
//# sourceMappingURL=BusinessMetricsController.js.map