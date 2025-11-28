import { Request, Response } from 'express';
import { logger } from '../utils/Logger';

/**
 * LogsController
 * Принимает фронтовые логи/ошибки и просто пишет их в серверный лог,
 * чтобы фронт не получал 404.
 */
export class LogsController {
    static async create(req: Request, res: Response) {
        try {
            const { level = 'info', message = '', context = {}, error } = req.body || {};

            logger.info('Client log entry', {
                level,
                message,
                context,
                error,
            }, 'LogsController.create');

            return res.status(204).send();
        } catch (err: any) {
            logger.error('Не удалось обработать клиентский лог', { error: err?.message || err }, 'LogsController.create');
            return res.status(500).json({ success: false, error: 'Не удалось сохранить лог' });
        }
    }
}

