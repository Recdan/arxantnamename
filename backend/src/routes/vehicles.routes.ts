/**
 * Маршруты для транспортных средств
 */

import { Router } from 'express';
import { VehicleController } from '../controllers/VehicleController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Все маршруты требуют аутентификации
router.use(requireAuth);

router.get('/', VehicleController.getAll);
router.get('/:id', VehicleController.getById);
router.post('/', VehicleController.create);
router.put('/:id', VehicleController.update);
router.delete('/:id', VehicleController.delete);

export default router;

