/**
 * Business Metrics Service
 * Сервис для расчета бизнес-метрик
 */

import { WorkOrderStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { logger } from '../utils/Logger';
import { prisma } from '../utils/prisma';

export interface BusinessMetrics {
    // Количество заказ-нарядов
    ordersCount: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    
    // Средний чек
    averageCheck: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    
    // Конверсия (завершенные заказы / заявки)
    conversion: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    
    // Дополнительные метрики
    revenue: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    
    // Статусы заказов
    ordersByStatus: {
        NEW: number;
        IN_PROGRESS: number;
        AWAITING_PARTS: number;
        READY_FOR_PICKUP: number;
        COMPLETED: number;
        UNPAID: number;
        CANCELLED: number;
    };
}

export class BusinessMetricsService {
    /**
     * Получить все бизнес-метрики
     */
    static async getMetrics(startDate?: Date, endDate?: Date): Promise<BusinessMetrics> {
        try {
            const now = new Date();
            const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const yesterday = new Date(today);
            yesterday.setDate(yesterday.getDate() - 1);
            
            const thisWeekStart = new Date(today);
            thisWeekStart.setDate(today.getDate() - today.getDay()); // Начало недели (воскресенье)
            
            const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
            
            // Получаем все заказ-наряды
            const allOrders = await prisma.workOrder.findMany({
                where: {
                    ...(startDate && endDate ? {
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    } : {})
                },
                select: {
                    id: true,
                    status: true,
                    totalPrice: true,
                    createdAt: true,
                    completedAt: true
                }
            });
            
            // Получаем все заявки
            const allApplications = await prisma.application.findMany({
                where: {
                    ...(startDate && endDate ? {
                        createdAt: {
                            gte: startDate,
                            lte: endDate
                        }
                    } : {})
                },
                select: {
                    id: true,
                    createdAt: true
                }
            });
            
            // Фильтруем заказы по периодам
            const ordersToday = allOrders.filter((o: any) => {
                const orderDate = new Date(o.createdAt);
                return orderDate >= today;
            });
            
            const ordersYesterday = allOrders.filter((o: any) => {
                const orderDate = new Date(o.createdAt);
                return orderDate >= yesterday && orderDate < today;
            });
            
            const ordersThisWeek = allOrders.filter((o: any) => {
                const orderDate = new Date(o.createdAt);
                return orderDate >= thisWeekStart;
            });
            
            const ordersThisMonth = allOrders.filter((o: any) => {
                const orderDate = new Date(o.createdAt);
                return orderDate >= thisMonthStart;
            });
            
            const ordersLastMonth = allOrders.filter((o: any) => {
                const orderDate = new Date(o.createdAt);
                return orderDate >= lastMonthStart && orderDate < thisMonthStart;
            });
            
            // Фильтруем завершенные заказы
            const completedOrdersToday = ordersToday.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            const completedOrdersYesterday = ordersYesterday.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            const completedOrdersThisWeek = ordersThisWeek.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            const completedOrdersThisMonth = ordersThisMonth.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            const completedOrdersLastMonth = ordersLastMonth.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            const completedOrdersTotal = allOrders.filter((o: any) => 
                o.status === 'COMPLETED' || o.status === 'UNPAID'
            );
            
            // Фильтруем заявки по периодам
            const applicationsToday = allApplications.filter((a: any) => {
                const appDate = new Date(a.createdAt);
                return appDate >= today;
            });
            
            const applicationsYesterday = allApplications.filter((a: any) => {
                const appDate = new Date(a.createdAt);
                return appDate >= yesterday && appDate < today;
            });
            
            const applicationsThisWeek = allApplications.filter((a: any) => {
                const appDate = new Date(a.createdAt);
                return appDate >= thisWeekStart;
            });
            
            const applicationsThisMonth = allApplications.filter((a: any) => {
                const appDate = new Date(a.createdAt);
                return appDate >= thisMonthStart;
            });
            
            const applicationsLastMonth = allApplications.filter((a: any) => {
                const appDate = new Date(a.createdAt);
                return appDate >= lastMonthStart && appDate < thisMonthStart;
            });
            
            // Вспомогательная функция для расчета среднего чека
            const calculateAverageCheck = (orders: typeof allOrders): number => {
                if (orders.length === 0) return 0;
                const total = orders.reduce((sum: number, o: any) => {
                    const price = typeof o.totalPrice === 'string' 
                        ? parseFloat(o.totalPrice) 
                        : o.totalPrice instanceof Decimal 
                            ? o.totalPrice.toNumber() 
                            : Number(o.totalPrice) || 0;
                    return sum + price;
                }, 0);
                return total / orders.length;
            };
            
            // Вспомогательная функция для расчета выручки
            const calculateRevenue = (orders: typeof allOrders): number => {
                return orders.reduce((sum: number, o: any) => {
                    const price = typeof o.totalPrice === 'string' 
                        ? parseFloat(o.totalPrice) 
                        : o.totalPrice instanceof Decimal 
                            ? o.totalPrice.toNumber() 
                            : Number(o.totalPrice) || 0;
                    return sum + price;
                }, 0);
            };
            
            // Вспомогательная функция для расчета конверсии
            const calculateConversion = (completedOrders: number, applications: number): number => {
                if (applications === 0) return 0;
                return (completedOrders / applications) * 100;
            };
            
            // Подсчет заказов по статусам
            const ordersByStatus = {
                NEW: allOrders.filter((o: any) => o.status === 'NEW').length,
                IN_PROGRESS: allOrders.filter((o: any) => o.status === 'IN_PROGRESS').length,
                AWAITING_PARTS: allOrders.filter((o: any) => o.status === 'AWAITING_PARTS').length,
                READY_FOR_PICKUP: allOrders.filter((o: any) => o.status === 'READY_FOR_PICKUP').length,
                COMPLETED: allOrders.filter((o: any) => o.status === 'COMPLETED').length,
                UNPAID: allOrders.filter((o: any) => o.status === 'UNPAID').length,
                CANCELLED: allOrders.filter((o: any) => o.status === 'CANCELLED').length,
            };
            
            return {
                ordersCount: {
                    today: ordersToday.length,
                    yesterday: ordersYesterday.length,
                    thisWeek: ordersThisWeek.length,
                    thisMonth: ordersThisMonth.length,
                    lastMonth: ordersLastMonth.length,
                    total: allOrders.length
                },
                averageCheck: {
                    today: calculateAverageCheck(ordersToday),
                    yesterday: calculateAverageCheck(ordersYesterday),
                    thisWeek: calculateAverageCheck(ordersThisWeek),
                    thisMonth: calculateAverageCheck(ordersThisMonth),
                    lastMonth: calculateAverageCheck(ordersLastMonth),
                    total: calculateAverageCheck(allOrders)
                },
                conversion: {
                    today: calculateConversion(completedOrdersToday.length, applicationsToday.length),
                    yesterday: calculateConversion(completedOrdersYesterday.length, applicationsYesterday.length),
                    thisWeek: calculateConversion(completedOrdersThisWeek.length, applicationsThisWeek.length),
                    thisMonth: calculateConversion(completedOrdersThisMonth.length, applicationsThisMonth.length),
                    lastMonth: calculateConversion(completedOrdersLastMonth.length, applicationsLastMonth.length),
                    total: calculateConversion(completedOrdersTotal.length, allApplications.length)
                },
                revenue: {
                    today: calculateRevenue(ordersToday),
                    yesterday: calculateRevenue(ordersYesterday),
                    thisWeek: calculateRevenue(ordersThisWeek),
                    thisMonth: calculateRevenue(ordersThisMonth),
                    lastMonth: calculateRevenue(ordersLastMonth),
                    total: calculateRevenue(allOrders)
                },
                ordersByStatus
            };
        } catch (error) {
            logger.error('Ошибка при расчете бизнес-метрик:', error);
            throw error;
        }
    }
    
    /**
     * Получить метрики за период
     */
    static async getMetricsByPeriod(startDate: Date, endDate: Date): Promise<BusinessMetrics> {
        return this.getMetrics(startDate, endDate);
    }
}

