import { Router } from 'express';
import { SelfServiceCarWashController } from '../controllers/SelfServiceCarWashController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/', authenticate, SelfServiceCarWashController.getAll);
router.get('/:id', authenticate, SelfServiceCarWashController.getById);
router.post('/', authenticate, SelfServiceCarWashController.create);
router.put('/:id', authenticate, SelfServiceCarWashController.update);
router.delete('/:id', authenticate, SelfServiceCarWashController.delete);

export default router;

