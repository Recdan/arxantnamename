"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const NotificationController_1 = require("../controllers/NotificationController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/', auth_1.authenticate, NotificationController_1.NotificationController.create);
router.get('/', auth_1.authenticate, NotificationController_1.NotificationController.getAll);
router.put('/:id/read', auth_1.authenticate, NotificationController_1.NotificationController.markAsRead);
router.put('/read-all', auth_1.authenticate, NotificationController_1.NotificationController.markAllAsRead);
router.delete('/:id', auth_1.authenticate, NotificationController_1.NotificationController.delete);
exports.default = router;
//# sourceMappingURL=notifications.routes.js.map