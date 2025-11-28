"use strict";
/**
 * Маршруты для аутентификации
 */
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const AuthController_1 = require("../controllers/AuthController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Маршруты авторизации не требуют аутентификации
router.post('/login', AuthController_1.AuthController.login);
router.post('/register', AuthController_1.AuthController.register);
router.post('/logout', AuthController_1.AuthController.logout);
router.get('/me', auth_1.requireAuth, AuthController_1.AuthController.me);
exports.default = router;
//# sourceMappingURL=auth.routes.js.map