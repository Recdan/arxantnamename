import { Router } from 'express';
import { UserSessionController } from '../controllers/UserSessionController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// POST /api/user-sessions/validate - проверить валидность сессии (без авторизации)
router.post('/validate', UserSessionController.validateSession);

// POST /api/user-sessions/cleanup - очистить истекшие сессии (без авторизации, для cron)
router.post('/cleanup', UserSessionController.cleanupExpiredSessions);

// Все остальные маршруты требуют авторизации
router.use(requireAuth);

// POST /api/user-sessions/create - создать новую сессию
router.post('/create', UserSessionController.createSession);

// GET /api/user-sessions - получить все активные сессии пользователя
router.get('/', UserSessionController.getUserSessions);

// POST /api/user-sessions/refresh - обновить сессию
router.post('/refresh', UserSessionController.refreshSession);

// DELETE /api/user-sessions/:sessionId - удалить конкретную сессию
router.delete('/:sessionId', UserSessionController.deleteSession);

// DELETE /api/user-sessions/logout-all - завершить все сессии пользователя
router.delete('/logout-all', UserSessionController.logoutAllSessions);

export default router;
