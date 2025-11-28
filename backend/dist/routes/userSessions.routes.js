"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserSessionController_1 = require("../controllers/UserSessionController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// POST /api/user-sessions/validate - проверить валидность сессии (без авторизации)
router.post('/validate', UserSessionController_1.UserSessionController.validateSession);
// POST /api/user-sessions/cleanup - очистить истекшие сессии (без авторизации, для cron)
router.post('/cleanup', UserSessionController_1.UserSessionController.cleanupExpiredSessions);
// Все остальные маршруты требуют авторизации
router.use(auth_1.requireAuth);
// POST /api/user-sessions/create - создать новую сессию
router.post('/create', UserSessionController_1.UserSessionController.createSession);
// GET /api/user-sessions - получить все активные сессии пользователя
router.get('/', UserSessionController_1.UserSessionController.getUserSessions);
// POST /api/user-sessions/refresh - обновить сессию
router.post('/refresh', UserSessionController_1.UserSessionController.refreshSession);
// DELETE /api/user-sessions/:sessionId - удалить конкретную сессию
router.delete('/:sessionId', UserSessionController_1.UserSessionController.deleteSession);
// DELETE /api/user-sessions/logout-all - завершить все сессии пользователя
router.delete('/logout-all', UserSessionController_1.UserSessionController.logoutAllSessions);
exports.default = router;
//# sourceMappingURL=userSessions.routes.js.map