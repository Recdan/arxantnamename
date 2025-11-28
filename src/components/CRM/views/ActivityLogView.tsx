/**
 * ActivityLogView
 * Компонент для отображения логов изменений в системе
 */

import React, { useState, useEffect } from 'react';
import { apiService } from '../../../services/ApiService';
import { logger } from '../../../services/Logger';

interface ActivityLog {
    id: number;
    userId: number | null;
    user: {
        id: number;
        name: string;
        email: string;
        role: string;
    } | null;
    action: string;
    entityType: string;
    entityId: number | null;
    entityName: string | null;
    description: string;
    changes: Record<string, { old?: any; new?: any }> | null;
    ipAddress: string | null;
    userAgent: string | null;
    metadata: Record<string, any> | null;
    createdAt: string;
}

const ACTION_LABELS: Record<string, string> = {
    LOGIN: 'Вход',
    LOGOUT: 'Выход',
    CREATE: 'Создание',
    UPDATE: 'Обновление',
    DELETE: 'Удаление',
    STATUS_CHANGE: 'Изменение статуса',
    PAYMENT: 'Оплата',
    CALCULATION: 'Расчет',
    EXPORT: 'Экспорт',
    IMPORT: 'Импорт',
    SETTINGS_CHANGE: 'Изменение настроек',
    PERMISSION_CHANGE: 'Изменение прав',
};

const ACTION_COLORS: Record<string, string> = {
    LOGIN: 'bg-green-100 text-green-800',
    LOGOUT: 'bg-gray-100 text-gray-800',
    CREATE: 'bg-blue-100 text-blue-800',
    UPDATE: 'bg-yellow-100 text-yellow-800',
    DELETE: 'bg-red-100 text-red-800',
    STATUS_CHANGE: 'bg-purple-100 text-purple-800',
    PAYMENT: 'bg-emerald-100 text-emerald-800',
    CALCULATION: 'bg-indigo-100 text-indigo-800',
    EXPORT: 'bg-cyan-100 text-cyan-800',
    IMPORT: 'bg-teal-100 text-teal-800',
    SETTINGS_CHANGE: 'bg-orange-100 text-orange-800',
    PERMISSION_CHANGE: 'bg-pink-100 text-pink-800',
};

export const ActivityLogView: React.FC = React.memo(() => {
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    // Фильтры
    const [filters, setFilters] = useState({
        action: '',
        entityType: '',
        userId: '',
        search: '',
        startDate: '',
        endDate: '',
    });

    // Загрузка логов
    const loadLogs = async () => {
        try {
            setLoading(true);
            setError(null);

            const data = await apiService.getActivityLogs({
                page,
                limit: 50,
                ...(filters.action && { action: filters.action }),
                ...(filters.entityType && { entityType: filters.entityType }),
                ...(filters.userId && { userId: parseInt(filters.userId, 10) }),
                ...(filters.search && { search: filters.search }),
                ...(filters.startDate && { startDate: filters.startDate }),
                ...(filters.endDate && { endDate: filters.endDate }),
            });

            setLogs(data.logs || []);
            setTotalPages(data.pagination?.totalPages || 1);
            setTotal(data.pagination?.total || 0);
        } catch (err: any) {
            logger.error('Ошибка при загрузке логов:', err);
            setError(err.message || 'Ошибка при загрузке логов');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLogs();
    }, [page, filters]);

    const formatDate = (dateString: string) =>
        new Date(dateString).toLocaleString('ru-RU', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });

    const formatChanges = (changes: Record<string, { old?: any; new?: any }> | null) => {
        if (!changes) return null;
        return Object.entries(changes).map(([key, value]) => (
            <div key={key} className="text-sm">
                <span className="font-medium">{key}:</span>{' '}
                {value.old !== undefined && <span className="text-red-600 line-through">{String(value.old)}</span>}
                {value.old !== undefined && value.new !== undefined && ' → '}
                {value.new !== undefined && <span className="text-green-600">{String(value.new)}</span>}
            </div>
        ));
    };

    const handleFilterChange = (key: string, value: string) => {
        setFilters(prev => ({ ...prev, [key]: value }));
        setPage(1);
    };

    return (
        <div className="p-6">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Журнал изменений</h2>
                <p className="text-gray-600 dark:text-gray-400">Все действия пользователей в системе</p>
            </div>

            {/* Фильтры */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4 mb-6">
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Действие</label>
                        <select
                            value={filters.action}
                            onChange={e => handleFilterChange('action', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        >
                            <option value="">Все</option>
                            {Object.entries(ACTION_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Тип сущности</label>
                        <input
                            type="text"
                            value={filters.entityType}
                            onChange={e => handleFilterChange('entityType', e.target.value)}
                            placeholder="User, WorkOrder..."
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Поиск</label>
                        <input
                            type="text"
                            value={filters.search}
                            onChange={e => handleFilterChange('search', e.target.value)}
                            placeholder="Поиск..."
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">С даты</label>
                        <input
                            type="date"
                            value={filters.startDate}
                            onChange={e => handleFilterChange('startDate', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">По дату</label>
                        <input
                            type="date"
                            value={filters.endDate}
                            onChange={e => handleFilterChange('endDate', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 dark:bg-gray-700 dark:text-white"
                        />
                    </div>

                    <div className="flex items-end">
                        <button
                            onClick={() => {
                                setFilters({
                                    action: '',
                                    entityType: '',
                                    userId: '',
                                    search: '',
                                    startDate: '',
                                    endDate: '',
                                });
                                setPage(1);
                            }}
                            className="w-full px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-md transition-colors"
                        >
                            Сбросить
                        </button>
                    </div>
                </div>
            </div>

            {/* Статистика */}
            <div className="mb-4 text-sm text-gray-600 dark:text-gray-400">
                Всего записей: {total} | Страница {page} из {totalPages}
            </div>

            {/* Список логов */}
            {loading ? (
                <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-blue-500 border-t-transparent" />
                    <p className="mt-4 text-gray-600 dark:text-gray-400">Загрузка...</p>
                </div>
            ) : error ? (
                <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <p className="text-red-800 dark:text-red-200">{error}</p>
                </div>
            ) : logs.length === 0 ? (
                <div className="text-center py-12">
                    <p className="text-gray-600 dark:text-gray-400">Логи не найдены</p>
                </div>
            ) : (
                <>
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                                <thead className="bg-gray-50 dark:bg-gray-900">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Дата/Время</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Пользователь</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Действие</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Сущность</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium текст-gray-500 dark:text-gray-400 uppercase tracking-wider">Описание</th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Изменения</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                                    {logs.map(log => (
                                        <tr key={log.id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">{formatDate(log.createdAt)}</td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                                {log.user ? (
                                                    <div>
                                                        <div className="font-medium">{log.user.name}</div>
                                                        <div className="text-gray-500 dark:text-gray-400 text-xs">{log.user.email}</div>
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400">Система</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${ACTION_COLORS[log.action] || 'bg-gray-100 text-gray-800'}`}>
                                                    {ACTION_LABELS[log.action] || log.action}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                                                <div>
                                                    <div className="font-medium">{log.entityType}</div>
                                                    {log.entityName && <div className="text-gray-500 dark:text-gray-400 text-xs">{log.entityName}</div>}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">{log.description}</td>
                                            <td className="px-6 py-4 text-sm text-gray-900 dark:text-gray-100">
                                                {log.changes && <div className="space-y-1">{formatChanges(log.changes)}</div>}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Пагинация */}
                    {totalPages > 1 && (
                        <div className="mt-6 flex justify-center items-center space-x-2">
                            <button
                                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                                disabled={page === 1}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Назад
                            </button>
                            <span className="px-4 py-2 text-gray-700 dark:text-gray-300">Страница {page} из {totalPages}</span>
                            <button
                                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                                disabled={page === totalPages}
                                className="px-4 py-2 bg-gray-200 hover:bg-gray-300 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-800 dark:text-white rounded-md disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                Вперед
                            </button>
                        </div>
                    )}
                </>
            )}
        </div>
    );
});

ActivityLogView.displayName = 'ActivityLogView';


