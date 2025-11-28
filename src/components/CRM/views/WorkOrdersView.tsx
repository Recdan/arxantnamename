import React, { useMemo, useState } from 'react';
import { WorkOrder, User, Vehicle } from '../../../types';

type WorkOrdersViewProps = {
    workOrders: WorkOrder[];
    users: User[];
    vehicles: Vehicle[];
    onAdd: () => void;
    onEdit: (order: WorkOrder) => void;
    onDelete: (orderId: number) => void;
    onPrint: (order: WorkOrder) => void;
    onStatusChange: (orderId: number, newStatus: WorkOrder['status']) => void;
};

const statusOptions: WorkOrder['status'][] = [
    'Новая',
    'В работе',
    'Ожидает запчастей',
    'Готов к выдаче',
    'Завершено',
    'Не оплачен',
];

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = ({
    workOrders,
    users,
    vehicles,
    onAdd,
    onEdit,
    onDelete,
    onPrint,
    onStatusChange,
}) => {
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState<'date' | 'name' | 'orderNumber'>('date');
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

    const getVehicleInfo = (vehicleId: number) => {
        const vehicle = vehicles.find(v => v.id === vehicleId);
        return vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Автомобиль не найден';
    };

    const getUserName = (userId?: number) => users.find(u => u.id === userId)?.name || 'Не назначен';

    const filteredOrders = useMemo(() => {
        let result = [...workOrders];
        if (search.trim()) {
            const q = search.toLowerCase();
            result = result.filter(order => {
                const clientName = order.clientName?.toLowerCase() || '';
                const orderNumber = order.orderNumber?.toString().toLowerCase() || '';
                const vehicleInfo = getVehicleInfo(order.vehicleId).toLowerCase();
                const dateStr = new Date(order.createdAt).toLocaleDateString('ru-RU').toLowerCase();
                return (
                    clientName.includes(q) ||
                    orderNumber.includes(q) ||
                    vehicleInfo.includes(q) ||
                    dateStr.includes(q)
                );
            });
        }

        result.sort((a, b) => {
            let comparison = 0;
            switch (sortBy) {
                case 'name':
                    comparison = (a.clientName || '').localeCompare(b.clientName || '', 'ru');
                    break;
                case 'date':
                    comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                    break;
                case 'orderNumber':
                    comparison = (parseInt(a.orderNumber || '0', 10) || 0) - (parseInt(b.orderNumber || '0', 10) || 0);
                    break;
            }
            return sortOrder === 'asc' ? comparison : -comparison;
        });

        return result;
    }, [workOrders, search, sortBy, sortOrder, vehicles, users]);

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 sm:mb-6">
                <div>
                    <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Заказы</h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">Управление заказ-нарядами</p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 px-4 rounded-md transition"
                >
                    Добавить заказ
                </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-4 sm:mb-6">
                <div className="relative flex-1">
                    <input
                        type="text"
                        placeholder="Поиск по клиенту, номеру, дате, авто..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 pl-10 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition"
                    />
                    <span className="material-icons absolute left-3 top-3 text-slate-400 text-xl">search</span>
                </div>
                <div className="flex gap-2">
                    <select
                        value={sortBy}
                        onChange={e => setSortBy(e.target.value as any)}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md"
                    >
                        <option value="date">По дате</option>
                        <option value="name">По имени</option>
                        <option value="orderNumber">По номеру</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                        className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md"
                    >
                        {sortOrder === 'asc' ? '↑' : '↓'}
                    </button>
                </div>
            </div>

            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="p-4">№</th>
                            <th className="p-4">Клиент</th>
                            <th className="p-4">Дата</th>
                            <th className="p-4">Автомобиль</th>
                            <th className="p-4">Исполнитель</th>
                            <th className="p-4">Оплата</th>
                            <th className="p-4">Статус</th>
                            <th className="p-4 text-right">Сумма</th>
                            <th className="p-4 text-center">Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredOrders.length ? (
                            filteredOrders.map(order => (
                                <tr key={order.id} className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                    <td className="p-4 font-semibold text-slate-900 dark:text-white">{order.orderNumber}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{order.clientName}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{getVehicleInfo(order.vehicleId)}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{getUserName(order.employeeId)}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {{
                                            cash: 'Наличные',
                                            card: 'Карта',
                                            transfer: 'Безнал',
                                        }[order.paymentMethod || 'cash']}
                                    </td>
                                    <td className="p-4">
                                        <select
                                            value={order.status}
                                            onChange={e => onStatusChange(order.id, e.target.value as WorkOrder['status'])}
                                            className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 rounded text-sm"
                                        >
                                            {statusOptions.map(status => (
                                                <option key={status} value={status}>
                                                    {status}
                                                </option>
                                            ))}
                                        </select>
                                    </td>
                                    <td className="p-4 text-right font-bold text-slate-900 dark:text-white">
                                        {order.totalPrice.toLocaleString('ru-RU')} ₽
                                    </td>
                                    <td className="p-4">
                                        <div className="flex justify-center items-center gap-2 text-slate-500">
                                            <button onClick={() => onPrint(order)} className="hover:text-cyan-500">
                                                Печать
                                            </button>
                                            <button onClick={() => onEdit(order)} className="hover:text-cyan-500">
                                                Редактировать
                                            </button>
                                            <button
                                                onClick={() => {
                                                    if (window.confirm('Удалить заказ?')) onDelete(order.id);
                                                }}
                                                className="hover:text-red-500"
                                            >
                                                Удалить
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={9} className="p-6 text-center text-slate-500 dark:text-slate-400">
                                    Заказов не найдено
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

