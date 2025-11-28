/**
 * WorkOrderPaymentController
 * REST API контроллеры для платежей по заказ-нарядам
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { ValidationError } from '../utils/validation';
import { Decimal } from '@prisma/client/runtime/library';
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

export class WorkOrderPaymentController {
    /**
     * GET /api/work-orders/:orderId/payments
     * Получить все платежи по заказ-наряду
     */
    static async getByWorkOrder(req: Request, res: Response) {
        try {
            const orderId = parseInt(req.params.id);

            const payments = await prisma.workOrderPayment.findMany({
                where: { workOrderId: orderId },
                include: {
                    creator: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { paymentDate: 'desc' }
            });

            const formattedPayments = payments.map((payment: any) => ({
                id: payment.id,
                workOrderId: payment.workOrderId,
                amount: Number(payment.amount),
                paymentMethod: payment.paymentMethod,
                paymentDate: payment.paymentDate.toISOString(),
                notes: payment.notes,
                createdBy: payment.createdBy,
                creator: payment.creator ? {
                    id: payment.creator.id,
                    name: payment.creator.name,
                    email: payment.creator.email
                } : null,
                createdAt: payment.createdAt.toISOString(),
                updatedAt: payment.updatedAt.toISOString()
            }));

            return res.json({ success: true, data: formattedPayments });
        } catch (error: any) {
            logger.error('Ошибка при получении платежей:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * POST /api/work-orders/:orderId/payments
     * Создать новый платеж по заказ-наряду
     */
    static async create(req: Request, res: Response) {
        try {
            const orderId = parseInt(req.params.id);
            const { amount, paymentMethod, paymentDate, notes } = req.body;
            const userId = (req as any).user?.id;

            // Валидация
            if (!amount || amount <= 0) {
                return res.status(400).json({ error: 'Сумма платежа должна быть больше 0' });
            }

            // Получаем заказ-наряд
            const workOrder = await prisma.workOrder.findUnique({
                where: { id: orderId }
            });

            if (!workOrder) {
                return res.status(404).json({ error: 'Заказ-наряд не найден' });
            }

            const paymentAmount = new Decimal(amount);
            const currentPaidAmount = workOrder.paidAmount;
            const totalPrice = workOrder.totalPrice;
            const newPaidAmount = currentPaidAmount.plus(paymentAmount);

            // Проверка, что сумма платежа не превышает остаток
            const remainingAmount = totalPrice.minus(currentPaidAmount);
            if (paymentAmount.greaterThan(remainingAmount)) {
                return res.status(400).json({ 
                    error: `Сумма платежа (${amount}) превышает остаток к оплате (${Number(remainingAmount)})` 
                });
            }

            // Создаем платеж
            const payment = await prisma.workOrderPayment.create({
                data: {
                    workOrderId: orderId,
                    amount: paymentAmount,
                    paymentMethod: paymentMethod || 'cash',
                    paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
                    notes: notes || null,
                    createdBy: userId || null
                },
                include: {
                    creator: {
                        select: { id: true, name: true, email: true }
                    }
                }
            });

            // Обновляем заказ-наряд
            const updatedRemainingAmount = totalPrice.minus(newPaidAmount);
            const updatedWorkOrder = await prisma.workOrder.update({
                where: { id: orderId },
                data: {
                    paidAmount: newPaidAmount,
                    remainingAmount: updatedRemainingAmount,
                    // Если оплачено полностью, меняем статус
                    status: updatedRemainingAmount.lessThanOrEqualTo(0) && workOrder.status === 'UNPAID' 
                        ? 'COMPLETED' 
                        : workOrder.status
                }
            });

            // Инвалидируем кэш
            const { cacheService } = await import('../services/CacheService');
            const { CacheKeys } = await import('../utils/cacheKeys');
            await cacheService.delete(CacheKeys.workOrder(orderId));
            await cacheService.invalidate(CacheKeys.workOrdersPattern());

            logger.info('Платеж создан', { 
                paymentId: payment.id, 
                workOrderId: orderId, 
                amount: Number(paymentAmount) 
            });

            // Логируем создание платежа
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logPayment(
                userId || null,
                'WorkOrder',
                orderId,
                `Заказ-наряд #${workOrder.orderNumber}`,
                Number(paymentAmount),
                paymentMethod || 'cash',
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании платежа:', err));

            const formattedPayment = {
                id: payment.id,
                workOrderId: payment.workOrderId,
                amount: Number(payment.amount),
                paymentMethod: payment.paymentMethod,
                paymentDate: payment.paymentDate.toISOString(),
                notes: payment.notes,
                createdBy: payment.createdBy,
                creator: payment.creator ? {
                    id: payment.creator.id,
                    name: payment.creator.name,
                    email: payment.creator.email
                } : null,
                createdAt: payment.createdAt.toISOString(),
                updatedAt: payment.updatedAt.toISOString()
            };

            return res.status(201).json({ 
                success: true, 
                data: formattedPayment,
                workOrder: {
                    id: updatedWorkOrder.id,
                    paidAmount: Number(updatedWorkOrder.paidAmount),
                    remainingAmount: Number(updatedWorkOrder.remainingAmount),
                    status: updatedWorkOrder.status
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при создании платежа:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    /**
     * DELETE /api/work-orders/:orderId/payments/:paymentId
     * Удалить платеж
     */
    static async delete(req: Request, res: Response) {
        try {
            const orderId = parseInt(req.params.id);
            const paymentId = parseInt(req.params.paymentId);

            // Получаем платеж
            const payment = await prisma.workOrderPayment.findUnique({
                where: { id: paymentId },
                include: { workOrder: true }
            });

            if (!payment) {
                return res.status(404).json({ error: 'Платеж не найден' });
            }

            if (payment.workOrderId !== orderId) {
                return res.status(400).json({ error: 'Платеж не принадлежит указанному заказ-наряду' });
            }

            // Логируем удаление платежа перед удалением
            const userId = (req as AuthRequest).user?.id || null;
            const ipAddress = ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService.getUserAgent(req);
            ActivityLogService.logDelete(
                userId,
                'WorkOrderPayment',
                paymentId,
                `Платеж ${Number(payment.amount)} руб. по заказ-наряду #${payment.workOrder.orderNumber}`,
                ipAddress,
                userAgent
            ).catch(err => logger.error('Ошибка при логировании удаления платежа:', err));

            // Удаляем платеж
            await prisma.workOrderPayment.delete({
                where: { id: paymentId }
            });

            // Пересчитываем оплаченную сумму
            const remainingPayments = await prisma.workOrderPayment.findMany({
                where: { workOrderId: orderId }
            });

            const totalPaid = remainingPayments.reduce(
                (sum: Decimal, p: any) => sum.plus(p.amount),
                new Decimal(0)
            );

            const workOrder = payment.workOrder;
            const totalPrice = workOrder.totalPrice;
            const updatedRemainingAmount = totalPrice.minus(totalPaid);

            // Обновляем заказ-наряд
            const updatedWorkOrder = await prisma.workOrder.update({
                where: { id: orderId },
                data: {
                    paidAmount: totalPaid,
                    remainingAmount: updatedRemainingAmount,
                    // Если был полностью оплачен, но теперь нет - меняем статус обратно
                    status: updatedRemainingAmount.greaterThan(0) && workOrder.status === 'COMPLETED'
                        ? 'UNPAID'
                        : workOrder.status
                }
            });

            // Инвалидируем кэш
            const { cacheService } = await import('../services/CacheService');
            const { CacheKeys } = await import('../utils/cacheKeys');
            await cacheService.delete(CacheKeys.workOrder(orderId));
            await cacheService.invalidate(CacheKeys.workOrdersPattern());

            logger.info('Платеж удален', { paymentId, workOrderId: orderId });

            return res.json({ 
                success: true,
                workOrder: {
                    id: updatedWorkOrder.id,
                    paidAmount: Number(updatedWorkOrder.paidAmount),
                    remainingAmount: Number(updatedWorkOrder.remainingAmount),
                    status: updatedWorkOrder.status
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при удалении платежа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
