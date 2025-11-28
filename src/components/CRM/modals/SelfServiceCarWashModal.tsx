import React, { useEffect, useState } from 'react';
import { SelfServiceCarWashOrder } from '../../../types';
import { Modal } from '../../Modal';

type SelfServiceCarWashModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (order: SelfServiceCarWashOrder) => void;
    item: SelfServiceCarWashOrder | null;
    getNextOrderNumber: () => string;
};

type FormState = Omit<SelfServiceCarWashOrder, 'id'> & { id?: number };

const serviceTypes = ['Самообслуживание', 'Пылесос', 'Компрессор', 'Пылесос + Компрессор'];
const defaultPrices: Record<string, number> = {
    'Самообслуживание': 200,
    'Пылесос': 100,
    'Компрессор': 50,
    'Пылесос + Компрессор': 150,
};

export const SelfServiceCarWashModal: React.FC<SelfServiceCarWashModalProps> = ({
    isOpen,
    onClose,
    onSave,
    item,
    getNextOrderNumber,
}) => {
    const defaultState: FormState = {
        orderNumber: getNextOrderNumber(),
        serviceType: 'Самообслуживание',
        price: defaultPrices['Самообслуживание'],
        status: 'Активна',
        paymentMethod: 'cash',
        createdAt: new Date().toISOString(),
        description: '',
    };

    const [formState, setFormState] = useState<FormState>(defaultState);

    useEffect(() => {
        if (item) {
            setFormState({ ...item });
        } else if (isOpen) {
            setFormState({
                ...defaultState,
                orderNumber: getNextOrderNumber(),
                createdAt: new Date().toISOString(),
            });
        }
    }, [item, isOpen, getNextOrderNumber]);

    const handleChange = (
        event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
    ) => {
        const { name, value } = event.target;
        let nextValue: string | number = value;

        if (name === 'price') {
            const num = Number(value);
            nextValue = Number.isNaN(num) ? 0 : num;
        }

        if (name === 'serviceType') {
            setFormState(prev => ({
                ...prev,
                serviceType: value,
                price: defaultPrices[value] ?? prev.price,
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
        const orderToSave: SelfServiceCarWashOrder = {
            id: item?.id ?? 0,
            orderNumber: formState.orderNumber || getNextOrderNumber(),
            serviceType: formState.serviceType,
            price: formState.price || 0,
            status: formState.status,
            paymentMethod: formState.paymentMethod,
            createdAt: formState.createdAt || new Date().toISOString(),
            completedAt: formState.status === 'Завершена' ? new Date().toISOString() : formState.completedAt,
            description: formState.description,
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
            title={item ? `Отредактировать заказ #${item.orderNumber}` : 'Новый заказ самообслуживания'}
            size="xl"
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs uppercase text-slate-500">Тип услуги</label>
                        <select
                            name="serviceType"
                            value={formState.serviceType}
                            onChange={handleChange}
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
                            onChange={handleChange}
                            min="0"
                            step="0.01"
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
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="Активна">Активна</option>
                            <option value="Завершена">Завершена</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs uppercase text-slate-500">Способ оплаты</label>
                        <select
                            name="paymentMethod"
                            value={formState.paymentMethod}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="cash">Наличные</option>
                            <option value="card">Карта</option>
                            <option value="transfer">Безнал</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="text-xs uppercase text-slate-500">Комментарий</label>
                    <textarea
                        name="description"
                        value={formState.description || ''}
                        onChange={handleChange}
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

