"use strict";
/**
 * Маршруты для склада
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const InventoryController_1 = require("../controllers/InventoryController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
router.get('/', InventoryController_1.InventoryController.getAll);
router.get('/:id', InventoryController_1.InventoryController.getById);
router.post('/', InventoryController_1.InventoryController.create);
router.put('/:id', InventoryController_1.InventoryController.update);
router.delete('/:id', InventoryController_1.InventoryController.delete);
exports.default = router;
//# sourceMappingURL=inventory.routes.js.map