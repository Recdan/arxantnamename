/**
 * Маршруты для склада
 */

import { Router } from 'express';
import { InventoryController } from '../controllers/InventoryController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(requireAuth);

router.get('/', InventoryController.getAll);
router.get('/:id', InventoryController.getById);
router.post('/', InventoryController.create);
router.put('/:id', InventoryController.update);
router.delete('/:id', InventoryController.delete);

export default router;

