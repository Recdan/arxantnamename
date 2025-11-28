"use strict";
/**
 * VisitorController
 * REST API контроллеры для отслеживания посетителей
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.VisitorController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
const SESSION_TIMEOUT = 5 * 60 * 1000; // 5 минут бездействия = офлайн
class VisitorController {
    /**
     * POST /api/visitors/track
     * Создать или обновить сессию посетителя
     */
    static async trackVisit(req, res) {
        try {
            const { sessionId, userId, isCrmUser, currentPage, entryPage, referrer, ipAddress } = req.body;
            if (!sessionId) {
                return res.status(400).json({ error: 'sessionId обязателен' });
            }
            const now = new Date();
            const isSiteVisitor = !isCrmUser;
            // Ищем существующую сессию
            let session = await prisma_1.prisma.visitorSession.findUnique({
                where: { sessionId }
            });
            if (session) {
                // Обновляем существующую сессию
                session = await prisma_1.prisma.visitorSession.update({
                    where: { sessionId },
                    data: {
                        currentPage: currentPage || session.currentPage,
                        lastActivity: now,
                        pageViews: session.pageViews + 1,
                        isOnline: true,
                        isCrmUser: isCrmUser !== undefined ? isCrmUser : session.isCrmUser,
                        isSiteVisitor: isSiteVisitor,
                        userId: userId || session.userId,
                        referrer: referrer || session.referrer
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true
                            }
                        }
                    }
                });
            }
            else {
                // Создаем новую сессию
                session = await prisma_1.prisma.visitorSession.create({
                    data: {
                        sessionId,
                        userId: userId || null,
                        userAgent: req.headers['user-agent'] || 'Unknown',
                        entryPage: entryPage || currentPage || '/',
                        currentPage: currentPage || '/',
                        lastActivity: now,
                        pageViews: 1,
                        referrer: referrer || null,
                        ipAddress: ipAddress || req.ip || null,
                        isOnline: true,
                        isCrmUser: isCrmUser || false,
                        isSiteVisitor: isSiteVisitor
                    },
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true
                            }
                        }
                    }
                });
            }
            return res.json({ success: true, data: VisitorController.formatSession(session) });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при отслеживании визита:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/visitors/activity
     * Обновить активность текущей сессии
     */
    static async updateActivity(req, res) {
        try {
            const { sessionId, isCrmUser, currentPage } = req.body;
            if (!sessionId) {
                return res.status(400).json({ error: 'sessionId обязателен' });
            }
            const session = await prisma_1.prisma.visitorSession.findUnique({
                where: { sessionId }
            });
            if (!session) {
                return res.status(404).json({ error: 'Сессия не найдена' });
            }
            const updated = await prisma_1.prisma.visitorSession.update({
                where: { sessionId },
                data: {
                    lastActivity: new Date(),
                    currentPage: currentPage || session.currentPage,
                    pageViews: session.pageViews + 1,
                    isOnline: true,
                    isCrmUser: isCrmUser !== undefined ? isCrmUser : session.isCrmUser,
                    isSiteVisitor: !(isCrmUser !== undefined ? isCrmUser : session.isCrmUser)
                },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                }
            });
            return res.json({ success: true, data: VisitorController.formatSession(updated) });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении активности:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/visitors/online
     * Получить всех онлайн пользователей
     */
    static async getOnlineUsers(req, res) {
        try {
            const { onlySiteVisitors } = req.query;
            const now = new Date();
            const timeoutDate = new Date(now.getTime() - SESSION_TIMEOUT);
            const where = {
                lastActivity: {
                    gte: timeoutDate
                },
                isOnline: true
            };
            if (onlySiteVisitors === 'true') {
                where.isSiteVisitor = true;
            }
            const sessions = await prisma_1.prisma.visitorSession.findMany({
                where,
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true
                        }
                    }
                },
                orderBy: { lastActivity: 'desc' }
            });
            // Обновляем статус isOnline на основе lastActivity
            const onlineSessions = sessions.map((session) => ({
                ...VisitorController.formatSession(session),
                isOnline: true
            }));
            return res.json({ success: true, data: onlineSessions });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении онлайн пользователей:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * GET /api/visitors/stats
     * Получить статистику посещений
     */
    static async getStats(req, res) {
        try {
            const now = new Date();
            const timeoutDate = new Date(now.getTime() - SESSION_TIMEOUT);
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            // Онлайн пользователи (все: посетители сайта, клиенты в личном кабинете, пользователи CRM)
            const onlineUsers = await prisma_1.prisma.visitorSession.count({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true
                }
            });
            // Онлайн посетители сайта (не CRM)
            const onlineSiteVisitors = await prisma_1.prisma.visitorSession.count({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true,
                    isSiteVisitor: true,
                    isCrmUser: false // Явно исключаем CRM пользователей
                }
            });
            // Онлайн клиенты (авторизованные на сайте, но не в CRM)
            const onlineClients = await prisma_1.prisma.visitorSession.count({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true,
                    isSiteVisitor: true,
                    isCrmUser: false,
                    userId: { not: null } // Должен быть авторизованный пользователь
                }
            });
            // Онлайн гости (неавторизованные на сайте)
            const onlineGuests = await prisma_1.prisma.visitorSession.count({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true,
                    isSiteVisitor: true,
                    isCrmUser: false,
                    userId: null // Неавторизованный пользователь
                }
            });
            // Онлайн пользователи CRM
            const onlineCrmUsers = await prisma_1.prisma.visitorSession.count({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true,
                    isCrmUser: true
                }
            });
            // Визиты за сегодня (только посетители сайта)
            const todayVisits = await prisma_1.prisma.visitorSession.count({
                where: {
                    createdAt: { gte: today },
                    isSiteVisitor: true
                }
            });
            // Всего визитов (только посетители сайта)
            const totalVisits = await prisma_1.prisma.visitorSession.count({
                where: {
                    isSiteVisitor: true
                }
            });
            // Уникальные посетители (только посетители сайта)
            const uniqueVisitors = await prisma_1.prisma.visitorSession.groupBy({
                by: ['sessionId'],
                where: {
                    isSiteVisitor: true
                }
            });
            // Статистика по датам (последние 30 дней)
            const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
            const visitsByDate = await prisma_1.prisma.visitorSession.groupBy({
                by: ['createdAt'],
                where: {
                    createdAt: { gte: thirtyDaysAgo },
                    isSiteVisitor: true
                },
                _count: {
                    id: true
                }
            });
            // Топ страниц (только посетители сайта)
            const topPages = await prisma_1.prisma.visitorSession.groupBy({
                by: ['currentPage'],
                where: {
                    isSiteVisitor: true
                },
                _count: {
                    id: true
                },
                orderBy: {
                    _count: {
                        id: 'desc'
                    }
                },
                take: 10
            });
            // Средняя длительность сессии
            const activeSessions = await prisma_1.prisma.visitorSession.findMany({
                where: {
                    lastActivity: { gte: timeoutDate },
                    isOnline: true,
                    isSiteVisitor: true
                }
            });
            let averageSessionDuration = 0;
            if (activeSessions.length > 0) {
                const totalDuration = activeSessions.reduce((sum, session) => {
                    const start = new Date(session.startTime).getTime();
                    const end = new Date(session.lastActivity).getTime();
                    return sum + (end - start);
                }, 0);
                averageSessionDuration = Math.round(totalDuration / activeSessions.length / 1000 / 60); // в минутах
            }
            return res.json({
                success: true,
                data: {
                    onlineUsers: onlineUsers, // Все онлайн пользователи (включая клиентов в личном кабинете и пользователей CRM)
                    onlineSiteVisitors, // Посетители сайта (не CRM)
                    onlineClients, // Клиенты в личном кабинете
                    onlineGuests, // Гости (неавторизованные)
                    onlineCrmUsers, // Пользователи CRM
                    todayVisits,
                    totalVisits,
                    uniqueVisitors: uniqueVisitors.length,
                    visitsByDate: visitsByDate.map((v) => ({
                        date: v.createdAt.toISOString().split('T')[0],
                        count: v._count.id
                    })),
                    topPages: topPages.map((p) => ({
                        page: p.currentPage,
                        views: p._count.id
                    })),
                    averageSessionDuration
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении статистики:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * DELETE /api/visitors/sessions/:sessionId
     * Удалить сессию
     */
    static async deleteSession(req, res) {
        try {
            const { sessionId } = req.params;
            await prisma_1.prisma.visitorSession.delete({
                where: { sessionId }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении сессии:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * POST /api/visitors/cleanup
     * Очистить старые сессии (старше 30 дней)
     */
    static async cleanupOldSessions(req, res) {
        try {
            const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
            const result = await prisma_1.prisma.visitorSession.deleteMany({
                where: {
                    lastActivity: {
                        lt: thirtyDaysAgo
                    }
                }
            });
            return res.json({ success: true, deleted: result.count });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при очистке старых сессий:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    /**
     * Форматировать сессию для фронтенда
     */
    static formatSession(session) {
        return {
            id: session.id,
            sessionId: session.sessionId,
            userId: session.userId,
            userName: session.user?.name || null,
            userEmail: session.user?.email || null,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            entryPage: session.entryPage,
            currentPage: session.currentPage,
            startTime: session.startTime.toISOString(),
            lastActivity: session.lastActivity.toISOString(),
            pageViews: session.pageViews,
            referrer: session.referrer,
            isOnline: session.isOnline,
            isCrmUser: session.isCrmUser,
            isSiteVisitor: session.isSiteVisitor
        };
    }
}
exports.VisitorController = VisitorController;
//# sourceMappingURL=VisitorController.js.map