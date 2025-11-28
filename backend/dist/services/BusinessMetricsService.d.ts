/**
 * Business Metrics Service
 * Сервис для расчета бизнес-метрик
 */
export interface BusinessMetrics {
    ordersCount: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    averageCheck: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    conversion: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    revenue: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    ordersByStatus: {
        NEW: number;
        IN_PROGRESS: number;
        AWAITING_PARTS: number;
        READY_FOR_PICKUP: number;
        COMPLETED: number;
        UNPAID: number;
        CANCELLED: number;
    };
}
export declare class BusinessMetricsService {
    /**
     * Получить все бизнес-метрики
     */
    static getMetrics(startDate?: Date, endDate?: Date): Promise<BusinessMetrics>;
    /**
     * Получить метрики за период
     */
    static getMetricsByPeriod(startDate: Date, endDate: Date): Promise<BusinessMetrics>;
}
//# sourceMappingURL=BusinessMetricsService.d.ts.map