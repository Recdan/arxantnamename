"use strict";
/**
 * UserSettingsController
 * REST API контроллеры для пользовательских настроек (замена localStorage)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class UserSettingsController {
    /**
     * GET /api/user-settings
     * Получить все настройки пользователя
     */
    static async getAllSettings(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const settings = await prisma_1.prisma.userSettings.findMany({
                where: { userId: req.user.id },
                select: {
                    key: true,
                    value: true,
                    updatedAt: true
                }
            });
            // Преобразуем в объект для удобства использования на фронтенде
            const settingsObject = settings.reduce((acc, setting) => {
                acc[setting.key] = setting.value;
                return acc;
            }, {});
            return res.json({
                success: true,
                data: settingsObject
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении настроек:', error);
            return res.status(500).json({ error: 'Ошибка при получении настроек' });
        }
    }
    /**
     * GET /api/user-settings/:key
     * Получить конкретную настройку пользователя
     */
    static async getSetting(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { key } = req.params;
            const setting = await prisma_1.prisma.userSettings.findUnique({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при получении настройки' });
        }
    }
    /**
     * POST /api/user-settings
     * Создать или обновить настройку пользователя
     */
    static async setSetting(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { key, value } = req.body;
            if (!key || value === undefined) {
                return res.status(400).json({ error: 'Ключ и значение обязательны' });
            }
            const setting = await prisma_1.prisma.userSettings.upsert({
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
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при сохранении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при сохранении настройки' });
        }
    }
    /**
     * PUT /api/user-settings/batch
     * Массовое обновление настроек пользователя
     */
    static async setBatchSettings(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { settings } = req.body;
            if (!settings || typeof settings !== 'object') {
                return res.status(400).json({ error: 'Настройки должны быть объектом' });
            }
            const operations = Object.entries(settings).map(([key, value]) => prisma_1.prisma.userSettings.upsert({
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
            }));
            await Promise.all(operations);
            return res.json({
                success: true,
                message: 'Настройки успешно обновлены'
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при массовом обновлении настроек:', error);
            return res.status(500).json({ error: 'Ошибка при обновлении настроек' });
        }
    }
    /**
     * DELETE /api/user-settings/:key
     * Удалить настройку пользователя
     */
    static async deleteSetting(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { key } = req.params;
            await prisma_1.prisma.userSettings.delete({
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
        }
        catch (error) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Настройка не найдена' });
            }
            Logger_1.logger.error('Ошибка при удалении настройки:', error);
            return res.status(500).json({ error: 'Ошибка при удалении настройки' });
        }
    }
    /**
     * DELETE /api/user-settings
     * Удалить все настройки пользователя
     */
    static async deleteAllSettings(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const result = await prisma_1.prisma.userSettings.deleteMany({
                where: { userId: req.user.id }
            });
            return res.json({
                success: true,
                message: `Удалено настроек: ${result.count}`
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении всех настроек:', error);
            return res.status(500).json({ error: 'Ошибка при удалении настроек' });
        }
    }
}
exports.UserSettingsController = UserSettingsController;
//# sourceMappingURL=UserSettingsController.js.map