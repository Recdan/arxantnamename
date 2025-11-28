/**
 * Маршруты для аутентификации
 */

import { Router } from 'express';
import { AuthController } from '../controllers/AuthController';
import { requireAuth } from '../middleware/auth';

const router = Router();

// Маршруты авторизации не требуют аутентификации
router.post('/login', AuthController.login);
router.post('/register', AuthController.register);
router.post('/logout', AuthController.logout);
router.get('/me', requireAuth, AuthController.me);

export default router;

