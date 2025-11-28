import { Router } from 'express';
import { SupplierController } from '../controllers/SupplierController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, SupplierController.getAll);
router.get('/:id', authenticate, SupplierController.getById);
router.post('/', authenticate, SupplierController.create);
router.put('/:id', authenticate, SupplierController.update);
router.delete('/:id', authenticate, SupplierController.delete);

export default router;

