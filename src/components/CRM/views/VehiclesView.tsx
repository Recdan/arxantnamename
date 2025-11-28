import React, { useEffect, useMemo, useState } from 'react';
import { type User, type Vehicle, type WorkOrder } from '../../../types';
import { PlusIcon, PencilIcon, TrashIcon } from '../../Icons';
import { VehicleHistoryTimeline } from '../../VehicleHistoryTimeline';
import { VehicleHistoryService, type VehicleHistory } from '../../../services/VehicleHistoryService';

type VehiclesViewProps = {
    vehicles: Vehicle[];
    users: User[];
    workOrders: WorkOrder[];
    onAddVehicle: () => void;
    onEditVehicle: (vehicle: Vehicle) => void;
    onDeleteVehicle: (vehicleId: number) => void;
    onEditWorkOrder?: (order: WorkOrder) => void;
};

const formatOwnerName = (ownerId: number, users: User[]) => {
    return users.find(user => user.id === ownerId)?.name || 'Владелец не найден';
};

export const VehiclesView: React.FC<VehiclesViewProps> = ({
    vehicles,
    users,
    workOrders,
    onAddVehicle,
    onEditVehicle,
    onDeleteVehicle,
    onEditWorkOrder
}) => {
    const [selectedVehicleId, setSelectedVehicleId] = useState<number | null>(null);
    const [history, setHistory] = useState<VehicleHistory | null>(null);
    const [isHistoryLoading, setIsHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState<string | null>(null);

    const selectedVehicle = useMemo(
        () => vehicles.find(vehicle => vehicle.id === selectedVehicleId) || null,
        [vehicles, selectedVehicleId]
    );

    useEffect(() => {
        if (!selectedVehicle) {
            setHistory(null);
            setHistoryError(null);
            return;
        }

        setIsHistoryLoading(true);
        setHistoryError(null);
        try {
            const vehicleHistory = VehicleHistoryService.getVehicleHistory(
                selectedVehicle.id,
                workOrders,
                [],
                vehicles,
                users
            );
            setHistory(vehicleHistory);
        } catch (error: any) {
            console.error('Ошибка загрузки истории автомобиля:', error);
            setHistoryError(error.message || 'Не удалось загрузить историю автомобиля');
        } finally {
            setIsHistoryLoading(false);
        }
    }, [selectedVehicle, vehicles, users, workOrders]);

    const handleEventClick = (event: { metadata?: Record<string, any> }) => {
        if (!event.metadata?.orderId || !onEditWorkOrder) return;
        const order = workOrders.find(item => item.id === event.metadata?.orderId);
        if (order) {
            onEditWorkOrder(order);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Автомобили</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        Каталог автомобилей клиентов и история их обслуживания
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAddVehicle}
                    className="flex items-center gap-2 rounded-md bg-cyan-500 px-4 py-2 font-semibold text-black transition hover:bg-cyan-400"
                >
                    <PlusIcon className="h-4 w-4" /> Добавить автомобиль
                </button>
            </div>

            {!selectedVehicle && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                    <table className="w-full text-left">
                        <thead className="border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Марка / модель
                                </th>
                                <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Гос. номер
                                </th>
                                <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    VIN
                                </th>
                                <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Владелец
                                </th>
                                <th className="p-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    История
                                </th>
                                <th className="p-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                    Действия
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {vehicles.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                        Автомобили не добавлены. Создайте первую запись.
                                    </td>
                                </tr>
                            )}
                            {vehicles.map(vehicle => (
                                <tr
                                    key={vehicle.id}
                                    className="border-b border-slate-200 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                >
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        <div className="font-semibold text-slate-900 dark:text-white">
                                            {vehicle.brand} {vehicle.model}
                                        </div>
                                        {vehicle.year && (
                                            <div className="text-sm text-slate-500 dark:text-slate-400">Год: {vehicle.year}</div>
                                        )}
                                    </td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{vehicle.plate || '—'}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">{vehicle.vin || '—'}</td>
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {formatOwnerName(vehicle.ownerId, users)}
                                    </td>
                                    <td className="p-4 text-center">
                                        <button
                                            type="button"
                                            className="font-semibold text-cyan-500 hover:text-cyan-600 dark:hover:text-cyan-400"
                                            onClick={() => setSelectedVehicleId(vehicle.id)}
                                        >
                                            История →
                                        </button>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center justify-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => onEditVehicle(vehicle)}
                                                className="text-slate-500 transition hover:text-cyan-500 dark:hover:text-cyan-400"
                                                title="Редактировать автомобиль"
                                            >
                                                <PencilIcon className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDeleteVehicle(vehicle.id)}
                                                className="text-slate-500 transition hover:text-red-500"
                                                title="Удалить автомобиль"
                                            >
                                                <TrashIcon className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selectedVehicle && (
                <div className="space-y-6">
                    <div className="flex items-center gap-4">
                        <button
                            type="button"
                            onClick={() => setSelectedVehicleId(null)}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            title="Назад к списку"
                        >
                            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <div>
                            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">
                                {selectedVehicle.brand} {selectedVehicle.model}
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400">
                                {selectedVehicle.plate || 'Без номера'} • VIN: {selectedVehicle.vin || '—'}
                                {selectedVehicle.year ? ` • ${selectedVehicle.year} г.` : ''}
                            </p>
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Владелец: {formatOwnerName(selectedVehicle.ownerId, users)}
                            </p>
                        </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        {isHistoryLoading && (
                            <div className="py-12 text-center text-slate-500 dark:text-slate-400">Загрузка истории...</div>
                        )}
                        {historyError && (
                            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                                {historyError}
                            </div>
                        )}
                        {!isHistoryLoading && !historyError && history && (
                            <VehicleHistoryTimeline history={history} onEventClick={handleEventClick} />
                        )}
                        {!isHistoryLoading && !historyError && !history && (
                            <div className="py-12 text-center text-slate-500 dark:text-slate-400">
                                История обслуживания пуста
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

