/**
 * Debt Controller
 * Контроллер для работы с задолженностями
 */

import { Request, Response } from 'express';
import { DebtReminderService } from '../services/DebtReminderService';
import { logger } from '../utils/Logger';
import { AuthRequest } from '../middleware/auth';

export class DebtController {
    /**
     * Получить все задолженности
     */
    static async getAll(req: AuthRequest, res: Response): Promise<void> {
        try {
            const debts = await DebtReminderService.getDebts();
            res.json({
                success: true,
                data: debts
            });
        } catch (error: any) {
            logger.error('Ошибка при получении задолженностей:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении задолженностей',
                message: error.message
            });
        }
    }

    /**
     * Получить статистику по задолженностям
     */
    static async getStatistics(req: AuthRequest, res: Response): Promise<void> {
        try {
            const statistics = await DebtReminderService.getDebtStatistics();
            res.json({
                success: true,
                data: statistics
            });
        } catch (error: any) {
            logger.error('Ошибка при получении статистики по задолженностям:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при получении статистики',
                message: error.message
            });
        }
    }

    /**
     * Отправить напоминание вручную
     */
    static async sendReminder(req: AuthRequest, res: Response): Promise<void> {
        try {
            const { workOrderId } = req.params;
            
            if (!workOrderId) {
                res.status(400).json({
                    success: false,
                    error: 'Не указан ID заказ-наряда'
                });
                return;
            }

            const debts = await DebtReminderService.getDebts();
            const debt = debts.find(d => d.workOrderId === parseInt(workOrderId));

            if (!debt) {
                res.status(404).json({
                    success: false,
                    error: 'Задолженность не найдена'
                });
                return;
            }

            await DebtReminderService.sendDebtReminder(debt);
            
            res.json({
                success: true,
                message: 'Напоминание отправлено'
            });
        } catch (error: any) {
            logger.error('Ошибка при отправке напоминания:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при отправке напоминания',
                message: error.message
            });
        }
    }

    /**
     * Отправить напоминания для всех задолженностей
     */
    static async sendAllReminders(req: AuthRequest, res: Response): Promise<void> {
        try {
            await DebtReminderService.sendRemindersForAllDebts();
            res.json({
                success: true,
                message: 'Напоминания отправлены'
            });
        } catch (error: any) {
            logger.error('Ошибка при отправке напоминаний:', error);
            res.status(500).json({
                success: false,
                error: 'Ошибка при отправке напоминаний',
                message: error.message
            });
        }
    }
}

