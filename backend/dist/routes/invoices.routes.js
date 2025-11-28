"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const InvoiceController_1 = require("../controllers/InvoiceController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, InvoiceController_1.InvoiceController.getAll);
router.get('/:id', auth_1.authenticate, InvoiceController_1.InvoiceController.getById);
router.post('/', auth_1.authenticate, InvoiceController_1.InvoiceController.create);
router.put('/:id', auth_1.authenticate, InvoiceController_1.InvoiceController.update);
router.delete('/:id', auth_1.authenticate, InvoiceController_1.InvoiceController.delete);
exports.default = router;
//# sourceMappingURL=invoices.routes.js.map