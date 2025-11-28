import React, { useMemo, useState } from 'react';
import { Supplier } from '../../../types';
import { SupplierIcon } from '../../Icons';

type SuppliersViewProps = {
    suppliers: Supplier[];
    onAddSupplier: () => void;
    onEditSupplier: (supplier: Supplier) => void;
    onDeleteSupplier: (supplierId: number) => void;
};

const formatDateTime = (value?: string | null) => {
    if (!value) return '—';
    const date = new Date(value);
    return `${date.toLocaleDateString('ru-RU')} ${date.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}`;
};

export const SuppliersView: React.FC<SuppliersViewProps> = ({ suppliers, onAddSupplier, onEditSupplier, onDeleteSupplier }) => {
    const [search, setSearch] = useState('');
    const [onlyAutoSync, setOnlyAutoSync] = useState(false);

    const stats = useMemo(() => {
        const total = suppliers.length;
        const withApi = suppliers.filter(s => s.apiEndpointUrl).length;
        const autoSync = suppliers.filter(s => s.autoSyncEnabled).length;
        return { total, withApi, autoSync };
    }, [suppliers]);

    const filteredSuppliers = useMemo(() => {
        let result = [...suppliers];
        if (search.trim()) {
            const term = search.toLowerCase();
            result = result.filter(s =>
                [s.companyName, s.contactPerson, s.email, s.phone].some(field => field?.toLowerCase().includes(term))
            );
        }
        if (onlyAutoSync) {
            result = result.filter(s => s.autoSyncEnabled);
        }
        return result;
    }, [suppliers, search, onlyAutoSync]);

    const handleDelete = (id: number, name: string) => {
        if (window.confirm(`Удалить поставщика «${name}»?`)) {
            onDeleteSupplier(id);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <SupplierIcon className="w-6 h-6 text-cyan-500" />
                        Поставщики
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Управление поставщиками и интеграциями</p>
                </div>
                <button
                    type="button"
                    onClick={onAddSupplier}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                >
                    + Добавить поставщика
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Всего поставщиков</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">С интеграцией API</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.withApi}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Автосинхронизация</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.autoSync}</p>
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
                            placeholder="Название, контакт, телефон"
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        />
                    </div>
                    <label className="flex items-center gap-3 text-xs font-semibold text-slate-500 dark:text-slate-400 pt-6">
                        <input
                            type="checkbox"
                            checked={onlyAutoSync}
                            onChange={e => setOnlyAutoSync(e.target.checked)}
                            className="h-4 w-4 text-cyan-500"
                        />
                        Только с автосинхронизацией
                    </label>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredSuppliers.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Поставщики не найдены</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Компания</th>
                                        <th className="px-4 py-3">Контакты</th>
                                        <th className="px-4 py-3">Интеграция</th>
                                        <th className="px-4 py-3">Последняя синхронизация</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredSuppliers.map(supplier => (
                                        <tr key={supplier.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900 dark:text-white">{supplier.companyName}</div>
                                                <p className="text-xs text-slate-500 dark:text-slate-400">{supplier.contactPerson}</p>
                                            </td>
                                            <td className="px-4 py-3 space-y-1 text-slate-700 dark:text-slate-300">
                                                {supplier.phone && <div className="text-xs">{supplier.phone}</div>}
                                                {supplier.email && <div className="text-xs text-cyan-500">{supplier.email}</div>}
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                {supplier.apiEndpointUrl ? (
                                                    <div className="flex flex-col gap-1 text-xs">
                                                        <span className="text-emerald-600 dark:text-emerald-400 font-semibold">API подключено</span>
                                                        <a
                                                            href={supplier.apiEndpointUrl}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-xs text-cyan-500 hover:text-cyan-400 truncate"
                                                        >
                                                            {supplier.apiEndpointUrl}
                                                        </a>
                                                        <span className="text-xs text-slate-400">
                                                            Авто: {supplier.autoSyncEnabled ? 'да' : 'нет'}
                                                        </span>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs text-slate-400">Интеграция не настроена</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{formatDateTime(supplier.lastSyncAt)}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditSupplier(supplier)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(supplier.id, supplier.companyName)}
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


