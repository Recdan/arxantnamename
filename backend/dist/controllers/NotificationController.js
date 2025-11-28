"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationController = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
const client_1 = require("@prisma/client");
class NotificationController {
    static normalizeType(type) {
        if (!type) {
            return client_1.NotificationType.NEW_APPLICATION;
        }
        const upper = type.toString().toUpperCase().trim();
        // Маппинг строковых значений в enum значения Prisma
        const typeMap = {
            'NEW_APPLICATION': client_1.NotificationType.NEW_APPLICATION,
            'DEBT_REMINDER': client_1.NotificationType.DEBT_REMINDER,
            'ORDER_STATUS_CHANGED': client_1.NotificationType.ORDER_STATUS_CHANGED,
            'NEW_PRODUCT_FROM_API': client_1.NotificationType.NEW_PRODUCT_FROM_API,
            'LOW_STOCK': client_1.NotificationType.LOW_STOCK,
            'PAYROLL_CALCULATED': client_1.NotificationType.PAYROLL_CALCULATED,
            // Поддержка snake_case формата (для совместимости с фронтендом)
            'new_application': client_1.NotificationType.NEW_APPLICATION,
            'debt_reminder': client_1.NotificationType.DEBT_REMINDER,
            'order_status_changed': client_1.NotificationType.ORDER_STATUS_CHANGED,
            'new_product_from_api': client_1.NotificationType.NEW_PRODUCT_FROM_API,
            'low_stock': client_1.NotificationType.LOW_STOCK,
            'payroll_calculated': client_1.NotificationType.PAYROLL_CALCULATED,
        };
        // Пробуем найти в верхнем регистре
        if (typeMap[upper]) {
            return typeMap[upper];
        }
        // Пробуем найти исходное значение
        if (typeMap[type]) {
            return typeMap[type];
        }
        // По умолчанию возвращаем NEW_APPLICATION
        return client_1.NotificationType.NEW_APPLICATION;
    }
    static formatNotification(notification) {
        let type = notification.type;
        if (typeof type === 'string') {
            if (type === 'NEW_APPLICATION')
                type = 'new_application';
            if (type === 'ORDER_STATUS_CHANGED')
                type = 'order_status_changed';
            if (type === 'NEW_PRODUCT_FROM_API')
                type = 'new_product_from_api';
        }
        return {
            id: notification.id,
            userId: notification.userId || undefined,
            type,
            title: notification.title,
            message: notification.message,
            relatedId: notification.relatedId || undefined,
            relatedType: notification.relatedType || undefined,
            isRead: notification.isRead,
            createdAt: notification.createdAt.toISOString(),
        };
    }
    static async create(req, res) {
        try {
            const creatorId = req.user?.id;
            if (!creatorId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }
            const { type, title, message, relatedId, relatedType, userId } = req.body || {};
            if (!type || !title || !message) {
                return res.status(400).json({ error: 'Требуются поля type, title и message' });
            }
            const notification = await prisma_1.prisma.notification.create({
                data: {
                    userId: userId || null,
                    type: NotificationController.normalizeType(type),
                    title: title.trim(),
                    message: message.trim(),
                    relatedId: relatedId || null,
                    relatedType: relatedType || null,
                },
            });
            return res.status(201).json({ success: true, data: NotificationController.formatNotification(notification) });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при создании уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async getAll(req, res) {
        try {
            const userId = req.user?.id;
            const { isRead } = req.query;
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }
            const where = {
                OR: [
                    { userId: userId }, // Уведомления для текущего пользователя
                    { userId: null } // Общие уведомления для всех
                ]
            };
            if (isRead !== undefined) {
                where.isRead = isRead === 'true';
            }
            const notifications = await prisma_1.prisma.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' }
            });
            const formatted = notifications.map(NotificationController.formatNotification);
            return res.json({ success: true, data: formatted });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при получении уведомлений:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async markAsRead(req, res) {
        try {
            const userId = req.user?.id;
            const id = parseInt(req.params.id);
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }
            // Проверяем, что уведомление принадлежит пользователю или является общим
            const notification = await prisma_1.prisma.notification.findFirst({
                where: {
                    id,
                    OR: [
                        { userId: userId },
                        { userId: null }
                    ]
                }
            });
            if (!notification) {
                return res.status(404).json({ error: 'Уведомление не найдено' });
            }
            const updated = await prisma_1.prisma.notification.update({
                where: { id },
                data: { isRead: true }
            });
            return res.json({ success: true, data: updated });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async markAllAsRead(req, res) {
        try {
            const userId = req.user?.id;
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }
            await prisma_1.prisma.notification.updateMany({
                where: {
                    isRead: false,
                    OR: [
                        { userId: userId },
                        { userId: null }
                    ]
                },
                data: { isRead: true }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при обновлении уведомлений:', error);
            return res.status(500).json({ error: error.message });
        }
    }
    static async delete(req, res) {
        try {
            const userId = req.user?.id;
            const id = parseInt(req.params.id);
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }
            // Проверяем, что уведомление принадлежит пользователю или является общим
            const notification = await prisma_1.prisma.notification.findFirst({
                where: {
                    id,
                    OR: [
                        { userId: userId },
                        { userId: null }
                    ]
                }
            });
            if (!notification) {
                return res.status(404).json({ error: 'Уведомление не найдено' });
            }
            await prisma_1.prisma.notification.delete({
                where: { id }
            });
            return res.json({ success: true });
        }
        catch (error) {
            Logger_1.logger.error('Ошибка при удалении уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}
exports.NotificationController = NotificationController;
//# sourceMappingURL=NotificationController.js.map