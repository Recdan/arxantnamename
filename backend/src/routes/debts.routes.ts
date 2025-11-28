/**
 * Debts Routes
 * Маршруты для работы с задолженностями
 */

import { Router } from 'express';
import { DebtController } from '../controllers/DebtController';
import { authenticate } from '../middleware/auth';

const router = Router();

// Получить все задолженности
router.get('/', authenticate, DebtController.getAll);

// Получить статистику по задолженностям
router.get('/statistics', authenticate, DebtController.getStatistics);

// Отправить напоминание для конкретного заказа
router.post('/:workOrderId/remind', authenticate, DebtController.sendReminder);

// Отправить напоминания для всех задолженностей
router.post('/remind-all', authenticate, DebtController.sendAllReminders);

export default router;

