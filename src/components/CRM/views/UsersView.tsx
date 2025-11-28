import React, { useMemo, useState } from 'react';
import { User, UserRole } from '../../../types';
import { UsersSettingsIcon } from '../../Icons';

type UsersViewProps = {
    users: User[];
    onAddUser: (role: UserRole) => void;
    onEditUser: (user: User) => void;
    onDeleteUser: (userId: number) => void;
};

const ROLE_LABELS: Record<UserRole, string> = {
    admin: 'Администратор',
    employee: 'Сотрудник',
    client: 'Клиент',
};

export const UsersView: React.FC<UsersViewProps> = ({ users, onAddUser, onEditUser, onDeleteUser }) => {
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState<UserRole | 'all'>('all');

    const stats = useMemo(() => {
        return {
            total: users.length,
            admins: users.filter(user => user.role === 'admin').length,
            employees: users.filter(user => user.role === 'employee').length,
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        let list = [...users];

        if (roleFilter !== 'all') {
            list = list.filter(user => user.role === roleFilter);
        }

        if (search.trim()) {
            const term = search.toLowerCase();
            list = list.filter(user =>
                [user.name, user.email, user.phone, user.position]
                    .filter(Boolean)
                    .some(field => field!.toLowerCase().includes(term))
            );
        }

        return list;
    }, [users, roleFilter, search]);

    const handleDelete = (user: User) => {
        if (window.confirm(`Удалить пользователя «${user.name}»?`)) {
            onDeleteUser(user.id);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <UsersSettingsIcon className="w-6 h-6 text-cyan-500" />
                        Пользователи
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">Все пользователи системы: клиенты, сотрудники, админы</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={() => onAddUser('client')}
                        className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                    >
                        + Клиент
                    </button>
                    <button
                        type="button"
                        onClick={() => onAddUser('employee')}
                        className="rounded-xl bg-slate-200 dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                    >
                        + Сотрудник
                    </button>
                    <button
                        type="button"
                        onClick={() => onAddUser('admin')}
                        className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black shadow hover:bg-cyan-400 transition-colors"
                    >
                        + Админ
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Всего пользователей</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Администраторы</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.admins}</p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs uppercase text-slate-500 dark:text-slate-400">Сотрудники</p>
                    <p className="mt-2 text-3xl font-bold text-slate-900 dark:text-white">{stats.employees}</p>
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
                            placeholder="Имя, email, телефон"
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-slate-500 dark:text-slate-400">Роль</label>
                        <select
                            value={roleFilter}
                            onChange={e => setRoleFilter(e.target.value as UserRole | 'all')}
                            className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm"
                        >
                            <option value="all">Все</option>
                            <option value="admin">Администратор</option>
                            <option value="employee">Сотрудник</option>
                            <option value="client">Клиент</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                    {filteredUsers.length === 0 ? (
                        <div className="py-16 text-center text-slate-500 dark:text-slate-400">Пользователи не найдены</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full text-sm">
                                <thead className="bg-slate-50 dark:bg-slate-800/60 text-left uppercase text-xs font-semibold text-slate-500 dark:text-slate-400">
                                    <tr>
                                        <th className="px-4 py-3">Имя</th>
                                        <th className="px-4 py-3">Роль</th>
                                        <th className="px-4 py-3">Email</th>
                                        <th className="px-4 py-3">Телефон</th>
                                        <th className="px-4 py-3">Должность</th>
                                        <th className="px-4 py-3 text-center">Действия</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {filteredUsers.map(user => (
                                        <tr key={user.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-slate-900 dark:text-white">{user.name}</div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{ROLE_LABELS[user.role]}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{user.email}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{user.phone || '—'}</td>
                                            <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{user.position || '—'}</td>
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap gap-2 justify-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => onEditUser(user)}
                                                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                                    >
                                                        Редактировать
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(user)}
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


