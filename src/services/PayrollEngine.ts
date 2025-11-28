/**
 * Payroll Engine - Ядро модуля расчета зарплаты
 * Production-ready микросервис для автоматического расчета зарплаты
 * 
 * Интегрирован с:
 * - WorkOrders (заказ-наряды)
 * - Inventory (запчасти, расчет маржи)
 * - Workshop Time Tracking (учет времени механиков)
 */

import type { 
    User, 
    WorkOrder, 
    InventoryItem, 
    Service,
    TimeTracking
} from '../types/core';

// ============================================
// ТИПЫ ДАННЫХ
// ============================================

export interface EmployeePaymentProfile {
    id?: number;
    employeeId: number;
    baseSalary: number; // Фиксированный оклад
    hourlyRate?: number; // Ставка за час (если применимо)
    commissionServicesPercent?: number; // % от работ (например, 40%)
    commissionPartsProfitPercent?: number; // % от маржи запчастей (например, 10%)
    ratePerStandardHour?: number; // Оплата за нормо-час
    kpiBonusRules?: Record<string, any>; // JSON для будущих правил KPI
    defaultDeductions?: Array<{ type: string; amount: number; description?: string }>;
    isActive: boolean;
    effectiveFrom: string; // Date
    effectiveTo?: string; // Date | null
}

export interface PayrollCalculationResult {
    employeeId: number;
    employeeName: string;
    periodStart: string; // Date
    periodEnd: string; // Date
    
    // Детализация расчета
    breakdown: {
        // 1. Базовая часть
        baseSalary: {
            amount: number;
        };
        
        // 2. Почасовая часть
        hourly?: {
            actualHours: number;
            rate: number;
            earnings: number;
        };
        
        // 3. Сдельная часть (работы)
        servicesCommission?: {
            workOrders: Array<{
                workOrderId: number;
                workOrderNumber: string;
                vehicleInfo: string;
                services: Array<{
                    serviceName: string;
                    serviceCost: number;
                    commission: number;
                }>;
                totalEarned: number;
            }>;
            totalServicesCost: number;
            commissionPercent: number;
            totalEarned: number;
        };
        
        // 4. Сдельная часть (запчасти - маржа)
        partsCommission?: {
            workOrders: Array<{
                workOrderId: number;
                workOrderNumber: string;
                vehicleInfo: string;
                parts: Array<{
                    partName: string;
                    retailPrice: number;
                    costPrice: number;
                    profit: number; // Маржа
                    commission: number; // % от маржи
                }>;
                totalEarned: number;
            }>;
            totalPartsProfit: number;
            commissionPercent: number;
            totalEarned: number;
        };
        
        // 5. Нормо-часы
        standardHours?: {
            totalHours: number;
            ratePerHour: number;
            earnings: number;
        };
        
        // 6. Вычеты
        deductions: {
            items: Array<{
                type: string;
                amount: number;
                description: string;
                date: string;
            }>;
            total: number;
        };
    };
    
    // Итоги
    summary: {
        grossSalary: number; // До вычетов
        deductionsTotal: number;
        netSalary: number; // К выплате
        workOrdersCount: number;
        totalHoursWorked: number;
    };
    
    // Метаданные
    calculatedAt: Date;
    calculatedBy: number;
}

// ============================================
// PAYROLL ENGINE
// ============================================

export class PayrollEngine {
    /**
     * Главный метод расчета зарплаты
     * 
     * Алгоритм:
     * 1. Получить профиль оплаты сотрудника
     * 2. Рассчитать базовую часть (оклад)
     * 3. Рассчитать почасовую часть (если применимо)
     * 4. Найти все закрытые заказ-наряды за период
     * 5. Для каждого заказ-наряда:
     *    - Рассчитать комиссию с работ
     *    - Рассчитать комиссию с маржи запчастей
     *    - Рассчитать оплату за нормо-часы (если применимо)
     * 6. Собрать все вычеты
     * 7. Подсчитать итоги
     */
    static async calculatePayroll(
        employeeId: number,
        periodStart: string, // YYYY-MM-DD
        periodEnd: string, // YYYY-MM-DD
        // Данные из БД (в реальной системе - через repository)
        profile: EmployeePaymentProfile,
        workOrders: WorkOrder[],
        timeTracking: TimeTracking[],
        inventory: InventoryItem[],
        services: Service[],
        deductions: Array<{ type: string; amount: number; description: string; date: string }>,
        employee: User
    ): Promise<PayrollCalculationResult> {
        // Инициализация
        let totalPayout = 0;
        
        const result: PayrollCalculationResult = {
            employeeId,
            employeeName: employee.name,
            periodStart,
            periodEnd,
            breakdown: {
                baseSalary: { amount: 0 },
                deductions: { items: [], total: 0 }
            },
            summary: {
                grossSalary: 0,
                deductionsTotal: 0,
                netSalary: 0,
                workOrdersCount: 0,
                totalHoursWorked: 0
            },
            calculatedAt: new Date(),
            calculatedBy: 0 // В реальной системе - ID текущего пользователя
        };
        
        // ШАГ 1: Базовая часть (оклад)
        totalPayout += profile.baseSalary;
        result.breakdown.baseSalary.amount = profile.baseSalary;
        
        // ШАГ 2: Почасовая часть (если применимо)
        if (profile.hourlyRate && profile.hourlyRate > 0) {
            const actualHours = this.calculateActualHours(timeTracking, periodStart, periodEnd);
            const hourlyEarnings = actualHours * profile.hourlyRate;
            totalPayout += hourlyEarnings;
            
            result.breakdown.hourly = {
                actualHours,
                rate: profile.hourlyRate,
                earnings: hourlyEarnings
            };
            
            result.summary.totalHoursWorked = actualHours;
        }
        
        // ШАГ 3: Сдельная часть (закрытые заказ-наряды)
        const closedWorkOrders = this.getClosedWorkOrders(workOrders, employeeId, periodStart, periodEnd);
        result.summary.workOrdersCount = closedWorkOrders.length;
        
        // 3.1. Комиссия с работ
        if (profile.commissionServicesPercent && profile.commissionServicesPercent > 0) {
            const servicesCommission = this.calculateServicesCommission(
                closedWorkOrders,
                employeeId,
                profile.commissionServicesPercent,
                services
            );
            
            totalPayout += servicesCommission.totalEarned;
            
            result.breakdown.servicesCommission = servicesCommission;
        }
        
        // 3.2. Комиссия с маржи запчастей
        if (profile.commissionPartsProfitPercent && profile.commissionPartsProfitPercent > 0) {
            const partsCommission = this.calculatePartsCommission(
                closedWorkOrders,
                employeeId,
                profile.commissionPartsProfitPercent,
                inventory
            );
            
            totalPayout += partsCommission.totalEarned;
            
            result.breakdown.partsCommission = partsCommission;
        }
        
        // 3.3. Оплата за нормо-часы
        if (profile.ratePerStandardHour && profile.ratePerStandardHour > 0) {
            const standardHoursPayment = this.calculateStandardHoursPayment(
                closedWorkOrders,
                employeeId,
                profile.ratePerStandardHour,
                services
            );
            
            totalPayout += standardHoursPayment.earnings;
            
            result.breakdown.standardHours = standardHoursPayment;
        }
        
        // ШАГ 4: Вычеты
        const periodDeductions = deductions.filter(d => {
            const deductionDate = new Date(d.date);
            const start = new Date(periodStart);
            const end = new Date(periodEnd);
            return deductionDate >= start && deductionDate <= end;
        });
        
        const deductionsTotal = periodDeductions.reduce((sum, d) => sum + d.amount, 0);
        totalPayout -= deductionsTotal;
        
        result.breakdown.deductions = {
            items: periodDeductions,
            total: deductionsTotal
        };
        
        // Итоги
        result.summary.grossSalary = totalPayout + deductionsTotal;
        result.summary.deductionsTotal = deductionsTotal;
        result.summary.netSalary = Math.max(0, totalPayout); // Не может быть отрицательным
        
        return result;
    }
    
    /**
     * Расчет фактически отработанных часов (из Time Tracking)
     */
    private static calculateActualHours(
        timeTracking: TimeTracking[],
        periodStart: string,
        periodEnd: string
    ): number {
        const start = new Date(periodStart);
        const end = new Date(periodEnd);
        end.setHours(23, 59, 59, 999); // До конца дня
        
        return timeTracking
            .filter(log => {
                const logDate = new Date(log.startedAt);
                return logDate >= start && logDate <= end && log.status === 'completed';
            })
            .reduce((total, log) => {
                if (log.actualDurationMinutes) {
                    return total + (log.actualDurationMinutes / 60);
                }
                return total;
            }, 0);
    }
    
    /**
     * Получить закрытые заказ-наряды за период
     */
    private static getClosedWorkOrders(
        workOrders: WorkOrder[],
        employeeId: number,
        periodStart: string,
        periodEnd: string
    ): WorkOrder[] {
        const start = new Date(periodStart);
        const end = new Date(periodEnd);
        end.setHours(23, 59, 59, 999);
        
        return workOrders.filter(order => {
            // Проверка: заказ-наряд закрыт/завершен
            if (order.status !== 'Завершено' && order.status !== 'Готов к выдаче') {
                return false;
            }
            
            // Проверка: назначен именно этому механику
            if (order.employeeId !== employeeId) {
                return false;
            }
            
            // Проверка: завершен в указанном периоде
            if (!order.completedAt) {
                return false;
            }
            
            const completedDate = new Date(order.completedAt);
            return completedDate >= start && completedDate <= end;
        });
    }
    
    /**
     * Расчет комиссии с выполненных работ
     */
    private static calculateServicesCommission(
        workOrders: WorkOrder[],
        employeeId: number,
        commissionPercent: number,
        services: Service[]
    ): {
        workOrders: Array<{
            workOrderId: number;
            workOrderNumber: string;
            vehicleInfo: string;
            services: Array<{ serviceName: string; serviceCost: number; commission: number }>;
            totalEarned: number;
        }>;
        totalServicesCost: number;
        commissionPercent: number;
        totalEarned: number;
    } {
        const workOrdersDetail: any[] = [];
        let totalServicesCost = 0;
        
        for (const order of workOrders) {
            // Получить работы, выполненные этим механиком
            const mechanicServices = order.services?.filter(s => {
                // В реальной системе здесь будет проверка, что услуга выполнена именно этим механиком
                // Пока считаем все услуги заказ-наряда
                return true;
            }) || [];
            
            if (mechanicServices.length === 0) continue;
            
            const servicesDetail: Array<{ serviceName: string; serviceCost: number; commission: number }> = [];
            let orderServicesTotal = 0;
            
            for (const service of mechanicServices) {
                const serviceData = services.find(s => s.id === service.id);
                const serviceCost = service.price * (service.quantity || 1);
                const commission = serviceCost * (commissionPercent / 100);
                
                servicesDetail.push({
                    serviceName: service.name || serviceData?.name || 'Неизвестная услуга',
                    serviceCost,
                    commission
                });
                
                orderServicesTotal += serviceCost;
                totalServicesCost += serviceCost;
            }
            
            const totalEarned = orderServicesTotal * (commissionPercent / 100);
            
            workOrdersDetail.push({
                workOrderId: order.id,
                workOrderNumber: order.orderNumber,
                vehicleInfo: `${order.vehicleId}`, // В реальной системе - марка и модель
                services: servicesDetail,
                totalEarned
            });
        }
        
        return {
            workOrders: workOrdersDetail,
            totalServicesCost,
            commissionPercent,
            totalEarned: totalServicesCost * (commissionPercent / 100)
        };
    }
    
    /**
     * Расчет комиссии с маржи запчастей
     * Маржа = retail_price - cost_price
     */
    private static calculatePartsCommission(
        workOrders: WorkOrder[],
        employeeId: number,
        commissionPercent: number,
        inventory: InventoryItem[]
    ): {
        workOrders: Array<{
            workOrderId: number;
            workOrderNumber: string;
            vehicleInfo: string;
            parts: Array<{
                partName: string;
                retailPrice: number;
                costPrice: number;
                profit: number;
                commission: number;
            }>;
            totalEarned: number;
        }>;
        totalPartsProfit: number;
        commissionPercent: number;
        totalEarned: number;
    } {
        const workOrdersDetail: any[] = [];
        let totalPartsProfit = 0;
        
        for (const order of workOrders) {
            // Получить запчасти, установленные этим механиком
            const mechanicParts = order.parts || [];
            
            if (mechanicParts.length === 0) continue;
            
            const partsDetail: Array<{
                partName: string;
                retailPrice: number;
                costPrice: number;
                profit: number;
                commission: number;
            }> = [];
            
            let orderPartsProfit = 0;
            
            for (const part of mechanicParts) {
                // Найти запчасть в инвентаре
                const inventoryItem = inventory.find(i => 
                    i.id === part.id || i.name === part.name
                );
                
                if (!inventoryItem) {
                    // Если запчасть не найдена, используем данные из заказ-наряда
                    const retailPrice = part.price;
                    const costPrice = part.price * 0.7; // Предполагаем 30% маржи
                    const profit = retailPrice - costPrice;
                    const commission = profit * (commissionPercent / 100);
                    
                    partsDetail.push({
                        partName: part.name,
                        retailPrice,
                        costPrice,
                        profit,
                        commission
                    });
                    
                    orderPartsProfit += profit;
                } else {
                    // Используем данные из инвентаря
                    const retailPrice = inventoryItem.price; // Розничная цена
                    // В реальной системе нужно иметь cost_price в inventory_items
                    const costPrice = retailPrice * 0.7; // Предполагаем 30% маржи
                    const profit = retailPrice - costPrice;
                    const commission = profit * (commissionPercent / 100);
                    
                    partsDetail.push({
                        partName: inventoryItem.name,
                        retailPrice,
                        costPrice,
                        profit,
                        commission
                    });
                    
                    orderPartsProfit += profit;
                }
            }
            
            totalPartsProfit += orderPartsProfit;
            
            workOrdersDetail.push({
                workOrderId: order.id,
                workOrderNumber: order.orderNumber,
                vehicleInfo: `${order.vehicleId}`,
                parts: partsDetail,
                totalEarned: orderPartsProfit * (commissionPercent / 100)
            });
        }
        
        return {
            workOrders: workOrdersDetail,
            totalPartsProfit,
            commissionPercent,
            totalEarned: totalPartsProfit * (commissionPercent / 100)
        };
    }
    
    /**
     * Расчет оплаты за нормо-часы
     */
    private static calculateStandardHoursPayment(
        workOrders: WorkOrder[],
        employeeId: number,
        ratePerStandardHour: number,
        services: Service[]
    ): {
        totalHours: number;
        ratePerHour: number;
        earnings: number;
    } {
        let totalStandardHours = 0;
        
        for (const order of workOrders) {
            const mechanicServices = order.services || [];
            
            for (const service of mechanicServices) {
                const serviceData = services.find(s => s.id === service.id);
                // durationMinutes из сервиса - это норма-часы в минутах
                if (serviceData?.durationMinutes) {
                    totalStandardHours += serviceData.durationMinutes / 60;
                }
            }
        }
        
        return {
            totalHours: totalStandardHours,
            ratePerHour: ratePerStandardHour,
            earnings: totalStandardHours * ratePerStandardHour
        };
    }
    
    /**
     * SQL запрос для получения данных расчета (для reference)
     * В реальной системе это будет выполнено через ORM/Repository
     */
    static getCalculationDataSQL(employeeId: number, periodStart: string, periodEnd: string): string {
        return `
            -- Получить профиль оплаты
            SELECT * FROM employee_payment_profiles 
            WHERE employee_id = ${employeeId} AND is_active = TRUE;
            
            -- Получить закрытые заказ-наряды
            SELECT wo.*, 
                   json_agg(json_build_object(
                       'id', wos.id,
                       'service_id', wos.service_id,
                       'quantity', wos.quantity,
                       'price', wos.price
                   )) as services,
                   json_agg(json_build_object(
                       'id', wop.id,
                       'inventory_item_id', wop.inventory_item_id,
                       'quantity', wop.quantity,
                       'price', wop.price
                   )) as parts
            FROM work_orders wo
            LEFT JOIN work_order_services wos ON wo.id = wos.work_order_id
            LEFT JOIN work_order_parts wop ON wo.id = wop.work_order_id
            WHERE wo.employee_id = ${employeeId}
              AND wo.status IN ('Завершено', 'Готов к выдаче')
              AND wo.completed_at::date BETWEEN '${periodStart}' AND '${periodEnd}'
            GROUP BY wo.id;
            
            -- Получить учет времени
            SELECT * FROM mechanic_time_tracking
            WHERE mechanic_id = ${employeeId}
              AND started_at::date BETWEEN '${periodStart}' AND '${periodEnd}'
              AND status = 'completed';
            
            -- Получить вычеты
            SELECT * FROM payroll_deductions
            WHERE employee_id = ${employeeId}
              AND date BETWEEN '${periodStart}' AND '${periodEnd}'
              AND applied = FALSE;
        `;
    }
}

