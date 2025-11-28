/**
 * Маршруты для заказов на мойку
 */

import { Router } from 'express';
import { CarWashController } from '../controllers/CarWashController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.get('/', requireAuth, CarWashController.getAll);
router.get('/:id', requireAuth, CarWashController.getById);
router.post('/', requireAuth, CarWashController.create);
router.put('/:id', requireAuth, CarWashController.update);
router.delete('/:id', requireAuth, CarWashController.delete);

export default router;

