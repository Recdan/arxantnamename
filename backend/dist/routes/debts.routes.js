"use strict";
/**
 * Debts Routes
 * Маршруты для работы с задолженностями
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const DebtController_1 = require("../controllers/DebtController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Получить все задолженности
router.get('/', auth_1.authenticate, DebtController_1.DebtController.getAll);
// Получить статистику по задолженностям
router.get('/statistics', auth_1.authenticate, DebtController_1.DebtController.getStatistics);
// Отправить напоминание для конкретного заказа
router.post('/:workOrderId/remind', auth_1.authenticate, DebtController_1.DebtController.sendReminder);
// Отправить напоминания для всех задолженностей
router.post('/remind-all', auth_1.authenticate, DebtController_1.DebtController.sendAllReminders);
exports.default = router;
//# sourceMappingURL=debts.routes.js.map