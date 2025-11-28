import React, { useMemo, useState } from 'react';
import { User, CashRegister, CashTransaction } from '../../../types';
import { apiService } from '../../../services/ApiService';

type CashRegisterViewProps = {
    user: User;
    cashRegister: CashRegister;
    setCashTransactions: React.Dispatch<React.SetStateAction<CashTransaction[]>>;
};

export const CashRegisterView: React.FC<CashRegisterViewProps> = ({ user, cashRegister, setCashTransactions }) => {
    const transactions = cashRegister.transactions || [];
    const todayIso = new Date().toISOString().split('T')[0];
    const [manualAmount, setManualAmount] = useState<number>(0);
    const [manualDesc, setManualDesc] = useState<string>('');
    const [manualType, setManualType] = useState<'income' | 'expense'>('income');
    const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
    const [dateFrom, setDateFrom] = useState<string>('');
    const [dateTo, setDateTo] = useState<string>('');
    const [search, setSearch] = useState<string>('');

    const deleteTx = async (id: number) => {
        if (user.role !== 'admin') {
            alert('Удаление доступно только администратору');
            return;
        }
        try {
            await apiService.deleteCashTransaction(id);
            setCashTransactions(prev => prev.filter(t => t.id !== id));
        } catch (error: any) {
            console.error('Ошибка при удалении транзакции:', error);
            alert('Ошибка при удалении транзакции: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const resetCash = async () => {
        if (user.role !== 'admin') {
            alert('Сброс доступен только администратору');
            return;
        }
        if (!window.confirm('Обнулить кассу и удалить все операции?')) return;
        try {
            for (const tx of cashRegister.transactions) {
                await apiService.deleteCashTransaction(tx.id);
            }
            setCashTransactions([]);
        } catch (error: any) {
            console.error('Ошибка при сбросе кассы:', error);
            alert('Ошибка при сбросе кассы: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const addManualTx = async () => {
        if (manualAmount <= 0) {
            alert('Введите сумму');
            return;
        }
        try {
            const newTx = await apiService.addCashTransaction({
                type: manualType,
                amount: manualAmount,
                date: new Date().toISOString().split('T')[0],
                description: manualDesc || (manualType === 'income' ? 'Пополнение' : 'Списание'),
                source: 'manual',
            });
            setCashTransactions(prev => [newTx, ...prev]);
            setManualAmount(0);
            setManualDesc('');
            setManualType('income');
        } catch (error: any) {
            console.error('Ошибка при добавлении транзакции:', error);
            alert('Ошибка при добавлении транзакции: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const filteredTransactions = useMemo(() => {
        return transactions
            .filter(tx => (typeFilter === 'all' ? true : tx.type === typeFilter))
            .filter(tx => {
                if (dateFrom && tx.date < dateFrom) return false;
                if (dateTo && tx.date > dateTo) return false;
                return true;
            })
            .filter(tx => {
                if (!search.trim()) return true;
                const q = search.toLowerCase();
                return tx.description.toLowerCase().includes(q) || (tx.source || '').toLowerCase().includes(q);
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [transactions, typeFilter, dateFrom, dateTo, search]);

    const metrics = useMemo(() => {
        const income = filteredTransactions
            .filter(tx => tx.type === 'income')
            .reduce((sum, tx) => sum + tx.amount, 0);
        const expense = filteredTransactions
            .filter(tx => tx.type === 'expense')
            .reduce((sum, tx) => sum + tx.amount, 0);
        const todayIncome = filteredTransactions
            .filter(tx => tx.type === 'income' && tx.date === todayIso)
            .reduce((sum, tx) => sum + tx.amount, 0);
        const todayExpense = filteredTransactions
            .filter(tx => tx.type === 'expense' && tx.date === todayIso)
            .reduce((sum, tx) => sum + tx.amount, 0);
        return {
            income,
            expense,
            net: income - expense,
            count: filteredTransactions.length,
            todayIncome,
            todayExpense,
        };
    }, [filteredTransactions, todayIso]);

    const sourceBreakdown = useMemo(() => {
        const map = new Map<string, { amount: number; count: number }>();
        filteredTransactions.forEach(tx => {
            const key = tx.source || 'manual';
            const current = map.get(key) || { amount: 0, count: 0 };
            current.amount += tx.type === 'income' ? tx.amount : -tx.amount;
            current.count += 1;
            map.set(key, current);
        });
        return Array.from(map.entries())
            .map(([source, data]) => ({ source, ...data }))
            .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount));
    }, [filteredTransactions]);

    const exportCsv = () => {
        if (!filteredTransactions.length) {
            alert('Нет транзакций для экспорта');
            return;
        }
        const header = ['Дата', 'Описание', 'Тип', 'Сумма', 'Источник'];
        const rows = filteredTransactions.map(tx => [
            tx.date,
            tx.description.replace(/"/g, '""'),
            tx.type === 'income' ? 'Приход' : 'Расход',
            tx.amount.toString().replace('.', ','),
            tx.source || 'manual',
        ]);
        const csvContent = [header, ...rows]
            .map(columns => columns.map(column => `"${column}"`).join(';'))
            .join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `cash-register-${todayIso}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Касса</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Контроль наличных, ручные операции, экспорт и аналитика.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={exportCsv}
                        className="rounded-xl bg-slate-900 text-white dark:bg-white/10 dark:text-white px-4 py-2 text-sm font-semibold hover:bg-slate-800"
                    >
                        Экспорт CSV
                    </button>
                {user.role === 'admin' && (
                    <button
                        type="button"
                        onClick={resetCash}
                            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100 dark:border-red-500/40 dark:bg-transparent dark:text-red-400"
                    >
                        Обнулить кассу
                    </button>
                )}
            </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500">Баланс</p>
                    <p className="text-3xl font-bold text-emerald-500 mt-1">{cashRegister.balance.toLocaleString('ru-RU')} ₽</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500">Приход (фильтр)</p>
                    <p className="text-2xl font-bold text-emerald-600 mt-1">{metrics.income.toLocaleString('ru-RU')} ₽</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500">Расход (фильтр)</p>
                    <p className="text-2xl font-bold text-red-500 mt-1">{metrics.expense.toLocaleString('ru-RU')} ₽</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500">Сегодня</p>
                    <p className="text-base font-semibold text-slate-900 dark:text-white mt-1">
                        +{metrics.todayIncome.toLocaleString('ru-RU')} / -{metrics.todayExpense.toLocaleString('ru-RU')} ₽
                    </p>
                    <p className="text-xs text-slate-500">Фильтр: {metrics.count} операций</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2">
                    <label className="text-xs text-slate-500">Тип</label>
                    <select
                        value={typeFilter}
                        onChange={e => setTypeFilter(e.target.value as typeof typeFilter)}
                        className="flex-1 bg-transparent text-sm outline-none"
                    >
                        <option value="all">Все</option>
                        <option value="income">Приход</option>
                        <option value="expense">Расход</option>
                    </select>
                </div>
                <input
                    type="date"
                    value={dateFrom}
                    onChange={e => setDateFrom(e.target.value)}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm"
                    placeholder="С"
                />
                <input
                    type="date"
                    value={dateTo}
                    onChange={e => setDateTo(e.target.value)}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2 text-sm"
                    placeholder="По"
                />
                <div className="relative">
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Поиск по описанию или источнику"
                        className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2 pl-10 pr-4 text-sm"
                    />
                    <span className="material-icons absolute left-3 top-2 text-slate-400">search</span>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow xl:col-span-2">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
                        <div>
                            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Транзакции</h3>
                            <p className="text-xs text-slate-500">{filteredTransactions.length} записей после фильтрации</p>
                        </div>
                    </div>
                    {filteredTransactions.length ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="text-left text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                                    <tr>
                                        <th className="px-5 py-3">Дата</th>
                                        <th className="px-5 py-3">Описание</th>
                                        <th className="px-5 py-3">Источник</th>
                                        <th className="px-5 py-3">Тип</th>
                                        <th className="px-5 py-3 text-right">Сумма</th>
                                        {user.role === 'admin' && <th className="px-5 py-3 text-center">Действия</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredTransactions.map(tx => (
                                        <tr key={tx.id} className="border-b border-slate-100 dark:border-slate-800/60">
                                            <td className="px-5 py-3">{new Date(tx.date).toLocaleDateString('ru-RU')}</td>
                                            <td className="px-5 py-3">{tx.description}</td>
                                            <td className="px-5 py-3 text-xs text-slate-500">{tx.source || 'manual'}</td>
                                            <td className="px-5 py-3">
                                                <span
                                                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                        tx.type === 'income'
                                                            ? 'bg-emerald-500/10 text-emerald-600'
                                                            : 'bg-red-500/10 text-red-500'
                                                    }`}
                                                >
                                                    {tx.type === 'income' ? 'Приход' : 'Расход'}
                                                </span>
                                            </td>
                                            <td
                                                className={`px-5 py-3 text-right font-semibold ${
                                                    tx.type === 'income' ? 'text-emerald-600' : 'text-red-500'
                                                }`}
                                            >
                                                {tx.type === 'income' ? '+' : '-'}
                                                {tx.amount.toLocaleString('ru-RU')} ₽
                                            </td>
                                            {user.role === 'admin' && (
                                                <td className="px-5 py-3 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteTx(tx.id)}
                                                        className="text-xs font-semibold text-red-500 hover:text-red-600"
                                                    >
                                                        Удалить
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="px-5 py-10 text-center text-slate-500 dark:text-slate-400">Нет транзакций по фильтрам</div>
                    )}
                </div>

                <div className="space-y-6">
                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Ручная операция</h3>
                        <div className="space-y-3">
                            <select
                                value={manualType}
                                onChange={e => setManualType(e.target.value as 'income' | 'expense')}
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                            >
                                <option value="income">Приход</option>
                                <option value="expense">Расход</option>
                            </select>
                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={manualAmount || ''}
                                onChange={e => setManualAmount(Number(e.target.value) || 0)}
                                placeholder="Сумма"
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                            />
                            <input
                                value={manualDesc}
                                onChange={e => setManualDesc(e.target.value)}
                                placeholder="Описание"
                                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2"
                            />
                            <button
                                type="button"
                                onClick={addManualTx}
                                className="w-full rounded-xl bg-cyan-500 py-3 text-sm font-bold text-black hover:bg-cyan-400"
                            >
                                Добавить
                            </button>
                        </div>
                    </div>

                    <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">По источникам</h3>
                        {sourceBreakdown.length ? (
                            <div className="space-y-3">
                                {sourceBreakdown.map(item => (
                                    <div key={item.source} className="flex items-center justify-between text-sm">
                                        <div className="flex flex-col">
                                            <span className="font-semibold text-slate-900 dark:text-white">{item.source}</span>
                                            <span className="text-xs text-slate-500">{item.count} операций</span>
                                        </div>
                                        <span
                                            className={`font-semibold ${
                                                item.amount >= 0 ? 'text-emerald-600' : 'text-red-500'
                                            }`}
                                        >
                                            {item.amount >= 0 ? '+' : ''}
                                            {item.amount.toLocaleString('ru-RU')} ₽
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-sm text-slate-500">Нет данных</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

