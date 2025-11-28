/**
 * UserSettingsController
 * REST API контроллеры для пользовательских настроек (замена localStorage)
 */

import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { AuthRequest } from '../middleware/auth';
import { prisma } from '../utils/prisma';

export class UserSettingsController {
    /**
     * GET /api/user-settings
     * Получить все настройки пользователя
     */
    static async getAllSettings(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const settings = await prisma.userSettings.findMany({
                where: { userId: req.user.id },
                select: {
                    key: true,
                    value: true,
                    updatedAt: true
                }
            });

            // Преобразуем в объект для удобства использования на фронтенде
            const settingsObject = settings.reduce((acc: any, setting: any) => {
                acc[setting.key] = setting.value;
                return acc;
            }, {} as Record<string, any>);

            return res.json({
                success: true,
                data: settingsObject
            });
        } catch (error: any) {
            logger.error('Ошибка при получении настроек:', error);
            return res.status(500).json({ error: 'Ошибка при получении настроек' });
        }
    }

    /**
     * GET /api/user-settings/:key
     * Получить конкретную настройку пользователя
     */
    static async getSetting(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const { key } = req.params;

            const setting = await prisma.userSettings.findUnique({
                where: {
                    userId_key: {
                        userId: req.user.id,
                        key: key
                    }
                }
            });

            if (!setting) {
                return res.json({
                    success: true,
                    data: {
                        key,
                        value: null,
                        updatedAt: null
                    }
                });
            }

            return res.json({
                success: true,
                data: {
                    key: setting.key,
                    value: setting.value,
                    updatedAt: setting.updatedAt
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при получении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при получении настройки' });
        }
    }

    /**
     * POST /api/user-settings
     * Создать или обновить настройку пользователя
     */
    static async setSetting(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const { key, value } = req.body;

            if (!key || value === undefined) {
                return res.status(400).json({ error: 'Ключ и значение обязательны' });
            }

            const setting = await prisma.userSettings.upsert({
                where: {
                    userId_key: {
                        userId: req.user.id,
                        key: key
                    }
                },
                update: {
                    value: value
                },
                create: {
                    userId: req.user.id,
                    key: key,
                    value: value
                }
            });

            return res.json({
                success: true,
                data: {
                    key: setting.key,
                    value: setting.value,
                    updatedAt: setting.updatedAt
                }
            });
        } catch (error: any) {
            logger.error('Ошибка при сохранении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при сохранении настройки' });
        }
    }

    /**
     * PUT /api/user-settings/batch
     * Массовое обновление настроек пользователя
     */
    static async setBatchSettings(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const { settings } = req.body;

            if (!settings || typeof settings !== 'object') {
                return res.status(400).json({ error: 'Настройки должны быть объектом' });
            }

            const operations = Object.entries(settings).map(([key, value]) => 
                prisma.userSettings.upsert({
                    where: {
                        userId_key: {
                            userId: req.user!.id,
                            key: key
                        }
                    },
                    update: {
                        value: value as any
                    },
                    create: {
                        userId: req.user!.id,
                        key: key,
                        value: value as any
                    }
                })
            );

            await Promise.all(operations);

            return res.json({
                success: true,
                message: 'Настройки успешно обновлены'
            });
        } catch (error: any) {
            logger.error('Ошибка при массовом обновлении настроек:', error);
            return res.status(500).json({ error: 'Ошибка при обновлении настроек' });
        }
    }

    /**
     * DELETE /api/user-settings/:key
     * Удалить настройку пользователя
     */
    static async deleteSetting(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const { key } = req.params;

            await prisma.userSettings.delete({
                where: {
                    userId_key: {
                        userId: req.user.id,
                        key: key
                    }
                }
            });

            return res.json({
                success: true,
                message: 'Настройка удалена'
            });
        } catch (error: any) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Настройка не найдена' });
            }
            logger.error('Ошибка при удалении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при удалении настройки' });
        }
    }

    /**
     * DELETE /api/user-settings
     * Удалить все настройки пользователя
     */
    static async deleteAllSettings(req: AuthRequest, res: Response) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }

            const result = await prisma.userSettings.deleteMany({
                where: { userId: req.user.id }
            });

            return res.json({
                success: true,
                message: `Удалено настроек: ${result.count}`
            });
        } catch (error: any) {
            logger.error('Ошибка при удалении всех настроек:', error);
            return res.status(500).json({ error: 'Ошибка при удалении настроек' });
        }
    }
}
