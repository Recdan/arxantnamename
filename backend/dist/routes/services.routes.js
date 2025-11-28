"use strict";
/**
 * Маршруты для услуг
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ServiceController_1 = require("../controllers/ServiceController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
router.get('/', ServiceController_1.ServiceController.getAll);
router.get('/:id', ServiceController_1.ServiceController.getById);
router.post('/', ServiceController_1.ServiceController.create);
router.put('/:id', ServiceController_1.ServiceController.update);
router.delete('/:id', ServiceController_1.ServiceController.delete);
exports.default = router;
//# sourceMappingURL=services.routes.js.map