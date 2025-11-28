/**
 * Модальное окно для создания платежа по заказ-наряду
 */

import React, { useState, useCallback } from 'react';
import { Modal } from '../Modal';
import { WorkOrder, WorkOrderPayment } from '../../types';
import { apiService } from '../../services/ApiService';
import { logger } from '../../services/Logger';
import { validateNumber } from '../../utils/validation';

interface PaymentModalProps {
    isOpen: boolean;
    onClose: () => void;
    workOrder: WorkOrder | null;
    onPaymentCreated: () => void;
}

export const PaymentModal: React.FC<PaymentModalProps> = React.memo(({
    isOpen,
    onClose,
    workOrder,
    onPaymentCreated
}) => {
    const [amount, setAmount] = useState<string>('');
    const [paymentMethod, setPaymentMethod] = useState<'cash' | 'card' | 'transfer'>('cash');
    const [paymentDate, setPaymentDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [notes, setNotes] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string>('');

    const remainingAmount = workOrder 
        ? (workOrder.remainingAmount ?? workOrder.totalPrice - (workOrder.paidAmount ?? 0))
        : 0;

    const handleSubmit = useCallback(async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!workOrder) {
            setError('Заказ-наряд не выбран');
            return;
        }

        // Валидация суммы
        const amountValidation = validateNumber(
            parseFloat(amount),
            'Сумма платежа',
            0.01,
            remainingAmount
        );

        if (!amountValidation.isValid) {
            setError(amountValidation.error || 'Неверная сумма');
            return;
        }

        setIsSubmitting(true);

        try {
            await apiService.request(`/work-orders/${workOrder.id}/payments`, {
                method: 'POST',
                body: JSON.stringify({
                    amount: parseFloat(amount),
                    paymentMethod,
                    paymentDate,
                    notes: notes.trim() || undefined
                })
            });

            logger.info('Платеж создан успешно', { workOrderId: workOrder.id, amount });
            
            // Сброс формы
            setAmount('');
            setPaymentMethod('cash');
            setPaymentDate(new Date().toISOString().split('T')[0]);
            setNotes('');
            setError('');

            onPaymentCreated();
            onClose();
        } catch (error: any) {
            logger.error('Ошибка при создании платежа:', error);
            setError(error.message || 'Ошибка при создании платежа');
        } finally {
            setIsSubmitting(false);
        }
    }, [workOrder, amount, paymentMethod, paymentDate, notes, remainingAmount, onClose, onPaymentCreated]);

    const handleFullPayment = useCallback(() => {
        if (workOrder) {
            setAmount(remainingAmount.toFixed(2));
        }
    }, [workOrder, remainingAmount]);

    if (!isOpen || !workOrder) return null;

    return (
        <Modal isOpen={isOpen} onClose={onClose} title="Оплата заказ-наряда">
            <div className="space-y-4">
                <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-600 dark:text-slate-400">Итого к оплате:</span>
                        <span className="text-2xl font-bold text-slate-900 dark:text-white">
                            {workOrder.totalPrice.toLocaleString('ru-RU')} ₽
                        </span>
                    </div>
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-slate-600 dark:text-slate-400">Оплачено:</span>
                        <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                            {(workOrder.paidAmount ?? 0).toLocaleString('ru-RU')} ₽
                        </span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-slate-600 dark:text-slate-400">Остаток:</span>
                        <span className={`text-lg font-semibold ${
                            remainingAmount > 0 
                                ? 'text-orange-600 dark:text-orange-400' 
                                : 'text-green-600 dark:text-green-400'
                        }`}>
                            {remainingAmount.toLocaleString('ru-RU')} ₽
                        </span>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Сумма платежа *
                        </label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                step="0.01"
                                min="0.01"
                                max={remainingAmount}
                                value={amount}
                                onChange={(e) => setAmount(e.target.value)}
                                placeholder="0.00"
                                className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                required
                            />
                            <button
                                type="button"
                                onClick={handleFullPayment}
                                className="px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-semibold rounded-md transition"
                            >
                                Вся сумма
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Способ оплаты *
                        </label>
                        <select
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as any)}
                            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            required
                        >
                            <option value="cash">Наличные</option>
                            <option value="card">Карта</option>
                            <option value="transfer">Безналичный расчет</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Дата платежа *
                        </label>
                        <input
                            type="date"
                            value={paymentDate}
                            onChange={(e) => setPaymentDate(e.target.value)}
                            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Примечание
                        </label>
                        <textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Дополнительная информация о платеже"
                            className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500"
                        />
                    </div>

                    {error && (
                        <div className="bg-red-500/20 border border-red-500/50 text-red-700 dark:text-red-400 p-3 rounded-md">
                            {error}
                        </div>
                    )}

                    <div className="flex gap-3 justify-end">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-6 py-2 bg-slate-500 hover:bg-slate-400 text-white font-semibold rounded-md transition"
                            disabled={isSubmitting}
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="px-6 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-semibold rounded-md transition disabled:opacity-50"
                            disabled={isSubmitting || !amount || parseFloat(amount) <= 0}
                        >
                            {isSubmitting ? 'Сохранение...' : 'Оплатить'}
                        </button>
                    </div>
                </form>
            </div>
        </Modal>
    );
});

PaymentModal.displayName = 'PaymentModal';
