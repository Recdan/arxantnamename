import React, { useState, useEffect } from 'react';
import { WorkOrder, Vehicle, User } from '../../types';
import { Modal } from '../Modal';
import { PrintIcon } from '../Icons';
import { numberToWordsRu } from '../../utils/numberToWords';
import { logger } from '../../services/Logger';
import { WorkOrderPayments } from './WorkOrderPayments';

export const ClientWorkOrderDetail = React.memo(({ order, vehicle, onClose, users }: { order: WorkOrder | null; vehicle: Vehicle | null; onClose: () => void; users: User[] }) => {
    const [currentWorkOrder, setCurrentWorkOrder] = useState(order);
    
    useEffect(() => {
        setCurrentWorkOrder(order);
    }, [order]);

    const handleWorkOrderUpdate = () => {
        // Обновляем данные заказ-наряда после изменения платежей
        // В реальном приложении здесь можно загрузить обновленные данные с сервера
        if (currentWorkOrder) {
            // Обновляем локальное состояние
            setCurrentWorkOrder({ ...currentWorkOrder });
        }
    };

    if (!order || !currentWorkOrder) return null;

    const formatDate = (dateStr: string) => {
        if (!dateStr) return 'Не указана';
        const date = new Date(dateStr);
        return date.toLocaleDateString('ru-RU', { year: 'numeric', month: 'long', day: 'numeric' });
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 2 }).format(price);
    };

    // Получаем клиента и его скидку
    const client = users.find(u => u.id === order.clientId);
    const clientDiscount = client?.discountCard || 0;
    
    // Расчет стоимости услуг с учетом индивидуальных скидок
    const servicesBaseTotal = order.services.reduce((sum, s) => {
        const serviceTotal = (s.price || 0) * (s.quantity || 1) * (s.coefficient || 1);
        const discountAmount = serviceTotal * ((s.discount || 0) / 100);
        return sum + serviceTotal - discountAmount;
    }, 0);
    
    // Применяем общую скидку на услуги и скидку клиента
    const orderServiceDiscount = order.serviceDiscount || 0;
    const totalServiceDiscount = Math.max(orderServiceDiscount, clientDiscount);
    const servicesTotal = servicesBaseTotal * (1 - totalServiceDiscount / 100);
    
    // Расчет стоимости товаров с учетом индивидуальных скидок
    const partsBaseTotal = order.parts.reduce((sum, p) => {
        const partTotal = (p.price || 0) * (p.quantity || 1);
        const discountAmount = partTotal * ((p.discount || 0) / 100);
        return sum + partTotal - discountAmount;
    }, 0);
    
    // Применяем общую скидку на товары и скидку клиента
    const orderPartsDiscount = order.partsDiscount || 0;
    const totalPartsDiscount = Math.max(orderPartsDiscount, clientDiscount);
    const partsTotal = partsBaseTotal * (1 - totalPartsDiscount / 100);

    return (
        <Modal isOpen={!!order} onClose={onClose} title={`Заказ-наряд №${order.orderNumber}`} size="2xl">
            <div className="space-y-6">
                {/* Информация о машине */}
                {vehicle && (
                    <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                        <h3 className="font-bold text-lg mb-3 text-slate-900 dark:text-white">Автомобиль</h3>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <span className="text-slate-600 dark:text-slate-400">Марка/Модель:</span>
                                <span className="ml-2 font-semibold text-slate-900 dark:text-white">{vehicle.brand} {vehicle.model}</span>
                            </div>
                            <div>
                                <span className="text-slate-600 dark:text-slate-400">Год:</span>
                                <span className="ml-2 font-semibold text-slate-900 dark:text-white">{vehicle.year}</span>
                            </div>
                            {vehicle.plate && (
                                <div>
                                    <span className="text-slate-600 dark:text-slate-400">Гос. номер:</span>
                                    <span className="ml-2 font-semibold text-slate-900 dark:text-white">{vehicle.plate}</span>
                                </div>
                            )}
                            {(order.mileage !== undefined) || (vehicle?.mileage !== undefined && vehicle.mileage > 0) ? (
                                <div>
                                    <span className="text-slate-600 dark:text-slate-400">Пробег на момент обслуживания:</span>
                                    <span className="ml-2 font-semibold text-slate-900 dark:text-white">
                                        {(order.mileage !== undefined ? order.mileage : (vehicle?.mileage || 0)).toLocaleString('ru-RU')} км
                                    </span>
                                </div>
                            ) : null}
                        </div>
                    </div>
                )}

                {/* Даты и сотрудники */}
                <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                        <div className="text-sm text-slate-600 dark:text-slate-400">Дата создания</div>
                        <div className="font-semibold text-slate-900 dark:text-white">{formatDate(order.createdAt)}</div>
                    </div>
                    {order.completedAt && (
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                            <div className="text-sm text-slate-600 dark:text-slate-400">Дата завершения</div>
                            <div className="font-semibold text-slate-900 dark:text-white">{formatDate(order.completedAt)}</div>
                        </div>
                    )}
                </div>
                
                {/* Способ оплаты и юридическое лицо */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                        <div className="text-sm text-slate-600 dark:text-slate-400">Способ оплаты</div>
                        <div className="font-semibold text-slate-900 dark:text-white">
                            {order.paymentMethod === 'cash' ? 'Наличный расчет' :
                             order.paymentMethod === 'card' ? 'Банковская карта' :
                             order.paymentMethod === 'transfer' ? 'Безналичный расчет' :
                             'Наличный расчет'}
                        </div>
                    </div>
                    {order.isLegalEntity && (
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                            <div className="text-sm text-slate-600 dark:text-slate-400">Тип клиента</div>
                            <div className="font-semibold text-slate-900 dark:text-white">Юр лицо</div>
                        </div>
                    )}
                </div>
                
                {/* Описание */}
                {order.description && (
                    <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-lg">
                        <h3 className="font-bold text-lg mb-2 text-slate-900 dark:text-white">Описание работ</h3>
                        <p className="text-slate-700 dark:text-slate-300">{order.description}</p>
                    </div>
                )}

                {/* Выполненные работы */}
                {order.services.length > 0 && (
                    <div>
                        <h3 className="font-bold text-lg mb-3 text-slate-900 dark:text-white">Выполненные работы</h3>
                        <div className="bg-slate-50 dark:bg-slate-900 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-slate-200 dark:bg-slate-800">
                                    <tr>
                                        <th className="text-left p-3 text-sm font-semibold text-slate-900 dark:text-white">Наименование</th>
                                        <th className="text-center p-3 text-sm font-semibold text-slate-900 dark:text-white">Кол-во</th>
                                        <th className="text-right p-3 text-sm font-semibold text-slate-900 dark:text-white">Цена</th>
                                        <th className="text-right p-3 text-sm font-semibold text-slate-900 dark:text-white">Сумма</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.services.map((service) => {
                                        const serviceBaseTotal = (service.price || 0) * (service.quantity || 1) * (service.coefficient || 1);
                                        const individualDiscount = serviceBaseTotal * ((service.discount || 0) / 100);
                                        const serviceAfterIndividualDiscount = serviceBaseTotal - individualDiscount;
                                        const orderDiscount = order.serviceDiscount || 0;
                                        const clientDiscountValue = client?.discountCard || 0;
                                        const totalDiscount = Math.max(orderDiscount, clientDiscountValue);
                                        const serviceTotal = serviceAfterIndividualDiscount * (1 - totalDiscount / 100);
                                        return (
                                            <tr key={service.id} className="border-t border-slate-200 dark:border-slate-700">
                                                <td className="p-3 text-slate-900 dark:text-white">
                                                    <div className="font-medium">{service.name}</div>
                                                    {service.code && <div className="text-xs text-slate-500 dark:text-slate-400">Код: {service.code}</div>}
                                                    {service.description && <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{service.description}</div>}
                                                </td>
                                                <td className="p-3 text-center text-slate-700 dark:text-slate-300">{service.quantity}</td>
                                                <td className="p-3 text-right text-slate-700 dark:text-slate-300">{formatPrice(service.price)}</td>
                                                <td className="p-3 text-right font-semibold text-slate-900 dark:text-white">{formatPrice(serviceTotal)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot className="bg-slate-200 dark:bg-slate-800">
                                    <tr>
                                        <td colSpan={3} className="p-3 text-right font-bold text-slate-900 dark:text-white">Итого по работам:</td>
                                        <td className="p-3 text-right font-bold text-slate-900 dark:text-white">{formatPrice(servicesTotal)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                )}

                {/* Использованные запчасти */}
                {order.parts.length > 0 && (
                    <div>
                        <h3 className="font-bold text-lg mb-3 text-slate-900 dark:text-white">Использованные запчасти и материалы</h3>
                        <div className="bg-slate-50 dark:bg-slate-900 rounded-lg overflow-hidden">
                            <table className="w-full">
                                <thead className="bg-slate-200 dark:bg-slate-800">
                                    <tr>
                                        <th className="text-left p-3 text-sm font-semibold text-slate-900 dark:text-white">Наименование</th>
                                        <th className="text-center p-3 text-sm font-semibold text-slate-900 dark:text-white">Кол-во</th>
                                        <th className="text-center p-3 text-sm font-semibold text-slate-900 dark:text-white">Ед.</th>
                                        <th className="text-right p-3 text-sm font-semibold text-slate-900 dark:text-white">Цена</th>
                                        <th className="text-right p-3 text-sm font-semibold text-slate-900 dark:text-white">Сумма</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {order.parts.map((part) => {
                                        const partBaseTotal = (part.price || 0) * (part.quantity || 1);
                                        const individualDiscount = partBaseTotal * ((part.discount || 0) / 100);
                                        const partAfterIndividualDiscount = partBaseTotal - individualDiscount;
                                        const orderDiscount = order.partsDiscount || 0;
                                        const clientDiscountValue = client?.discountCard || 0;
                                        const totalDiscount = Math.max(orderDiscount, clientDiscountValue);
                                        const partTotal = partAfterIndividualDiscount * (1 - totalDiscount / 100);
                                        return (
                                            <tr key={part.id} className="border-t border-slate-200 dark:border-slate-700">
                                                <td className="p-3 text-slate-900 dark:text-white font-medium">{part.name}</td>
                                                <td className="p-3 text-center text-slate-700 dark:text-slate-300">{part.quantity}</td>
                                                <td className="p-3 text-center text-slate-700 dark:text-slate-300">{part.unit || 'шт.'}</td>
                                                <td className="p-3 text-right text-slate-700 dark:text-slate-300">{formatPrice(part.price)}</td>
                                                <td className="p-3 text-right font-semibold text-slate-900 dark:text-white">{formatPrice(partTotal)}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                                <tfoot className="bg-slate-200 dark:bg-slate-800">
                                    <tr>
                                        <td colSpan={4} className="p-3 text-right font-bold text-slate-900 dark:text-white">Итого по запчастям:</td>
                                        <td className="p-3 text-right font-bold text-slate-900 dark:text-white">{formatPrice(partsTotal)}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                )}

                {/* Общая сумма */}
                <div className="bg-cyan-500/10 border-2 border-cyan-500/30 rounded-lg p-4 space-y-2">
                    <div className="flex justify-between items-center">
                        <span className="text-xl font-bold text-slate-900 dark:text-white">Общая стоимость заказ-наряда:</span>
                        <span className="text-2xl font-bold text-cyan-500">{formatPrice(order.totalPrice || servicesTotal + partsTotal)}</span>
                    </div>
                    {(order.paidAmount !== undefined && order.paidAmount > 0) || (order.remainingAmount !== undefined) ? (
                        <>
                            <div className="flex justify-between items-center pt-2 border-t border-cyan-500/20">
                                <span className="text-sm text-slate-600 dark:text-slate-400">Оплачено:</span>
                                <span className="text-lg font-semibold text-green-600 dark:text-green-400">
                                    {formatPrice(order.paidAmount || 0)}
                                </span>
                            </div>
                            <div className="flex justify-between items-center">
                                <span className="text-sm text-slate-600 dark:text-slate-400">Остаток к оплате:</span>
                                <span className={`text-lg font-semibold ${
                                    (order.remainingAmount ?? (order.totalPrice - (order.paidAmount || 0))) > 0
                                        ? 'text-orange-600 dark:text-orange-400'
                                        : 'text-green-600 dark:text-green-400'
                                }`}>
                                    {formatPrice(order.remainingAmount ?? (order.totalPrice - (order.paidAmount || 0)))}
                                </span>
                            </div>
                        </>
                    ) : null}
                </div>

                {/* Статус */}
                <div className="flex justify-end">
                    <span className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap ${
                        currentWorkOrder.status === 'Завершено' ? 'bg-green-500/20 text-green-300' :
                        currentWorkOrder.status === 'Не оплачен' ? 'bg-orange-500/20 text-orange-300' :
                        currentWorkOrder.status === 'В работе' ? 'bg-cyan-500/20 text-cyan-300' :
                        currentWorkOrder.status === 'Готов к выдаче' ? 'bg-yellow-500/20 text-yellow-300' :
                        currentWorkOrder.status === 'Ожидает запчастей' ? 'bg-amber-500/20 text-amber-300' :
                        'bg-blue-500/20 text-blue-300'
                    }`}>
                        {currentWorkOrder.status}
                    </span>
                </div>

                {/* Секция платежей */}
                <div className="mt-8 pt-8 border-t border-slate-200 dark:border-slate-800">
                    <WorkOrderPayments 
                        workOrder={currentWorkOrder} 
                        onUpdate={handleWorkOrderUpdate}
                    />
                </div>
            </div>
        </Modal>
    );
});

ClientWorkOrderDetail.displayName = 'ClientWorkOrderDetail';
