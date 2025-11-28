import React, { useMemo, useState } from 'react';
import { useServerSettings } from '../../../hooks/useServerSettings';
import {
    type WorkOrder,
    type User,
    type Vehicle,
    type InventoryItem,
    type CarWashOrder,
} from '../../../types';

type ReportType = 'sales' | 'clients' | 'financial' | 'inventory';

type SavedReport = {
    id: string;
    name: string;
    type: ReportType;
    startDate: string;
    endDate: string;
    createdAt: string;
    data: Array<Record<string, string | number>>;
    summary: Record<string, string | number>;
};

type ReportsViewProps = {
    workOrders: WorkOrder[];
    carWashOrders: CarWashOrder[];
    users: User[];
    vehicles: Vehicle[];
    inventory: InventoryItem[];
};

const formatCurrency = (value: number | string) => {
    const numeric = typeof value === 'string' ? Number(value) : value;
    return `${numeric.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ₽`;
};

const formatDate = (value: string) => {
    return new Date(value).toLocaleDateString('ru-RU');
};

export const ReportsView: React.FC<ReportsViewProps> = ({
    workOrders,
    carWashOrders,
    users,
    vehicles,
    inventory,
}) => {
    const [savedReports, setSavedReports, savedLoading] = useServerSettings<SavedReport[]>('savedReports', []);
    const [viewMode, setViewMode] = useState<'current' | 'saved'>('current');
    const [selectedReport, setSelectedReport] = useState<SavedReport | null>(null);
    const [reportType, setReportType] = useState<ReportType>('sales');
    const [reportName, setReportName] = useState('');
    const [reportStartDate, setReportStartDate] = useState(() => {
        const date = new Date();
        date.setDate(1);
        return date.toISOString().split('T')[0];
    });
    const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().split('T')[0]);

    const filteredOrders = useMemo(() => {
        const start = new Date(reportStartDate);
        const end = new Date(reportEndDate);
        end.setHours(23, 59, 59, 999);
        return workOrders.filter(order => {
            const date = new Date(order.createdAt);
            return date >= start && date <= end;
        });
    }, [reportStartDate, reportEndDate, workOrders]);

    const filteredCompletedOrders = useMemo(
        () => filteredOrders.filter(order => order.status === 'Завершено'),
        [filteredOrders],
    );

    const filteredCompletedCarWashOrders = useMemo(() => {
        const start = new Date(reportStartDate);
        const end = new Date(reportEndDate);
        end.setHours(23, 59, 59, 999);
        return carWashOrders.filter(order => {
            const date = new Date(order.createdAt);
            return date >= start && date <= end && order.status === 'Завершено';
        });
    }, [carWashOrders, reportStartDate, reportEndDate]);

    const generateSalesReport = () => {
        const data = filteredCompletedOrders.map(order => {
            const servicesTotal = order.services.reduce(
                (sum, svc) =>
                    sum + (svc.price || 0) * (svc.quantity || 1) * (svc.coefficient || 1) * (1 - (svc.discount || 0) / 100),
                0,
            );
            const partsTotal = order.parts.reduce(
                (sum, part) => sum + (part.price || 0) * (part.quantity || 1) * (1 - (part.discount || 0) / 100),
                0,
            );
            const client = users.find(u => u.id === order.clientId);
            const vehicle = vehicles.find(v => v.id === order.vehicleId);
            return {
                'Номер заказа': order.orderNumber || order.id,
                'Дата': formatDate(order.createdAt),
                'Клиент': client?.name || 'Неизвестно',
                'Автомобиль': vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Неизвестно',
                'Услуги': servicesTotal.toFixed(2),
                'Запчасти': partsTotal.toFixed(2),
                'Итого': (order.totalPrice || 0).toFixed(2),
                'Статус': order.status,
            };
        });

        const summary = {
            'Всего заказов': filteredCompletedOrders.length,
            'Общая выручка': filteredCompletedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0).toFixed(2),
            'Выручка от услуг': filteredCompletedOrders
                .reduce(
                    (sum, o) =>
                        sum +
                        o.services.reduce(
                            (svcSum, svc) =>
                                svcSum +
                                (svc.price || 0) *
                                    (svc.quantity || 1) *
                                    (svc.coefficient || 1) *
                                    (1 - (svc.discount || 0) / 100),
                            0,
                        ),
                    0,
                )
                .toFixed(2),
            'Выручка от запчастей': filteredCompletedOrders
                .reduce(
                    (sum, o) =>
                        sum +
                        o.parts.reduce(
                            (partSum, part) =>
                                partSum + (part.price || 0) * (part.quantity || 1) * (1 - (part.discount || 0) / 100),
                            0,
                        ),
                    0,
                )
                .toFixed(2),
        };

        return { data, summary };
    };

    const generateClientsReport = () => {
        const clientMap = new Map<
            number,
            { name: string; orders: number; total: number; vehicles: Set<string>; lastVisit: string }
        >();

        filteredCompletedOrders.forEach(order => {
            const client = users.find(u => u.id === order.clientId);
            if (!client) return;
            const vehicle = vehicles.find(v => v.id === order.vehicleId);
            const vehicleLabel = vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Неизвестно';
            const entry = clientMap.get(client.id) || {
                name: client.name || 'Без имени',
                orders: 0,
                total: 0,
                vehicles: new Set<string>(),
                lastVisit: order.createdAt,
            };
            entry.orders += 1;
            entry.total += order.totalPrice || 0;
            entry.vehicles.add(vehicleLabel);
            entry.lastVisit = order.createdAt;
            clientMap.set(client.id, entry);
        });

        const data = Array.from(clientMap.values())
            .map(client => ({
                'Клиент': client.name,
                'Заказов': client.orders,
                'Общая сумма': client.total.toFixed(2),
                'Средний чек': (client.total / client.orders).toFixed(2),
                'Автомобилей': client.vehicles.size,
                'Последний визит': formatDate(client.lastVisit),
            }))
            .sort((a, b) => parseFloat(b['Общая сумма']) - parseFloat(a['Общая сумма']));

        const summary = {
            'Всего клиентов': clientMap.size,
            'Активных клиентов': data.filter(row => parseFloat(row['Общая сумма']) > 0).length,
            'Общая выручка': filteredCompletedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0).toFixed(2),
            'Средний чек': filteredCompletedOrders.length
                ? (
                      filteredCompletedOrders.reduce((sum, o) => sum + (o.totalPrice || 0), 0) /
                      filteredCompletedOrders.length
                  ).toFixed(2)
                : '0.00',
        };

        return { data, summary };
    };

    const generateFinancialReport = () => {
        const servicesRevenue = filteredCompletedOrders.reduce(
            (sum, o) =>
                sum +
                o.services.reduce(
                    (svcSum, svc) =>
                        svcSum +
                        (svc.price || 0) *
                            (svc.quantity || 1) *
                            (svc.coefficient || 1) *
                            (1 - (svc.discount || 0) / 100),
                    0,
                ),
            0,
        );
        const partsRevenue = filteredCompletedOrders.reduce(
            (sum, o) =>
                sum +
                o.parts.reduce(
                    (partSum, part) => partSum + (part.price || 0) * (part.quantity || 1) * (1 - (part.discount || 0) / 100),
                    0,
                ),
            0,
        );
        const partsCost = filteredCompletedOrders.reduce(
            (sum, o) =>
                sum +
                o.parts.reduce(
                    (partSum, part) =>
                        partSum +
                        ((part.costPrice ?? part.price ?? 0) * (part.quantity || 1) * (1 - (part.discount || 0) / 100)),
                    0,
                ),
            0,
        );
        const carWashRevenue = filteredCompletedCarWashOrders.reduce((sum, o) => sum + (o.price || 0) * 0.4, 0);

        const dailyMap = new Map<string, { revenue: number; orders: number }>();
        const accumulateDay = (dateISO: string, value: number) => {
            const key = new Date(dateISO).toLocaleDateString('ru-RU');
            const entry = dailyMap.get(key) || { revenue: 0, orders: 0 };
            entry.revenue += value;
            entry.orders += 1;
            dailyMap.set(key, entry);
        };

        filteredCompletedOrders.forEach(order => accumulateDay(order.createdAt, order.totalPrice || 0));
        filteredCompletedCarWashOrders.forEach(order => accumulateDay(order.createdAt, (order.price || 0) * 0.4));

        const data = Array.from(dailyMap.entries())
            .map(([date, entry]) => ({
                'Дата': date,
                'Выручка': entry.revenue.toFixed(2),
                'Количество заказов': entry.orders,
            }))
            .sort(
                (a, b) =>
                    new Date(a['Дата'].split('.').reverse().join('-')).getTime() -
                    new Date(b['Дата'].split('.').reverse().join('-')).getTime(),
            );

        const summary = {
            'Выручка от услуг': servicesRevenue.toFixed(2),
            'Выручка от запчастей': partsRevenue.toFixed(2),
            'Выручка от мойки (40%)': carWashRevenue.toFixed(2),
            'Себестоимость запчастей': partsCost.toFixed(2),
            'Прибыль от запчастей': (partsRevenue - partsCost).toFixed(2),
            'Всего заказов': filteredCompletedOrders.length,
            'Заказов на мойку': filteredCompletedCarWashOrders.length,
        };

        return { data, summary };
    };

    const generateInventoryReport = () => {
        const inventoryMap = new Map<
            string | number,
            {
                name: string;
                sku: string;
                sold: number;
                revenue: number;
                cost: number;
                unit: string;
                currentStock: number;
            }
        >();

        filteredCompletedOrders.forEach(order => {
            order.parts.forEach(part => {
                const inventoryItem =
                    inventory.find(item => item.id === part.id) ||
                    inventory.find(item => item.name === part.name) ||
                    null;
                const key = inventoryItem?.id ?? `part_${part.name}`;
                const entry = inventoryMap.get(key) || {
                    name: inventoryItem?.name || part.name,
                    sku: inventoryItem?.sku || part.name || '',
                    sold: 0,
                    revenue: 0,
                    cost: 0,
                    unit: inventoryItem?.unit || part.unit || 'шт.',
                    currentStock: inventoryItem?.quantity ?? 0,
                };
                entry.sold += part.quantity || 0;
                entry.revenue += (part.price || 0) * (part.quantity || 0) * (1 - (part.discount || 0) / 100);
                entry.cost += (part.costPrice ?? part.price ?? 0) * (part.quantity || 0) * (1 - (part.discount || 0) / 100);
                inventoryMap.set(key, entry);
            });
        });

        const data = Array.from(inventoryMap.values())
            .map(item => ({
                'Наименование': item.name,
                'Артикул': item.sku,
                'Продано': `${item.sold} ${item.unit}`,
                'Выручка': item.revenue.toFixed(2),
                'Себестоимость': item.cost.toFixed(2),
                'Прибыль': (item.revenue - item.cost).toFixed(2),
                'Остаток': `${item.currentStock} ${item.unit}`,
            }))
            .sort((a, b) => parseFloat(b['Выручка']) - parseFloat(a['Выручка']));

        const summary = {
            'Всего позиций': data.length,
            'Общая выручка': Array.from(inventoryMap.values()).reduce((sum, i) => sum + i.revenue, 0).toFixed(2),
            'Общая себестоимость': Array.from(inventoryMap.values()).reduce((sum, i) => sum + i.cost, 0).toFixed(2),
            'Общая прибыль': Array.from(inventoryMap.values())
                .reduce((sum, i) => sum + (i.revenue - i.cost), 0)
                .toFixed(2),
        };

        return { data, summary };
    };

    const currentReport = useMemo(() => {
        switch (reportType) {
            case 'sales':
                return generateSalesReport();
            case 'clients':
                return generateClientsReport();
            case 'financial':
                return generateFinancialReport();
            case 'inventory':
                return generateInventoryReport();
            default:
                return { data: [], summary: {} };
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [reportType, filteredCompletedOrders, filteredCompletedCarWashOrders, users, vehicles, inventory]);

    const exportToCSV = (rows: Array<Record<string, string | number>>, filename: string) => {
        if (!rows.length) return;
        const headers = Object.keys(rows[0]);
        const csvContent = [
            headers.join(','),
            ...rows.map(row =>
                headers
                    .map(header => {
                        const value = row[header];
                        if (value === undefined || value === null) return '';
                        const stringValue = String(value);
                        return stringValue.includes(',') ? `"${stringValue.replace(/"/g, '""')}"` : stringValue;
                    })
                    .join(','),
            ),
        ].join('\n');
        const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
    };

    const handleSaveReport = () => {
        if (!reportName.trim()) {
            alert('Введите название отчета');
            return;
        }
        const report: SavedReport = {
            id: Date.now().toString(),
            name: reportName.trim(),
            type: reportType,
            startDate: reportStartDate,
            endDate: reportEndDate,
            createdAt: new Date().toISOString(),
            data: currentReport.data,
            summary: currentReport.summary,
        };
        setSavedReports([...(savedReports || []), report]);
        setReportName('');
        alert('Отчет сохранен');
    };

    const handleDeleteReport = (id: string) => {
        if (!window.confirm('Удалить сохраненный отчет?')) return;
        setSavedReports((savedReports || []).filter(report => report.id !== id));
        if (selectedReport?.id === id) {
            setSelectedReport(null);
            setViewMode('current');
        }
    };

    const activeReport = viewMode === 'saved' && selectedReport ? selectedReport : null;
    const summaryEntries = Object.entries((activeReport?.summary ?? currentReport.summary) || {});
    const dataRows = (activeReport?.data ?? currentReport.data) || [];

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Отчеты и аналитика</h2>
                    <p className="text-slate-500 dark:text-slate-400">Формируйте отчеты по продажам, клиентам, финансам и складу</p>
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        onClick={() => {
                            setViewMode('current');
                            setSelectedReport(null);
                        }}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                            viewMode === 'current'
                                ? 'bg-cyan-500 text-black'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                    >
                        Генератор отчета
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode('saved')}
                        className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                            viewMode === 'saved'
                                ? 'bg-cyan-500 text-black'
                                : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                    >
                        Сохраненные отчеты
                    </button>
                </div>
            </div>

            {viewMode === 'current' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22] lg:col-span-1">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Настройки отчета</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Тип отчета
                                </label>
                                <select
                                    value={reportType}
                                    onChange={e => setReportType(e.target.value as ReportType)}
                                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    <option value="sales">Продажи</option>
                                    <option value="clients">Клиенты</option>
                                    <option value="financial">Финансы</option>
                                    <option value="inventory">Склад</option>
                                </select>
                            </div>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                        Начало периода
                                    </label>
                                    <input
                                        type="date"
                                        value={reportStartDate}
                                        onChange={e => setReportStartDate(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                        Конец периода
                                    </label>
                                    <input
                                        type="date"
                                        value={reportEndDate}
                                        onChange={e => setReportEndDate(e.target.value)}
                                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                                    Название отчета
                                </label>
                                <input
                                    type="text"
                                    value={reportName}
                                    onChange={e => setReportName(e.target.value)}
                                    placeholder="Например, «Продажи июль 2024»"
                                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                            <div className="flex gap-3">
                                <button
                                    type="button"
                                    onClick={handleSaveReport}
                                    className="flex-1 rounded-lg bg-cyan-500 py-2 font-semibold text-black transition hover:bg-cyan-400"
                                >
                                    Сохранить
                                </button>
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportToCSV(
                                            currentReport.data,
                                            `report_${reportType}_${reportStartDate}_${reportEndDate}.csv`,
                                        )
                                    }
                                    className="flex-1 rounded-lg border border-slate-300 py-2 font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    Экспорт CSV
                                </button>
                            </div>
                        </div>
                    </div>
                    <div className="lg:col-span-2 space-y-4">
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {summaryEntries.map(([key, value]) => (
                                <div key={key} className="rounded-xl border border-slate-200 bg-white p-4 shadow dark:border-slate-800 dark:bg-slate-900">
                                    <p className="text-sm text-slate-500 dark:text-slate-400">{key}</p>
                                    <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                        {typeof value === 'number' && key.toLowerCase().includes('сум')
                                            ? formatCurrency(value)
                                            : value}
                                    </p>
                                </div>
                            ))}
                            {summaryEntries.length === 0 && (
                                <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-600 dark:text-slate-400">
                                    Нет данных для отображения
                                </div>
                            )}
                        </div>
                        <div className="rounded-2xl border border-slate-200 bg-white shadow dark:border-slate-800 dark:bg-slate-900">
                            <div className="flex items-center justify-between p-4">
                                <div>
                                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Данные отчета</h3>
                                    <p className="text-xs text-slate-500 dark:text-slate-400">Строк: {dataRows.length}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        exportToCSV(
                                            dataRows,
                                            `report_${reportType}_${reportStartDate}_${reportEndDate}.csv`,
                                        )
                                    }
                                    className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                >
                                    Экспорт CSV
                                </button>
                            </div>
                            <div className="max-h-[420px] overflow-auto border-t border-slate-100 dark:border-slate-800">
                                {dataRows.length ? (
                                    <table className="min-w-full text-sm">
                                        <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                            <tr>
                                                {Object.keys(dataRows[0]).map(key => (
                                                    <th key={key} className="px-4 py-3 text-left font-semibold">
                                                        {key}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {dataRows.map((row, index) => (
                                                <tr
                                                    key={index}
                                                    className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                                                >
                                                    {Object.values(row).map((value, cellIndex) => (
                                                        <td key={cellIndex} className="px-4 py-2">
                                                            {value}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                ) : (
                                    <div className="py-10 text-center text-slate-500 dark:text-slate-400">Нет данных</div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {viewMode === 'saved' && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Сохраненные отчеты</h3>
                        {savedLoading ? (
                            <div className="text-slate-500 dark:text-slate-400">Загрузка...</div>
                        ) : (savedReports || []).length ? (
                            <div className="space-y-3">
                                {[...(savedReports || [])]
                                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                    .map(report => (
                                        <div
                                            key={report.id}
                                            className={`cursor-pointer rounded-lg border p-4 transition ${
                                                selectedReport?.id === report.id
                                                    ? 'border-cyan-500 bg-cyan-50 dark:border-cyan-400 dark:bg-cyan-950/20'
                                                    : 'border-slate-200 hover:border-cyan-300 dark:border-slate-700 dark:hover:border-cyan-700'
                                            }`}
                                            onClick={() => {
                                                setSelectedReport(report);
                                                setViewMode('saved');
                                            }}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="font-semibold text-slate-900 dark:text-white">{report.name}</p>
                                                    <p className="text-xs text-slate-500 dark:text-slate-400">
                                                        {formatDate(report.startDate)} — {formatDate(report.endDate)}
                                                    </p>
                                                    <p className="text-xs text-slate-400">
                                                        Тип: {report.type === 'sales'
                                                            ? 'Продажи'
                                                            : report.type === 'clients'
                                                            ? 'Клиенты'
                                                            : report.type === 'financial'
                                                            ? 'Финансы'
                                                            : 'Склад'}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={event => {
                                                        event.stopPropagation();
                                                        handleDeleteReport(report.id);
                                                    }}
                                                    className="text-xs font-semibold text-red-500 hover:text-red-600"
                                                >
                                                    Удалить
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                            </div>
                        ) : (
                            <div className="text-slate-500 dark:text-slate-400">Отчеты не сохранены</div>
                        )}
                    </div>
                    <div className="lg:col-span-2">
                        {selectedReport ? (
                            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-slate-900">
                                <div className="mb-4 flex items-center justify-between">
                                    <div>
                                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                                            {selectedReport.name}
                                        </h3>
                                        <p className="text-xs text-slate-500 dark:text-slate-400">
                                            {formatDate(selectedReport.startDate)} — {formatDate(selectedReport.endDate)}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            exportToCSV(
                                                selectedReport.data,
                                                `${selectedReport.name.replace(/\s+/g, '_')}_${selectedReport.id}.csv`,
                                            )
                                        }
                                        className="rounded-lg bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                                    >
                                        Экспорт CSV
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {Object.entries(selectedReport.summary || {}).map(([key, value]) => (
                                        <div
                                            key={key}
                                            className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800"
                                        >
                                            <p className="text-sm text-slate-500 dark:text-slate-400">{key}</p>
                                            <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                                {typeof value === 'number' && key.toLowerCase().includes('сум')
                                                    ? formatCurrency(value)
                                                    : value}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-4 max-h-[360px] overflow-auto border-t border-slate-100 dark:border-slate-800">
                                    {selectedReport.data.length ? (
                                        <table className="min-w-full text-sm">
                                            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                                                <tr>
                                                    {Object.keys(selectedReport.data[0]).map(key => (
                                                        <th key={key} className="px-4 py-3 text-left font-semibold">
                                                            {key}
                                                        </th>
                                                    ))}
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedReport.data.map((row, index) => (
                                                    <tr
                                                        key={index}
                                                        className="border-b border-slate-100 text-slate-700 dark:border-slate-800 dark:text-slate-300"
                                                    >
                                                        {Object.values(row).map((value, cellIndex) => (
                                                            <td key={cellIndex} className="px-4 py-2">
                                                                {value}
                                                            </td>
                                                        ))}
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    ) : (
                                        <div className="py-10 text-center text-slate-500 dark:text-slate-400">
                                            Нет данных в отчете
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500 dark:border-slate-600 dark:text-slate-400">
                                Выберите отчет слева, чтобы просмотреть содержимое
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

