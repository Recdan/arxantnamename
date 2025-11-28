"use strict";
/**
 * PayrollCalculatorService
 * Сервис для расчета заработной платы сотрудников
 *
 * Основные принципы:
 * - Использует Decimal для всех финансовых расчетов
 * - Идемпотентность: повторный расчет не создает дубликаты
 * - Учитывает только неучтенные продажи и работы
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PayrollCalculatorService = void 0;
const client_1 = require("@prisma/client");
const decimal_js_1 = __importDefault(require("decimal.js"));
const validation_1 = require("../utils/validation");
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class PayrollCalculatorService {
    /**
     * Рассчитать зарплату для всех сотрудников за период
     */
    static async calculatePayrollForPeriod(request) {
        const { startDate, endDate } = request;
        // Валидация дат
        (0, validation_1.validateDateRange)(startDate, endDate);
        // Проверка на пересечение с существующими периодами
        const existingPeriod = await prisma_1.prisma.payrollPeriod.findFirst({
            where: {
                OR: [
                    {
                        AND: [
                            { startDate: { lte: startDate } },
                            { endDate: { gte: startDate } }
                        ]
                    },
                    {
                        AND: [
                            { startDate: { lte: endDate } },
                            { endDate: { gte: endDate } }
                        ]
                    },
                    {
                        AND: [
                            { startDate: { gte: startDate } },
                            { endDate: { lte: endDate } }
                        ]
                    }
                ],
                status: {
                    not: client_1.PayrollPeriodStatus.CLOSED
                }
            }
        });
        if (existingPeriod) {
            throw new Error(`Период пересекается с существующим периодом #${existingPeriod.id} (${existingPeriod.startDate.toISOString()} - ${existingPeriod.endDate.toISOString()})`);
        }
        // Создаем новый период
        const payrollPeriod = await prisma_1.prisma.payrollPeriod.create({
            data: {
                startDate,
                endDate,
                status: client_1.PayrollPeriodStatus.DRAFT,
                totalCalculated: new decimal_js_1.default(0),
                totalPaid: new decimal_js_1.default(0)
            }
        });
        // Получаем всех активных сотрудников
        const employees = await prisma_1.prisma.user.findMany({
            where: {
                role: 'EMPLOYEE',
                isActive: true
            },
            include: {
                employeeSettings: true
            }
        });
        const entries = [];
        let totalCalculated = new decimal_js_1.default(0);
        // Рассчитываем зарплату для каждого сотрудника
        for (const employee of employees) {
            try {
                const calculation = await this.calculateForEmployee(employee, startDate, endDate, payrollPeriod.id);
                if (calculation) {
                    entries.push(calculation.entry);
                    totalCalculated = totalCalculated.plus(calculation.totalAmount);
                }
            }
            catch (error) {
                Logger_1.logger.error(`Ошибка расчета для сотрудника ${employee.id}:`, error);
                // Продолжаем расчет для остальных сотрудников
            }
        }
        // Обновляем период
        const updatedPeriod = await prisma_1.prisma.payrollPeriod.update({
            where: { id: payrollPeriod.id },
            data: {
                status: client_1.PayrollPeriodStatus.CALCULATED,
                totalCalculated
            },
            include: {
                entries: {
                    include: {
                        employee: true
                    }
                }
            }
        });
        return {
            payrollPeriod: updatedPeriod,
            entries,
            totalCalculated
        };
    }
    /**
     * Рассчитать зарплату для одного сотрудника
     */
    static async calculateForEmployee(employee, startDate, endDate, payrollPeriodId) {
        // Если у сотрудника нет настроек, пропускаем
        if (!employee.employeeSettings) {
            Logger_1.logger.warn(`Сотрудник ${employee.id} не имеет настроек зарплаты`);
            return null;
        }
        const settings = employee.employeeSettings;
        // Шаг 1: Расчет оклада
        const baseSalary = await this.calculateBaseSalary(employee.id, settings.baseSalary, startDate, endDate);
        // Шаг 2: Расчет бонуса за продажи (от ПРИБЫЛИ)
        const salesCalculation = await this.calculateSalesBonus(employee.id, settings.salesCommissionRate, startDate, endDate, payrollPeriodId);
        // Шаг 3: Расчет бонуса за работы
        const serviceCalculation = await this.calculateServiceBonus(employee.id, settings.serviceCommissionRate, startDate, endDate, payrollPeriodId);
        // Объединяем все связанные заказ-наряды
        const relatedWorkOrders = [
            ...salesCalculation.workOrderIds,
            ...serviceCalculation.workOrderIds
        ];
        // Получаем удержания (если есть отдельная таблица для удержаний)
        // Пока используем 0, можно добавить отдельную таблицу Deductions
        const deductions = new decimal_js_1.default(0);
        // Итого
        const totalAmount = baseSalary
            .plus(salesCalculation.bonus)
            .plus(serviceCalculation.bonus)
            .minus(deductions);
        // Создаем запись расчетного листа
        const entry = await prisma_1.prisma.payrollEntry.create({
            data: {
                payrollPeriodId,
                employeeId: employee.id,
                baseSalaryPart: baseSalary,
                salesBonus: salesCalculation.bonus,
                serviceBonus: serviceCalculation.bonus,
                deductions: deductions,
                totalAmount: totalAmount.greaterThan(0) ? totalAmount : new decimal_js_1.default(0),
                isPaid: false
            }
        });
        // Связываем заказ-наряды с расчетным листом
        if (relatedWorkOrders.length > 0) {
            await prisma_1.prisma.payrollWorkRelation.createMany({
                data: relatedWorkOrders.map((workOrderId) => ({
                    payrollEntryId: entry.id,
                    workOrderId
                })),
                skipDuplicates: true
            });
        }
        return {
            entry,
            totalAmount,
            relatedWorkOrders
        };
    }
    /**
     * Расчет оклада за период
     */
    static async calculateBaseSalary(employeeId, monthlySalary, startDate, endDate) {
        // Рассчитываем количество рабочих дней в периоде
        const workingDays = this.calculateWorkingDays(startDate, endDate);
        // Предполагаем, что в месяце 22 рабочих дня
        const daysInMonth = 22;
        const dailySalary = monthlySalary.dividedBy(daysInMonth);
        return dailySalary.times(workingDays);
    }
    /**
     * Расчет бонуса за продажи товаров (от ПРИБЫЛИ)
     */
    static async calculateSalesBonus(employeeId, commissionRate, startDate, endDate, payrollPeriodId) {
        // Находим все завершенные заказ-наряды сотрудника за период
        // которые еще не были учтены в других расчетных листах
        const workOrders = await prisma_1.prisma.workOrder.findMany({
            where: {
                employeeId,
                status: { in: [client_1.WorkOrderStatus.COMPLETED, client_1.WorkOrderStatus.UNPAID] }, // "Не оплачен" приравнивается к "Завершено" для расчетов
                completedAt: {
                    gte: startDate,
                    lte: endDate
                },
                // Исключаем уже учтенные заказ-наряды
                payrollWorkRelations: {
                    none: {
                        payrollEntry: {
                            payrollPeriod: {
                                id: { not: payrollPeriodId },
                                status: { not: client_1.PayrollPeriodStatus.CLOSED }
                            }
                        }
                    }
                }
            },
            include: {
                parts: {
                    include: {
                        inventoryItem: true
                    }
                }
            }
        });
        let totalBonus = new decimal_js_1.default(0);
        const workOrderIds = [];
        for (const workOrder of workOrders) {
            let orderProfit = new decimal_js_1.default(0);
            // Рассчитываем прибыль от всех запчастей в заказ-наряде
            for (const part of workOrder.parts) {
                // Прибыль = (цена продажи - себестоимость) * количество
                const profitPerUnit = new decimal_js_1.default(part.sellingPrice)
                    .minus(new decimal_js_1.default(part.costPrice || 0));
                const profit = profitPerUnit.times(part.quantity);
                orderProfit = orderProfit.plus(profit);
            }
            // Бонус = прибыль * процент комиссии
            const bonusForOrder = orderProfit.times(commissionRate);
            totalBonus = totalBonus.plus(bonusForOrder);
            workOrderIds.push(workOrder.id);
        }
        return {
            bonus: totalBonus,
            workOrderIds
        };
    }
    /**
     * Расчет бонуса за выполненные работы
     */
    static async calculateServiceBonus(employeeId, commissionRate, startDate, endDate, payrollPeriodId) {
        // Находим все завершенные заказ-наряды сотрудника за период
        const workOrders = await prisma_1.prisma.workOrder.findMany({
            where: {
                employeeId,
                status: { in: [client_1.WorkOrderStatus.COMPLETED, client_1.WorkOrderStatus.UNPAID] }, // "Не оплачен" приравнивается к "Завершено" для расчетов
                completedAt: {
                    gte: startDate,
                    lte: endDate
                },
                // Исключаем уже учтенные заказ-наряды
                payrollWorkRelations: {
                    none: {
                        payrollEntry: {
                            payrollPeriod: {
                                id: { not: payrollPeriodId },
                                status: { not: client_1.PayrollPeriodStatus.CLOSED }
                            }
                        }
                    }
                }
            },
            include: {
                services: true
            }
        });
        let totalBonus = new decimal_js_1.default(0);
        const workOrderIds = [];
        for (const workOrder of workOrders) {
            let orderServiceCost = new decimal_js_1.default(0);
            // Суммируем стоимость всех выполненных услуг
            for (const service of workOrder.services) {
                const serviceTotal = new decimal_js_1.default(service.price)
                    .times(service.quantity)
                    .times(service.coefficient)
                    .minus(new decimal_js_1.default(service.discount || 0));
                orderServiceCost = orderServiceCost.plus(serviceTotal);
            }
            // Бонус = стоимость работ * процент комиссии
            const bonusForOrder = orderServiceCost.times(commissionRate);
            totalBonus = totalBonus.plus(bonusForOrder);
            workOrderIds.push(workOrder.id);
        }
        return {
            bonus: totalBonus,
            workOrderIds
        };
    }
    /**
     * Подсчет рабочих дней (исключая выходные)
     */
    static calculateWorkingDays(startDate, endDate) {
        let days = 0;
        const current = new Date(startDate);
        while (current <= endDate) {
            const dayOfWeek = current.getDay();
            // 0 = воскресенье, 6 = суббота
            if (dayOfWeek !== 0 && dayOfWeek !== 6) {
                days++;
            }
            current.setDate(current.getDate() + 1);
        }
        return days;
    }
    /**
     * Отметить расчетный лист как оплаченный
     */
    static async markEntryAsPaid(payrollEntryId, paymentDate) {
        const entry = await prisma_1.prisma.payrollEntry.findUnique({
            where: { id: payrollEntryId },
            include: { payrollPeriod: true }
        });
        if (!entry) {
            throw new Error(`Расчетный лист #${payrollEntryId} не найден`);
        }
        if (entry.isPaid) {
            throw new Error(`Расчетный лист #${payrollEntryId} уже оплачен`);
        }
        // Обновляем запись
        const updatedEntry = await prisma_1.prisma.payrollEntry.update({
            where: { id: payrollEntryId },
            data: {
                isPaid: true,
                paymentDate
            }
        });
        // Обновляем общую сумму выплат в периоде
        const period = await prisma_1.prisma.payrollPeriod.findUnique({
            where: { id: entry.payrollPeriodId },
            include: { entries: true }
        });
        if (period) {
            const totalPaid = period.entries
                .filter((e) => e.isPaid)
                .reduce((sum, e) => sum.plus(new decimal_js_1.default(e.totalAmount)), new decimal_js_1.default(0));
            await prisma_1.prisma.payrollPeriod.update({
                where: { id: entry.payrollPeriodId },
                data: {
                    totalPaid,
                    status: totalPaid.equals(period.totalCalculated)
                        ? client_1.PayrollPeriodStatus.PAID
                        : client_1.PayrollPeriodStatus.CALCULATED
                }
            });
        }
        return updatedEntry;
    }
}
exports.PayrollCalculatorService = PayrollCalculatorService;
//# sourceMappingURL=PayrollCalculatorService.js.map