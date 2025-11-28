/**
 * Predictive Maintenance Service
 * Предиктивная аналитика для расчета следующего ТО
 * 
 * Реализует Модуль 5.2:
 * - Расчет следующего ТО на основе истории и пробега
 * - Автоматические рекомендации
 * - Прогноз даты следующего обслуживания
 */

import type { Vehicle, WorkOrder, Service } from '../types/core';

export interface MaintenanceRecommendation {
    vehicleId: number;
    serviceId?: number;
    serviceName: string;
    recommendedMileage: number;
    recommendedDate: Date;
    reason: string;
    priority: 'low' | 'medium' | 'high' | 'critical';
    currentMileage: number;
    daysUntil: number;
}

export interface ServiceInterval {
    serviceId: number;
    serviceName: string;
    mileageInterval: number; // Интервал в км (например, 15000 для замены масла)
    timeIntervalDays?: number; // Интервал во времени (например, 365 дней)
    priority: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Стандартные интервалы обслуживания (в км)
 */
const STANDARD_SERVICE_INTERVALS: ServiceInterval[] = [
    { serviceId: 1, serviceName: 'Замена масла ДВС', mileageInterval: 15000, timeIntervalDays: 365, priority: 'high' },
    { serviceId: 2, serviceName: 'Замена воздушного фильтра', mileageInterval: 30000, priority: 'medium' },
    { serviceId: 3, serviceName: 'Замена салонного фильтра', mileageInterval: 20000, priority: 'low' },
    { serviceId: 4, serviceName: 'Замена тормозной жидкости', mileageInterval: 60000, timeIntervalDays: 730, priority: 'high' },
    { serviceId: 5, serviceName: 'Замена ремня ГРМ', mileageInterval: 100000, priority: 'critical' },
    { serviceId: 6, serviceName: 'Замена свечей зажигания', mileageInterval: 60000, priority: 'medium' },
    { serviceId: 7, serviceName: 'Диагностика подвески', mileageInterval: 30000, priority: 'medium' },
    { serviceId: 8, serviceName: 'Замена охлаждающей жидкости', mileageInterval: 60000, timeIntervalDays: 1095, priority: 'high' },
    { serviceId: 9, serviceName: 'Техническое обслуживание', mileageInterval: 15000, priority: 'high' },
];

export class PredictiveMaintenanceService {
    /**
     * Алгоритм предиктивного расчета следующего ТО
     * 
     * Шаг 1: Получить историю обслуживания автомобиля
     * Шаг 2: Рассчитать средний пробег в месяц
     * Шаг 3: Для каждой услуги определить:
     *        - Когда она была последний раз выполнена
     *        - На каком пробеге должна быть следующая
     *        - На какую дату примерно придется этот пробег
     * Шаг 4: Рассчитать рекомендации с приоритетами
     * Шаг 5: Вернуть список рекомендаций
     */
    static calculateNextMaintenance(
        vehicle: Vehicle,
        workOrdersHistory: WorkOrder[],
        services: Service[],
        customIntervals?: ServiceInterval[]
    ): MaintenanceRecommendation[] {
        const recommendations: MaintenanceRecommendation[] = [];
        
        // Шаг 1-2: Рассчитать средний пробег в месяц
        const avgMonthlyMileage = this.calculateAverageMonthlyMileage(vehicle, workOrdersHistory);
        
        // Шаг 3-4: Для каждой стандартной услуги рассчитать рекомендацию
        const intervals = customIntervals || STANDARD_SERVICE_INTERVALS;
        
        for (const interval of intervals) {
            // Найти последнее выполнение этой услуги
            const lastService = this.findLastServiceExecution(
                interval.serviceId,
                workOrdersHistory
            );
            
            // Рассчитать следующий пробег
            const lastMileage = lastService?.mileage || vehicle.mileage || 0;
            const nextMileage = lastMileage + interval.mileageInterval;
            
            // Рассчитать дату
            let recommendedDate: Date;
            let daysUntil: number;
            
            if (interval.timeIntervalDays && lastService?.completedAt) {
                // Приоритет времени (например, антифриз - раз в 3 года независимо от пробега)
                const lastDate = new Date(lastService.completedAt);
                recommendedDate = new Date(lastDate);
                recommendedDate.setDate(recommendedDate.getDate() + interval.timeIntervalDays);
                daysUntil = Math.ceil((recommendedDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
            } else {
                // Приоритет пробега
                const currentMileage = vehicle.mileage || 0;
                const mileageLeft = nextMileage - currentMileage;
                
                if (mileageLeft <= 0) {
                    // Уже просрочено!
                    recommendedDate = new Date();
                    daysUntil = 0;
                } else if (avgMonthlyMileage > 0) {
                    const monthsUntil = mileageLeft / avgMonthlyMileage;
                    recommendedDate = new Date();
                    recommendedDate.setMonth(recommendedDate.getMonth() + monthsUntil);
                    daysUntil = Math.ceil(monthsUntil * 30);
                } else {
                    // Нет данных о пробеге, используем только пробег
                    recommendedDate = new Date();
                    daysUntil = 999;
                }
            }
            
            // Определить приоритет
            let priority = interval.priority;
            if (daysUntil <= 14) {
                priority = 'critical';
            } else if (daysUntil <= 30) {
                priority = priority === 'low' ? 'medium' : priority;
            }
            
            // Сформировать причину
            const reason = this.generateReason(
                interval.serviceName,
                lastService,
                nextMileage,
                daysUntil
            );
            
            recommendations.push({
                vehicleId: vehicle.id,
                serviceId: interval.serviceId,
                serviceName: interval.serviceName,
                recommendedMileage: nextMileage,
                recommendedDate,
                reason,
                priority,
                currentMileage: vehicle.mileage || 0,
                daysUntil
            });
        }
        
        // Сортировка: сначала критические, потом по дате
        recommendations.sort((a, b) => {
            const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
            if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
                return priorityOrder[a.priority] - priorityOrder[b.priority];
            }
            return a.daysUntil - b.daysUntil;
        });
        
        return recommendations;
    }
    
    /**
     * Рассчитать средний месячный пробег
     */
    private static calculateAverageMonthlyMileage(
        vehicle: Vehicle,
        workOrdersHistory: WorkOrder[]
    ): number {
        if (workOrdersHistory.length < 2) {
            return 0; // Недостаточно данных
        }
        
        // Сортировать по дате
        const sortedOrders = [...workOrdersHistory]
            .filter(wo => wo.mileage && wo.completedAt)
            .sort((a, b) => {
                const dateA = new Date(a.completedAt || 0).getTime();
                const dateB = new Date(b.completedAt || 0).getTime();
                return dateA - dateB;
            });
        
        if (sortedOrders.length < 2) {
            return 0;
        }
        
        // Взять первый и последний заказ
        const firstOrder = sortedOrders[0];
        const lastOrder = sortedOrders[sortedOrders.length - 1];
        
        const mileageDiff = (lastOrder.mileage || 0) - (firstOrder.mileage || 0);
        const dateDiff = new Date(lastOrder.completedAt!).getTime() - 
                        new Date(firstOrder.completedAt!).getTime();
        const monthsDiff = dateDiff / (1000 * 60 * 60 * 24 * 30);
        
        if (monthsDiff <= 0) {
            return 0;
        }
        
        return mileageDiff / monthsDiff;
    }
    
    /**
     * Найти последнее выполнение услуги
     */
    private static findLastServiceExecution(
        serviceId: number,
        workOrdersHistory: WorkOrder[]
    ): { mileage: number; completedAt: string } | null {
        for (const order of workOrdersHistory) {
            if (!order.completedAt) continue;
            
            const hasService = order.services?.some(s => s.id === serviceId);
            if (hasService) {
                return {
                    mileage: order.mileage || 0,
                    completedAt: order.completedAt
                };
            }
        }
        
        return null;
    }
    
    /**
     * Генерация причины рекомендации
     */
    private static generateReason(
        serviceName: string,
        lastService: { mileage: number; completedAt: string } | null,
        nextMileage: number,
        daysUntil: number
    ): string {
        if (!lastService) {
            return `Рекомендуется ${serviceName} на пробеге ${nextMileage.toLocaleString()} км. Услуга еще не выполнялась.`;
        }
        
        if (daysUntil <= 0) {
            return `Требуется срочное ${serviceName}! Последнее обслуживание было на пробеге ${lastService.mileage.toLocaleString()} км.`;
        }
        
        if (daysUntil <= 14) {
            return `Рекомендуется ${serviceName} в ближайшие ${daysUntil} дней. Последнее обслуживание было на пробеге ${lastService.mileage.toLocaleString()} км, следующее на ${nextMileage.toLocaleString()} км.`;
        }
        
        return `Рекомендуется ${serviceName} через ${Math.ceil(daysUntil / 30)} месяцев (на пробеге ${nextMileage.toLocaleString()} км).`;
    }
    
    /**
     * Получить рекомендации для отправки клиенту (за 2 недели до ТО)
     */
    static getUpcomingRecommendations(
        recommendations: MaintenanceRecommendation[],
        daysAhead: number = 14
    ): MaintenanceRecommendation[] {
        return recommendations.filter(rec => 
            rec.daysUntil <= daysAhead && 
            rec.daysUntil >= 0 &&
            rec.priority !== 'low'
        );
    }
    
    /**
     * Автоматическое формирование корзины для следующего ТО
     */
    static generateServiceCart(
        recommendation: MaintenanceRecommendation,
        services: Service[],
        servicePartsRequirements: Array<{ serviceId: number; inventoryItemId?: number; partName: string; quantity: number }>
    ): {
        serviceId: number;
        serviceName: string;
        price: number;
        requiredParts: Array<{ name: string; quantity: number }>;
    } {
        const service = services.find(s => s.id === recommendation.serviceId);
        if (!service) {
            throw new Error(`Услуга с ID ${recommendation.serviceId} не найдена`);
        }
        
        const requiredParts = servicePartsRequirements
            .filter(r => r.serviceId === recommendation.serviceId)
            .map(r => ({
                name: r.partName,
                quantity: r.quantity
            }));
        
        return {
            serviceId: service.id,
            serviceName: service.name,
            price: service.price,
            requiredParts
        };
    }
}

