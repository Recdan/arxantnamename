"use strict";
/**
 * Routes для работы с логами активности
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const ActivityLogController_1 = require("../controllers/ActivityLogController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
// GET /api/activity-logs - Получить список логов с фильтрацией
router.get('/', ActivityLogController_1.ActivityLogController.getAll);
// GET /api/activity-logs/stats - Получить статистику
router.get('/stats', ActivityLogController_1.ActivityLogController.getStats);
// GET /api/activity-logs/:id - Получить детальную информацию о логе
router.get('/:id', ActivityLogController_1.ActivityLogController.getById);
exports.default = router;
//# sourceMappingURL=activityLogs.routes.js.map