"use strict";
/**
 * ActivityLogController
 * Контроллер для работы с логами активности
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityLogController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class ActivityLogController {
    /**
     * GET /api/activity-logs
     * Получить список логов активности с фильтрацией и пагинацией
     */
    static async getAll(req, res) {
        try {
            const { page = '1', limit = '50', action, entityType, entityId, userId, startDate, endDate, search } = req.query;
            const pageNum = parseInt(page, 10);
            const limitNum = parseInt(limit, 10);
            const skip = (pageNum - 1) * limitNum;
            // Строим условия фильтрации
            const where = {};
            if (action) {
                where.action = action;
            }
            if (entityType) {
                where.entityType = entityType;
            }
            if (entityId) {
                where.entityId = parseInt(entityId, 10);
            }
            if (userId) {
                where.userId = parseInt(userId, 10);
            }
            if (startDate || endDate) {
                where.createdAt = {};
                if (startDate) {
                    where.createdAt.gte = new Date(startDate);
                }
                if (endDate) {
                    where.createdAt.lte = new Date(endDate);
                }
            }
            if (search) {
                where.OR = [
                    { description: { contains: search, mode: 'insensitive' } },
                    { entityName: { contains: search, mode: 'insensitive' } }
                ];
            }
            // Получаем логи с информацией о пользователе
            const [logs, total] = await Promise.all([
                prisma_1.prisma.activityLog.findMany({
                    where,
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                                role: true
                            }
                        }
                    },
                    orderBy: {
                        createdAt: 'desc'
                    },
                    skip,
                    take: limitNum
                }),
                prisma_1.prisma.activityLog.count({ where })
            ]);
            // Форматируем ответ
            const formattedLogs = logs.map((log) => ({
                id: log.id,
                userId: log.userId,
                user: log.user ? {
                    id: log.user.id,
                    name: log.user.name,
                    email: log.user.email,
                    role: log.user.role
                } : null,
                action: log.action,
                entityType: log.entityType,
                entityId: log.entityId,
                entityName: log.entityName,
                description: log.description,
                changes: log.changes,
                ipAddress: log.ipAddress,
                userAgent: log.userAgent,
                metadata: log.metadata,
                createdAt: log.createdAt
            }));
            return res.json({
                success: true,
                data: {
                    logs: formattedLogs,
                    pagination: {
                        page: pageNum,
                        limit: limitNum,
                        total,
                        totalPages: Math.ceil(total / limitNum)
                    }
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении логов активности:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Внутренняя ошибка сервера'
            });
        }
    }
    /**
     * GET /api/activity-logs/:id
     * Получить детальную информацию о логе
     */
    static async getById(req, res) {
        try {
            const id = parseInt(req.params.id, 10);
            const log = await prisma_1.prisma.activityLog.findUnique({
                where: { id },
                include: {
                    user: {
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            role: true
                        }
                    }
                }
            });
            if (!log) {
                return res.status(404).json({
                    success: false,
                    error: 'Лог не найден'
                });
            }
            return res.json({
                success: true,
                data: {
                    id: log.id,
                    userId: log.userId,
                    user: log.user ? {
                        id: log.user.id,
                        name: log.user.name,
                        email: log.user.email,
                        role: log.user.role
                    } : null,
                    action: log.action,
                    entityType: log.entityType,
                    entityId: log.entityId,
                    entityName: log.entityName,
                    description: log.description,
                    changes: log.changes,
                    ipAddress: log.ipAddress,
                    userAgent: log.userAgent,
                    metadata: log.metadata,
                    createdAt: log.createdAt
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении лога активности:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Внутренняя ошибка сервера'
            });
        }
    }
    /**
     * GET /api/activity-logs/stats
     * Получить статистику по логам
     */
    static async getStats(req, res) {
        try {
            const { startDate, endDate } = req.query;
            const where = {};
            if (startDate || endDate) {
                where.createdAt = {};
                if (startDate) {
                    where.createdAt.gte = new Date(startDate);
                }
                if (endDate) {
                    where.createdAt.lte = new Date(endDate);
                }
            }
            const [total, byAction, byEntityType, byUser, recentActivity] = await Promise.all([
                // Общее количество
                prisma_1.prisma.activityLog.count({ where }),
                // По типам действий
                prisma_1.prisma.activityLog.groupBy({
                    by: ['action'],
                    where,
                    _count: { action: true }
                }),
                // По типам сущностей
                prisma_1.prisma.activityLog.groupBy({
                    by: ['entityType'],
                    where,
                    _count: { entityType: true }
                }),
                // По пользователям
                prisma_1.prisma.activityLog.groupBy({
                    by: ['userId'],
                    where,
                    _count: { userId: true }
                }),
                // Последняя активность
                prisma_1.prisma.activityLog.findMany({
                    where,
                    orderBy: { createdAt: 'desc' },
                    take: 10,
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true
                            }
                        }
                    }
                })
            ]);
            // Получаем информацию о пользователях для статистики
            const userIds = byUser.map((item) => item.userId).filter((id) => id !== null);
            const users = userIds.length > 0 ? await prisma_1.prisma.user.findMany({
                where: { id: { in: userIds } },
                select: { id: true, name: true, email: true }
            }) : [];
            const byUserWithNames = byUser.map((item) => ({
                userId: item.userId,
                count: item._count.userId,
                user: item.userId ? users.find((u) => u.id === item.userId) || null : null
            }));
            return res.json({
                success: true,
                data: {
                    total,
                    byAction: byAction.map((item) => ({
                        action: item.action,
                        count: item._count.action
                    })),
                    byEntityType: byEntityType.map((item) => ({
                        entityType: item.entityType,
                        count: item._count.entityType
                    })),
                    byUser: byUserWithNames,
                    recentActivity: recentActivity.map((log) => ({
                        id: log.id,
                        action: log.action,
                        entityType: log.entityType,
                        description: log.description,
                        user: log.user,
                        createdAt: log.createdAt
                    }))
                }
            });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении статистики логов:', error);
            return res.status(500).json({
                success: false,
                error: error.message || 'Внутренняя ошибка сервера'
            });
        }
    }
}
exports.ActivityLogController = ActivityLogController;
//# sourceMappingURL=ActivityLogController.js.map