import React, { useEffect, useMemo, useState } from 'react';
import { type CarWashOrder, type User, type Vehicle, type WorkOrder } from '../../../types';
import { PayrollService, type EmployeePayrollSettings } from '../../../services/PayrollService';
import { logger } from '../../../services/Logger';

type ShiftIncome = {
    type: 'work_order' | 'car_wash';
    id: number;
    orderNumber: string;
    date: string;
    clientName: string;
    vehicleInfo?: string;
    amount: number;
    description: string;
    paymentMethod?: 'cash' | 'card' | 'transfer';
};

type ShiftExpense = {
    type: 'salary' | 'parts';
    id: number;
    orderId?: number;
    orderNumber?: string;
    employeeName?: string;
    date: string;
    amount: number;
    description: string;
};

type ShiftViewProps = {
    workOrders: WorkOrder[];
    carWashOrders: CarWashOrder[];
    users: User[];
    vehicles: Vehicle[];
    shiftStartDate: string;
    shiftEndDate: string;
    onShiftStartDateChange: (value: string) => void;
    onShiftEndDateChange: (value: string) => void;
};

const formatCurrency = (value: number) => `${value.toLocaleString('ru-RU')} ₽`;

export const ShiftView: React.FC<ShiftViewProps> = ({
    workOrders,
    carWashOrders,
    users,
    vehicles,
    shiftStartDate,
    shiftEndDate,
    onShiftStartDateChange,
    onShiftEndDateChange
}) => {
    const [employeeSettings, setEmployeeSettings] = useState<EmployeePayrollSettings[]>([]);

    useEffect(() => {
        let isMounted = true;
        (async () => {
            try {
                const settings = await PayrollService.getAllEmployeeSettings();
                if (isMounted) {
                    setEmployeeSettings(settings || []);
                }
            } catch (error) {
                logger.error('Ошибка загрузки настроек сотрудников для смены:', error);
            }
        })();
        return () => {
            isMounted = false;
        };
    }, []);

    const shiftData = useMemo(() => {
        const start = new Date(shiftStartDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(shiftEndDate);
        end.setHours(23, 59, 59, 999);

        const incomes: ShiftIncome[] = [];
        const expenses: ShiftExpense[] = [];
        let expenseCounter = 0;
        const getExpenseId = (orderId: number) => orderId * 1000 + (++expenseCounter);

        const employeeSettingsById = new Map(employeeSettings.map(setting => [setting.employeeId, setting]));

        const payrollSettings = {
            getManagerSettings: (employeeId?: number) => {
                if (!employeeId) return null;
                const settings = employeeSettingsById.get(employeeId);
                if (!settings) return null;
                return settings.position === 'Менеджер' ? settings : null;
            },
            getWorkerSettings: (employeeId?: number) => {
                if (!employeeId) return null;
                const settings = employeeSettingsById.get(employeeId);
                if (!settings) return null;
                return settings.position === 'Менеджер' ? null : settings;
            }
        };

        const completedOrders = workOrders.filter(order => {
            if (order.status !== 'Завершено') return false;
            const date = new Date(order.completedAt || order.createdAt);
            return date >= start && date <= end;
        });

        for (const order of completedOrders) {
            const client = users.find(u => u.id === order.clientId);
            const vehicle = vehicles.find(v => v.id === order.vehicleId);
            const clientDiscount = client?.discountCard || 0;

            let servicesTotal = 0;
            for (const service of order.services || []) {
                const serviceBase = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
                const serviceDiscount = service.discount || 0;
                const serviceTotalAfterIndividualDiscount = serviceBase - (serviceBase * serviceDiscount / 100);
                const maxDiscount = Math.max(order.serviceDiscount || 0, clientDiscount);
                servicesTotal += serviceTotalAfterIndividualDiscount * (1 - maxDiscount / 100);
            }

            let partsTotal = 0;
            for (const part of order.parts || []) {
                const partBase = (part.price || 0) * (part.quantity || 1);
                const partDiscount = part.discount || 0;
                const partTotalAfterIndividualDiscount = partBase - (partBase * partDiscount / 100);
                const maxDiscount = Math.max(order.partsDiscount || 0, clientDiscount);
                partsTotal += partTotalAfterIndividualDiscount * (1 - maxDiscount / 100);
            }

            const orderIncome = servicesTotal + partsTotal;
            incomes.push({
                type: 'work_order',
                id: order.id,
                orderNumber: order.orderNumber,
                date: order.completedAt || order.createdAt,
                clientName: order.clientName,
                vehicleInfo: vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.plate || vehicle.vin})` : undefined,
                amount: orderIncome,
                description: `Заказ-наряд #${order.orderNumber}`,
                paymentMethod: order.paymentMethod || 'cash'
            });

            if (order.managerId) {
                const managerSettings = payrollSettings.getManagerSettings(order.managerId);
                if (managerSettings) {
                    let managerServiceBonus = 0;
                    for (const service of order.services || []) {
                        const serviceBase = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
                        const serviceDiscount = service.discount || 0;
                        const serviceTotalAfterIndividualDiscount = serviceBase - (serviceBase * serviceDiscount / 100);
                        const maxDiscount = Math.max(order.serviceDiscount || 0, clientDiscount);
                        const serviceFinal = serviceTotalAfterIndividualDiscount * (1 - maxDiscount / 100);
                        managerServiceBonus += serviceFinal * (managerSettings.serviceCommissionRate || 0);
                    }
                    if (managerServiceBonus > 0) {
                        const manager = users.find(u => u.id === order.managerId);
                        expenses.push({
                            type: 'salary',
                            id: getExpenseId(order.id),
                            orderId: order.id,
                            orderNumber: order.orderNumber,
                            employeeName: manager?.name || 'Менеджер',
                            date: order.completedAt || order.createdAt,
                            amount: managerServiceBonus,
                            description: `Менеджер: % от услуг по заказу #${order.orderNumber}`
                        });
                    }

                    let managerPartsBonus = 0;
                    for (const part of order.parts || []) {
                        const costPrice = part.costPrice || (part.price || 0) * 0.7;
                        const profit = ((part.price || 0) - costPrice) * (part.quantity || 1);
                        managerPartsBonus += profit * (managerSettings.salesCommissionRate || 0);
                    }
                    if (managerPartsBonus > 0) {
                        const manager = users.find(u => u.id === order.managerId);
                        expenses.push({
                            type: 'salary',
                            id: getExpenseId(order.id),
                            orderId: order.id,
                            orderNumber: order.orderNumber,
                            employeeName: manager?.name || 'Менеджер',
                            date: order.completedAt || order.createdAt,
                            amount: managerPartsBonus,
                            description: `Менеджер: % от прибыли запчастей по заказу #${order.orderNumber}`
                        });
                    }
                }
            }

            if (order.employeeId) {
                const employee = users.find(u => u.id === order.employeeId);
                const workerSettings = payrollSettings.getWorkerSettings(order.employeeId);
                if (workerSettings) {
                    let employeeServiceBonus = 0;
                    let employeeStandardHoursBonus = 0;

                    for (const service of order.services || []) {
                        if (service.pricingType === 'standardHours' && service.standardHours && workerSettings.standardHourRate) {
                            const standardHoursTotal = service.standardHours * (service.quantity || 1) * (service.coefficient || 1);
                            employeeStandardHoursBonus += standardHoursTotal * workerSettings.standardHourRate;
                        } else {
                            const serviceBase = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
                            const serviceDiscount = service.discount || 0;
                            const serviceTotalAfterIndividualDiscount = serviceBase - (serviceBase * serviceDiscount / 100);
                            const maxDiscount = Math.max(order.serviceDiscount || 0, clientDiscount);
                            const serviceFinal = serviceTotalAfterIndividualDiscount * (1 - maxDiscount / 100);
                            employeeServiceBonus += serviceFinal * (workerSettings.serviceCommissionRate || 0);
                        }
                    }

                    const totalEmployeeSalary = employeeServiceBonus + employeeStandardHoursBonus;
                    let descriptionParts: string[] = [];
                    if (employeeServiceBonus > 0) {
                        descriptionParts.push(`% от услуг: ${formatCurrency(employeeServiceBonus)}`);
                    }
                    if (employeeStandardHoursBonus > 0) {
                        descriptionParts.push(`норма-час: ${formatCurrency(employeeStandardHoursBonus)}`);
                    }
                    const description = descriptionParts.length > 0
                        ? `Исполнитель (${employee?.name || 'Не указан'}): ${descriptionParts.join(', ')} по заказу #${order.orderNumber}`
                        : `Исполнитель (${employee?.name || 'Не указан'}): зарплата по заказу #${order.orderNumber}`;

                    expenses.push({
                        type: 'salary',
                        id: getExpenseId(order.id),
                        orderId: order.id,
                        orderNumber: order.orderNumber,
                        employeeName: employee?.name || 'Исполнитель',
                        date: order.completedAt || order.createdAt,
                        amount: totalEmployeeSalary,
                        description
                    });
                } else if (employee) {
                    expenses.push({
                        type: 'salary',
                        id: getExpenseId(order.id),
                        orderId: order.id,
                        orderNumber: order.orderNumber,
                        employeeName: employee.name,
                        date: order.completedAt || order.createdAt,
                        amount: 0,
                        description: `Исполнитель (${employee.name}): настройки зарплаты не заданы по заказу #${order.orderNumber}`
                    });
                }
            }

            let partsCost = 0;
            for (const part of order.parts || []) {
                const costPrice = part.costPrice || (part.price || 0) * 0.7;
                partsCost += costPrice * (part.quantity || 1);
            }
            if (partsCost > 0) {
                expenses.push({
                    type: 'parts',
                    id: getExpenseId(order.id),
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                    date: order.completedAt || order.createdAt,
                    amount: partsCost,
                    description: `Запчасти по заказу #${order.orderNumber}`
                });
            }
        }

        const completedCarWashes = carWashOrders.filter(order => {
            if (order.status !== 'Завершено' && order.status !== 'Готово') return false;
            const date = new Date(order.completedAt || order.createdAt);
            return date >= start && date <= end;
        });

        for (const order of completedCarWashes) {
            incomes.push({
                type: 'car_wash',
                id: order.id,
                orderNumber: order.orderNumber,
                date: order.completedAt || order.createdAt,
                clientName: order.clientName || 'Не указан',
                vehicleInfo: order.vehicleInfo,
                amount: order.price,
                description: `Мойка #${order.orderNumber}`,
                paymentMethod: 'cash'
            });

            if (order.employeeId) {
                const employee = users.find(u => u.id === order.employeeId);
                expenses.push({
                    type: 'salary',
                    id: getExpenseId(order.id),
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                    employeeName: employee?.name || 'Исполнитель',
                    date: order.completedAt || order.createdAt,
                    amount: order.price * 0.5,
                    description: `Исполнитель: 50% от мойки #${order.orderNumber}`
                });
            }

            if (order.managerId) {
                const manager = users.find(u => u.id === order.managerId);
                expenses.push({
                    type: 'salary',
                    id: getExpenseId(order.id),
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                    employeeName: manager?.name || 'Менеджер',
                    date: order.completedAt || order.createdAt,
                    amount: order.price * 0.1,
                    description: `Менеджер: 10% от мойки #${order.orderNumber}`
                });
            }
        }

        incomes.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
        expenses.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

        const totalIncome = incomes.reduce((sum, item) => sum + item.amount, 0);
        const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
        const profit = totalIncome - totalExpenses;

        const incomeByPaymentMethod = {
            cash: incomes.filter(i => (i.paymentMethod || 'cash') === 'cash').reduce((sum, item) => sum + item.amount, 0),
            card: incomes.filter(i => i.paymentMethod === 'card').reduce((sum, item) => sum + item.amount, 0),
            transfer: incomes.filter(i => i.paymentMethod === 'transfer').reduce((sum, item) => sum + item.amount, 0)
        };

        return {
            incomes,
            expenses,
            totalIncome,
            totalExpenses,
            profit,
            ordersCount: completedOrders.length,
            carWashesCount: completedCarWashes.length,
            incomeByPaymentMethod
        };
    }, [shiftStartDate, shiftEndDate, workOrders, carWashOrders, users, vehicles, employeeSettings]);

    const getPaymentMethodLabel = (method?: string) => {
        switch (method) {
            case 'card':
                return 'Карта';
            case 'transfer':
                return 'Безнал';
            case 'cash':
            default:
                return 'Наличные';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Смена</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Учет приходов и расходов</p>
                </div>
            </div>

            <div className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Дата начала смены
                    </label>
                    <input
                        type="date"
                        value={shiftStartDate}
                        onChange={(e) => onShiftStartDateChange(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                    />
                </div>
                <div>
                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                        Дата окончания смены
                    </label>
                    <input
                        type="date"
                        value={shiftEndDate}
                        onChange={(e) => onShiftEndDateChange(e.target.value)}
                        className="w-full px-4 py-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-cyan-500 focus:border-transparent"
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-green-500 to-green-600 text-white p-6 rounded-2xl shadow-lg">
                    <div className="text-sm font-semibold opacity-90 mb-1">Приход</div>
                    <div className="text-3xl font-bold">{formatCurrency(shiftData.totalIncome)}</div>
                    <div className="text-xs opacity-75 mt-2">
                        {shiftData.ordersCount} заказ(ов), {shiftData.carWashesCount} мойка(и)
                    </div>
                </div>
                <div className="bg-gradient-to-br from-red-500 to-red-600 text-white p-6 rounded-2xl shadow-lg">
                    <div className="text-sm font-semibold opacity-90 mb-1">Расход</div>
                    <div className="text-3xl font-bold">{formatCurrency(shiftData.totalExpenses)}</div>
                    <div className="text-xs opacity-75 mt-2">Зарплаты + запчасти</div>
                </div>
                <div className={`bg-gradient-to-br p-6 rounded-2xl shadow-lg text-white ${shiftData.profit >= 0 ? 'from-cyan-500 to-cyan-600' : 'from-orange-500 to-orange-600'}`}>
                    <div className="text-sm font-semibold opacity-90 mb-1">Прибыль</div>
                    <div className="text-3xl font-bold">{formatCurrency(shiftData.profit)}</div>
                    <div className="text-xs opacity-75 mt-2">
                        {shiftData.profit >= 0 ? 'Прибыль' : 'Убыток'}
                    </div>
                </div>
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white p-6 rounded-2xl shadow-lg">
                    <div className="text-sm font-semibold opacity-90 mb-1">Операций</div>
                    <div className="text-3xl font-bold">{shiftData.incomes.length + shiftData.expenses.length}</div>
                    <div className="text-xs opacity-75 mt-2">Всего операций</div>
                </div>
            </div>

            <div className="p-4 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg space-y-4">
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Приходы по способам оплаты</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                        {
                            label: 'Наличный расчет',
                            value: shiftData.incomeByPaymentMethod.cash,
                            wrapperClass: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
                            titleClass: 'text-green-700 dark:text-green-300',
                            valueClass: 'text-green-600 dark:text-green-400'
                        },
                        {
                            label: 'Банковская карта',
                            value: shiftData.incomeByPaymentMethod.card,
                            wrapperClass: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800',
                            titleClass: 'text-blue-700 dark:text-blue-300',
                            valueClass: 'text-blue-600 dark:text-blue-400'
                        },
                        {
                            label: 'Безналичный расчет',
                            value: shiftData.incomeByPaymentMethod.transfer,
                            wrapperClass: 'bg-purple-50 dark:bg-purple-900/20 border-purple-200 dark:border-purple-800',
                            titleClass: 'text-purple-700 dark:text-purple-300',
                            valueClass: 'text-purple-600 dark:text-purple-400'
                        }
                    ].map(card => (
                        <div key={card.label} className={`p-4 rounded-lg border ${card.wrapperClass}`}>
                            <div className={`text-sm font-semibold mb-1 ${card.titleClass}`}>{card.label}</div>
                            <div className={`text-2xl font-bold ${card.valueClass}`}>
                                {formatCurrency(card.value)}
                            </div>
                            <div className={`text-xs mt-1 ${card.valueClass}`}>
                                {shiftData.totalIncome > 0
                                    ? `${((card.value / shiftData.totalIncome) * 100).toFixed(1)}% от общего прихода`
                                    : '0%'}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Приходы</h3>
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Дата</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Тип</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">№ заказа</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Клиент</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Автомобиль</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Способ оплаты</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white text-right">Сумма</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shiftData.incomes.length > 0 ? shiftData.incomes.map((income, index) => (
                                <tr key={`${income.id}-${index}`} className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {new Date(income.date).toLocaleDateString('ru-RU')}{' '}
                                        {new Date(income.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                            income.type === 'work_order'
                                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                                : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                                        }`}>
                                            {income.type === 'work_order' ? 'Заказ' : 'Мойка'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300 font-semibold">{income.orderNumber}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{income.clientName}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{income.vehicleInfo || '—'}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                            income.paymentMethod === 'cash'
                                                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
                                                : income.paymentMethod === 'card'
                                                ? 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                                : 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
                                        }`}>
                                            {getPaymentMethodLabel(income.paymentMethod)}
                                        </span>
                                    </td>
                                    <td className="p-4 text-right font-semibold text-green-600 dark:text-green-400">
                                        +{formatCurrency(income.amount)}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={7} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                        Нет приходов за выбранный период
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            <div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Расходы</h3>
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Дата</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Тип</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">№ заказа</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Сотрудник</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white">Описание</th>
                                <th className="p-4 font-semibold text-slate-900 dark:text-white text-right">Сумма</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shiftData.expenses.length > 0 ? shiftData.expenses.map((expense, index) => (
                                <tr key={`${expense.id}-${index}`} className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {new Date(expense.date).toLocaleDateString('ru-RU')}{' '}
                                        {new Date(expense.date).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        <span className={`px-2 py-1 rounded text-xs font-semibold ${
                                            expense.type === 'salary'
                                                ? 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
                                                : 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
                                        }`}>
                                            {expense.type === 'salary' ? 'Зарплата' : 'Запчасти'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300 font-semibold">{expense.orderNumber || '—'}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{expense.employeeName || '—'}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300 text-sm">{expense.description}</td>
                                    <td className="p-4 text-right font-semibold text-red-600 dark:text-red-400">
                                        -{formatCurrency(expense.amount)}
                                    </td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={6} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                        Нет расходов за выбранный период
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

