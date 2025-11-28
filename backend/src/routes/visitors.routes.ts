import { Router } from 'express';
import { VisitorController } from '../controllers/VisitorController';

const router = Router();

// Публичные endpoints (не требуют аутентификации)
router.post('/track', VisitorController.trackVisit);
router.post('/activity', VisitorController.updateActivity);

// Защищенные endpoints (требуют аутентификации для просмотра)
router.get('/online', VisitorController.getOnlineUsers);
router.get('/stats', VisitorController.getStats);
router.delete('/sessions/:sessionId', VisitorController.deleteSession);
router.post('/cleanup', VisitorController.cleanupOldSessions);

export default router;

