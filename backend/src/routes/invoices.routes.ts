import { Router } from 'express';
import { InvoiceController } from '../controllers/InvoiceController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, InvoiceController.getAll);
router.get('/:id', authenticate, InvoiceController.getById);
router.post('/', authenticate, InvoiceController.create);
router.put('/:id', authenticate, InvoiceController.update);
router.delete('/:id', authenticate, InvoiceController.delete);

export default router;

