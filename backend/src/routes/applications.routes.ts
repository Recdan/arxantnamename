import { Router } from 'express';
import { ApplicationController } from '../controllers/ApplicationController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Публичный endpoint для создания заявок с сайта
router.post('/', ApplicationController.create);

// Защищенные endpoints для управления заявками
router.get('/', authenticate, ApplicationController.getAll);
router.get('/:id', authenticate, ApplicationController.getById);
router.put('/:id', authenticate, ApplicationController.update);
router.delete('/:id', authenticate, ApplicationController.delete);

export default router;

