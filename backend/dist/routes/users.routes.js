"use strict";
/**
 * Маршруты для пользователей
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserController_1 = require("../controllers/UserController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют аутентификации
router.use(auth_1.requireAuth);
router.get('/', UserController_1.UserController.getAll);
router.get('/:id', UserController_1.UserController.getById);
router.post('/', UserController_1.UserController.create);
router.put('/:id', UserController_1.UserController.update);
router.delete('/:id', UserController_1.UserController.delete);
exports.default = router;
//# sourceMappingURL=users.routes.js.map