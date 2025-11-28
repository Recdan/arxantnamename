import React, { useMemo, useState } from 'react';
import { Service } from '../../../types';
import { WrenchScrewdriverIcon } from '../../Icons';

type ServicesViewProps = {
    services: Service[];
    onAddService: () => void;
    onEditService: (service: Service) => void;
    onDeleteService: (serviceId: number) => void;
};

const formatCurrency = (value?: number) => {
    if (typeof value !== 'number') return '—';
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value);
};

export const ServicesView: React.FC<ServicesViewProps> = ({ services, onAddService, onEditService, onDeleteService }) => {
    const [search, setSearch] = useState('');
    const [pricingFilter, setPricingFilter] = useState<'all' | 'fixed' | 'standardHours'>('all');

    const stats = useMemo(() => {
        const total = services.length;
        const fixed = services.filter(service => service.pricingType !== 'standardHours').length;
        const perHour = total - fixed;
        return { total, fixed, perHour };
    }, [services]);

    const filteredServices = useMemo(() => {
        let result = [...services];

        if (search.trim()) {
            const term = search.toLowerCase();
            result = result.filter(service =>
                [service.name, service.category, service.code].some(field => field?.toLowerCase().includes(term))
            );
        }

        if (pricingFilter !== 'all') {
            result = result.filter(service => service.pricingType === pricingFilter);
        }

        return result;
    }, [services, search, pricingFilter]);

    const handleDelete = (service: Service) => {
        if (window.confirm(`Удалить услугу «${service.name}»?`)) {
            onDeleteService(service.id);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <WrenchScrewdriverIcon className="w-6 h-6 text-cyan-500" />
                        Услуги
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Каталог работ и нормо-часов</p>
                </div>
                <button
                    type="button"
                    onClick={onAddService}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                >
                    + Добавить услугу
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Всего услуг</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Фиксированная цена</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.fixed}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">По нормо-часам</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.perHour}</p>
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
                            placeholder="Название, категория, код"
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Тип цены</label>
                        <select
                            value={pricingFilter}
                            onChange={e => setPricingFilter(e.target.value as typeof pricingFilter)}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="all">Все</option>
                            <option value="fixed">Фиксированная</option>
                            <option value="standardHours">Норма-час</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredServices.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Услуги не найдены</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Название</th>
                                        <th className="px-4 py-3">Категория</th>
                                        <th className="px-4 py-3">Тип</th>
                                        <th className="px-4 py-3">Стоимость</th>
                                        <th className="px-4 py-3">Код</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredServices.map(service => (
                                        <tr key={service.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900 dark:text-white">{service.name}</div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{service.category}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                {service.pricingType === 'standardHours' ? 'Норма-час' : 'Фиксированная'}
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">
                                                {service.pricingType === 'standardHours'
                                                    ? `${service.standardHours ?? '—'} ч`
                                                    : formatCurrency(service.price)}
                                            </td>
                                            <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{service.code || '—'}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditService(service)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(service)}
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


