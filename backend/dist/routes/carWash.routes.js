"use strict";
/**
 * Маршруты для заказов на мойку
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CarWashController_1 = require("../controllers/CarWashController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.get('/', auth_1.requireAuth, CarWashController_1.CarWashController.getAll);
router.get('/:id', auth_1.requireAuth, CarWashController_1.CarWashController.getById);
router.post('/', auth_1.requireAuth, CarWashController_1.CarWashController.create);
router.put('/:id', auth_1.requireAuth, CarWashController_1.CarWashController.update);
router.delete('/:id', auth_1.requireAuth, CarWashController_1.CarWashController.delete);
exports.default = router;
//# sourceMappingURL=carWash.routes.js.map