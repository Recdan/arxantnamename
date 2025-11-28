"use strict";
/**
 * ActivityLogService
 * Сервис для логирования всех действий пользователей в системе
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ActivityLogService = void 0;
const Logger_1 = require("../utils/Logger");
const prisma_1 = require("../utils/prisma");
class ActivityLogService {
    /**
     * Создать запись в логе активности
     */
    static async log(data) {
        try {
            await prisma_1.prisma.activityLog.create({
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
        }
        catch (error) {
            // Логируем ошибку, но не прерываем выполнение основной операции
            Logger_1.logger.error('Ошибка при создании записи в логе активности:', error);
        }
    }
    /**
     * Логирование входа в систему
     */
    static async logLogin(userId, email, ipAddress, userAgent) {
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
    static async logLogout(userId, email, ipAddress, userAgent) {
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
    static async logCreate(userId, entityType, entityId, entityName, changes, ipAddress, userAgent) {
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
    static async logUpdate(userId, entityType, entityId, entityName, changes, ipAddress, userAgent) {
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
    static async logDelete(userId, entityType, entityId, entityName, ipAddress, userAgent) {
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
    static async logStatusChange(userId, entityType, entityId, entityName, oldStatus, newStatus, ipAddress, userAgent) {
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
    static async logPayment(userId, entityType, entityId, entityName, amount, paymentMethod, ipAddress, userAgent) {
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
    static getIpAddress(req) {
        return (req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
            req.headers['x-real-ip'] ||
            req.connection?.remoteAddress ||
            req.socket?.remoteAddress ||
            undefined);
    }
    /**
     * Получить User Agent из запроса
     */
    static getUserAgent(req) {
        return req.headers['user-agent'] || undefined;
    }
}
exports.ActivityLogService = ActivityLogService;
//# sourceMappingURL=ActivityLogService.js.map