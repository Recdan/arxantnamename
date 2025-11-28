"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const VisitorController_1 = require("../controllers/VisitorController");
const router = (0, express_1.Router)();
// Публичные endpoints (не требуют аутентификации)
router.post('/track', VisitorController_1.VisitorController.trackVisit);
router.post('/activity', VisitorController_1.VisitorController.updateActivity);
// Защищенные endpoints (требуют аутентификации для просмотра)
router.get('/online', VisitorController_1.VisitorController.getOnlineUsers);
router.get('/stats', VisitorController_1.VisitorController.getStats);
router.delete('/sessions/:sessionId', VisitorController_1.VisitorController.deleteSession);
router.post('/cleanup', VisitorController_1.VisitorController.cleanupOldSessions);
exports.default = router;
//# sourceMappingURL=visitors.routes.js.map