import React, { useEffect, useMemo, useState } from 'react';
import { CarWashOrder, User, Vehicle } from '../../../types';
import { Modal } from '../../Modal';

type CarWashModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (order: CarWashOrder) => void;
    item: CarWashOrder | null;
    clients: User[];
    vehicles: Vehicle[];
    employees: User[];
    getNextOrderNumber: () => string;
};

type FormState = Omit<CarWashOrder, 'id' | 'createdAt'> & { createdAt: string };

const serviceTypes = ['Экспресс', 'Стандарт', 'Полная', 'Комплексная'];

export const CarWashModal: React.FC<CarWashModalProps> = ({
    isOpen,
    onClose,
    onSave,
    item,
    clients,
    vehicles,
    employees,
    getNextOrderNumber,
}) => {
    const defaultState: FormState = {
        orderNumber: getNextOrderNumber(),
        clientId: undefined,
        clientName: '',
        vehicleId: undefined,
        vehicleInfo: '',
        serviceType: 'Стандарт',
        price: 0,
        status: 'Записано',
        employeeId: undefined,
        managerId: undefined,
        scheduledDate: new Date().toISOString().split('T')[0],
        scheduledTime: '10:00',
        description: '',
        createdAt: new Date().toISOString(),
    };

    const [formState, setFormState] = useState<FormState>(defaultState);

    useEffect(() => {
        if (item) {
            setFormState({
                orderNumber: item.orderNumber,
                clientId: item.clientId,
                clientName: item.clientName,
                vehicleId: item.vehicleId,
                vehicleInfo: item.vehicleInfo || '',
                serviceType: item.serviceType,
                price: item.price,
                status: item.status,
                employeeId: item.employeeId,
                managerId: item.managerId,
                scheduledDate: item.scheduledDate || new Date().toISOString().split('T')[0],
                scheduledTime: item.scheduledTime || '10:00',
                description: item.description || '',
                createdAt: item.createdAt,
            });
        } else if (isOpen) {
            setFormState({
                ...defaultState,
                orderNumber: getNextOrderNumber(),
                createdAt: new Date().toISOString(),
            });
        }
    }, [item, isOpen, getNextOrderNumber]);

    const selectedVehicle = useMemo(
        () => (formState.vehicleId ? vehicles.find(vehicle => vehicle.id === formState.vehicleId) : undefined),
        [formState.vehicleId, vehicles]
    );

    const handleInputChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const { name, value } = event.target;
        let nextValue: string | number | undefined = value;

        if (name === 'price') {
            const num = Number(value);
            nextValue = Number.isNaN(num) ? 0 : num;
        }

        if (name === 'clientId') {
            const clientId = value ? Number(value) : undefined;
            const client = clients.find(c => c.id === clientId);
            setFormState(prev => ({
                ...prev,
                clientId,
                clientName: client?.name || '',
            }));
            return;
        }

        if (name === 'vehicleId') {
            const vehicleId = value ? Number(value) : undefined;
            setFormState(prev => ({
                ...prev,
                vehicleId,
                vehicleInfo: vehicleId ? '' : prev.vehicleInfo,
            }));
            return;
        }

        setFormState(prev => ({
            ...prev,
            [name]: nextValue,
        }));
    };

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        const orderToSave: CarWashOrder = {
            id: item?.id ?? 0,
            orderNumber: formState.orderNumber || getNextOrderNumber(),
            clientId: formState.clientId,
            clientName: formState.clientName || 'Без имени',
            vehicleId: formState.vehicleId,
            vehicleInfo: formState.vehicleId ? undefined : formState.vehicleInfo,
            serviceType: formState.serviceType,
            price: formState.price,
            status: formState.status,
            employeeId: formState.employeeId,
            managerId: formState.managerId,
            scheduledDate: formState.scheduledDate,
            scheduledTime: formState.scheduledTime,
            description: formState.description,
            createdAt: formState.createdAt,
        };

        if (!item?.id) {
            delete (orderToSave as any).id;
        }

        onSave(orderToSave);
    };

    if (!isOpen) {
        return null;
    }

    const inputClasses =
        'w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-cyan-500';

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title={item ? `Редактировать заказ на мойку №${item.orderNumber}` : 'Новый заказ на мойку'}
            size="2xl"
        >
            <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Клиент</label>
                        <select
                            name="clientId"
                            value={formState.clientId ?? ''}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            <option value="">Не выбран</option>
                            {clients.map(client => (
                                <option key={client.id} value={client.id}>
                                    {client.name}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Телефон клиента</label>
                        <input
                            name="clientName"
                            value={formState.clientName}
                            onChange={handleInputChange}
                            className={inputClasses}
                            placeholder="Имя и телефон клиента"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Автомобиль</label>
                        <select
                            name="vehicleId"
                            value={formState.vehicleId ?? ''}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            <option value="">Без привязки</option>
                            {vehicles.map(vehicle => (
                                <option key={vehicle.id} value={vehicle.id}>
                                    {vehicle.brand} {vehicle.model} {vehicle.plate ? `(${vehicle.plate})` : ''}
                                </option>
                            ))}
                        </select>
                        {!formState.vehicleId && (
                            <input
                                name="vehicleInfo"
                                value={formState.vehicleInfo}
                                onChange={handleInputChange}
                                className={`${inputClasses} mt-2`}
                                placeholder="Марка, модель и номер"
                            />
                        )}
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Сотрудник</label>
                        <select
                            name="employeeId"
                            value={formState.employeeId ?? ''}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            <option value="">Не назначен</option>
                            {employees.map(employee => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Тип услуги</label>
                        <select
                            name="serviceType"
                            value={formState.serviceType}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            {serviceTypes.map(type => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Стоимость (₽)</label>
                        <input
                            type="number"
                            name="price"
                            value={formState.price}
                            onChange={handleInputChange}
                            min="0"
                            step="0.01"
                            className={inputClasses}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Дата</label>
                        <input
                            type="date"
                            name="scheduledDate"
                            value={formState.scheduledDate}
                            onChange={handleInputChange}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Время</label>
                        <input
                            type="time"
                            name="scheduledTime"
                            value={formState.scheduledTime}
                            onChange={handleInputChange}
                            className={inputClasses}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Статус</label>
                        <select
                            name="status"
                            value={formState.status}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            <option value="Записано">Записано</option>
                            <option value="В работе">В работе</option>
                            <option value="Готово">Готово</option>
                            <option value="Завершено">Завершено</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Менеджер (опционально)</label>
                        <select
                            name="managerId"
                            value={formState.managerId ?? ''}
                            onChange={handleInputChange}
                            className={inputClasses}
                        >
                            <option value="">Не назначен</option>
                            {employees.map(employee => (
                                <option key={employee.id} value={employee.id}>
                                    {employee.name}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div>
                    <label className="text-xs uppercase text-slate-500">Комментарий</label>
                    <textarea
                        name="description"
                        value={formState.description}
                        onChange={handleInputChange}
                        rows={3}
                        className={inputClasses}
                    />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                    >
                        Отмена
                    </button>
                    <button
                        type="submit"
                        className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400"
                    >
                        Сохранить
                    </button>
                </div>
            </form>
        </Modal>
    );
};

