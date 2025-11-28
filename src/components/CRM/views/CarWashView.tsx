import React, { useMemo } from 'react';
import { CarWashOrder, User, Vehicle } from '../../../types';
import { SparklesIcon, CalendarIcon, PencilIcon, TrashIcon } from '../../Icons';

type CarWashViewProps = {
    orders: CarWashOrder[];
    users: User[];
    vehicles: Vehicle[];
    onAdd: () => void;
    onEdit: (order: CarWashOrder) => void;
    onDelete: (orderId: number) => void;
};

const statusClasses: Record<CarWashOrder['status'], string> = {
    'Записано': 'bg-blue-500/20 text-blue-600 border-blue-300',
    'В работе': 'bg-cyan-500/20 text-cyan-600 border-cyan-300',
    'Готово': 'bg-amber-500/20 text-amber-600 border-amber-300',
    'Завершено': 'bg-emerald-500/20 text-emerald-600 border-emerald-300',
};

export const CarWashView: React.FC<CarWashViewProps> = ({ orders, users, vehicles, onAdd, onEdit, onDelete }) => {
    const sortedOrders = useMemo(
        () =>
            [...orders].sort(
                (a, b) => new Date(b.scheduledDate || b.createdAt).getTime() - new Date(a.scheduledDate || a.createdAt).getTime()
            ),
        [orders]
    );

    const getEmployeeName = (employeeId?: number) => {
        if (!employeeId) return 'Не назначен';
        return users.find(user => user.id === employeeId)?.name || 'Не назначен';
    };

    const getVehicleLabel = (order: CarWashOrder) => {
        if (order.vehicleId) {
            const vehicle = vehicles.find(vehicle => vehicle.id === order.vehicleId);
            if (vehicle) {
                return `${vehicle.brand} ${vehicle.model}${vehicle.plate ? ` (${vehicle.plate})` : ''}`;
            }
        }
        return order.vehicleInfo || 'Не указано';
    };

    return (
        <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <SparklesIcon className="h-4 w-4 text-cyan-500" />
                        Мойка
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        Следите за загруженностью постов, статусами и ответственными сотрудниками.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400 transition"
                >
                    <SparklesIcon className="h-5 w-5" />
                    Новая мойка
                </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
                <table className="min-w-full text-sm divide-y divide-slate-200 dark:divide-slate-800">
                <thead className="bg-slate-50 dark:bg-slate-800/40">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">№</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Клиент</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Услуга</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Авто</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Сотрудник</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Время</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-slate-500">Стоимость</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-500">Статус</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold uppercase text-slate-500">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {sortedOrders.length ? (
                            sortedOrders.map(order => (
                                <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{order.orderNumber}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.clientName || '—'}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.serviceType}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{getVehicleLabel(order)}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{getEmployeeName(order.employeeId)}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                        <div className="flex items-center gap-2">
                                            <CalendarIcon className="h-4 w-4 text-slate-400" />
                                            {order.scheduledDate
                                                ? `${new Date(order.scheduledDate).toLocaleDateString('ru-RU')} ${order.scheduledTime || ''}`
                                                : 'Не назначено'}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                        {order.price.toLocaleString('ru-RU')} ₽
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span
                                            className={`inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[order.status]}`}
                                        >
                                            {order.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex items-center justify-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(order)}
                                                className="text-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400"
                                                title="Редактировать"
                                            >
                                                <PencilIcon className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(order.id)}
                                                className="text-red-500 hover:text-red-600 dark:hover:text-red-400"
                                                title="Удалить"
                                            >
                                                <TrashIcon className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td className="px-4 py-8 text-center text-slate-500 dark:text-slate-400" colSpan={9}>
                                    Записей не найдено. Добавьте первый заказ на мойку.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

