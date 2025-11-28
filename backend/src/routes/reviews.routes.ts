import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { ReviewController } from '../controllers/ReviewController';

const router = Router();

// Все маршруты требуют аутентификации
router.get('/', authenticate, ReviewController.getAll);
router.get('/published', ReviewController.getPublished); // Публичный маршрут для сайта
router.get('/:id', authenticate, ReviewController.getById);
router.post('/', authenticate, ReviewController.create);
router.put('/:id', authenticate, ReviewController.update);
router.delete('/:id', authenticate, ReviewController.delete);

export default router;

