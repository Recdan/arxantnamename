import { Router } from 'express';
import { UserSettingsController } from '../controllers/UserSettingsController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют авторизации
router.use(requireAuth);

// GET /api/user-settings - получить все настройки пользователя
router.get('/', UserSettingsController.getAllSettings);

// GET /api/user-settings/:key - получить конкретную настройку
router.get('/:key', UserSettingsController.getSetting);

// POST /api/user-settings - создать/обновить настройку
router.post('/', UserSettingsController.setSetting);

// PUT /api/user-settings/batch - массовое обновление настроек
router.put('/batch', UserSettingsController.setBatchSettings);

// DELETE /api/user-settings/:key - удалить настройку
router.delete('/:key', UserSettingsController.deleteSetting);

// DELETE /api/user-settings - удалить все настройки пользователя
router.delete('/', UserSettingsController.deleteAllSettings);

export default router;
