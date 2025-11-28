import React, { useMemo, useState } from 'react';
import type {
    WorkOrder,
    User,
    InventoryItem,
    CarWashOrder,
    Expense,
} from '../../../types';

type FinanceViewProps = {
    workOrders: WorkOrder[];
    carWashOrders: CarWashOrder[];
    users: User[];
    inventory: InventoryItem[];
    expenses: Expense[];
};

const formatCurrency = (value: number) => `${value.toLocaleString('ru-RU')} ₽`;

export const FinanceView: React.FC<FinanceViewProps> = ({
    workOrders,
    carWashOrders,
    users,
    inventory,
    expenses,
}) => {
    const now = new Date();
    const [startDate, setStartDate] = useState(
        new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0],
    );
    const [endDate, setEndDate] = useState(
        new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0],
    );

    const financeData = useMemo(() => {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        const completedOrders = workOrders.filter(order => {
            if (order.status !== 'Завершено') return false;
            const date = new Date(order.createdAt);
            return date >= start && date <= end;
        });

        const revenueByPayment = { cash: 0, card: 0, transfer: 0 };

        const baseRevenue = completedOrders.reduce((sum, order) => {
            const clientDiscount = users.find(user => user.id === order.clientId)?.discountCard || 0;

            const servicesTotal = order.services.reduce((serviceSum, service) => {
                const base = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
                const afterIndividual = base * (1 - (service.discount || 0) / 100);
                const totalDiscount = Math.max(order.serviceDiscount || 0, clientDiscount);
                return serviceSum + afterIndividual * (1 - totalDiscount / 100);
            }, 0);

            const partsTotal = order.parts.reduce((partSum, part) => {
                const base = (part.price || 0) * (part.quantity || 1);
                const afterIndividual = base * (1 - (part.discount || 0) / 100);
                const totalDiscount = Math.max(order.partsDiscount || 0, clientDiscount);
                return partSum + afterIndividual * (1 - totalDiscount / 100);
            }, 0);

            const orderRevenue = servicesTotal + partsTotal;
            const paymentMethod = order.paymentMethod || 'cash';
            revenueByPayment[paymentMethod] += orderRevenue;
            return sum + orderRevenue;
        }, 0);

        const completedCarWashOrders = carWashOrders.filter(order => {
            if (order.status !== 'Завершено') return false;
            const date = new Date(order.completedAt || order.createdAt);
            return date >= start && date <= end;
        });

        const carWashRevenue = completedCarWashOrders.reduce((sum, order) => {
            revenueByPayment.cash += order.price;
            return sum + order.price;
        }, 0);

        const revenue = baseRevenue + carWashRevenue;

        const payrollExpenses = 0; // Placeholder: actual payroll logic handled on backend
        const cogs = completedOrders.reduce(
            (sum, order) =>
                sum +
                order.parts.reduce((partSum, part) => {
                    const costPrice = part.costPrice || 0;
                    return partSum + costPrice * (part.quantity || 1);
                }, 0),
            0,
        );

        const otherExpenses = expenses
            .filter(expense => {
                const date = new Date(expense.date);
                return date >= start && date <= end;
            })
            .reduce((sum, expense) => sum + expense.amount, 0);

        const inventoryCost = inventory.reduce((sum, item) => sum + (item.costPrice || 0) * item.quantity, 0);
        const expensesTotal = payrollExpenses + cogs + otherExpenses + inventoryCost;
        const profit = revenue - expensesTotal;

        return {
            revenue,
            revenueByPayment,
            expensesTotal,
            profit,
            breakdown: {
                payrollExpenses,
                cogs,
                otherExpenses,
                inventoryCost,
            },
        };
    }, [startDate, endDate, workOrders, carWashOrders, users, inventory, expenses]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Финансы</h2>
                    <p className="text-slate-500 dark:text-slate-400">Показатели выручки, расходов и прибыли</p>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Период</h3>
                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            С
                        </label>
                        <input
                            type="date"
                            value={startDate}
                            onChange={e => setStartDate(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                            По
                        </label>
                        <input
                            type="date"
                            value={endDate}
                            onChange={e => setEndDate(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Выручка</p>
                    <p className="text-4xl font-bold text-cyan-500 dark:text-cyan-400">{formatCurrency(financeData.revenue)}</p>
                    <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                        <p>Наличные: {formatCurrency(financeData.revenueByPayment.cash)}</p>
                        <p>Карта: {formatCurrency(financeData.revenueByPayment.card)}</p>
                        <p>Безнал: {formatCurrency(financeData.revenueByPayment.transfer)}</p>
                    </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Расходы</p>
                    <p className="text-4xl font-bold text-orange-500 dark:text-orange-400">
                        {formatCurrency(financeData.expensesTotal)}
                    </p>
                    <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                        <p>Зарплаты: {formatCurrency(financeData.breakdown.payrollExpenses)}</p>
                        <p>Себестоимость: {formatCurrency(financeData.breakdown.cogs)}</p>
                        <p>Прочие: {formatCurrency(financeData.breakdown.otherExpenses)}</p>
                        <p>Склад: {formatCurrency(financeData.breakdown.inventoryCost)}</p>
                    </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Прибыль</p>
                    <p
                        className={`text-4xl font-bold ${
                            financeData.profit >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-red-500 dark:text-red-400'
                        }`}
                    >
                        {formatCurrency(financeData.profit)}
                    </p>
                    <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Выручка минус расходы</p>
                </div>
            </div>
        </div>
    );
};

