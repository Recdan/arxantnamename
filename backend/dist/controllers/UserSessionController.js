"use strict";
/**
 * UserSessionController
 * REST API контроллеры для управления сессиями пользователей (замена localStorage)
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSessionController = void 0;
const Logger_1 = require("../utils/Logger");
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const ActivityLogService_1 = require("../services/ActivityLogService");
const prisma_1 = require("../utils/prisma");
class UserSessionController {
    /**
     * POST /api/user-sessions/create
     * Создать новую сессию пользователя
     */
    static async createSession(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { expiresAt, userAgent, ipAddress } = req.body;
            // Генерируем уникальный токен сессии
            const JWT_SECRET = process.env.JWT_SECRET;
            if (!JWT_SECRET || JWT_SECRET === 'your-secret-key') {
                Logger_1.logger.error('JWT_SECRET не установлен или использует дефолтное значение!', {}, 'UserSessionController.createSession');
                return res.status(500).json({
                    success: false,
                    error: 'Ошибка конфигурации сервера. Обратитесь к администратору.'
                });
            }
            const sessionToken = jsonwebtoken_1.default.sign({
                userId: req.user.id,
                sessionId: Date.now() + Math.random()
            }, JWT_SECRET, { expiresIn: '24h' });
            const session = await prisma_1.prisma.userSession.create({
                data: {
                    userId: req.user.id,
                    token: sessionToken,
                    expiresAt: new Date(expiresAt),
                    userAgent: userAgent || req.headers['user-agent'] || null,
                    ipAddress: ipAddress || req.ip || null
                }
            });
            return res.json({
                success: true,
                data: {
                    id: session.id,
                    token: session.token,
                    expiresAt: session.expiresAt,
                    createdAt: session.createdAt
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании сессии', { error: error.message || error }, 'UserSessionController.createSession');
            return res.status(500).json({
                success: false,
                error: error.message || 'Ошибка при создании сессии'
            });
        }
    }
    /**
     * GET /api/user-sessions
     * Получить все активные сессии пользователя
     */
    static async getUserSessions(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const sessions = await prisma_1.prisma.userSession.findMany({
                where: {
                    userId: req.user.id,
                    isActive: true,
                    expiresAt: {
                        gt: new Date()
                    }
                },
                select: {
                    id: true,
                    token: true,
                    expiresAt: true,
                    userAgent: true,
                    ipAddress: true,
                    createdAt: true,
                    updatedAt: true
                },
                orderBy: {
                    createdAt: 'desc'
                }
            });
            return res.json({
                success: true,
                data: sessions
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении сессий:', error);
            return res.status(500).json({ error: 'Ошибка при получении сессий' });
        }
    }
    /**
     * POST /api/user-sessions/validate
     * Проверить валидность сессии
     */
    static async validateSession(req, res) {
        try {
            const { token } = req.body;
            if (!token) {
                return res.status(400).json({ error: 'Токен обязателен' });
            }
            const session = await prisma_1.prisma.userSession.findUnique({
                where: { token },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            role: true,
                            position: true,
                            phone: true,
                            address: true,
                            discountCard: true,
                            isActive: true
                        }
                    }
                }
            });
            if (!session || !session.isActive || session.expiresAt < new Date()) {
                return res.status(401).json({ error: 'Сессия недействительна или истекла' });
            }
            if (!session.user || !session.user.isActive) {
                return res.status(401).json({ error: 'Пользователь неактивен' });
            }
            // Обновляем время последней активности
            await prisma_1.prisma.userSession.update({
                where: { id: session.id },
                data: { updatedAt: new Date() }
            });
            return res.json({
                success: true,
                data: {
                    session: {
                        id: session.id,
                        expiresAt: session.expiresAt
                    },
                    user: session.user
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при валидации сессии:', error);
            return res.status(500).json({ error: 'Ошибка при валидации сессии' });
        }
    }
    /**
     * POST /api/user-sessions/refresh
     * Обновить сессию пользователя
     */
    static async refreshSession(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { sessionId, expiresAt } = req.body;
            if (!sessionId) {
                return res.status(400).json({ error: 'ID сессии обязателен' });
            }
            const numericSessionId = Number(sessionId);
            if (!Number.isFinite(numericSessionId)) {
                return res.status(400).json({ error: 'Некорректный ID сессии' });
            }
            const sessionRecord = await prisma_1.prisma.userSession.findFirst({
                where: {
                    id: numericSessionId,
                    userId: req.user.id
                }
            });
            if (!sessionRecord) {
                return res.status(404).json({ error: 'Сессия не найдена' });
            }
            const session = await prisma_1.prisma.userSession.update({
                where: {
                    id: sessionRecord.id
                },
                data: {
                    expiresAt: new Date(expiresAt || Date.now() + 24 * 60 * 60 * 1000), // +24 часа по умолчанию
                    updatedAt: new Date()
                }
            });
            return res.json({
                success: true,
                data: {
                    id: session.id,
                    expiresAt: session.expiresAt,
                    updatedAt: session.updatedAt
                }
            });
        }
        catch (error) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Сессия не найдена' });
            }
            Logger_1.logger.error('Ошибка при обновлении сессии:', error);
            return res.status(500).json({ error: 'Ошибка при обновлении сессии' });
        }
    }
    /**
     * DELETE /api/user-sessions/:sessionId
     * Удалить конкретную сессию
     */
    static async deleteSession(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const { sessionId } = req.params;
            // Получаем информацию о пользователе для логирования
            const user = await prisma_1.prisma.user.findUnique({
                where: { id: req.user.id },
                select: { email: true }
            });
            const numericSessionId = Number(sessionId);
            if (!Number.isFinite(numericSessionId)) {
                return res.status(400).json({ error: 'Некорректный ID сессии' });
            }
            const sessionRecord = await prisma_1.prisma.userSession.findFirst({
                where: {
                    id: numericSessionId,
                    userId: req.user.id
                }
            });
            if (!sessionRecord) {
                return res.status(404).json({ error: 'Сессия не найдена' });
            }
            await prisma_1.prisma.userSession.update({
                where: {
                    id: sessionRecord.id
                },
                data: {
                    isActive: false
                }
            });
            // Логируем выход из системы
            if (user) {
                const ipAddress = ActivityLogService_1.ActivityLogService.getIpAddress(req);
                const userAgent = ActivityLogService_1.ActivityLogService.getUserAgent(req);
                ActivityLogService_1.ActivityLogService.logLogout(req.user.id, user.email, ipAddress, userAgent).catch(err => {
                    Logger_1.logger.error('Ошибка при логировании выхода:', err);
                });
            }
            return res.json({
                success: true,
                message: 'Сессия завершена'
            });
        }
        catch (error) {
            if (error.code === 'P2025') {
                return res.status(404).json({ error: 'Сессия не найдена' });
            }
            Logger_1.logger.error('Ошибка при удалении сессии:', error);
            return res.status(500).json({ error: 'Ошибка при удалении сессии' });
        }
    }
    /**
     * DELETE /api/user-sessions/logout-all
     * Завершить все сессии пользователя
     */
    static async logoutAllSessions(req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Пользователь не авторизован' });
            }
            const result = await prisma_1.prisma.userSession.updateMany({
                where: {
                    userId: req.user.id,
                    isActive: true
                },
                data: {
                    isActive: false
                }
            });
            return res.json({
                success: true,
                message: `Завершено сессий: ${result.count}`
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при завершении всех сессий:', error);
            return res.status(500).json({ error: 'Ошибка при завершении сессий' });
        }
    }
    /**
     * POST /api/user-sessions/cleanup
     * Очистить истекшие сессии
     */
    static async cleanupExpiredSessions(req, res) {
        try {
            const result = await prisma_1.prisma.userSession.updateMany({
                where: {
                    OR: [
                        { expiresAt: { lt: new Date() } },
                        { isActive: false }
                    ]
                },
                data: {
                    isActive: false
                }
            });
            return res.json({
                success: true,
                message: `Очищено сессий: ${result.count}`
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при очистке сессий:', error);
            return res.status(500).json({ error: 'Ошибка при очистке сессий' });
        }
    }
}
exports.UserSessionController = UserSessionController;
//# sourceMappingURL=UserSessionController.js.map