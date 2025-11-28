/**
 * Debts View
 * Компонент для просмотра и управления задолженностями
 */

import React, { useState, useEffect } from 'react';
import { apiService } from '../../../services/ApiService';
import { logger } from '../../../services/Logger';
import { CreditCardIcon } from '../../Icons';

interface Debt {
    workOrderId: number;
    orderNumber: string;
    clientId: number;
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    totalPrice: number;
    paidAmount: number;
    remainingAmount: number;
    daysSinceCompletion: number;
    completedAt: string | null;
    lastReminderSentAt: string | null;
}

interface DebtStatistics {
    totalDebts: number;
    totalAmount: number;
    averageDebt: number;
    oldestDebtDays: number;
    debtsByDays: { days: number; count: number; amount: number }[];
}

export const DebtsView: React.FC = () => {
    const [debts, setDebts] = useState<Debt[]>([]);
    const [statistics, setStatistics] = useState<DebtStatistics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [sendingReminder, setSendingReminder] = useState<number | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);
            const [debtsData, statsData] = await Promise.all([apiService.getDebts(), apiService.getDebtStatistics()]);
            setDebts(debtsData);
            setStatistics(statsData);
        } catch (err: any) {
            logger.error('Ошибка при загрузке задолженностей:', err);
            setError(err.message || 'Не удалось загрузить данные');
        } finally {
            setLoading(false);
        }
    };

    const handleSendReminder = async (workOrderId: number) => {
        try {
            setSendingReminder(workOrderId);
            await apiService.sendDebtReminder(workOrderId);
            await loadData(); // Обновляем данные
            alert('Напоминание отправлено');
        } catch (err: any) {
            logger.error('Ошибка при отправке напоминания:', err);
            alert('Ошибка при отправке напоминания: ' + (err.message || 'Неизвестная ошибка'));
        } finally {
            setSendingReminder(null);
        }
    };

    const handleSendAllReminders = async () => {
        if (!confirm('Отправить напоминания всем клиентам с задолженностью?')) {
            return;
        }

        try {
            setSendingReminder(-1);
            await apiService.sendAllDebtReminders();
            await loadData();
            alert('Напоминания отправлены');
        } catch (err: any) {
            logger.error('Ошибка при отправке напоминаний:', err);
            alert('Ошибка при отправке напоминаний: ' + (err.message || 'Неизвестная ошибка'));
        } finally {
            setSendingReminder(null);
        }
    };

    const formatCurrency = (value: number): string =>
        new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
        }).format(value);

    const getDebtAgeColor = (days: number): string => {
        if (days <= 7) return 'text-emerald-600 dark:text-emerald-400';
        if (days <= 30) return 'text-yellow-600 dark:text-yellow-400';
        if (days <= 60) return 'text-orange-600 dark:text-orange-400';
        return 'text-red-600 dark:text-red-400';
    };

    const getDebtAgeLabel = (days: number): string => {
        if (days === 0) return 'Сегодня';
        if (days === 1) return '1 день';
        if (days < 5) return `${days} дня`;
        if (days < 21) return `${days} дней`;
        const weeks = Math.floor(days / 7);
        const remainingDays = days % 7;
        if (remainingDays === 0) {
            return `${weeks} ${weeks === 1 ? 'неделя' : weeks < 5 ? 'недели' : 'недель'}`;
        }
        return `${weeks} нед. ${remainingDays} дн.`;
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-slate-500 dark:text-slate-400">Загрузка задолженностей...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex flex-col items-center justify-center h-64 space-y-4">
                <div className="text-red-500 dark:text-red-400">{error}</div>
                <button onClick={loadData} className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                    Попробовать снова
                </button>
            </div>
        );
    }

    return (
        <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <CreditCardIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    Задолженности
                </h2>
                <button
                    onClick={handleSendAllReminders}
                    disabled={sendingReminder === -1 || debts.length === 0}
                    className="w-full sm:w-auto px-4 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-sm sm:text-base"
                >
                    {sendingReminder === -1 ? 'Отправка...' : 'Отправить всем'}
                </button>
            </div>

            {/* Статистика */}
            {statistics && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                    <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-xl">
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-2">Всего задолженностей</div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{statistics.totalDebts}</div>
                    </div>
                    <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-xl">
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-2">Общая сумма</div>
                        <div className="text-2xl sm:text-3xl font-black text-red-600 dark:text-red-400 break-words">{formatCurrency(statistics.totalAmount)}</div>
                    </div>
                    <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-xl">
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-2">Средняя задолженность</div>
                        <div className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-400 break-words">{formatCurrency(statistics.averageDebt)}</div>
                    </div>
                    <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-xl">
                        <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mb-2">Самая старая</div>
                        <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{statistics.oldestDebtDays} дн.</div>
                    </div>
                </div>
            )}

            {/* Список задолженностей */}
            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {debts.length === 0 ? (
                    <div className="p-8 sm:p-12 text-center text-slate-500 dark:text-slate-400">Нет задолженностей</div>
                ) : (
                    <>
                        {/* Десктопная версия */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
                                    <tr>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Заказ</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Клиент</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Сумма</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Оплачено</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Остаток</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Дней</th>
                                        <th className="px-4 py-3 text-left text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Последнее напоминание</th>
                                        <th className="px-4 py-3 text-center text-xs font-semibold text-slate-700 dark:text-slate-300 uppercase">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {debts.map(debt => (
                                        <tr key={debt.workOrderId} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                            <td className="px-4 py-3 text-sm font-medium text-slate-900 dark:text-white">№{debt.orderNumber}</td>
                                            <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">
                                                <div>{debt.clientName}</div>
                                                {debt.clientPhone && <div className="text-xs text-slate-500 dark:text-slate-400">{debt.clientPhone}</div>}
                                            </td>
                                            <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{formatCurrency(debt.totalPrice)}</td>
                                            <td className="px-4 py-3 text-sm text-slate-700 dark:text-slate-300">{formatCurrency(debt.paidAmount)}</td>
                                            <td className="px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-400">{formatCurrency(debt.remainingAmount)}</td>
                                            <td className="px-4 py-3 text-sm">
                                                <span className={getDebtAgeColor(debt.daysSinceCompletion)}>{getDebtAgeLabel(debt.daysSinceCompletion)}</span>
                                            </td>
                                            <td className="px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
                                                {debt.lastReminderSentAt
                                                    ? new Date(debt.lastReminderSentAt).toLocaleDateString('ru-RU')
                                                    : 'Никогда'}
                                            </td>
                                            <td className="px-4 py-3 text-center">
                                                <button
                                                    onClick={() => handleSendReminder(debt.workOrderId)}
                                                    disabled={sendingReminder === debt.workOrderId}
                                                    className="px-3 py-1 text-xs bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                                >
                                                    {sendingReminder === debt.workOrderId ? 'Отправка...' : 'Напомнить'}
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Мобильная версия */}
                        <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-700">
                            {debts.map(debt => (
                                <div key={debt.workOrderId} className="p-4 space-y-3">
                                    <div className="flex items-start justify-between">
                                        <div>
                                            <div className="font-semibold text-slate-900 dark:text-white">№{debt.orderNumber}</div>
                                            <div className="text-sm text-slate-700 dark:text-slate-300 mt-1">{debt.clientName}</div>
                                            {debt.clientPhone && <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{debt.clientPhone}</div>}
                                        </div>
                                        <span className={`text-sm font-semibold ${getDebtAgeColor(debt.daysSinceCompletion)}`}>{getDebtAgeLabel(debt.daysSinceCompletion)}</span>
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Сумма</div>
                                            <div className="text-slate-700 dark:text-slate-300">{formatCurrency(debt.totalPrice)}</div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Оплачено</div>
                                            <div className="text-slate-700 dark:text-slate-300">{formatCurrency(debt.paidAmount)}</div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Остаток</div>
                                            <div className="font-semibold text-red-600 dark:text-red-400">{formatCurrency(debt.remainingAmount)}</div>
                                        </div>
                                        <div>
                                            <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Напоминание</div>
                                            <div className="text-slate-500 dark:text-slate-400 text-xs">
                                                {debt.lastReminderSentAt
                                                    ? new Date(debt.lastReminderSentAt).toLocaleDateString('ru-RU')
                                                    : 'Никогда'}
                                            </div>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => handleSendReminder(debt.workOrderId)}
                                        disabled={sendingReminder === debt.workOrderId}
                                        className="w-full px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {sendingReminder === debt.workOrderId ? 'Отправка...' : 'Напомнить'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};


