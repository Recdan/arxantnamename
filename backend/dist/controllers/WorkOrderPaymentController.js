"use strict";
/**
 * WorkOrderPaymentController
 * REST API контроллеры для платежей по заказ-нарядам
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.WorkOrderPaymentController = void 0;
const Logger_1 = require("../utils/Logger");
const library_1 = require("@prisma/client/runtime/library");
const ActivityLogService_1 = require("../services/ActivityLogService");
const prisma_1 = require("../utils/prisma");
class WorkOrderPaymentController {
    /**
     * GET /api/work-orders/:orderId/payments
     * Получить все платежи по заказ-наряду
     */
    static async getByWorkOrder(req, res) {
        try {
            const orderId = parseInt(req.params.id);
            const payments = await prisma_1.prisma.workOrderPayment.findMany({
                where: { workOrderId: orderId },
                include: {
                    creator: {
                        select: { id: true, name: true, email: true }
                    }
                },
                orderBy: { paymentDate: 'desc' }
            });
            const formattedPayments = payments.map((payment) => ({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении платежей:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/work-orders/:orderId/payments
     * Создать новый платеж по заказ-наряду
     */
    static async create(req, res) {
        try {
            const orderId = parseInt(req.params.id);
            const { amount, paymentMethod, paymentDate, notes } = req.body;
            const userId = req.user?.id;
            // Валидация
            if (!amount || amount <= 0) {
                return res.status(400).json({ error: 'Сумма платежа должна быть больше 0' });
            }
            // Получаем заказ-наряд
            const workOrder = await prisma_1.prisma.workOrder.findUnique({
                where: { id: orderId }
            });
            if (!workOrder) {
                return res.status(404).json({ error: 'Заказ-наряд не найден' });
            }
            const paymentAmount = new library_1.Decimal(amount);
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
            const payment = await prisma_1.prisma.workOrderPayment.create({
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
            const updatedWorkOrder = await prisma_1.prisma.workOrder.update({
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
            const { cacheService } = await Promise.resolve().then(() => __importStar(require('../services/CacheService')));
            const { CacheKeys } = await Promise.resolve().then(() => __importStar(require('../utils/cacheKeys')));
            await cacheService.delete(CacheKeys.workOrder(orderId));
            await cacheService.invalidate(CacheKeys.workOrdersPattern());
            Logger_1.logger.info('Платеж создан', {
                paymentId: payment.id,
                workOrderId: orderId,
                amount: Number(paymentAmount)
            });
            // Логируем создание платежа
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            ActivityLogService_1.ActivityLogService.logPayment(userId || null, 'WorkOrder', orderId, `Заказ-наряд #${workOrder.orderNumber}`, Number(paymentAmount), paymentMethod || 'cash', ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании платежа:', err));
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании платежа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/work-orders/:orderId/payments/:paymentId
     * Удалить платеж
     */
    static async delete(req, res) {
        try {
            const orderId = parseInt(req.params.id);
            const paymentId = parseInt(req.params.paymentId);
            // Получаем платеж
            const payment = await prisma_1.prisma.workOrderPayment.findUnique({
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
            const userId = req.user?.id || null;
            const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
            const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
            ActivityLogService_1.ActivityLogService.logDelete(userId, 'WorkOrderPayment', paymentId, `Платеж ${Number(payment.amount)} руб. по заказ-наряду #${payment.workOrder.orderNumber}`, ipAddress, userAgent).catch(err => Logger_1.logger.error('Ошибка при логировании удаления платежа:', err));
            // Удаляем платеж
            await prisma_1.prisma.workOrderPayment.delete({
                where: { id: paymentId }
            });
            // Пересчитываем оплаченную сумму
            const remainingPayments = await prisma_1.prisma.workOrderPayment.findMany({
                where: { workOrderId: orderId }
            });
            const totalPaid = remainingPayments.reduce((sum, p) => sum.plus(p.amount), new library_1.Decimal(0));
            const workOrder = payment.workOrder;
            const totalPrice = workOrder.totalPrice;
            const updatedRemainingAmount = totalPrice.minus(totalPaid);
            // Обновляем заказ-наряд
            const updatedWorkOrder = await prisma_1.prisma.workOrder.update({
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
            const { cacheService } = await Promise.resolve().then(() => __importStar(require('../services/CacheService')));
            const { CacheKeys } = await Promise.resolve().then(() => __importStar(require('../utils/cacheKeys')));
            await cacheService.delete(CacheKeys.workOrder(orderId));
            await cacheService.invalidate(CacheKeys.workOrdersPattern());
            Logger_1.logger.info('Платеж удален', { paymentId, workOrderId: orderId });
            return res.json({
                success: true,
                workOrder: {
                    id: updatedWorkOrder.id,
                    paidAmount: Number(updatedWorkOrder.paidAmount),
                    remainingAmount: Number(updatedWorkOrder.remainingAmount),
                    status: updatedWorkOrder.status
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении платежа:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.WorkOrderPaymentController = WorkOrderPaymentController;
//# sourceMappingURL=WorkOrderPaymentController.js.map