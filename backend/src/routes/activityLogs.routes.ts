/**
 * Routes для работы с логами активности
 */

import { Router } from 'express';
import { ActivityLogController } from '../controllers/ActivityLogController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(requireAuth);

// GET /api/activity-logs - Получить список логов с фильтрацией
router.get('/', ActivityLogController.getAll);

// GET /api/activity-logs/stats - Получить статистику
router.get('/stats', ActivityLogController.getStats);

// GET /api/activity-logs/:id - Получить детальную информацию о логе
router.get('/:id', ActivityLogController.getById);

export default router;

