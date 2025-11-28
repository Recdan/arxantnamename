"use strict";
/**
 * Маршруты для заказ-нарядов
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const WorkOrderController_1 = require("../controllers/WorkOrderController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
router.get('/', WorkOrderController_1.WorkOrderController.getAll);
router.get('/:id', WorkOrderController_1.WorkOrderController.getById);
router.post('/', WorkOrderController_1.WorkOrderController.create);
router.put('/:id', WorkOrderController_1.WorkOrderController.update);
router.delete('/:id', WorkOrderController_1.WorkOrderController.delete);
exports.default = router;
//# sourceMappingURL=workOrders.routes.js.map