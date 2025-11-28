import { Request, Response } from 'express';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';
import { NotificationType } from '@prisma/client';

export class NotificationController {
    static normalizeType(type: string): NotificationType {
        if (!type) {
            return NotificationType.NEW_APPLICATION;
        }
        
        const upper = type.toString().toUpperCase().trim();
        
        // Маппинг строковых значений в enum значения Prisma
        const typeMap: { [key: string]: NotificationType } = {
            'NEW_APPLICATION': NotificationType.NEW_APPLICATION,
            'DEBT_REMINDER': NotificationType.DEBT_REMINDER,
            'ORDER_STATUS_CHANGED': NotificationType.ORDER_STATUS_CHANGED,
            'NEW_PRODUCT_FROM_API': NotificationType.NEW_PRODUCT_FROM_API,
            'LOW_STOCK': NotificationType.LOW_STOCK,
            'PAYROLL_CALCULATED': NotificationType.PAYROLL_CALCULATED,
            // Поддержка snake_case формата (для совместимости с фронтендом)
            'new_application': NotificationType.NEW_APPLICATION,
            'debt_reminder': NotificationType.DEBT_REMINDER,
            'order_status_changed': NotificationType.ORDER_STATUS_CHANGED,
            'new_product_from_api': NotificationType.NEW_PRODUCT_FROM_API,
            'low_stock': NotificationType.LOW_STOCK,
            'payroll_calculated': NotificationType.PAYROLL_CALCULATED,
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
        return NotificationType.NEW_APPLICATION;
    }

    static formatNotification(notification: any) {
        let type = notification.type;
        if (typeof type === 'string') {
            if (type === 'NEW_APPLICATION') type = 'new_application';
            if (type === 'ORDER_STATUS_CHANGED') type = 'order_status_changed';
            if (type === 'NEW_PRODUCT_FROM_API') type = 'new_product_from_api';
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

    static async create(req: Request, res: Response) {
        try {
            const creatorId = (req as any).user?.id;
            if (!creatorId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }

            const { type, title, message, relatedId, relatedType, userId } = req.body || {};

            if (!type || !title || !message) {
                return res.status(400).json({ error: 'Требуются поля type, title и message' });
            }

            const notification = await prisma.notification.create({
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
        } catch (error: any) {
            logger.error('Ошибка при создании уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async getAll(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.id;
            const { isRead } = req.query;
            
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }

            const where: any = {
                OR: [
                    { userId: userId }, // Уведомления для текущего пользователя
                    { userId: null }    // Общие уведомления для всех
                ]
            };
            
            if (isRead !== undefined) {
                where.isRead = isRead === 'true';
            }

            const notifications = await prisma.notification.findMany({
                where,
                orderBy: { createdAt: 'desc' }
            });

            const formatted = notifications.map(NotificationController.formatNotification);

            return res.json({ success: true, data: formatted });
        } catch (error: any) {
            logger.error('Ошибка при получении уведомлений:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async markAsRead(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.id;
            const id = parseInt(req.params.id);
            
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }

            // Проверяем, что уведомление принадлежит пользователю или является общим
            const notification = await prisma.notification.findFirst({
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

            const updated = await prisma.notification.update({
                where: { id },
                data: { isRead: true }
            });

            return res.json({ success: true, data: updated });
        } catch (error: any) {
            logger.error('Ошибка при обновлении уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async markAllAsRead(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.id;
            
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }

            await prisma.notification.updateMany({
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
        } catch (error: any) {
            logger.error('Ошибка при обновлении уведомлений:', error);
            return res.status(500).json({ error: error.message });
        }
    }

    static async delete(req: Request, res: Response) {
        try {
            const userId = (req as any).user?.id;
            const id = parseInt(req.params.id);
            
            if (!userId) {
                return res.status(401).json({ error: 'Необходима авторизация' });
            }

            // Проверяем, что уведомление принадлежит пользователю или является общим
            const notification = await prisma.notification.findFirst({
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

            await prisma.notification.delete({
                where: { id }
            });

            return res.json({ success: true });
        } catch (error: any) {
            logger.error('Ошибка при удалении уведомления:', error);
            return res.status(500).json({ error: error.message });
        }
    }
}

