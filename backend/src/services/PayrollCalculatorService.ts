/**
 * PayrollCalculatorService
 * Сервис для расчета заработной платы сотрудников
 * 
 * Основные принципы:
 * - Использует Decimal для всех финансовых расчетов
 * - Идемпотентность: повторный расчет не создает дубликаты
 * - Учитывает только неучтенные продажи и работы
 */

import { Prisma, PayrollPeriodStatus, WorkOrderStatus } from '@prisma/client';
import Decimal from 'decimal.js';
import { validateDateRange } from '../utils/validation';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';
import { 
    PayrollPeriod, 
    PayrollEntry, 
    EmployeeSettings, 
    WorkOrder,
    User 
} from '@prisma/client';

export interface CalculatePayrollRequest {
    startDate: Date;
    endDate: Date;
}

export interface CalculatePayrollResponse {
    payrollPeriod: PayrollPeriod;
    entries: PayrollEntry[];
    totalCalculated: Decimal;
}

export interface EmployeePayrollCalculation {
    employeeId: number;
    employeeName: string;
    baseSalary: Decimal;
    salesBonus: Decimal;
    serviceBonus: Decimal;
    deductions: Decimal;
    totalAmount: Decimal;
    relatedWorkOrders: number[];
}

export class PayrollCalculatorService {
    /**
     * Рассчитать зарплату для всех сотрудников за период
     */
    static async calculatePayrollForPeriod(
        request: CalculatePayrollRequest
    ): Promise<CalculatePayrollResponse> {
        const { startDate, endDate } = request;

        // Валидация дат
        validateDateRange(startDate, endDate);

        // Проверка на пересечение с существующими периодами
        const existingPeriod = await prisma.payrollPeriod.findFirst({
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
                    not: PayrollPeriodStatus.CLOSED
                }
            }
        });

        if (existingPeriod) {
            throw new Error(
                `Период пересекается с существующим периодом #${existingPeriod.id} (${existingPeriod.startDate.toISOString()} - ${existingPeriod.endDate.toISOString()})`
            );
        }

        // Создаем новый период
        const payrollPeriod = await prisma.payrollPeriod.create({
            data: {
                startDate,
                endDate,
                status: PayrollPeriodStatus.DRAFT,
                totalCalculated: new Decimal(0),
                totalPaid: new Decimal(0)
            }
        });

        // Получаем всех активных сотрудников
        const employees = await prisma.user.findMany({
            where: {
                role: 'EMPLOYEE',
                isActive: true
            },
            include: {
                employeeSettings: true
            }
        });

        const entries: PayrollEntry[] = [];
        let totalCalculated = new Decimal(0);

        // Рассчитываем зарплату для каждого сотрудника
        for (const employee of employees) {
            try {
                const calculation = await this.calculateForEmployee(
                    employee,
                    startDate,
                    endDate,
                    payrollPeriod.id
                );

                if (calculation) {
                    entries.push(calculation.entry);
                    totalCalculated = totalCalculated.plus(calculation.totalAmount);
                }
            } catch (error) {
                logger.error(`Ошибка расчета для сотрудника ${employee.id}:`, error);
                // Продолжаем расчет для остальных сотрудников
            }
        }

        // Обновляем период
        const updatedPeriod = await prisma.payrollPeriod.update({
            where: { id: payrollPeriod.id },
            data: {
                status: PayrollPeriodStatus.CALCULATED,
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
    static async calculateForEmployee(
        employee: User & { employeeSettings: EmployeeSettings | null },
        startDate: Date,
        endDate: Date,
        payrollPeriodId: number
    ): Promise<{ entry: PayrollEntry; totalAmount: Decimal; relatedWorkOrders: number[] } | null> {
        // Если у сотрудника нет настроек, пропускаем
        if (!employee.employeeSettings) {
            logger.warn(`Сотрудник ${employee.id} не имеет настроек зарплаты`);
            return null;
        }

        const settings = employee.employeeSettings;

        // Шаг 1: Расчет оклада
        const baseSalary = await this.calculateBaseSalary(
            employee.id,
            settings.baseSalary,
            startDate,
            endDate
        );

        // Шаг 2: Расчет бонуса за продажи (от ПРИБЫЛИ)
        const salesCalculation = await this.calculateSalesBonus(
            employee.id,
            settings.salesCommissionRate,
            startDate,
            endDate,
            payrollPeriodId
        );

        // Шаг 3: Расчет бонуса за работы
        const serviceCalculation = await this.calculateServiceBonus(
            employee.id,
            settings.serviceCommissionRate,
            startDate,
            endDate,
            payrollPeriodId
        );

        // Объединяем все связанные заказ-наряды
        const relatedWorkOrders = [
            ...salesCalculation.workOrderIds,
            ...serviceCalculation.workOrderIds
        ];

        // Получаем удержания (если есть отдельная таблица для удержаний)
        // Пока используем 0, можно добавить отдельную таблицу Deductions
        const deductions = new Decimal(0);

        // Итого
        const totalAmount = baseSalary
            .plus(salesCalculation.bonus)
            .plus(serviceCalculation.bonus)
            .minus(deductions);

        // Создаем запись расчетного листа
        const entry = await prisma.payrollEntry.create({
            data: {
                payrollPeriodId,
                employeeId: employee.id,
                baseSalaryPart: baseSalary,
                salesBonus: salesCalculation.bonus,
                serviceBonus: serviceCalculation.bonus,
                deductions: deductions,
                totalAmount: totalAmount.greaterThan(0) ? totalAmount : new Decimal(0),
                isPaid: false
            }
        });

        // Связываем заказ-наряды с расчетным листом
        if (relatedWorkOrders.length > 0) {
            await prisma.payrollWorkRelation.createMany({
                data: relatedWorkOrders.map((workOrderId: any) => ({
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
    private static async calculateBaseSalary(
        employeeId: number,
        monthlySalary: Decimal,
        startDate: Date,
        endDate: Date
    ): Promise<Decimal> {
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
    private static async calculateSalesBonus(
        employeeId: number,
        commissionRate: Decimal,
        startDate: Date,
        endDate: Date,
        payrollPeriodId: number
    ): Promise<{ bonus: Decimal; workOrderIds: number[] }> {
        // Находим все завершенные заказ-наряды сотрудника за период
        // которые еще не были учтены в других расчетных листах
        const workOrders = await prisma.workOrder.findMany({
            where: {
                employeeId,
                status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.UNPAID] }, // "Не оплачен" приравнивается к "Завершено" для расчетов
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
                                status: { not: PayrollPeriodStatus.CLOSED }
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

        let totalBonus = new Decimal(0);
        const workOrderIds: number[] = [];

        for (const workOrder of workOrders) {
            let orderProfit = new Decimal(0);

            // Рассчитываем прибыль от всех запчастей в заказ-наряде
            for (const part of workOrder.parts) {
                // Прибыль = (цена продажи - себестоимость) * количество
                const profitPerUnit = new Decimal(part.sellingPrice)
                    .minus(new Decimal(part.costPrice || 0));
                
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
    private static async calculateServiceBonus(
        employeeId: number,
        commissionRate: Decimal,
        startDate: Date,
        endDate: Date,
        payrollPeriodId: number
    ): Promise<{ bonus: Decimal; workOrderIds: number[] }> {
        // Находим все завершенные заказ-наряды сотрудника за период
        const workOrders = await prisma.workOrder.findMany({
            where: {
                employeeId,
                status: { in: [WorkOrderStatus.COMPLETED, WorkOrderStatus.UNPAID] }, // "Не оплачен" приравнивается к "Завершено" для расчетов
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
                                status: { not: PayrollPeriodStatus.CLOSED }
                            }
                        }
                    }
                }
            },
            include: {
                services: true
            }
        });

        let totalBonus = new Decimal(0);
        const workOrderIds: number[] = [];

        for (const workOrder of workOrders) {
            let orderServiceCost = new Decimal(0);

            // Суммируем стоимость всех выполненных услуг
            for (const service of workOrder.services) {
                const serviceTotal = new Decimal(service.price)
                    .times(service.quantity)
                    .times(service.coefficient)
                    .minus(new Decimal(service.discount || 0));
                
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
    private static calculateWorkingDays(startDate: Date, endDate: Date): number {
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
    static async markEntryAsPaid(
        payrollEntryId: number,
        paymentDate: Date
    ): Promise<PayrollEntry> {
        const entry = await prisma.payrollEntry.findUnique({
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
        const updatedEntry = await prisma.payrollEntry.update({
            where: { id: payrollEntryId },
            data: {
                isPaid: true,
                paymentDate
            }
        });

        // Обновляем общую сумму выплат в периоде
        const period = await prisma.payrollPeriod.findUnique({
            where: { id: entry.payrollPeriodId },
            include: { entries: true }
        });

        if (period) {
            const totalPaid = period.entries
                .filter((e: any) => e.isPaid)
                .reduce((sum: Decimal, e: any) => sum.plus(new Decimal(e.totalAmount)), new Decimal(0));

            await prisma.payrollPeriod.update({
                where: { id: entry.payrollPeriodId },
                data: {
                    totalPaid,
                    status: totalPaid.equals(period.totalCalculated) 
                        ? PayrollPeriodStatus.PAID 
                        : PayrollPeriodStatus.CALCULATED
                }
            });
        }

        return updatedEntry;
    }
}

