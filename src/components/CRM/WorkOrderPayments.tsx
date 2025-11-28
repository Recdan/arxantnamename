/**
 * Компонент для отображения платежей по заказ-наряду
 */

import React, { useState, useEffect, useCallback } from 'react';
import { WorkOrder, WorkOrderPayment } from '../../types';
import { apiService } from '../../services/ApiService';
import { logger } from '../../services/Logger';
import { PaymentModal } from './PaymentModal';
import { PlusIcon, TrashIcon } from '../Icons';

interface WorkOrderPaymentsProps {
    workOrder: WorkOrder;
    onUpdate: () => void;
}

export const WorkOrderPayments: React.FC<WorkOrderPaymentsProps> = React.memo(({
    workOrder,
    onUpdate
}) => {
    const [payments, setPayments] = useState<WorkOrderPayment[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [error, setError] = useState<string>('');

    const loadPayments = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await apiService.request<WorkOrderPayment[]>(
                `/work-orders/${workOrder.id}/payments`
            );
            setPayments(response.data || []);
        } catch (error: any) {
            logger.error('Ошибка при загрузке платежей:', error);
            setError('Не удалось загрузить платежи');
        } finally {
            setIsLoading(false);
        }
    }, [workOrder.id]);

    useEffect(() => {
        loadPayments();
    }, [loadPayments]);

    const handleDeletePayment = useCallback(async (paymentId: number) => {
        if (!confirm('Вы уверены, что хотите удалить этот платеж?')) {
            return;
        }

        try {
            await apiService.request(`/work-orders/${workOrder.id}/payments/${paymentId}`, {
                method: 'DELETE'
            });
            logger.info('Платеж удален', { paymentId });
            loadPayments();
            onUpdate();
        } catch (error: any) {
            logger.error('Ошибка при удалении платежа:', error);
            alert(error.message || 'Ошибка при удалении платежа');
        }
    }, [workOrder.id, loadPayments, onUpdate]);

    const handlePaymentCreated = useCallback(() => {
        loadPayments();
        onUpdate();
    }, [loadPayments, onUpdate]);

    const remainingAmount = workOrder.remainingAmount ?? 
        (workOrder.totalPrice - (workOrder.paidAmount ?? 0));

    if (isLoading) {
        return <div className="text-center py-4 text-slate-500">Загрузка платежей...</div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Платежи по заказ-наряду
                </h3>
                {remainingAmount > 0 && (
                    <button
                        onClick={() => setIsPaymentModalOpen(true)}
                        className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-black font-semibold rounded-md transition"
                    >
                        <PlusIcon className="w-4 h-4" />
                        Добавить платеж
                    </button>
                )}
            </div>

            {error && (
                <div className="bg-red-500/20 border border-red-500/50 text-red-700 dark:text-red-400 p-3 rounded-md">
                    {error}
                </div>
            )}

            {payments.length === 0 ? (
                <div className="text-center py-8 text-slate-500 dark:text-slate-400">
                    Платежей пока нет
                </div>
            ) : (
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="border-b border-slate-200 dark:border-slate-800">
                            <tr>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white">Дата</th>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white">Сумма</th>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white">Способ оплаты</th>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white">Примечание</th>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white">Создал</th>
                                <th className="p-4 text-sm font-semibold text-slate-900 dark:text-white text-center">Действия</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((payment) => (
                                <tr
                                    key={payment.id}
                                    className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                    <td className="p-4 text-slate-700 dark:text-slate-300">
                                        {new Date(payment.paymentDate).toLocaleDateString('ru-RU')}
                                    </td>
                                    <td className="p-4 font-semibold text-green-600 dark:text-green-400">
                                        {payment.amount.toLocaleString('ru-RU')} ₽
                                    </td>
                                    <td className="p-4">
                                        <span className="px-2 py-1 rounded text-xs font-semibold bg-slate-200 dark:bg-slate-700">
                                            {payment.paymentMethod === 'cash' && 'Наличные'}
                                            {payment.paymentMethod === 'card' && 'Карта'}
                                            {payment.paymentMethod === 'transfer' && 'Безнал'}
                                        </span>
                                    </td>
                                    <td className="p-4 text-slate-600 dark:text-slate-400">
                                        {payment.notes || '-'}
                                    </td>
                                    <td className="p-4 text-slate-600 dark:text-slate-400">
                                        {payment.creator?.name || '-'}
                                    </td>
                                    <td className="p-4 text-center">
                                        <button
                                            onClick={() => handleDeletePayment(payment.id)}
                                            className="text-red-500 hover:text-red-600 transition-colors"
                                            title="Удалить платеж"
                                        >
                                            <TrashIcon className="w-5 h-5" />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <PaymentModal
                isOpen={isPaymentModalOpen}
                onClose={() => setIsPaymentModalOpen(false)}
                workOrder={workOrder}
                onPaymentCreated={handlePaymentCreated}
            />
        </div>
    );
});

WorkOrderPayments.displayName = 'WorkOrderPayments';

