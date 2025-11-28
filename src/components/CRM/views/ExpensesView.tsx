import React, { useMemo, useState } from 'react';
import { Expense } from '../../../types';
import { ExpensesIcon } from '../../Icons';

type ExpensesViewProps = {
    expenses: Expense[];
    onAddExpense: () => void;
    onEditExpense: (expense: Expense) => void;
    onDeleteExpense: (expenseId: number) => void;
};

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value || 0);

export const ExpensesView: React.FC<ExpensesViewProps> = ({ expenses, onAddExpense, onEditExpense, onDeleteExpense }) => {
    const [search, setSearch] = useState('');
    const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'card' | 'transfer'>('all');

    const stats = useMemo(() => {
        const total = expenses.length;
        const sum = expenses.reduce((acc, item) => acc + (item.amount || 0), 0);
        const today = expenses
            .filter(exp => exp.date === new Date().toISOString().split('T')[0])
            .reduce((acc, item) => acc + (item.amount || 0), 0);
        return { total, sum, today };
    }, [expenses]);

    const filteredExpenses = useMemo(() => {
        let list = [...expenses];
        if (search.trim()) {
            const term = search.toLowerCase();
            list = list.filter(exp =>
                [exp.category, exp.description, exp.paymentMethod].some(field => field?.toLowerCase().includes(term))
            );
        }
        if (paymentFilter !== 'all') {
            list = list.filter(exp => (exp.paymentMethod || 'cash') === paymentFilter);
        }
        return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [expenses, search, paymentFilter]);

    const handleDelete = (expense: Expense) => {
        if (window.confirm(`Удалить расход «${expense.description}»?`)) {
            onDeleteExpense(expense.id);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <ExpensesIcon className="w-6 h-6 text-cyan-500" />
                        Расходы
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Финансовые операции и списания</p>
                </div>
                <button
                    type="button"
                    onClick={onAddExpense}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                >
                    + Добавить расход
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Количество операций</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Сумма расходов</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.sum)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Списано сегодня</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(stats.today)}</p>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Поиск</label>
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Категория, описание"
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Способ оплаты</label>
                        <select
                            value={paymentFilter}
                            onChange={e => setPaymentFilter(e.target.value as typeof paymentFilter)}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="all">Все</option>
                            <option value="cash">Наличные</option>
                            <option value="card">Карта</option>
                            <option value="transfer">Безнал</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredExpenses.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Расходы отсутствуют</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Дата</th>
                                        <th className="px-4 py-3">Категория</th>
                                        <th className="px-4 py-3">Описание</th>
                                        <th className="px-4 py-3">Сумма</th>
                                        <th className="px-4 py-3">Оплата</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredExpenses.map(expense => (
                                        <tr key={expense.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                {new Date(expense.date).toLocaleDateString('ru-RU')}
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{expense.category}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{expense.description}</td>
                                            <td className="px-4 py-3 font-semibold text-red-600 dark:text-red-400">{formatCurrency(expense.amount)}</td>
                                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                                                {expense.paymentMethod === 'card'
                                                    ? 'Карта'
                                                    : expense.paymentMethod === 'transfer'
                                                    ? 'Безнал'
                                                    : 'Наличные'}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditExpense(expense)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(expense)}
                                                        className="rounded-lg border border-red-200 dark:border-red-700 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                                                    >
                                                        Удалить
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


