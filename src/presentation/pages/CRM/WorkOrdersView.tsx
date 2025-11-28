/**
 * View для работы с заказ-нарядами
 * Вынесено из RenderView для модульности
 */

import React, { useState, useMemo } from 'react';
import { WorkOrder, User, Vehicle, Service, InventoryItem } from '../../../shared/types';
import { WorkOrderService } from '../../../domain/services/WorkOrderService';
import { workOrderRepository } from '../../../data/repositories';
import { logger } from '../../../services/Logger';

interface WorkOrdersViewProps {
    workOrders: WorkOrder[];
    users: User[];
    vehicles: Vehicle[];
    services: Service[];
    inventory: InventoryItem[];
    onRefresh: () => void;
}

export const WorkOrdersView: React.FC<WorkOrdersViewProps> = React.memo(({
    workOrders,
    users,
    vehicles,
    services,
    inventory,
    onRefresh
}) => {
    const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
    const [sortBy, setSortBy] = useState<'date' | 'name' | 'orderNumber'>('date');

    const filteredAndSortedOrders = useMemo(() => {
        let filtered = workOrders;

        // Фильтрация
        if (filter === 'active') {
            filtered = filtered.filter(wo => 
                wo.status !== 'Завершено' && wo.status !== 'Отменена'
            );
        } else if (filter === 'completed') {
            filtered = filtered.filter(wo => 
                wo.status === 'Завершено' || wo.status === 'Не оплачен'
            );
        }

        // Сортировка
        return [...filtered].sort((a, b) => {
            switch (sortBy) {
                case 'date':
                    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                case 'name':
                    return a.clientName.localeCompare(b.clientName);
                case 'orderNumber':
                    return a.orderNumber.localeCompare(b.orderNumber);
                default:
                    return 0;
            }
        });
    }, [workOrders, filter, sortBy]);

    const handleStatusChange = async (orderId: number, newStatus: WorkOrderStatus) => {
        try {
            await WorkOrderService.updateStatus(orderId, newStatus);
            onRefresh();
        } catch (error: any) {
            logger.error('Ошибка при изменении статуса:', error);
            alert(error.message || 'Ошибка при изменении статуса');
        }
    };

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Заказ-наряды</h2>
                <div className="flex gap-2">
                    <select
                        value={filter}
                        onChange={(e) => setFilter(e.target.value as any)}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 rounded"
                    >
                        <option value="all">Все</option>
                        <option value="active">Активные</option>
                        <option value="completed">Завершенные</option>
                    </select>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 rounded"
                    >
                        <option value="date">По дате</option>
                        <option value="name">По клиенту</option>
                        <option value="orderNumber">По номеру</option>
                    </select>
                </div>
            </div>

            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="p-4">№</th>
                            <th className="p-4">Клиент</th>
                            <th className="p-4">Автомобиль</th>
                            <th className="p-4">Статус</th>
                            <th className="p-4">Дата</th>
                            <th className="p-4 text-right">Сумма</th>
                            <th className="p-4 text-center">Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredAndSortedOrders.map(order => (
                            <tr key={order.id} className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                                <td className="p-4 font-bold text-cyan-600">{order.orderNumber}</td>
                                <td className="p-4">{order.clientName}</td>
                                <td className="p-4">
                                    {vehicles.find(v => v.id === order.vehicleId)?.brand} {vehicles.find(v => v.id === order.vehicleId)?.model}
                                </td>
                                <td className="p-4">
                                    <select
                                        value={order.status}
                                        onChange={(e) => handleStatusChange(order.id, e.target.value as WorkOrderStatus)}
                                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 rounded text-sm"
                                    >
                                        <option value="Новая">Новая</option>
                                        <option value="В работе">В работе</option>
                                        <option value="Ожидает запчастей">Ожидает запчастей</option>
                                        <option value="Готов к выдаче">Готов к выдаче</option>
                                        <option value="Завершено">Завершено</option>
                                        <option value="Не оплачен">Не оплачен</option>
                                    </select>
                                </td>
                                <td className="p-4">{new Date(order.createdAt).toLocaleDateString('ru-RU')}</td>
                                <td className="p-4 text-right font-bold">
                                    {WorkOrderService.calculateTotalPrice(order).toLocaleString('ru-RU')} ₽
                                </td>
                                <td className="p-4 text-center">
                                    <button className="text-cyan-500 hover:text-cyan-400">Подробнее</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
});

WorkOrdersView.displayName = 'WorkOrdersView';

