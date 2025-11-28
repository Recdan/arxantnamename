import React, { useMemo } from 'react';
import { SelfServiceCarWashOrder } from '../../../types';
import { SelfServiceCarWashIcon, PencilIcon, TrashIcon } from '../../Icons';

type SelfServiceCarWashViewProps = {
    orders: SelfServiceCarWashOrder[];
    onAdd: () => void;
    onEdit: (order: SelfServiceCarWashOrder) => void;
    onDelete: (orderId: number) => void;
};

const statusClasses: Record<SelfServiceCarWashOrder['status'], string> = {
    'Активна': 'bg-cyan-500/20 text-cyan-600 border border-cyan-500/30',
    'Завершена': 'bg-emerald-500/20 text-emerald-600 border border-emerald-500/30',
};

const paymentClasses: Record<SelfServiceCarWashOrder['paymentMethod'], string> = {
    cash: 'bg-emerald-500/10 text-emerald-600',
    card: 'bg-blue-500/10 text-blue-600',
    transfer: 'bg-purple-500/10 text-purple-600',
};

export const SelfServiceCarWashView: React.FC<SelfServiceCarWashViewProps> = ({
    orders,
    onAdd,
    onEdit,
    onDelete,
}) => {
    const sortedOrders = useMemo(
        () => [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
        [orders]
    );

    return (
        <section className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <SelfServiceCarWashIcon className="h-5 w-5 text-cyan-500" />
                        Мойка самообслуживания
                    </h2>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        Контроль заказов самообслуживания и поступлений по терминалам.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400 transition"
                >
                    <SelfServiceCarWashIcon className="h-5 w-5" />
                    Добавить заказ
                </button>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-x-auto">
                <table className="min-w-full text-sm divide-y divide-slate-200 dark:divide-slate-800">
                    <thead className="bg-slate-50 dark:bg-slate-800/40">
                        <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">№</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Услуга</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Стоимость</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Оплата</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">Создан</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">Статус</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">Действия</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                        {sortedOrders.length ? (
                            sortedOrders.map(order => (
                                <tr key={order.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{order.orderNumber}</td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{order.serviceType}</td>
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                        {order.price.toLocaleString('ru-RU')} ₽
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${paymentClasses[order.paymentMethod]}`}>
                                            {order.paymentMethod === 'cash'
                                                ? 'Наличные'
                                                : order.paymentMethod === 'card'
                                                ? 'Карта'
                                                : 'Безнал'}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                        {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClasses[order.status]}`}>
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
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                                    Заказов на мойку самообслуживания пока нет.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
};

