// ============================================
// VisitorTrackingService — отслеживание онлайн пользователей и статистики посещений (серверная версия)
// ============================================

import { apiService } from './ApiService';
import { logger } from './Logger';

export interface VisitorSession {
    id: string;
    sessionId: string;
    userId?: number;
    userName?: string;
    userEmail?: string;
    ipAddress?: string;
    userAgent: string;
    entryPage: string;
    currentPage: string;
    startTime: string;
    lastActivity: string;
    pageViews: number;
    referrer?: string;
    isOnline: boolean;
    isCrmUser?: boolean;
    isSiteVisitor?: boolean;
}

export interface VisitorStats {
    totalVisits: number;
    uniqueVisitors: number;
    onlineUsers: number;
    todayVisits: number;
    visitsByDate: { date: string; count: number }[];
    topPages: { page: string; views: number }[];
    averageSessionDuration: number;
}

export class VisitorTrackingService {
    private static readonly SESSION_TIMEOUT = 5 * 60 * 1000; // 5 минут бездействия = офлайн
    private static sessionId: string | null = null;
    private static statsCache: VisitorStats | null = null;
    private static onlineUsersCache: VisitorSession[] = [];

    /**
     * Получить или создать ID сессии
     */
    private static getOrCreateSessionId(): string {
        if (!this.sessionId) {
            // Генерируем уникальный ID сессии без использования sessionStorage
            this.sessionId = `visitor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
        return this.sessionId;
    }

    /**
     * Создать или обновить сессию посетителя (серверная версия)
     * @param userId - ID пользователя (если авторизован)
     * @param isCrmUser - true если пользователь работает в CRM, false если на сайте
     */
    static async trackVisit(userId?: number, isCrmUser: boolean = false): Promise<VisitorSession> {
        try {
            const sessionId = this.getOrCreateSessionId();
            const currentPage = window.location.pathname;
            const entryPage = currentPage; // Для новой сессии entryPage = currentPage

            const session = await apiService.trackVisit({
                sessionId,
                userId,
                isCrmUser,
                currentPage,
                entryPage,
                referrer: document.referrer || undefined,
                ipAddress: undefined // IP будет определен на сервере
            });

            return this.formatSession(session);
        } catch (error) {
            logger.error('Ошибка при отслеживании визита:', error);
            // Возвращаем локальную сессию в случае ошибки
            return this.getLocalFallbackSession(userId, isCrmUser);
        }
    }

    /**
     * Обновить активность текущей сессии (серверная версия)
     * @param isCrmUser - true если пользователь работает в CRM
     */
    static async updateActivity(isCrmUser: boolean = false): Promise<void> {
        try {
            const sessionId = this.getOrCreateSessionId();
            await apiService.updateVisitorActivity({
                sessionId,
                isCrmUser,
                currentPage: window.location.pathname
            });
        } catch (error) {
            logger.error('Ошибка при обновлении активности:', error);
            // Игнорируем ошибки, чтобы не прерывать работу приложения
        }
    }

    /**
     * Получить все сессии (серверная версия)
     */
    static async getSessions(): Promise<VisitorSession[]> {
        try {
            const online = await this.getAllOnlineUsers();
            return online;
        } catch (error) {
            logger.error('Ошибка при получении сессий:', error);
            return [];
        }
    }

    /**
     * Получить онлайн пользователей
     * @param onlySiteVisitors - если true, возвращает только посетителей сайта (не CRM)
     */
    static async getOnlineUsers(onlySiteVisitors: boolean = false): Promise<VisitorSession[]> {
        try {
            const sessions = await apiService.getOnlineUsers(onlySiteVisitors);
            this.onlineUsersCache = sessions.map(s => this.formatSession(s));
            return this.onlineUsersCache;
        } catch (error) {
            logger.error('Ошибка при получении онлайн пользователей:', error);
            return this.onlineUsersCache; // Возвращаем кэш при ошибке
        }
    }

    /**
     * Получить онлайн пользователей сайта (публичная часть)
     */
    static async getOnlineSiteVisitors(): Promise<VisitorSession[]> {
        return this.getOnlineUsers(true);
    }

    /**
     * Получить всех онлайн пользователей (и сайт, и CRM)
     */
    static async getAllOnlineUsers(): Promise<VisitorSession[]> {
        return this.getOnlineUsers(false);
    }

    /**
     * Получить онлайн пользователей CRM
     */
    static async getOnlineCrmUsers(): Promise<VisitorSession[]> {
        const all = await this.getAllOnlineUsers();
        return all.filter(s => s.isCrmUser === true);
    }

    /**
     * Получить статистику (серверная версия)
     */
    static async getStats(): Promise<VisitorStats> {
        try {
            const stats = await apiService.getVisitorStats();
            this.statsCache = stats;
            return stats;
        } catch (error) {
            logger.error('Ошибка при получении статистики:', error);
            // Возвращаем кэш или дефолтные значения
            return this.statsCache || {
                totalVisits: 0,
                uniqueVisitors: 0,
                onlineUsers: 0,
                todayVisits: 0,
                visitsByDate: [],
                topPages: [],
                averageSessionDuration: 0
            };
        }
    }

    /**
     * Очистить старые сессии (серверная версия)
     */
    static async cleanupOldSessions(): Promise<void> {
        try {
            await apiService.cleanupOldVisitorSessions();
        } catch (error) {
            logger.error('Ошибка при очистке старых сессий:', error);
        }
    }

    /**
     * Форматировать сессию для единообразия
     */
    private static formatSession(session: any): VisitorSession {
        return {
            id: session.id || session.sessionId,
            sessionId: session.sessionId,
            userId: session.userId,
            userName: session.userName,
            userEmail: session.userEmail,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            entryPage: session.entryPage,
            currentPage: session.currentPage,
            startTime: session.startTime,
            lastActivity: session.lastActivity,
            pageViews: session.pageViews,
            referrer: session.referrer,
            isOnline: session.isOnline !== undefined ? session.isOnline : true,
            isCrmUser: session.isCrmUser,
            isSiteVisitor: session.isSiteVisitor
        };
    }

    /**
     * Локальная сессия в случае ошибки API
     */
    private static getLocalFallbackSession(userId?: number, isCrmUser: boolean = false): VisitorSession {
        const sessionId = this.getOrCreateSessionId();
        const now = new Date().toISOString();
        return {
            id: sessionId,
            sessionId,
            userId,
            userAgent: navigator.userAgent,
            entryPage: window.location.pathname,
            currentPage: window.location.pathname,
            startTime: now,
            lastActivity: now,
            pageViews: 1,
            referrer: document.referrer || undefined,
            isOnline: true,
            isCrmUser,
            isSiteVisitor: !isCrmUser
        };
    }
}
