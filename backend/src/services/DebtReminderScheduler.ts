/**
 * Debt Reminder Scheduler
 * Планировщик для автоматической отправки напоминаний о задолженности
 */

import * as cron from 'node-cron';
import { DebtReminderService } from './DebtReminderService';
import { logger } from '../utils/Logger';

export class DebtReminderScheduler {
    private static task: cron.ScheduledTask | null = null;

    /**
     * Запустить планировщик напоминаний
     * По умолчанию проверка каждый день в 9:00
     */
    static start(cronExpression: string = '0 9 * * *'): void {
        if (this.task) {
            logger.warn('Планировщик напоминаний о задолженности уже запущен');
            return;
        }

        logger.info(`Запуск планировщика напоминаний о задолженности (расписание: ${cronExpression})`);

        this.task = cron.schedule(cronExpression, async () => {
            try {
                logger.info('Запуск автоматической проверки задолженностей...');
                await DebtReminderService.sendRemindersForAllDebts();
            } catch (error) {
                logger.error('Ошибка при выполнении автоматической проверки задолженностей:', error);
            }
        }, {
            scheduled: true,
            timezone: 'Europe/Moscow'
        });

        logger.info('✅ Планировщик напоминаний о задолженности запущен');
    }

    /**
     * Остановить планировщик
     */
    static stop(): void {
        if (this.task) {
            this.task.stop();
            this.task = null;
            logger.info('Планировщик напоминаний о задолженности остановлен');
        }
    }

    /**
     * Перезапустить планировщик с новым расписанием
     */
    static restart(cronExpression: string = '0 9 * * *'): void {
        this.stop();
        this.start(cronExpression);
    }
}

