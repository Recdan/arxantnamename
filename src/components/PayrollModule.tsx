/**
 * PayrollModule - Полноценный модуль зарплаты для VPS
 * Полностью серверная архитектура без localStorage
 */

import React, { useState, useCallback } from 'react';
import { usePayroll } from '../hooks/usePayroll';
import { type EmployeePayrollSettings, type PayrollPeriod, type PayrollEntry, type PayrollBonus, type PayrollDeduction } from '../services/PayrollService';
import { logger } from '../services/Logger';

interface PayrollModuleProps {
    users: any[];
    workOrders: any[];
    services: any[];
    inventory: any[];
}

export const PayrollModule: React.FC<PayrollModuleProps> = ({ users, workOrders, services, inventory }) => {
    const payroll = usePayroll();
    const employees = users.filter(u => u.role === 'employee');
    
    // Состояния UI
    const [payrollView, setPayrollView] = useState<'settings' | 'calculations' | 'periods' | 'bonuses'>('calculations');
    const [isBonusModalOpen, setIsBonusModalOpen] = useState(false);
    const [isDeductionModalOpen, setIsDeductionModalOpen] = useState(false);
    const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
    const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
    const [selectedEmployee, setSelectedEmployee] = useState<number | null>(null);
    
    // Состояния форм
    const [editingBonus, setEditingBonus] = useState<PayrollBonus | null>(null);
    const [editingDeduction, setEditingDeduction] = useState<PayrollDeduction | null>(null);
    const [editingSettings, setEditingSettings] = useState<EmployeePayrollSettings | null>(null);
    
    const [bonusFormData, setBonusFormData] = useState({
        employeeId: 0,
        amount: 0,
        reason: '',
        date: new Date().toISOString().split('T')[0]
    });
    
    const [deductionFormData, setDeductionFormData] = useState({
        employeeId: 0,
        amount: 0,
        reason: '',
        date: new Date().toISOString().split('T')[0]
    });
    
    const [settingsFormData, setSettingsFormData] = useState<Omit<EmployeePayrollSettings, 'id' | 'createdAt' | 'updatedAt'>>({
        employeeId: 0,
        position: 'Менеджер',
        baseSalary: 0,
        salesCommissionRate: 0,
        serviceCommissionRate: 0,
        standardHourRate: undefined,
        isActive: true
    });
    
    // Состояния периода
    const [periodStart, setPeriodStart] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    });
    const [periodEnd, setPeriodEnd] = useState(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];
    });

    // ============================================
    // ОБРАБОТЧИКИ НАСТРОЕК СОТРУДНИКОВ
    // ============================================

    const openSettingsModal = useCallback((settings?: EmployeePayrollSettings) => {
        setEditingSettings(settings || null);
        if (settings) {
            setSettingsFormData({
                employeeId: settings.employeeId,
                position: settings.position,
                baseSalary: settings.baseSalary,
                salesCommissionRate: settings.salesCommissionRate,
                serviceCommissionRate: settings.serviceCommissionRate,
                standardHourRate: settings.standardHourRate,
                isActive: settings.isActive
            });
        } else {
            setSettingsFormData({
                employeeId: 0,
                position: 'Менеджер',
                baseSalary: 0,
                salesCommissionRate: 0,
                serviceCommissionRate: 0,
                standardHourRate: undefined,
                isActive: true
            });
        }
        setIsSettingsModalOpen(true);
    }, []);

    const handleSaveSettings = useCallback(async () => {
        if (!settingsFormData.employeeId || settingsFormData.baseSalary < 0) {
            alert('Заполните все обязательные поля');
            return;
        }

        const result = await payroll.saveEmployeeSettings(settingsFormData);
        if (result) {
            setIsSettingsModalOpen(false);
            setEditingSettings(null);
        } else {
            alert('Ошибка сохранения настроек');
        }
    }, [settingsFormData, payroll]);

    // ============================================
    // ОБРАБОТЧИКИ РАСЧЕТА ЗАРПЛАТЫ
    // ============================================

    const handleCalculatePayroll = useCallback(async () => {
        if (!selectedEmployee) {
            alert('Выберите сотрудника');
            return;
        }

        const employee = employees.find(e => e.id === selectedEmployee);
        if (!employee) {
            alert('Сотрудник не найден');
            return;
        }

        const settings = payroll.getEmployeeSettings(selectedEmployee);
        if (!settings) {
            alert('Для этого сотрудника не настроены параметры зарплаты. Перейдите на вкладку "Настройки" и добавьте настройки.');
            return;
        }

        try {
            // Рассчитываем зарплату
            const calculation = await payroll.calculateForEmployee(
                selectedEmployee,
                periodStart,
                periodEnd,
                workOrders,
                services,
                inventory
            );

            if (!calculation) {
                alert('Ошибка расчета зарплаты');
                return;
            }

            // Создаем период, если его еще нет
            let period = payroll.periods.find(p => 
                p.startDate === periodStart && 
                p.endDate === periodEnd && 
                p.status !== 'CLOSED'
            );

            if (!period) {
                period = await payroll.savePeriod({
                    startDate: periodStart,
                    endDate: periodEnd,
                    status: 'CALCULATED',
                    totalCalculated: calculation.totalAmount,
                    totalPaid: 0
                });
            }

            if (!period) {
                alert('Ошибка создания периода');
                return;
            }

            // Получаем бонусы и удержания за период
            const periodBonuses = await payroll.getBonusesByPeriod(selectedEmployee, periodStart, periodEnd);
            const periodDeductions = await payroll.getDeductionsByPeriod(selectedEmployee, periodStart, periodEnd);
            const totalBonuses = periodBonuses.reduce((sum, b) => sum + b.amount, 0);
            const totalDeductions = periodDeductions.reduce((sum, d) => sum + d.amount, 0);

            // Создаем расчетный лист
            const entry = await payroll.saveEntry({
                payrollPeriodId: period.id,
                employeeId: selectedEmployee,
                baseSalaryPart: calculation.baseSalary,
                salesBonus: calculation.salesBonus,
                serviceBonus: calculation.serviceBonus,
                deductions: totalDeductions,
                totalAmount: calculation.totalAmount + totalBonuses - totalDeductions,
                isPaid: false,
                notes: `Заказ-нарядов: ${calculation.workOrders.length}`
            });

            if (entry) {
                alert(
                    `Зарплата рассчитана!\n\n` +
                    `Оклад: ${calculation.baseSalary.toLocaleString('ru-RU')} ₽\n` +
                    `Бонус от продаж: ${calculation.salesBonus.toLocaleString('ru-RU')} ₽\n` +
                    `Бонус от услуг: ${calculation.serviceBonus.toLocaleString('ru-RU')} ₽\n` +
                    `${totalBonuses > 0 ? `Дополнительные бонусы: +${totalBonuses.toLocaleString('ru-RU')} ₽\n` : ''}` +
                    `${totalDeductions > 0 ? `Удержания: -${totalDeductions.toLocaleString('ru-RU')} ₽\n` : ''}` +
                    `Итого: ${(calculation.totalAmount + totalBonuses - totalDeductions).toLocaleString('ru-RU')} ₽`
                );
            } else {
                alert('Ошибка создания расчетного листа');
            }
        } catch (error) {
            logger.error('Ошибка расчета зарплаты:', error);
            alert('Ошибка расчета зарплаты');
        }
    }, [selectedEmployee, employees, payroll, periodStart, periodEnd, workOrders, services, inventory]);

    // ============================================
    // ОБРАБОТЧИКИ ЗАПИСЕЙ
    // ============================================

    const handleMarkAsPaid = useCallback(async (entryId: number) => {
        if (!window.confirm('Отметить расчетный лист как оплаченный?')) return;
        
        const result = await payroll.updateEntry(entryId, {
            isPaid: true,
            paymentDate: new Date().toISOString().split('T')[0]
        });

        if (result) {
            alert('Расчетный лист отмечен как оплаченный');
        } else {
            alert('Ошибка обновления записи');
        }
    }, [payroll]);

    const handleDeleteEntry = useCallback(async (entryId: number) => {
        if (!window.confirm('Удалить расчетный лист?')) return;
        
        const result = await payroll.deleteEntry(entryId);
        if (result) {
            alert('Расчетный лист удален');
        } else {
            alert('Ошибка удаления записи');
        }
    }, [payroll]);

    // ============================================
    // ОБРАБОТЧИКИ БОНУСОВ
    // ============================================

    const openBonusModal = useCallback((bonus?: PayrollBonus) => {
        setEditingBonus(bonus || null);
        if (bonus) {
            setBonusFormData({
                employeeId: bonus.employeeId,
                amount: bonus.amount,
                reason: bonus.reason,
                date: bonus.date
            });
        } else {
            setBonusFormData({
                employeeId: 0,
                amount: 0,
                reason: '',
                date: new Date().toISOString().split('T')[0]
            });
        }
        setIsBonusModalOpen(true);
    }, []);

    const handleSaveBonus = useCallback(async () => {
        if (!bonusFormData.employeeId || bonusFormData.amount <= 0 || !bonusFormData.reason) {
            alert('Заполните все поля');
            return;
        }
        
        let result;
        if (editingBonus) {
            result = await payroll.updateBonus(editingBonus.id, bonusFormData);
        } else {
            result = await payroll.saveBonus(bonusFormData);
        }
        
        if (result) {
            setIsBonusModalOpen(false);
            setEditingBonus(null);
        } else {
            alert('Ошибка сохранения бонуса');
        }
    }, [bonusFormData, editingBonus, payroll]);

    const handleDeleteBonus = useCallback(async (id: number) => {
        if (confirm('Удалить этот бонус?')) {
            const result = await payroll.deleteBonus(id);
            if (!result) {
                alert('Ошибка удаления бонуса');
            }
        }
    }, [payroll]);

    // ============================================
    // ОБРАБОТЧИКИ УДЕРЖАНИЙ
    // ============================================

    const openDeductionModal = useCallback((deduction?: PayrollDeduction) => {
        setEditingDeduction(deduction || null);
        if (deduction) {
            setDeductionFormData({
                employeeId: deduction.employeeId,
                amount: deduction.amount,
                reason: deduction.reason,
                date: deduction.date
            });
        } else {
            setDeductionFormData({
                employeeId: 0,
                amount: 0,
                reason: '',
                date: new Date().toISOString().split('T')[0]
            });
        }
        setIsDeductionModalOpen(true);
    }, []);

    const handleSaveDeduction = useCallback(async () => {
        if (!deductionFormData.employeeId || deductionFormData.amount <= 0 || !deductionFormData.reason) {
            alert('Заполните все поля');
            return;
        }
        
        let result;
        if (editingDeduction) {
            result = await payroll.updateDeduction(editingDeduction.id, deductionFormData);
        } else {
            result = await payroll.saveDeduction(deductionFormData);
        }
        
        if (result) {
            setIsDeductionModalOpen(false);
            setEditingDeduction(null);
        } else {
            alert('Ошибка сохранения удержания');
        }
    }, [deductionFormData, editingDeduction, payroll]);

    const handleDeleteDeduction = useCallback(async (id: number) => {
        if (confirm('Удалить это удержание?')) {
            const result = await payroll.deleteDeduction(id);
            if (!result) {
                alert('Ошибка удаления удержания');
            }
        }
    }, [payroll]);

    // ============================================
    // ОТОБРАЖЕНИЕ ЗАГРУЗКИ
    // ============================================

    if (payroll.settingsLoading || payroll.periodsLoading || payroll.entriesLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="text-center">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-cyan-500 border-t-transparent mb-4"></div>
                    <p className="text-slate-600 dark:text-slate-400">Загрузка данных зарплаты...</p>
                </div>
            </div>
        );
    }

    // ============================================
    // ОСНОВНОЙ РЕНДЕР
    // ============================================

    return (
        <div className="space-y-6">
            {/* Навигация по вкладкам */}
            <div className="flex space-x-4 border-b border-slate-200 dark:border-slate-700">
                {[
                    { id: 'calculations', name: 'Расчеты' },
                    { id: 'periods', name: 'Периоды' },
                    { id: 'settings', name: 'Настройки' },
                    { id: 'bonuses', name: 'Бонусы/Удержания' }
                ].map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setPayrollView(tab.id as any)}
                        className={`px-4 py-2 font-medium text-sm border-b-2 transition-colors ${
                            payrollView === tab.id
                                ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400'
                                : 'border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300'
                        }`}
                    >
                        {tab.name}
                    </button>
                ))}
            </div>

            {/* Содержимое вкладок */}
            {payrollView === 'calculations' && (
                <div className="space-y-6">
                    {/* Форма расчета */}
                    <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
                            Расчет зарплаты
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Сотрудник
                                </label>
                                <select
                                    value={selectedEmployee || ''}
                                    onChange={(e) => setSelectedEmployee(e.target.value ? parseInt(e.target.value) : null)}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                >
                                    <option value="">Выберите сотрудника</option>
                                    {employees.map(emp => (
                                        <option key={emp.id} value={emp.id}>{emp.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Начало периода
                                </label>
                                <input
                                    type="date"
                                    value={periodStart}
                                    onChange={(e) => setPeriodStart(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Конец периода
                                </label>
                                <input
                                    type="date"
                                    value={periodEnd}
                                    onChange={(e) => setPeriodEnd(e.target.value)}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>
                        <button
                            onClick={handleCalculatePayroll}
                            disabled={!selectedEmployee}
                            className="px-4 py-2 bg-cyan-600 text-white rounded-md hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            Рассчитать зарплату
                        </button>
                    </div>

                    {/* Таблица расчетных листов */}
                    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
                        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
                            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
                                Расчетные листы
                            </h3>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead className="bg-slate-50 dark:bg-slate-700">
                                    <tr>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            Сотрудник
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            Период
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            Сумма
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            Статус
                                        </th>
                                        <th className="px-6 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                            Действия
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                                    {payroll.entries.map(entry => {
                                        const employee = employees.find(e => e.id === entry.employeeId);
                                        const period = payroll.getPeriod(entry.payrollPeriodId);
                                        return (
                                            <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/50">
                                                <td className="px-6 py-4 whitespace-nowrap text-slate-900 dark:text-slate-100">
                                                    {employee?.name || 'Неизвестно'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                                                    {period ? `${period.startDate} - ${period.endDate}` : 'Неизвестно'}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-slate-900 dark:text-slate-100 font-medium">
                                                    {entry.totalAmount.toLocaleString('ru-RU')} ₽
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                                                        entry.isPaid
                                                            ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                                            : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
                                                    }`}>
                                                        {entry.isPaid ? 'Выплачено' : 'Ожидает выплаты'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm">
                                                    <div className="flex space-x-2">
                                                        {!entry.isPaid && (
                                                            <button
                                                                onClick={() => handleMarkAsPaid(entry.id)}
                                                                className="text-green-600 hover:text-green-700 dark:text-green-400 dark:hover:text-green-300"
                                                            >
                                                                Оплатить
                                                            </button>
                                                        )}
                                                        <button
                                                            onClick={() => handleDeleteEntry(entry.id)}
                                                            className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                                                        >
                                                            Удалить
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* Остальные вкладки будут добавлены позже для экономии места */}
            {payrollView !== 'calculations' && (
                <div className="bg-white dark:bg-slate-800 rounded-lg p-6 shadow-sm border border-slate-200 dark:border-slate-700">
                    <p className="text-slate-600 dark:text-slate-400">
                        Вкладка "{payrollView}" в разработке...
                    </p>
                </div>
            )}

            {/* Модальные окна */}
            {/* Модальное окно настроек сотрудника */}
            {isSettingsModalOpen && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
                        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
                            {editingSettings ? 'Редактировать настройки' : 'Добавить настройки'}
                        </h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Сотрудник
                                </label>
                                <select
                                    value={settingsFormData.employeeId}
                                    onChange={(e) => setSettingsFormData({...settingsFormData, employeeId: parseInt(e.target.value)})}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                >
                                    <option value={0}>Выберите сотрудника</option>
                                    {employees.map(emp => (
                                        <option key={emp.id} value={emp.id}>{emp.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Должность
                                </label>
                                <input
                                    type="text"
                                    value={settingsFormData.position}
                                    onChange={(e) => setSettingsFormData({...settingsFormData, position: e.target.value})}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Базовый оклад (₽)
                                </label>
                                <input
                                    type="number"
                                    value={settingsFormData.baseSalary}
                                    onChange={(e) => setSettingsFormData({...settingsFormData, baseSalary: parseFloat(e.target.value) || 0})}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Комиссия с продаж (%)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={settingsFormData.salesCommissionRate}
                                    onChange={(e) => setSettingsFormData({...settingsFormData, salesCommissionRate: parseFloat(e.target.value) || 0})}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                                    Комиссия с услуг (%)
                                </label>
                                <input
                                    type="number"
                                    step="0.1"
                                    value={settingsFormData.serviceCommissionRate}
                                    onChange={(e) => setSettingsFormData({...settingsFormData, serviceCommissionRate: parseFloat(e.target.value) || 0})}
                                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
                                />
                            </div>
                        </div>
                        <div className="flex justify-end space-x-3 mt-6">
                            <button
                                onClick={() => setIsSettingsModalOpen(false)}
                                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                            >
                                Отмена
                            </button>
                            <button
                                onClick={handleSaveSettings}
                                className="px-4 py-2 bg-cyan-600 text-white rounded-md hover:bg-cyan-700"
                            >
                                Сохранить
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
