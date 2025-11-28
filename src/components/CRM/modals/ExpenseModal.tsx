import React, { useEffect, useState } from 'react';
import { Expense } from '../../../types';
import { Modal } from '../../Modal';

type ExpenseModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (expense: Expense) => void;
    item: Expense | null;
};

const defaultForm: Omit<Expense, 'id' | 'createdAt'> = {
    category: 'Операционные расходы',
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
    paymentMethod: 'cash',
};

export const ExpenseModal: React.FC<ExpenseModalProps> = ({ isOpen, onClose, onSave, item }) => {
    const [formData, setFormData] = useState<Omit<Expense, 'id' | 'createdAt'>>({
        ...defaultForm,
    });

    useEffect(() => {
        if (item) {
            setFormData({
                category: item.category,
                description: item.description,
                amount: item.amount,
                date: item.date,
                paymentMethod: item.paymentMethod || 'cash',
            });
        } else {
            setFormData({ ...defaultForm, date: new Date().toISOString().split('T')[0] });
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'amount') {
            setFormData(prev => ({ ...prev, amount: parseFloat(value) || 0 }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.description.trim()) {
            alert('Заполните описание расхода');
            return;
        }
        if (!formData.amount || formData.amount <= 0) {
            alert('Сумма должна быть больше нуля');
            return;
        }
        const expenseToSave: Expense = {
            ...(item || { id: 0, createdAt: new Date().toISOString() }),
            ...formData,
        };
        if (!item) {
            delete (expenseToSave as any).id;
        }
        onSave(expenseToSave);
        onClose();
    };

    const inputClasses =
        'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500';

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать расход' : 'Добавить расход'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Категория</label>
                        <input
                            type="text"
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            placeholder="Например, Аренда, Закупка запчастей"
                            required
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Дата</label>
                        <input type="date" name="date" value={formData.date} onChange={handleChange} required className={inputClasses} />
                    </div>
                </div>

                <textarea
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Описание расхода"
                    rows={3}
                    required
                    className={inputClasses}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Сумма (₽)</label>
                        <input
                            type="number"
                            step="0.01"
                            name="amount"
                            value={formData.amount}
                            onChange={handleChange}
                            placeholder="0"
                            required
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Способ оплаты</label>
                        <select name="paymentMethod" value={formData.paymentMethod || 'cash'} onChange={handleChange} className={inputClasses}>
                            <option value="cash">Наличные</option>
                            <option value="card">Банковская карта</option>
                            <option value="transfer">Безналичный расчет</option>
                        </select>
                    </div>
                </div>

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


