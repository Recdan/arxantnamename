"use strict";
/**
 * Маршруты для транспортных средств
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const VehicleController_1 = require("../controllers/VehicleController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
router.get('/', VehicleController_1.VehicleController.getAll);
router.get('/:id', VehicleController_1.VehicleController.getById);
router.post('/', VehicleController_1.VehicleController.create);
router.put('/:id', VehicleController_1.VehicleController.update);
router.delete('/:id', VehicleController_1.VehicleController.delete);
exports.default = router;
//# sourceMappingURL=vehicles.routes.js.map