import React, { useMemo, useState } from 'react';
import { Invoice } from '../../../types';
import { PlusIcon, PrintIcon, PencilIcon, TrashIcon } from '../../Icons';

type InvoicesViewProps = {
    invoices: Invoice[];
    onAdd: () => void;
    onEdit: (invoice: Invoice) => void;
    onDelete: (invoiceId: number) => void;
    onPrint: (invoice: Invoice) => void;
};

const statusOptions: Invoice['status'][] = ['Выставлен', 'Оплачен', 'Просрочен', 'Отменен'];

const statusClass = (status: Invoice['status']) => {
    switch (status) {
        case 'Выставлен':
            return 'bg-blue-500/10 text-blue-600 border border-blue-500/20';
        case 'Оплачен':
            return 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/20';
        case 'Просрочен':
            return 'bg-red-500/10 text-red-600 border border-red-500/20';
        case 'Отменен':
            return 'bg-slate-500/10 text-slate-500 border border-slate-500/20';
        default:
            return 'bg-slate-500/10 text-slate-500 border border-slate-500/20';
    }
};

const getPaymentMethodLabel = (method?: Invoice['paymentMethod']) => {
    switch (method) {
        case 'cash':
            return 'Наличные';
        case 'card':
            return 'Карта';
        case 'transfer':
            return 'Безнал';
        default:
            return '—';
    }
};

const formatCurrency = (value: number) =>
    value.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₽';

const formatDate = (value: string) => new Date(value).toLocaleDateString('ru-RU');

export const InvoicesView: React.FC<InvoicesViewProps> = ({ invoices, onAdd, onEdit, onDelete, onPrint }) => {
    const today = new Date();
    const [statusFilter, setStatusFilter] = useState<'all' | Invoice['status']>('all');
    const [showOverdueOnly, setShowOverdueOnly] = useState(false);
    const [search, setSearch] = useState('');

    const filteredInvoices = useMemo(() => {
        return invoices
            .filter(invoice => (statusFilter === 'all' ? true : invoice.status === statusFilter))
            .filter(invoice => {
                if (!showOverdueOnly) return true;
                return invoice.status === 'Выставлен' && new Date(invoice.dueDate) < today;
            })
            .filter(invoice => {
                if (!search.trim()) return true;
                const q = search.toLowerCase();
                return (
                    invoice.clientName.toLowerCase().includes(q) ||
                    (invoice.invoiceNumber || '').toLowerCase().includes(q) ||
                    (invoice.notes || '').toLowerCase().includes(q)
                );
            })
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [invoices, statusFilter, showOverdueOnly, search, today]);

    const metrics = useMemo(() => {
        const totalCount = invoices.length;
        const overdueCount = invoices.filter(
            inv => inv.status === 'Выставлен' && new Date(inv.dueDate) < today
        ).length;
        const paidTotal = invoices
            .filter(inv => inv.status === 'Оплачен')
            .reduce((sum, inv) => sum + inv.total, 0);
        const awaitingTotal = invoices
            .filter(inv => inv.status === 'Выставлен')
            .reduce((sum, inv) => sum + inv.total, 0);
        const dueSoon = invoices.filter(inv => {
            if (inv.status !== 'Выставлен') return false;
            const due = new Date(inv.dueDate);
            const diff = (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24);
            return diff >= 0 && diff <= 7;
        }).length;
        return { totalCount, overdueCount, paidTotal, awaitingTotal, dueSoon };
    }, [invoices, today]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Счета</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Выставление, контроль и оплата счетов для клиентов.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400 transition"
                >
                    <PlusIcon className="h-5 w-5" />
                    Добавить счет
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500 uppercase">Всего счетов</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{metrics.totalCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500 uppercase">Просрочено</p>
                    <p className="text-3xl font-bold text-red-500">{metrics.overdueCount}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500 uppercase">Оплачено</p>
                    <p className="text-2xl font-bold text-emerald-600">{formatCurrency(metrics.paidTotal)}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500 uppercase">В ожидании</p>
                    <p className="text-2xl font-bold text-amber-500">{formatCurrency(metrics.awaitingTotal)}</p>
                    <p className="text-xs text-slate-400 mt-1">{metrics.dueSoon} до оплаты в течение 7 дней</p>
                </div>
            </div>

            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => setStatusFilter('all')}
                        className={`rounded-full px-3 py-1 text-sm ${
                            statusFilter === 'all'
                                ? 'bg-slate-900 text-white dark:bg-white/10 dark:text-white'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                    >
                        Все
                    </button>
                    {statusOptions.map(option => (
                        <button
                            key={option}
                            type="button"
                            onClick={() => setStatusFilter(option)}
                            className={`rounded-full px-3 py-1 text-sm ${
                                statusFilter === option
                                    ? 'bg-cyan-500 text-black'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                        >
                            {option}
                        </button>
                    ))}
                </div>
                <label className="inline-flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                    <input
                        type="checkbox"
                        checked={showOverdueOnly}
                        onChange={e => setShowOverdueOnly(e.target.checked)}
                        className="rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                    />
                    Только просроченные
                </label>
            </div>

            <div className="relative">
                <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Поиск по клиенту, номеру или заметкам"
                    className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-3 pl-11 pr-4 text-sm"
                />
                <span className="material-icons absolute left-3 top-3 text-slate-400">search</span>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="text-left border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <tr>
                            <th className="px-4 py-3">№</th>
                            <th className="px-4 py-3">Клиент</th>
                            <th className="px-4 py-3 text-right">Сумма</th>
                            <th className="px-4 py-3">Статус</th>
                            <th className="px-4 py-3">Срок оплаты</th>
                            <th className="px-4 py-3">Оплата</th>
                            <th className="px-4 py-3 text-center">Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredInvoices.length ? (
                            filteredInvoices.map(invoice => {
                                const overdue =
                                    invoice.status === 'Выставлен' && new Date(invoice.dueDate) < new Date();
                                return (
                                    <tr
                                        key={invoice.id}
                                        className={`border-b border-slate-100 dark:border-slate-800/50 ${
                                            overdue ? 'bg-red-50/50 dark:bg-red-900/10' : undefined
                                        }`}
                                    >
                                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                                            #{invoice.invoiceNumber}
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-200">
                                            <div>{invoice.clientName}</div>
                                            {invoice.notes && (
                                                <div className="text-xs text-slate-400 truncate">{invoice.notes}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(invoice.total)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span className={`text-xs font-semibold px-3 py-1 rounded-full ${statusClass(invoice.status)}`}>
                                                {invoice.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                                            {formatDate(invoice.dueDate)}
                                            {overdue && <span className="ml-2 text-xs text-red-500">Просрочен</span>}
                                        </td>
                                        <td className="px-4 py-3">
                                            {invoice.status === 'Оплачен' ? (
                                                <span className="text-xs font-semibold text-emerald-500">
                                                    {invoice.paidAt ? formatDate(invoice.paidAt) : 'Оплачен'}
                                                    {' • '}
                                                    {getPaymentMethodLabel(invoice.paymentMethod)}
                                                </span>
                                            ) : (
                                                <span className="text-xs text-slate-400">—</span>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-center gap-2 text-slate-500">
                                                <button
                                                    type="button"
                                                    onClick={() => onPrint(invoice)}
                                                    className="hover:text-cyan-500"
                                                    title="Печать"
                                                >
                                                    <PrintIcon className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onEdit(invoice)}
                                                    className="hover:text-cyan-500"
                                                    title="Редактировать"
                                                >
                                                    <PencilIcon className="h-4 w-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => onDelete(invoice.id)}
                                                    className="hover:text-red-500"
                                                    title="Удалить"
                                                >
                                                    <TrashIcon className="h-4 w-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                                    Счета не найдены. Снимите фильтры или создайте первый счет.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

