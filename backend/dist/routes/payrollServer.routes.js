"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const PayrollServerController_1 = require("../controllers/PayrollServerController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют авторизации
router.use(auth_1.requireAuth);
// Периоды зарплаты
router.get('/periods', PayrollServerController_1.PayrollServerController.getAllPeriods);
router.post('/periods', PayrollServerController_1.PayrollServerController.createPeriod);
// Записи зарплаты
router.get('/entries', PayrollServerController_1.PayrollServerController.getAllEntries);
router.post('/entries', PayrollServerController_1.PayrollServerController.createEntry);
router.put('/entries/:id', PayrollServerController_1.PayrollServerController.updateEntry);
router.delete('/entries/:id', PayrollServerController_1.PayrollServerController.deleteEntry);
// Бонусы
router.get('/bonuses', PayrollServerController_1.PayrollServerController.getAllBonuses);
router.post('/bonuses', PayrollServerController_1.PayrollServerController.createBonus);
// Удержания
router.get('/deductions', PayrollServerController_1.PayrollServerController.getAllDeductions);
router.post('/deductions', PayrollServerController_1.PayrollServerController.createDeduction);
exports.default = router;
//# sourceMappingURL=payrollServer.routes.js.map