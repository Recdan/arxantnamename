import React, { useMemo, useState } from 'react';
import { Calculation, User } from '../../../types';
import { CalculatorIcon } from '../../Icons';

type CalculationsViewProps = {
    calculations: Calculation[];
    users: User[];
    onAdd: () => void;
    onEdit: (calc: Calculation) => void;
    onDelete: (calcId: number) => void;
    onTransferToOrder: (calc: Calculation) => void;
};

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value || 0);

export const CalculationsView: React.FC<CalculationsViewProps> = ({
    calculations,
    users,
    onAdd,
    onEdit,
    onDelete,
    onTransferToOrder,
}) => {
    const [search, setSearch] = useState('');
    const [selectedClient, setSelectedClient] = useState<string>('');
    const [sort, setSort] = useState<'date' | 'total'>('date');

    const clients = useMemo(() => users.filter(user => user.role === 'client'), [users]);

    const filteredCalculations = useMemo(() => {
        let result = [...calculations];

        if (search.trim()) {
            const term = search.toLowerCase();
            result = result.filter(calc => {
                const clientName = calc.clientName || clients.find(c => c.id === calc.clientId)?.name || '';
                return calc.name.toLowerCase().includes(term) || clientName.toLowerCase().includes(term);
            });
        }

        if (selectedClient) {
            const clientId = Number(selectedClient);
            result = result.filter(calc => calc.clientId === clientId);
        }

        result.sort((a, b) => {
            if (sort === 'total') {
                return (b.totalPrice || 0) - (a.totalPrice || 0);
            }
            return new Date(b.updatedAt || b.createdAt).getTime() - new Date(a.updatedAt || a.createdAt).getTime();
        });

        return result;
    }, [calculations, search, selectedClient, sort, clients]);

    const totalAmount = useMemo(() => calculations.reduce((sum, calc) => sum + (calc.totalPrice || 0), 0), [calculations]);

    const handleDelete = (calcId: number) => {
        if (!window.confirm('Удалить калькуляцию?')) {
            return;
        }
        onDelete(calcId);
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <CalculatorIcon className="w-6 h-6 text-cyan-500" />
                        Калькуляции
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Расчёты работ и запчастей для клиентов</p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                >
                    + Новая калькуляция
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Всего калькуляций</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{calculations.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Сумма расчётов</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{formatCurrency(totalAmount)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">Заказов создано</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">
                        {calculations.filter(calc => calc.totalPrice > 0).length}
                    </p>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Поиск</label>
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                            placeholder="Название или клиент"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Клиент</label>
                        <select
                            value={selectedClient}
                            onChange={e => setSelectedClient(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="">Все клиенты</option>
                            {clients.map(client => (
                                <option key={client.id} value={client.id}>
                                    {client.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Сортировка</label>
                        <select
                            value={sort}
                            onChange={e => setSort(e.target.value as 'date' | 'total')}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="date">По дате</option>
                            <option value="total">По сумме</option>
                        </select>
                    </div>
                    <div className="flex items-end">
                        <button
                            type="button"
                            onClick={() => {
                                setSearch('');
                                setSelectedClient('');
                                setSort('date');
                            }}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                            Сбросить
                        </button>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredCalculations.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Калькуляции не найдены</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Название</th>
                                        <th className="px-4 py-3">Клиент</th>
                                        <th className="px-4 py-3">Услуги / Запчасти</th>
                                        <th className="px-4 py-3">Скидки</th>
                                        <th className="px-4 py-3">Сумма</th>
                                        <th className="px-4 py-3">Обновлено</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredCalculations.map(calc => {
                                        const clientName = calc.clientName || clients.find(c => c.id === calc.clientId)?.name || 'Не указан';
                                        return (
                                            <tr key={calc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-slate-900 dark:text-white">{calc.name || `Калькуляция #${calc.id}`}</div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400">ID: {calc.id}</div>
                                                </td>
                                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{clientName}</td>
                                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                    {calc.services?.length || 0} / {calc.parts?.length || 0}
                                                </td>
                                                <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                    {calc.serviceDiscount || 0}% / {calc.partsDiscount || 0}%
                                                </td>
                                                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                                    {formatCurrency(calc.totalPrice || 0)}
                                                </td>
                                                <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                                                    {new Date(calc.updatedAt || calc.createdAt).toLocaleDateString('ru-RU')}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-2 justify-center">
                                                        <button
                                                            type="button"
                                                            onClick={() => onEdit(calc)}
                                                            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                        >
                                                            Редактировать
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => onTransferToOrder(calc)}
                                                            className="rounded-lg border border-cyan-500 px-3 py-1 text-xs font-semibold text-cyan-600 hover:bg-cyan-50 dark:hover:bg-cyan-900/30"
                                                        >
                                                            В заказ
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(calc.id)}
                                                            className="rounded-lg border border-red-200 dark:border-red-700 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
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
                    )}
                </div>
            </div>
        </div>
    );
};


