/**
 * Маршруты для заказ-нарядов
 */

import { Router } from 'express';
import { WorkOrderController } from '../controllers/WorkOrderController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(requireAuth);

router.get('/', WorkOrderController.getAll);
router.get('/:id', WorkOrderController.getById);
router.post('/', WorkOrderController.create);
router.put('/:id', WorkOrderController.update);
router.delete('/:id', WorkOrderController.delete);

export default router;

