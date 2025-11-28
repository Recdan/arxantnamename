/**
 * Маршруты для услуг
 */

import { Router } from 'express';
import { ServiceController } from '../controllers/ServiceController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(requireAuth);

router.get('/', ServiceController.getAll);
router.get('/:id', ServiceController.getById);
router.post('/', ServiceController.create);
router.put('/:id', ServiceController.update);
router.delete('/:id', ServiceController.delete);

export default router;

