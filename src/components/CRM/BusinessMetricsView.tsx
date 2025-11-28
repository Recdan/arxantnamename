/**
 * Business Metrics View
 * Компонент для отображения бизнес-метрик
 */

import React, { useState, useEffect } from 'react';
import { apiService } from '../../services/ApiService';
import { logger } from '../../services/Logger';
import { ChartPieIcon, TrendingUpIcon, TrendingDownIcon } from '../Icons';

interface BusinessMetrics {
    ordersCount: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    averageCheck: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    conversion: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
    revenue: {
        today: number;
        yesterday: number;
        thisWeek: number;
        thisMonth: number;
        lastMonth: number;
        total: number;
    };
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

export const BusinessMetricsView: React.FC = () => {
    const [metrics, setMetrics] = useState<BusinessMetrics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'total'>('today');

    useEffect(() => {
        loadMetrics();
    }, []);

    const loadMetrics = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await apiService.getBusinessMetrics();
            setMetrics(data);
        } catch (err: any) {
            logger.error('Ошибка при загрузке бизнес-метрик:', err);
            setError(err.message || 'Не удалось загрузить метрики');
        } finally {
            setLoading(false);
        }
    };

    const formatCurrency = (value: number): string => {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(value);
    };

    const formatPercent = (value: number): string => {
        return `${value.toFixed(1)}%`;
    };

    const getPeriodData = () => {
        if (!metrics) return null;

        switch (period) {
            case 'today':
                return {
                    ordersCount: metrics.ordersCount.today,
                    averageCheck: metrics.averageCheck.today,
                    conversion: metrics.conversion.today,
                    revenue: metrics.revenue.today,
                    label: 'Сегодня'
                };
            case 'week':
                return {
                    ordersCount: metrics.ordersCount.thisWeek,
                    averageCheck: metrics.averageCheck.thisWeek,
                    conversion: metrics.conversion.thisWeek,
                    revenue: metrics.revenue.thisWeek,
                    label: 'Эта неделя'
                };
            case 'month':
                return {
                    ordersCount: metrics.ordersCount.thisMonth,
                    averageCheck: metrics.averageCheck.thisMonth,
                    conversion: metrics.conversion.thisMonth,
                    revenue: metrics.revenue.thisMonth,
                    label: 'Этот месяц'
                };
            case 'total':
                return {
                    ordersCount: metrics.ordersCount.total,
                    averageCheck: metrics.averageCheck.total,
                    conversion: metrics.conversion.total,
                    revenue: metrics.revenue.total,
                    label: 'Всего'
                };
        }
    };

    const getTrend = (current: number, previous: number): { value: number; isPositive: boolean } => {
        if (previous === 0) return { value: 0, isPositive: current > 0 };
        const change = ((current - previous) / previous) * 100;
        return { value: Math.abs(change), isPositive: change >= 0 };
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-slate-500 dark:text-slate-400">Загрузка метрик...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <div className="text-red-500 dark:text-red-400">{error}</div>
                <button
                    onClick={loadMetrics}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                    Попробовать снова
                </button>
            </div>
        );
    }

    if (!metrics) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-slate-500 dark:text-slate-400">Нет данных</div>
            </div>
        );
    }

    const periodData = getPeriodData();
    if (!periodData) return null;

    const ordersTrend = period === 'today' 
        ? getTrend(metrics.ordersCount.today, metrics.ordersCount.yesterday)
        : period === 'week'
        ? getTrend(metrics.ordersCount.thisWeek, metrics.ordersCount.lastMonth)
        : period === 'month'
        ? getTrend(metrics.ordersCount.thisMonth, metrics.ordersCount.lastMonth)
        : { value: 0, isPositive: true };

    const checkTrend = period === 'today'
        ? getTrend(metrics.averageCheck.today, metrics.averageCheck.yesterday)
        : period === 'week'
        ? getTrend(metrics.averageCheck.thisWeek, metrics.averageCheck.lastMonth)
        : period === 'month'
        ? getTrend(metrics.averageCheck.thisMonth, metrics.averageCheck.lastMonth)
        : { value: 0, isPositive: true };

    const conversionTrend = period === 'today'
        ? getTrend(metrics.conversion.today, metrics.conversion.yesterday)
        : period === 'week'
        ? getTrend(metrics.conversion.thisWeek, metrics.conversion.lastMonth)
        : period === 'month'
        ? getTrend(metrics.conversion.thisMonth, metrics.conversion.lastMonth)
        : { value: 0, isPositive: true };

    return (
        <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <ChartPieIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    Бизнес-метрики
                </h2>
                <div className="flex gap-2 w-full sm:w-auto">
                    {(['today', 'week', 'month', 'total'] as const).map((p) => (
                        <button
                            key={p}
                            onClick={() => setPeriod(p)}
                            className={`px-4 py-2 rounded-lg transition-colors ${
                                period === p
                                    ? 'bg-blue-600 text-white'
                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600'
                            }`}
                        >
                            {p === 'today' ? 'Сегодня' : p === 'week' ? 'Неделя' : p === 'month' ? 'Месяц' : 'Всего'}
                        </button>
                    ))}
                </div>
            </div>

            {/* Основные метрики */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* Количество заказ-нарядов */}
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">Заказ-нарядов</div>
                    <div className="flex items-baseline justify-between">
                        <div className="text-3xl font-black text-slate-900 dark:text-white">
                            {periodData.ordersCount}
                        </div>
                        {ordersTrend.value > 0 && (
                            <div className={`flex items-center gap-1 text-sm ${ordersTrend.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                {ordersTrend.isPositive ? (
                                    <TrendingUpIcon className="w-4 h-4" />
                                ) : (
                                    <TrendingDownIcon className="w-4 h-4" />
                                )}
                                {ordersTrend.value.toFixed(1)}%
                            </div>
                        )}
                    </div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-2">{periodData.label}</div>
                </div>

                {/* Средний чек */}
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">Средний чек</div>
                    <div className="flex items-baseline justify-between">
                        <div className="text-3xl font-black text-blue-600 dark:text-blue-400">
                            {formatCurrency(periodData.averageCheck)}
                        </div>
                        {checkTrend.value > 0 && (
                            <div className={`flex items-center gap-1 text-sm ${checkTrend.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                {checkTrend.isPositive ? (
                                    <TrendingUpIcon className="w-4 h-4" />
                                ) : (
                                    <TrendingDownIcon className="w-4 h-4" />
                                )}
                                {checkTrend.value.toFixed(1)}%
                            </div>
                        )}
                    </div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-2">{periodData.label}</div>
                </div>

                {/* Конверсия */}
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">Конверсия</div>
                    <div className="flex items-baseline justify-between">
                        <div className="text-3xl font-black text-purple-600 dark:text-purple-400">
                            {formatPercent(periodData.conversion)}
                        </div>
                        {conversionTrend.value > 0 && (
                            <div className={`flex items-center gap-1 text-sm ${conversionTrend.isPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                                {conversionTrend.isPositive ? (
                                    <TrendingUpIcon className="w-4 h-4" />
                                ) : (
                                    <TrendingDownIcon className="w-4 h-4" />
                                )}
                                {conversionTrend.value.toFixed(1)}%
                            </div>
                        )}
                    </div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-2">{periodData.label}</div>
                </div>

                {/* Выручка */}
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">Выручка</div>
                    <div className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(periodData.revenue)}
                    </div>
                    <div className="text-xs text-slate-400 dark:text-slate-500 mt-2">{periodData.label}</div>
                </div>
            </div>

            {/* Статусы заказов */}
            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-6 rounded-xl">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Заказы по статусам</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                    {Object.entries(metrics.ordersByStatus).map(([status, count]) => (
                        <div key={status} className="text-center">
                            <div className="text-2xl font-bold text-slate-900 dark:text-white">{count}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                                {status === 'NEW' ? 'Новые' :
                                 status === 'IN_PROGRESS' ? 'В работе' :
                                 status === 'AWAITING_PARTS' ? 'Ожидание запчастей' :
                                 status === 'READY_FOR_PICKUP' ? 'Готово' :
                                 status === 'COMPLETED' ? 'Завершено' :
                                 status === 'UNPAID' ? 'Не оплачено' :
                                 status === 'CANCELLED' ? 'Отменено' : status}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Детальная статистика */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Вчера</div>
                    <div className="text-lg font-semibold text-slate-900 dark:text-white">
                        {metrics.ordersCount.yesterday} заказов
                    </div>
                    <div className="text-sm text-slate-400 dark:text-slate-500">
                        {formatCurrency(metrics.averageCheck.yesterday)} средний чек
                    </div>
                </div>

                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Прошлый месяц</div>
                    <div className="text-lg font-semibold text-slate-900 dark:text-white">
                        {metrics.ordersCount.lastMonth} заказов
                    </div>
                    <div className="text-sm text-slate-400 dark:text-slate-500">
                        {formatCurrency(metrics.averageCheck.lastMonth)} средний чек
                    </div>
                </div>

                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Всего</div>
                    <div className="text-lg font-semibold text-slate-900 dark:text-white">
                        {metrics.ordersCount.total} заказов
                    </div>
                    <div className="text-sm text-slate-400 dark:text-slate-500">
                        {formatCurrency(metrics.averageCheck.total)} средний чек
                    </div>
                </div>
            </div>
        </div>
    );
};

