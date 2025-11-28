"use strict";
/**
 * Маршруты для платежей по заказ-нарядам
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const WorkOrderPaymentController_1 = require("../controllers/WorkOrderPaymentController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.authenticate);
// GET /api/work-orders/:id/payments - Получить все платежи по заказ-наряду
router.get('/:id/payments', WorkOrderPaymentController_1.WorkOrderPaymentController.getByWorkOrder);
// POST /api/work-orders/:id/payments - Создать новый платеж
router.post('/:id/payments', WorkOrderPaymentController_1.WorkOrderPaymentController.create);
// DELETE /api/work-orders/:id/payments/:paymentId - Удалить платеж
router.delete('/:id/payments/:paymentId', WorkOrderPaymentController_1.WorkOrderPaymentController.delete);
exports.default = router;
//# sourceMappingURL=workOrderPayments.routes.js.map