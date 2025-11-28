/**
 * Business Metrics Routes
 * Маршруты для получения бизнес-метрик
 */

import { Router } from 'express';
import { BusinessMetricsController } from '../controllers/BusinessMetricsController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Получить все бизнес-метрики
router.get('/', authenticate, BusinessMetricsController.getAll);

export default router;

