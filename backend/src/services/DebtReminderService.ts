/**
 * Debt Reminder Service
 * Сервис для автоматических напоминаний о задолженности
 */

import { WorkOrderStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export interface DebtInfo {
    workOrderId: number;
    orderNumber: string;
    clientId: number;
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    totalPrice: number;
    paidAmount: number;
    remainingAmount: number;
    daysSinceCompletion: number;
    completedAt: Date | null;
    lastReminderSentAt: Date | null;
}

export class DebtReminderService {
    /**
     * Получить все задолженности
     */
    static async getDebts(): Promise<DebtInfo[]> {
        try {
            const workOrders = await prisma.workOrder.findMany({
                where: {
                    OR: [
                        { status: 'UNPAID' },
                        {
                            AND: [
                                { status: { in: ['COMPLETED', 'READY_FOR_PICKUP'] } },
                                {
                                    remainingAmount: {
                                        gt: 0
                                    }
                                }
                            ]
                        }
                    ]
                },
                include: {
                    client: {
                        select: {
                            id: true,
                            name: true,
                            phone: true,
                            email: true
                        }
                    },
                    payments: {
                        orderBy: {
                            paymentDate: 'desc'
                        },
                        take: 1
                    }
                },
                orderBy: {
                    completedAt: 'asc'
                }
            });

            const now = new Date();
            const debts: DebtInfo[] = [];

            for (const order of workOrders) {
                const totalPrice = typeof order.totalPrice === 'string'
                    ? parseFloat(order.totalPrice)
                    : order.totalPrice instanceof Decimal
                        ? order.totalPrice.toNumber()
                        : Number(order.totalPrice) || 0;

                const paidAmount = typeof order.paidAmount === 'string'
                    ? parseFloat(order.paidAmount)
                    : order.paidAmount instanceof Decimal
                        ? order.paidAmount.toNumber()
                        : Number(order.paidAmount) || 0;

                const remainingAmount = totalPrice - paidAmount;

                if (remainingAmount > 0) {
                    const completedAt = order.completedAt || order.createdAt;
                    const daysSinceCompletion = Math.floor(
                        (now.getTime() - new Date(completedAt).getTime()) / (1000 * 60 * 60 * 24)
                    );

                    // Получаем дату последнего напоминания из уведомлений
                    const lastReminder = await prisma.notification.findFirst({
                        where: {
                            userId: order.clientId,
                            type: 'DEBT_REMINDER',
                            relatedId: order.id,
                            relatedType: 'work_order'
                        },
                        orderBy: {
                            createdAt: 'desc'
                        }
                    });

                    debts.push({
                        workOrderId: order.id,
                        orderNumber: order.orderNumber,
                        clientId: order.clientId,
                        clientName: order.client.name,
                        clientPhone: order.client.phone || undefined,
                        clientEmail: order.client.email || undefined,
                        totalPrice,
                        paidAmount,
                        remainingAmount,
                        daysSinceCompletion,
                        completedAt: order.completedAt,
                        lastReminderSentAt: lastReminder?.createdAt || null
                    });
                }
            }

            return debts;
        } catch (error) {
            logger.error('Ошибка при получении задолженностей:', error);
            throw error;
        }
    }

    /**
     * Отправить напоминание о задолженности
     */
    static async sendDebtReminder(debt: DebtInfo): Promise<void> {
        try {
            const daysSinceLastReminder = debt.lastReminderSentAt
                ? Math.floor(
                    (new Date().getTime() - new Date(debt.lastReminderSentAt).getTime()) / (1000 * 60 * 60 * 24)
                )
                : Infinity;

            // Не отправляем напоминание, если последнее было отправлено менее 3 дней назад
            if (daysSinceLastReminder < 3) {
                logger.debug(`Пропуск напоминания для заказа ${debt.orderNumber}: последнее напоминание было ${daysSinceLastReminder} дней назад`);
                return;
            }

            // Создаем уведомление
            await prisma.notification.create({
                data: {
                    userId: debt.clientId,
                    type: 'DEBT_REMINDER',
                    title: `Напоминание о задолженности по заказу №${debt.orderNumber}`,
                    message: `У вас есть задолженность в размере ${debt.remainingAmount.toLocaleString('ru-RU')} ₽ по заказу №${debt.orderNumber}. Пожалуйста, произведите оплату.`,
                    relatedId: debt.workOrderId,
                    relatedType: 'work_order',
                    isRead: false
                }
            });

            logger.info(`Напоминание о задолженности отправлено для заказа ${debt.orderNumber}, клиент: ${debt.clientName}`);
        } catch (error) {
            logger.error(`Ошибка при отправке напоминания для заказа ${debt.orderNumber}:`, error);
            throw error;
        }
    }

    /**
     * Отправить напоминания для всех задолженностей
     */
    static async sendRemindersForAllDebts(): Promise<void> {
        try {
            const debts = await this.getDebts();
            let sentCount = 0;
            let skippedCount = 0;

            for (const debt of debts) {
                try {
                    // Отправляем напоминание только если задолженность существует более 1 дня
                    if (debt.daysSinceCompletion >= 1) {
                        await this.sendDebtReminder(debt);
                        sentCount++;
                    } else {
                        skippedCount++;
                    }
                } catch (error) {
                    logger.error(`Ошибка при отправке напоминания для заказа ${debt.orderNumber}:`, error);
                }
            }

            logger.info(`Напоминания о задолженности: отправлено ${sentCount}, пропущено ${skippedCount}`);
        } catch (error) {
            logger.error('Ошибка при отправке напоминаний о задолженности:', error);
            throw error;
        }
    }

    /**
     * Получить статистику по задолженностям
     */
    static async getDebtStatistics(): Promise<{
        totalDebts: number;
        totalAmount: number;
        averageDebt: number;
        oldestDebtDays: number;
        debtsByDays: { days: number; count: number; amount: number }[];
    }> {
        try {
            const debts = await this.getDebts();

            if (debts.length === 0) {
                return {
                    totalDebts: 0,
                    totalAmount: 0,
                    averageDebt: 0,
                    oldestDebtDays: 0,
                    debtsByDays: []
                };
            }

            const totalAmount = debts.reduce((sum, debt) => sum + debt.remainingAmount, 0);
            const averageDebt = totalAmount / debts.length;
            const oldestDebtDays = Math.max(...debts.map(d => d.daysSinceCompletion));

            // Группируем по периодам
            const debtsByDays = [
                { days: 1, count: 0, amount: 0 },      // 1-7 дней
                { days: 7, count: 0, amount: 0 },      // 8-30 дней
                { days: 30, count: 0, amount: 0 },     // 31-60 дней
                { days: 60, count: 0, amount: 0 },     // 61-90 дней
                { days: 90, count: 0, amount: 0 }      // >90 дней
            ];

            for (const debt of debts) {
                const days = debt.daysSinceCompletion;
                if (days <= 7) {
                    debtsByDays[0].count++;
                    debtsByDays[0].amount += debt.remainingAmount;
                } else if (days <= 30) {
                    debtsByDays[1].count++;
                    debtsByDays[1].amount += debt.remainingAmount;
                } else if (days <= 60) {
                    debtsByDays[2].count++;
                    debtsByDays[2].amount += debt.remainingAmount;
                } else if (days <= 90) {
                    debtsByDays[3].count++;
                    debtsByDays[3].amount += debt.remainingAmount;
                } else {
                    debtsByDays[4].count++;
                    debtsByDays[4].amount += debt.remainingAmount;
                }
            }

            return {
                totalDebts: debts.length,
                totalAmount,
                averageDebt,
                oldestDebtDays,
                debtsByDays
            };
        } catch (error) {
            logger.error('Ошибка при получении статистики по задолженностям:', error);
            throw error;
        }
    }
}

