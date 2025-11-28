import React, { useMemo } from 'react';
import { type WorkOrder, type User } from '../../../types';

type AnalyticsViewProps = {
    workOrders: WorkOrder[];
    users: User[];
};

type ChartDatum = { label: string; value: number };

const formatCurrency = (value: number) =>
    `${value.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 0 })} ₽`;

const BarChart: React.FC<{
    data: ChartDatum[];
    title: string;
    formatValue?: (value: number) => string;
}> = ({ data, title, formatValue = (value: number) => value.toLocaleString('ru-RU') }) => {
    const chartHeight = 260;
    const yAxisWidth = 50;
    const xAxisHeight = 30;
    const chartWidth = Math.max(data.length * 60, 360);
    const maxValue = Math.max(...data.map(d => d.value), 0) || 1;

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
            <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
            <div className="overflow-x-auto">
                <svg viewBox={`0 -10 ${chartWidth + yAxisWidth} ${chartHeight + xAxisHeight}`} className="min-w-[380px]">
                    {[...Array(5)].map((_, index) => {
                        const value = (maxValue / 4) * (4 - index);
                        const y = (chartHeight / 4) * index;
                        return (
                            <g key={index}>
                                <text
                                    x={yAxisWidth - 10}
                                    y={y}
                                    textAnchor="end"
                                    dominantBaseline="middle"
                                    className="text-xs fill-slate-500 dark:fill-slate-400"
                                >
                                    {formatValue(value)}
                                </text>
                                <line
                                    x1={yAxisWidth}
                                    y1={y}
                                    x2={chartWidth + yAxisWidth}
                                    y2={y}
                                    className="stroke-slate-200 dark:stroke-slate-700/50"
                                    strokeDasharray="2,3"
                                />
                            </g>
                        );
                    })}

                    {data.map((item, index) => {
                        const barHeight = item.value > 0 ? (item.value / maxValue) * chartHeight : 0;
                        const x = yAxisWidth + index * 60;
                        const y = chartHeight - barHeight;
                        return (
                            <g key={item.label} className="group">
                                <rect
                                    x={x + 10}
                                    y={y}
                                    width={40}
                                    height={barHeight}
                                    className="fill-cyan-500 transition-colors group-hover:fill-cyan-400"
                                    rx="4"
                                />
                                <text
                                    x={x + 30}
                                    y={chartHeight + 20}
                                    textAnchor="middle"
                                    className="text-xs font-medium fill-slate-500 dark:fill-slate-400"
                                >
                                    {item.label}
                                </text>
                                <text
                                    x={x + 30}
                                    y={y - 6}
                                    textAnchor="middle"
                                    className="text-xs font-semibold fill-slate-700 opacity-0 transition-opacity group-hover:opacity-100 dark:fill-slate-200"
                                >
                                    {formatValue(item.value)}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        </div>
    );
};

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ workOrders, users }) => {
    const completedOrders = useMemo(() => workOrders.filter(order => order.status === 'Завершено'), [workOrders]);
    const totalRevenue = useMemo(
        () => completedOrders.reduce((sum, order) => sum + (order.totalPrice || 0), 0),
        [completedOrders],
    );

    const revenueByMonth = useMemo<ChartDatum[]>(() => {
        const currentYear = new Date().getFullYear();
        const template = Array.from({ length: 12 }, (_, index) => ({
            label: new Date(0, index).toLocaleString('ru-RU', { month: 'short' }).replace('.', ''),
            value: 0,
        }));
        completedOrders
            .filter(order => new Date(order.createdAt).getFullYear() === currentYear)
            .forEach(order => {
                const month = new Date(order.createdAt).getMonth();
                template[month].value += order.totalPrice || 0;
            });
        return template;
    }, [completedOrders]);

    const ordersByMonth = useMemo<ChartDatum[]>(() => {
        const currentYear = new Date().getFullYear();
        const template = Array.from({ length: 12 }, (_, index) => ({
            label: new Date(0, index).toLocaleString('ru-RU', { month: 'short' }).replace('.', ''),
            value: 0,
        }));
        completedOrders
            .filter(order => new Date(order.createdAt).getFullYear() === currentYear)
            .forEach(order => {
                const month = new Date(order.createdAt).getMonth();
                template[month].value += 1;
            });
        return template;
    }, [completedOrders]);

    const topClients = useMemo<ChartDatum[]>(() => {
        const totals = new Map<number, { name: string; value: number }>();
        completedOrders.forEach(order => {
            if (!order.clientId) return;
            const client = users.find(u => u.id === order.clientId);
            if (!client) return;
            const record = totals.get(client.id) || { name: client.name || 'Без имени', value: 0 };
            record.value += order.totalPrice || 0;
            totals.set(client.id, record);
        });
        return Array.from(totals.values())
            .sort((a, b) => b.value - a.value)
            .slice(0, 5)
            .map(client => ({ label: client.name.split(' ')[0], value: client.value }));
    }, [completedOrders, users]);

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Аналитика</h2>
                <p className="text-slate-500 dark:text-slate-400">Ключевые показатели CRM</p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Общий доход</p>
                    <p className="text-4xl font-bold text-cyan-500 dark:text-cyan-400">{formatCurrency(totalRevenue)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Завершено заказов</p>
                    <p className="text-4xl font-bold text-cyan-500 dark:text-cyan-400">{completedOrders.length}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow dark:border-slate-800 dark:bg-[#161b22]">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Всего клиентов</p>
                    <p className="text-4xl font-bold text-cyan-500 dark:text-cyan-400">
                        {users.filter(user => user.role === 'client').length}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <BarChart
                    title={`Доход за ${new Date().getFullYear()} год`}
                    data={revenueByMonth}
                    formatValue={value => `${(value / 1000).toFixed(0)}k ₽`}
                />
                <BarChart
                    title={`Завершённые заказы за ${new Date().getFullYear()} год`}
                    data={ordersByMonth}
                    formatValue={value => value.toFixed(0)}
                />
                <div className="lg:col-span-2">
                    <BarChart
                        title="Топ-5 клиентов по выручке"
                        data={topClients}
                        formatValue={value => `${(value / 1000).toFixed(0)}k ₽`}
                    />
                </div>
            </div>
        </div>
    );
};

