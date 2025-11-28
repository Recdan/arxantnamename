/**
 * Маршруты для платежей по заказ-нарядам
 */

import { Router } from 'express';
import { WorkOrderPaymentController } from '../controllers/WorkOrderPaymentController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(authenticate);

// GET /api/work-orders/:id/payments - Получить все платежи по заказ-наряду
router.get('/:id/payments', WorkOrderPaymentController.getByWorkOrder);

// POST /api/work-orders/:id/payments - Создать новый платеж
router.post('/:id/payments', WorkOrderPaymentController.create);

// DELETE /api/work-orders/:id/payments/:paymentId - Удалить платеж
router.delete('/:id/payments/:paymentId', WorkOrderPaymentController.delete);

export default router;
