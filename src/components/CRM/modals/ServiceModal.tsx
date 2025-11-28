import React, { useEffect, useState } from 'react';
import { Service } from '../../../types';
import { Modal } from '../../Modal';

type ServiceModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (service: Service) => void;
    item: Service | null;
};

export const ServiceModal: React.FC<ServiceModalProps> = ({ isOpen, onClose, onSave, item }) => {
    const [formData, setFormData] = useState<Omit<Service, 'id'>>({
        name: '',
        pricingType: 'fixed',
        price: 0,
        standardHours: undefined,
        category: 'Общие работы',
        code: '',
    });

    useEffect(() => {
        if (item) {
            setFormData({
                name: item.name,
                pricingType: item.pricingType || 'fixed',
                price: item.price,
                standardHours: item.standardHours,
                category: item.category,
                code: item.code || '',
            });
        } else {
            setFormData({
                name: '',
                pricingType: 'fixed',
                price: 0,
                standardHours: undefined,
                category: 'Общие работы',
                code: '',
            });
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;

        if (name === 'pricingType') {
            setFormData(prev => ({
                ...prev,
                pricingType: value as 'fixed' | 'standardHours',
                price: value === 'fixed' ? prev.price || 0 : undefined,
                standardHours: value === 'standardHours' ? prev.standardHours || undefined : undefined,
            }));
            return;
        }

        if (name === 'standardHours') {
            if (value === '' || value === '.') {
                setFormData(prev => ({ ...prev, standardHours: undefined }));
                return;
            }
            const parsed = parseFloat(value);
            if (!isNaN(parsed) && parsed >= 0) {
                setFormData(prev => ({ ...prev, standardHours: parsed }));
            }
            return;
        }

        setFormData(prev => ({
            ...prev,
            [name]: type === 'number' ? (value === '' ? undefined : parseFloat(value) || 0) : value,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.pricingType === 'fixed' && (!formData.price || formData.price <= 0)) {
            alert('Укажите фиксированную цену');
            return;
        }

        if (formData.pricingType === 'standardHours' && (!formData.standardHours || formData.standardHours < 0.1)) {
            alert('Укажите норма-час (минимум 0.1)');
            return;
        }

        const serviceToSave: Service = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (serviceToSave as any).id;
        }
        onSave(serviceToSave);
        onClose();
    };

    const inputClasses =
        'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500';

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать услугу' : 'Добавить услугу'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Наименование услуги"
                    required
                    className={inputClasses}
                />

                <div className="grid grid-cols-2 gap-4">
                    <input
                        type="text"
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        placeholder="Категория"
                        required
                        className={inputClasses}
                    />
                    <input
                        type="text"
                        name="code"
                        value={formData.code}
                        onChange={handleChange}
                        placeholder="Код работы"
                        className={inputClasses}
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Тип ценообразования</label>
                    <select name="pricingType" value={formData.pricingType} onChange={handleChange} className={inputClasses} required>
                        <option value="fixed">Фиксированная стоимость</option>
                        <option value="standardHours">Норма-час</option>
                    </select>
                </div>

                {formData.pricingType === 'fixed' ? (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Фиксированная цена (₽)</label>
                        <input
                            type="number"
                            step="0.01"
                            name="price"
                            value={formData.price || ''}
                            onChange={handleChange}
                            placeholder="Цена услуги"
                            required
                            className={inputClasses}
                        />
                    </div>
                ) : (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Норма-час (часов)</label>
                        <input
                            type="text"
                            inputMode="decimal"
                            name="standardHours"
                            value={formData.standardHours !== undefined ? formData.standardHours.toString() : ''}
                            onChange={handleChange}
                            placeholder="Количество часов (мин. 0.1)"
                            required
                            className={inputClasses}
                        />
                    </div>
                )}

                <div className="flex gap-3 pt-4">
                    <button type="submit" className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 px-4 rounded-md transition-colors">
                        {item ? 'Сохранить' : 'Добавить'}
                    </button>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        Отмена
                    </button>
                </div>
            </form>
        </Modal>
    );
};


