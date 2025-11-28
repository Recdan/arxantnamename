import { Router } from 'express';
import { CashRegisterController } from '../controllers/CashRegisterController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, CashRegisterController.getBalance);
router.post('/transactions', authenticate, CashRegisterController.addTransaction);
router.delete('/transactions/:id', authenticate, CashRegisterController.deleteTransaction);

export default router;

