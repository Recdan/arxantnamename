import React, { useMemo, useState } from 'react';
import { type User } from '../../../types';
import { EmployeesIcon } from '../../Icons';

type EmployeesViewProps = {
    users: User[];
    onAddEmployee: () => void;
    onEditEmployee: (employee: User) => void;
    onDeleteEmployee: (employeeId: number) => void;
};

export const EmployeesView: React.FC<EmployeesViewProps> = ({ users, onAddEmployee, onEditEmployee, onDeleteEmployee }) => {
    const [search, setSearch] = useState('');
    const [positionFilter, setPositionFilter] = useState<string>('all');

    const employees = useMemo(() => users.filter(user => user.role === 'employee'), [users]);
    const positions = useMemo(() => Array.from(new Set(employees.map(e => e.position).filter(Boolean))), [employees]);

    const stats = useMemo(() => {
        const total = employees.length;
        const managers = employees.filter(e => e.position?.toLowerCase().includes('менедж')).length;
        const technicians = employees.filter(e => e.position?.toLowerCase().includes('мастер') || e.position?.toLowerCase().includes('механ')).length;
        return { total, managers, technicians };
    }, [employees]);

    const filteredEmployees = useMemo(() => {
        let list = [...employees];
        if (search.trim()) {
            const term = search.toLowerCase();
            list = list.filter(e =>
                [e.name, e.email, e.phone, e.position].some(field => field?.toLowerCase().includes(term))
            );
        }
        if (positionFilter !== 'all') {
            list = list.filter(e => e.position === positionFilter);
        }
        return list;
    }, [employees, search, positionFilter]);

    const handleDelete = (employee: User) => {
        if (window.confirm(`Удалить сотрудника «${employee.name}»?`)) {
            onDeleteEmployee(employee.id);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <EmployeesIcon className="w-6 h-6 text-cyan-500" />
                        Сотрудники
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Штатные сотрудники и их контакты</p>
                </div>
                <button
                    type="button"
                    onClick={onAddEmployee}
                    className="inline-flex items-center justify-center rounded-xl bg-cyan-500 px-5 py-2 font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                >
                    + Добавить сотрудника
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Всего сотрудников</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Менеджеры</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.managers}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Мастера/техники</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.technicians}</p>
                </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Поиск</label>
                        <input
                            type="text"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder="Имя, телефон, должность"
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Должность</label>
                        <select
                            value={positionFilter}
                            onChange={e => setPositionFilter(e.target.value)}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="all">Все</option>
                            {positions.map(position => (
                                <option key={position} value={position as string}>
                                    {position}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredEmployees.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Сотрудники не найдены</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Имя</th>
                                        <th className="px-4 py-3">Должность</th>
                                        <th className="px-4 py-3">Email</th>
                                        <th className="px-4 py-3">Телефон</th>
                                        <th className="px-4 py-3">Ставка (%)</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredEmployees.map(employee => (
                                        <tr key={employee.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900 dark:text-white">{employee.name}</div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{employee.position || 'Не указано'}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{employee.email || '—'}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{employee.phone || '—'}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{employee.workPercentage ?? '—'}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditEmployee(employee)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(employee)}
                                                        className="rounded-lg border border-red-200 dark:border-red-700 px-3 py-1 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30"
                                                    >
                                                        Удалить
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};


