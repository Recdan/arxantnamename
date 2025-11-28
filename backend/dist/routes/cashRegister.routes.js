"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const CashRegisterController_1 = require("../controllers/CashRegisterController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.get('/', auth_1.authenticate, CashRegisterController_1.CashRegisterController.getBalance);
router.post('/transactions', auth_1.authenticate, CashRegisterController_1.CashRegisterController.addTransaction);
router.delete('/transactions/:id', auth_1.authenticate, CashRegisterController_1.CashRegisterController.deleteTransaction);
exports.default = router;
//# sourceMappingURL=cashRegister.routes.js.map