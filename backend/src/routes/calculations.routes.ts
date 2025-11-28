import { Router } from 'express';
import { CalculationController } from '../controllers/CalculationController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, CalculationController.getAll);
router.get('/:id', authenticate, CalculationController.getById);
router.post('/', authenticate, CalculationController.create);
router.put('/:id', authenticate, CalculationController.update);
router.delete('/:id', authenticate, CalculationController.delete);

export default router;

