"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ExpenseController_1 = require("../controllers/ExpenseController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, ExpenseController_1.ExpenseController.getAll);
router.get('/:id', auth_1.authenticate, ExpenseController_1.ExpenseController.getById);
router.post('/', auth_1.authenticate, ExpenseController_1.ExpenseController.create);
router.put('/:id', auth_1.authenticate, ExpenseController_1.ExpenseController.update);
router.delete('/:id', auth_1.authenticate, ExpenseController_1.ExpenseController.delete);
exports.default = router;
//# sourceMappingURL=expenses.routes.js.map