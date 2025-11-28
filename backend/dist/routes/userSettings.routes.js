"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const UserSettingsController_1 = require("../controllers/UserSettingsController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
// Все маршруты требуют авторизации
router.use(auth_1.requireAuth);
// GET /api/user-settings - получить все настройки пользователя
router.get('/', UserSettingsController_1.UserSettingsController.getAllSettings);
// GET /api/user-settings/:key - получить конкретную настройку
router.get('/:key', UserSettingsController_1.UserSettingsController.getSetting);
// POST /api/user-settings - создать/обновить настройку
router.post('/', UserSettingsController_1.UserSettingsController.setSetting);
// PUT /api/user-settings/batch - массовое обновление настроек
router.put('/batch', UserSettingsController_1.UserSettingsController.setBatchSettings);
// DELETE /api/user-settings/:key - удалить настройку
router.delete('/:key', UserSettingsController_1.UserSettingsController.deleteSetting);
// DELETE /api/user-settings - удалить все настройки пользователя
router.delete('/', UserSettingsController_1.UserSettingsController.deleteAllSettings);
exports.default = router;
//# sourceMappingURL=userSettings.routes.js.map