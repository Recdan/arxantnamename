import { Router } from 'express';
import { ExpenseController } from '../controllers/ExpenseController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, ExpenseController.getAll);
router.get('/:id', authenticate, ExpenseController.getById);
router.post('/', authenticate, ExpenseController.create);
router.put('/:id', authenticate, ExpenseController.update);
router.delete('/:id', authenticate, ExpenseController.delete);

export default router;

