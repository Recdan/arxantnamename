/**
 * ActivityLogService
 * Сервис для логирования всех действий пользователей в системе
 */

import { ActivityAction } from '@prisma/client';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export interface ActivityLogData {
    userId?: number | null;
    action: ActivityAction;
    entityType: string;
    entityId?: number | null;
    entityName?: string | null;
    description: string;
    changes?: Record<string, { old?: any; new?: any }> | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, any> | null;
}

export class ActivityLogService {
    /**
     * Создать запись в логе активности
     */
    static async log(data: ActivityLogData): Promise<void> {
        try {
            await prisma.activityLog.create({
                data: {
                    userId: data.userId || null,
                    action: data.action,
                    entityType: data.entityType,
                    entityId: data.entityId || null,
                    entityName: data.entityName || null,
                    description: data.description,
                    changes: data.changes ? JSON.parse(JSON.stringify(data.changes)) : null,
                    ipAddress: data.ipAddress || null,
                    userAgent: data.userAgent || null,
                    metadata: data.metadata ? JSON.parse(JSON.stringify(data.metadata)) : null
                }
            });
        } catch (error: any) {
            // Логируем ошибку, но не прерываем выполнение основной операции
            logger.error('Ошибка при создании записи в логе активности:', error);
        }
    }

    /**
     * Логирование входа в систему
     */
    static async logLogin(userId: number, email: string, ipAddress?: string, userAgent?: string): Promise<void> {
        await this.log({
            userId,
            action: 'LOGIN',
            entityType: 'User',
            entityId: userId,
            entityName: email,
            description: `Пользователь ${email} вошел в систему`,
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование выхода из системы
     */
    static async logLogout(userId: number, email: string, ipAddress?: string, userAgent?: string): Promise<void> {
        await this.log({
            userId,
            action: 'LOGOUT',
            entityType: 'User',
            entityId: userId,
            entityName: email,
            description: `Пользователь ${email} вышел из системы`,
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование создания записи
     */
    static async logCreate(
        userId: number | null,
        entityType: string,
        entityId: number,
        entityName: string,
        changes?: Record<string, { old?: any; new?: any }>,
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        await this.log({
            userId: userId || null,
            action: 'CREATE',
            entityType,
            entityId,
            entityName,
            description: `Создана запись: ${entityName}`,
            changes,
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование обновления записи
     */
    static async logUpdate(
        userId: number | null,
        entityType: string,
        entityId: number,
        entityName: string,
        changes: Record<string, { old?: any; new?: any }>,
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        await this.log({
            userId: userId || null,
            action: 'UPDATE',
            entityType,
            entityId,
            entityName,
            description: `Обновлена запись: ${entityName}`,
            changes,
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование удаления записи
     */
    static async logDelete(
        userId: number | null,
        entityType: string,
        entityId: number,
        entityName: string,
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        await this.log({
            userId: userId || null,
            action: 'DELETE',
            entityType,
            entityId,
            entityName,
            description: `Удалена запись: ${entityName}`,
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование изменения статуса
     */
    static async logStatusChange(
        userId: number | null,
        entityType: string,
        entityId: number,
        entityName: string,
        oldStatus: string,
        newStatus: string,
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        await this.log({
            userId: userId || null,
            action: 'STATUS_CHANGE',
            entityType,
            entityId,
            entityName,
            description: `Изменен статус ${entityName}: ${oldStatus} → ${newStatus}`,
            changes: {
                status: { old: oldStatus, new: newStatus }
            },
            ipAddress,
            userAgent
        });
    }

    /**
     * Логирование оплаты
     */
    static async logPayment(
        userId: number | null,
        entityType: string,
        entityId: number,
        entityName: string,
        amount: number,
        paymentMethod: string,
        ipAddress?: string,
        userAgent?: string
    ): Promise<void> {
        await this.log({
            userId: userId || null,
            action: 'PAYMENT',
            entityType,
            entityId,
            entityName,
            description: `Оплата ${entityName}: ${amount} руб. (${paymentMethod})`,
            changes: {
                amount: { new: amount },
                paymentMethod: { new: paymentMethod }
            },
            ipAddress,
            userAgent
        });
    }

    /**
     * Получить IP адрес из запроса
     */
    static getIpAddress(req: any): string | undefined {
        return (
            req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.headers['x-real-ip'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            undefined
        );
    }

    /**
     * Получить User Agent из запроса
     */
    static getUserAgent(req: any): string | undefined {
        return req.headers['user-agent'] || undefined;
    }
}

