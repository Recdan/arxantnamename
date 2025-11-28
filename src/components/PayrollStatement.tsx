/**
 * Payroll Statement Component
 * Компонент для отображения детального расчетного листа
 * 
 * Показывает прозрачную разбивку всех компонентов зарплаты
 */

import React from 'react';
import type { PayrollCalculationResult } from '../services/PayrollEngine';

interface PayrollStatementProps {
    data: PayrollCalculationResult;
    onPrint?: () => void;
    onExport?: () => void;
}

export const PayrollStatement: React.FC<PayrollStatementProps> = ({ data, onPrint, onExport }) => {
    const formatCurrency = (amount: number): string => {
        return new Intl.NumberFormat('ru-RU', {
            style: 'currency',
            currency: 'RUB',
            minimumFractionDigits: 2
        }).format(amount);
    };
    
    const formatDate = (date: string): string => {
        return new Date(date).toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };
    
    return (
        <div className="payroll-statement bg-white rounded-lg shadow-lg p-8 max-w-4xl mx-auto">
            {/* Заголовок */}
            <div className="mb-8 border-b-2 border-gray-200 pb-4">
                <div className="flex justify-between items-start">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            Расчетный лист
                        </h1>
                        <p className="text-gray-600">
                            Сотрудник: <span className="font-semibold">{data.employeeName}</span>
                        </p>
                        <p className="text-gray-600">
                            Период: {formatDate(data.periodStart)} - {formatDate(data.periodEnd)}
                        </p>
                    </div>
                    <div className="flex gap-2">
                        {onPrint && (
                            <button
                                onClick={onPrint}
                                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                            >
                                Печать
                            </button>
                        )}
                        {onExport && (
                            <button
                                onClick={onExport}
                                className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                            >
                                Экспорт
                            </button>
                        )}
                    </div>
                </div>
            </div>
            
            {/* 1. Базовая часть (Оклад) */}
            <div className="mb-6">
                <h2 className="text-xl font-semibold text-gray-800 mb-3">1. Базовая часть (Оклад)</h2>
                <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex justify-between items-center">
                        <span className="text-gray-700">Оклад за период:</span>
                        <span className="text-lg font-semibold text-gray-900">
                            {formatCurrency(data.breakdown.baseSalary.amount)}
                        </span>
                    </div>
                </div>
            </div>
            
            {/* 2. Почасовая часть */}
            {data.breakdown.hourly && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-800 mb-3">2. Почасовая часть</h2>
                    <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                        <div className="flex justify-between">
                            <span className="text-gray-700">Отработано (по табелю):</span>
                            <span className="font-medium">{data.breakdown.hourly.actualHours.toFixed(2)} часов</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-700">Ставка:</span>
                            <span className="font-medium">{formatCurrency(data.breakdown.hourly.rate)}/час</span>
                        </div>
                        <div className="flex justify-between items-center pt-2 border-t border-gray-300">
                            <span className="text-gray-800 font-semibold">Итого (Почасовая):</span>
                            <span className="text-lg font-bold text-blue-600">
                                {formatCurrency(data.breakdown.hourly.earnings)}
                            </span>
                        </div>
                    </div>
                </div>
            )}
            
            {/* 3. Сдельная часть (Выработка) */}
            {(data.breakdown.servicesCommission || data.breakdown.partsCommission || data.breakdown.standardHours) && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-800 mb-3">3. Сдельная часть (Выработка)</h2>
                    
                    {/* 3.1. Выполнено Работ */}
                    {data.breakdown.servicesCommission && (
                        <div className="mb-4">
                            <h3 className="text-lg font-medium text-gray-700 mb-2">
                                3.1. Выполнено Работ ({data.breakdown.servicesCommission.commissionPercent}%):
                            </h3>
                            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                {data.breakdown.servicesCommission.workOrders.map((wo, idx) => (
                                    <div key={idx} className="border-b border-gray-200 pb-3 last:border-0">
                                        <div className="font-medium text-gray-800 mb-2">
                                            Заказ-наряд #{wo.workOrderNumber} ({wo.vehicleInfo}):
                                        </div>
                                        <div className="ml-4 space-y-1">
                                            {wo.services.map((service, sIdx) => (
                                                <div key={sIdx} className="flex justify-between text-sm text-gray-600">
                                                    <span>
                                                        {service.serviceName} (стоимость {formatCurrency(service.serviceCost)})
                                                    </span>
                                                    <span className="font-medium text-green-600">
                                                        → Ваши: +{formatCurrency(service.commission)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-2 flex justify-end">
                                            <span className="text-sm font-semibold text-green-700">
                                                Всего по заказ-наряду: {formatCurrency(wo.totalEarned)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                <div className="pt-3 border-t-2 border-gray-300 flex justify-between items-center">
                                    <span className="text-gray-800 font-semibold">Итого (Работы):</span>
                                    <span className="text-lg font-bold text-green-600">
                                        {formatCurrency(data.breakdown.servicesCommission.totalEarned)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* 3.2. Продано Запчастей */}
                    {data.breakdown.partsCommission && (
                        <div className="mb-4">
                            <h3 className="text-lg font-medium text-gray-700 mb-2">
                                3.2. Продано Запчастей ({data.breakdown.partsCommission.commissionPercent}% от маржи):
                            </h3>
                            <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                                {data.breakdown.partsCommission.workOrders.map((wo, idx) => (
                                    <div key={idx} className="border-b border-gray-200 pb-3 last:border-0">
                                        <div className="font-medium text-gray-800 mb-2">
                                            Заказ-наряд #{wo.workOrderNumber} ({wo.vehicleInfo}):
                                        </div>
                                        <div className="ml-4 space-y-1">
                                            {wo.parts.map((part, pIdx) => (
                                                <div key={pIdx} className="flex justify-between text-sm text-gray-600">
                                                    <span>
                                                        {part.partName} (Маржа {formatCurrency(part.profit)})
                                                    </span>
                                                    <span className="font-medium text-green-600">
                                                        → Ваши: +{formatCurrency(part.commission)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="mt-2 flex justify-end">
                                            <span className="text-sm font-semibold text-green-700">
                                                Всего по заказ-наряду: {formatCurrency(wo.totalEarned)}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                                <div className="pt-3 border-t-2 border-gray-300 flex justify-between items-center">
                                    <span className="text-gray-800 font-semibold">Итого (Запчасти):</span>
                                    <span className="text-lg font-bold text-green-600">
                                        {formatCurrency(data.breakdown.partsCommission.totalEarned)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                    
                    {/* 3.3. Нормо-часы */}
                    {data.breakdown.standardHours && (
                        <div className="mb-4">
                            <h3 className="text-lg font-medium text-gray-700 mb-2">3.3. Оплата по Нормо-часам:</h3>
                            <div className="bg-gray-50 rounded-lg p-4">
                                <div className="flex justify-between mb-2">
                                    <span className="text-gray-700">Выполнено нормо-часов:</span>
                                    <span className="font-medium">{data.breakdown.standardHours.totalHours.toFixed(2)} ч.</span>
                                </div>
                                <div className="flex justify-between mb-2">
                                    <span className="text-gray-700">Ставка за нормо-час:</span>
                                    <span className="font-medium">{formatCurrency(data.breakdown.standardHours.ratePerHour)}</span>
                                </div>
                                <div className="pt-2 border-t border-gray-300 flex justify-between items-center">
                                    <span className="text-gray-800 font-semibold">Итого (Нормо-часы):</span>
                                    <span className="text-lg font-bold text-blue-600">
                                        {formatCurrency(data.breakdown.standardHours.earnings)}
                                    </span>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            )}
            
            {/* 4. Вычеты */}
            {data.breakdown.deductions.items.length > 0 && (
                <div className="mb-6">
                    <h2 className="text-xl font-semibold text-gray-800 mb-3">4. Вычеты</h2>
                    <div className="bg-red-50 rounded-lg p-4 space-y-2">
                        {data.breakdown.deductions.items.map((deduction, idx) => (
                            <div key={idx} className="flex justify-between items-center">
                                <span className="text-gray-700">
                                    {deduction.type === 'advance' ? 'Аванс' : 
                                     deduction.type === 'fine' ? 'Штраф' : 
                                     deduction.description} ({formatDate(deduction.date)}):
                                </span>
                                <span className="text-lg font-semibold text-red-600">
                                    -{formatCurrency(deduction.amount)}
                                </span>
                            </div>
                        ))}
                        <div className="pt-2 border-t-2 border-red-300 flex justify-between items-center">
                            <span className="text-red-800 font-semibold">Всего вычетов:</span>
                            <span className="text-lg font-bold text-red-600">
                                {formatCurrency(data.breakdown.deductions.total)}
                            </span>
                        </div>
                    </div>
                </div>
            )}
            
            {/* Итого */}
            <div className="mt-8 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                <div className="flex justify-between items-center">
                    <span className="text-2xl font-bold">ВСЕГО К ВЫПЛАТЕ:</span>
                    <span className="text-3xl font-extrabold">
                        {formatCurrency(data.summary.netSalary)}
                    </span>
                </div>
                <div className="mt-4 pt-4 border-t border-blue-400 grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <span className="opacity-80">До вычетов:</span>
                        <span className="ml-2 font-semibold">{formatCurrency(data.summary.grossSalary)}</span>
                    </div>
                    <div>
                        <span className="opacity-80">Вычетов:</span>
                        <span className="ml-2 font-semibold">{formatCurrency(data.summary.deductionsTotal)}</span>
                    </div>
                    <div>
                        <span className="opacity-80">Заказ-нарядов:</span>
                        <span className="ml-2 font-semibold">{data.summary.workOrdersCount}</span>
                    </div>
                    <div>
                        <span className="opacity-80">Отработано часов:</span>
                        <span className="ml-2 font-semibold">{data.summary.totalHoursWorked.toFixed(2)}</span>
                    </div>
                </div>
            </div>
            
            {/* Футер */}
            <div className="mt-6 text-center text-sm text-gray-500">
                Расчет выполнен: {new Date(data.calculatedAt).toLocaleString('ru-RU')}
            </div>
        </div>
    );
};

export default PayrollStatement;

