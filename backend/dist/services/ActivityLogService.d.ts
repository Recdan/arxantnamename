/**
 * ActivityLogService
 * Сервис для логирования всех действий пользователей в системе
 */
import { ActivityAction } from '@prisma/client';
export interface ActivityLogData {
    userId?: number | null;
    action: ActivityAction;
    entityType: string;
    entityId?: number | null;
    entityName?: string | null;
    description: string;
    changes?: Record<string, {
        old?: any;
        new?: any;
    }> | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, any> | null;
}
export declare class ActivityLogService {
    /**
     * Создать запись в логе активности
     */
    static log(data: ActivityLogData): Promise<void>;
    /**
     * Логирование входа в систему
     */
    static logLogin(userId: number, email: string, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование выхода из системы
     */
    static logLogout(userId: number, email: string, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование создания записи
     */
    static logCreate(userId: number | null, entityType: string, entityId: number, entityName: string, changes?: Record<string, {
        old?: any;
        new?: any;
    }>, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование обновления записи
     */
    static logUpdate(userId: number | null, entityType: string, entityId: number, entityName: string, changes: Record<string, {
        old?: any;
        new?: any;
    }>, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование удаления записи
     */
    static logDelete(userId: number | null, entityType: string, entityId: number, entityName: string, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование изменения статуса
     */
    static logStatusChange(userId: number | null, entityType: string, entityId: number, entityName: string, oldStatus: string, newStatus: string, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Логирование оплаты
     */
    static logPayment(userId: number | null, entityType: string, entityId: number, entityName: string, amount: number, paymentMethod: string, ipAddress?: string, userAgent?: string): Promise<void>;
    /**
     * Получить IP адрес из запроса
     */
    static getIpAddress(req: any): string | undefined;
    /**
     * Получить User Agent из запроса
     */
    static getUserAgent(req: any): string | undefined;
}
//# sourceMappingURL=ActivityLogService.d.ts.map