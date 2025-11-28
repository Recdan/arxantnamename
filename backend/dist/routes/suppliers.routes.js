"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const SupplierController_1 = require("../controllers/SupplierController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, SupplierController_1.SupplierController.getAll);
router.get('/:id', auth_1.authenticate, SupplierController_1.SupplierController.getById);
router.post('/', auth_1.authenticate, SupplierController_1.SupplierController.create);
router.put('/:id', auth_1.authenticate, SupplierController_1.SupplierController.update);
router.delete('/:id', auth_1.authenticate, SupplierController_1.SupplierController.delete);
exports.default = router;
//# sourceMappingURL=suppliers.routes.js.map