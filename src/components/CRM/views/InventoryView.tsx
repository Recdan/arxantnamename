import React, { useMemo, useState } from 'react';
import { InventoryItem } from '../../../types';

type InventoryViewProps = {
    inventory: InventoryItem[];
    onAdd: () => void;
    onEdit: (item: InventoryItem) => void;
    onDelete: (itemId: number) => void;
};

const formatCurrency = (value?: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value || 0);

export const InventoryView: React.FC<InventoryViewProps> = ({ inventory, onAdd, onEdit, onDelete }) => {
    const [search, setSearch] = useState('');
    const [showLowStockOnly, setShowLowStockOnly] = useState(false);
    const [sortBy, setSortBy] = useState<'name' | 'quantity' | 'value'>('name');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

    const stats = useMemo(() => {
        const totalPositions = inventory.length;
        const lowStock = inventory.filter(item => (item.quantity || 0) <= (item.minQuantity || 0)).length;
        const totalValue = inventory.reduce((sum, item) => sum + (item.quantity || 0) * (item.price || 0), 0);
        return { totalPositions, lowStock, totalValue };
    }, [inventory]);

    const filteredInventory = useMemo(() => {
        let result = [...inventory];
        if (search.trim()) {
            const query = search.toLowerCase();
            result = result.filter(
                item =>
                    item.name.toLowerCase().includes(query) ||
                    (item.sku || '').toLowerCase().includes(query) ||
                    (item.category || '').toLowerCase().includes(query)
            );
        }
        if (showLowStockOnly) {
            result = result.filter(item => (item.quantity || 0) <= (item.minQuantity || 0));
        }
        const compare = (a: InventoryItem, b: InventoryItem) => {
            switch (sortBy) {
                case 'quantity':
                    return (a.quantity || 0) - (b.quantity || 0);
                case 'value':
                    return (a.quantity || 0) * (a.price || 0) - (b.quantity || 0) * (b.price || 0);
                default:
                    return a.name.localeCompare(b.name, 'ru');
            }
        };
        result.sort(compare);
        if (sortOrder === 'desc') {
            result.reverse();
        }
        return result;
    }, [inventory, search, showLowStockOnly, sortBy, sortOrder]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Склад</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Актуальные остатки, себестоимость и движение товаров.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-black hover:bg-cyan-400 transition"
                >
                    Добавить товар
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 mb-2">Позиции</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.totalPositions}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 mb-2">Дефицит</p>
                    <p className="text-3xl font-bold text-amber-500">{stats.lowStock}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 mb-2">Стоимость остатков</p>
                    <p className="text-3xl font-bold text-emerald-600">{formatCurrency(stats.totalValue)}</p>
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-4">
                <div className="relative flex-1">
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Поиск по названию, артикулу или категории"
                        className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 pl-11 pr-4 text-sm"
                    />
                    <span className="material-icons absolute left-3 top-2.5 text-slate-400">search</span>
                </div>
                <label className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-2 text-sm text-slate-600 dark:text-slate-300">
                    <input
                        type="checkbox"
                        checked={showLowStockOnly}
                        onChange={e => setShowLowStockOnly(e.target.checked)}
                        className="rounded"
                    />
                    Только дефицит
                </label>
                <div className="flex gap-2">
                    <select
                        value={sortBy}
                        onChange={e => setSortBy(e.target.value as typeof sortBy)}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm"
                    >
                        <option value="name">По названию</option>
                        <option value="quantity">По остатку</option>
                        <option value="value">По стоимости</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm"
                    >
                        {sortOrder === 'asc' ? '↑' : '↓'}
                    </button>
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="border-b border-slate-200 dark:border-slate-800 text-left text-slate-500 dark:text-slate-400">
                        <tr>
                            <th className="px-5 py-3">Название</th>
                            <th className="px-5 py-3">Категория</th>
                            <th className="px-5 py-3">Артикул</th>
                            <th className="px-5 py-3">Остаток</th>
                            <th className="px-5 py-3">Мин. остаток</th>
                            <th className="px-5 py-3">Цена</th>
                            <th className="px-5 py-3">Себестоимость</th>
                            <th className="px-5 py-3">Стоимость остатков</th>
                            <th className="px-5 py-3 text-center">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-200">
                        {filteredInventory.length === 0 ? (
                            <tr>
                                <td colSpan={9} className="px-5 py-8 text-center text-slate-500 dark:text-slate-400">
                                    Нет товаров по выбранным фильтрам
                                </td>
                            </tr>
                        ) : (
                            filteredInventory.map(item => {
                                const isLow = (item.quantity || 0) <= (item.minQuantity || 0);
                                const value = (item.quantity || 0) * (item.price || 0);
                                return (
                                    <tr key={item.id} className={isLow ? 'bg-amber-50/50 dark:bg-amber-500/5' : undefined}>
                                        <td className="px-5 py-4 font-semibold">{item.name}</td>
                                        <td className="px-5 py-4">{item.category || '—'}</td>
                                        <td className="px-5 py-4 text-slate-500">{item.sku || '—'}</td>
                                        <td className={`px-5 py-4 font-semibold ${isLow ? 'text-amber-600' : ''}`}>
                                            {item.quantity} {item.unit}
                                        </td>
                                        <td className="px-5 py-4 text-slate-500">{item.minQuantity}</td>
                                        <td className="px-5 py-4">{formatCurrency(item.price)}</td>
                                        <td className="px-5 py-4">{item.costPrice ? formatCurrency(item.costPrice) : '—'}</td>
                                        <td className="px-5 py-4 font-semibold text-right">{formatCurrency(value)}</td>
                                        <td className="px-5 py-4">
                                            <div className="flex items-center justify-center gap-2 text-xs font-semibold">
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(item)}
                                                    className="text-cyan-600 hover:text-cyan-500"
                                                >
                                                    Изменить
                                                </button>
                                                <span className="text-slate-500">•</span>
                                                <button
                                                    type="button"
                                                    onClick={() => onDelete(item.id)}
                                                    className="text-red-500 hover:text-red-400"
                                                >
                                                    Удалить
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

