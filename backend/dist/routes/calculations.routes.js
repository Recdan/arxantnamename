"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CalculationController_1 = require("../controllers/CalculationController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, CalculationController_1.CalculationController.getAll);
router.get('/:id', auth_1.authenticate, CalculationController_1.CalculationController.getById);
router.post('/', auth_1.authenticate, CalculationController_1.CalculationController.create);
router.put('/:id', auth_1.authenticate, CalculationController_1.CalculationController.update);
router.delete('/:id', auth_1.authenticate, CalculationController_1.CalculationController.delete);
exports.default = router;
//# sourceMappingURL=calculations.routes.js.map