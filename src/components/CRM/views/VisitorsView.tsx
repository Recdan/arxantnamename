import React, { useEffect, useMemo, useState } from 'react';
import { VisitorTrackingService, type VisitorSession, type VisitorStats } from '../../../services/VisitorTrackingService';
import { type User } from '../../../types';

type VisitorsViewProps = {
    currentUser?: User | null;
    users: User[];
};

const formatDuration = (minutes: number) => {
    if (minutes < 1) return 'меньше минуты';
    if (minutes < 60) return `${Math.round(minutes)} мин`;
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return mins > 0 ? `${hours} ч ${mins} мин` : `${hours} ч`;
};

const formatTimeAgo = (isoDate: string) => {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMinutes = Math.floor((now.getTime() - date.getTime()) / 60000);
    if (diffMinutes < 1) return 'только что';
    if (diffMinutes < 60) return `${diffMinutes} мин назад`;
    const hours = Math.floor(diffMinutes / 60);
    if (hours < 24) return `${hours} ч назад`;
    const days = Math.floor(hours / 24);
    return `${days} дн назад`;
};

const getPageName = (page?: string) => {
    if (!page || page === '/') return 'Главная страница';
    if (page.includes('crm') || page.includes('admin')) return 'CRM система';
    if (page.includes('client')) return 'Личный кабинет';
    return page;
};

export const VisitorsView: React.FC<VisitorsViewProps> = ({ currentUser, users }) => {
    const [stats, setStats] = useState<VisitorStats | null>(null);
    const [onlineUsers, setOnlineUsers] = useState<VisitorSession[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const crmUsersCount = useMemo(
        () => (stats?.onlineCrmUsers ?? onlineUsers.filter(s => s.isCrmUser).length),
        [stats, onlineUsers],
    );
    const clientUsersCount = useMemo(
        () => (stats?.onlineClients ?? onlineUsers.filter(s => s.userId && !s.isCrmUser).length),
        [stats, onlineUsers],
    );
    const guestUsersCount = useMemo(
        () => (stats?.onlineGuests ?? onlineUsers.filter(s => !s.userId && s.isSiteVisitor).length),
        [stats, onlineUsers],
    );
    const siteVisitorsCount = useMemo(
        () => (stats?.onlineSiteVisitors ?? onlineUsers.filter(s => s.isSiteVisitor && !s.isCrmUser).length),
        [stats, onlineUsers],
    );

    const potentialClients = useMemo(
        () =>
            onlineUsers.filter(
                session =>
                    !session.userId &&
                    session.isSiteVisitor &&
                    (session.currentPage === '/' || session.currentPage === '' || session.entryPage === '/'),
            ),
        [onlineUsers],
    );

    useEffect(() => {
        let isMounted = true;
        let interval: ReturnType<typeof setInterval> | null = null;

        const loadData = async () => {
            try {
                await VisitorTrackingService.updateActivity(Boolean(currentUser));
                const [loadedStats, loadedOnline] = await Promise.all([
                    VisitorTrackingService.getStats(),
                    VisitorTrackingService.getAllOnlineUsers(),
                ]);
                if (!isMounted) return;
                setStats(loadedStats);
                setOnlineUsers(loadedOnline);
                setIsLoading(false);
            } catch (error) {
                console.error('Ошибка загрузки статистики посетителей:', error);
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadData();
        interval = setInterval(loadData, 5000);

        return () => {
            isMounted = false;
            if (interval) clearInterval(interval);
        };
    }, [currentUser]);

    const getUserDisplayName = (session: VisitorSession) => {
        if (session.userName) return session.userName;
        if (session.userId) {
            const knownUser = users.find(u => u.id === session.userId);
            if (knownUser) return knownUser.name;
            return `Пользователь #${session.userId}`;
        }
        return 'Гость';
    };

    const onlineSkeleton = (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
                <div
                    key={i}
                    className="h-28 rounded-xl bg-gradient-to-br from-slate-200 to-slate-300 dark:from-slate-700 dark:to-slate-800 animate-pulse"
                />
            ))}
        </div>
    );

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Онлайн пользователи и статистика</h2>
                    <p className="text-slate-500 dark:text-slate-400">Живая аналитика CRM и посетителей сайта</p>
                </div>
            </div>

            {isLoading && !stats ? (
                onlineSkeleton
            ) : stats ? (
                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 p-6 text-white shadow-lg">
                            <p className="text-sm opacity-80">Онлайн сейчас</p>
                            <p className="text-3xl font-bold">{stats.onlineUsers ?? 0}</p>
                            <p className="text-xs opacity-70 mt-1">активных пользователей</p>
                        </div>
                        <div className="rounded-xl bg-gradient-to-br from-green-500 to-emerald-600 p-6 text-white shadow-lg">
                            <p className="text-sm opacity-80">Визитов сегодня</p>
                            <p className="text-3xl font-bold">{stats.todayVisits ?? 0}</p>
                            <p className="text-xs opacity-70 mt-1">за сутки</p>
                        </div>
                        <div className="rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 p-6 text-white shadow-lg">
                            <p className="text-sm opacity-80">Всего визитов</p>
                            <p className="text-3xl font-bold">{stats.totalVisits ?? 0}</p>
                            <p className="text-xs opacity-70 mt-1">накопительно</p>
                        </div>
                        <div className="rounded-xl bg-gradient-to-br from-orange-500 to-red-600 p-6 text-white shadow-lg">
                            <p className="text-sm opacity-80">Уникальных посетителей</p>
                            <p className="text-3xl font-bold">{stats.uniqueVisitors ?? 0}</p>
                            <p className="text-xs opacity-70 mt-1">за всё время</p>
                        </div>
                    </div>

                    {potentialClients.length > 0 && (
                        <div className="rounded-xl border-2 border-cyan-500/40 bg-gradient-to-br from-cyan-50 to-blue-50 p-6 dark:border-cyan-400/40 dark:from-cyan-950/20 dark:to-blue-950/20">
                            <div className="flex items-center gap-3 mb-4">
                                <span className="rounded-full bg-cyan-500/20 p-2 text-cyan-600 dark:text-cyan-300">🎯</span>
                                <div>
                                    <p className="text-lg font-bold text-slate-900 dark:text-white">
                                        Потенциальные клиенты на сайте
                                    </p>
                                    <p className="text-sm text-slate-500 dark:text-slate-400">
                                        Посетители, которые сейчас находятся на главной странице
                                    </p>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="rounded-lg border border-cyan-200 bg-white p-4 dark:border-cyan-800 dark:bg-slate-900">
                                    <p className="text-xs font-medium text-cyan-600 dark:text-cyan-300 uppercase tracking-wide">
                                        Сейчас на главной
                                    </p>
                                    <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-300">{potentialClients.length}</p>
                                </div>
                                <div className="rounded-lg border border-cyan-200 bg-white p-4 dark:border-cyan-800 dark:bg-slate-900">
                                    <p className="text-xs font-medium text-cyan-600 dark:text-cyan-300 uppercase tracking-wide">
                                        Всего посетителей сайта
                                    </p>
                                    <p className="text-2xl font-bold text-cyan-600 dark:text-cyan-300">{siteVisitorsCount}</p>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            ) : null}

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <h3 className="mb-2 flex items-center gap-2 text-xl font-bold text-slate-900 dark:text-white">
                        <span className="h-3 w-3 animate-pulse rounded-full bg-green-500" /> Онлайн пользователи ({onlineUsers.length})
                    </h3>
                    <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
                        CRM сотрудники, авторизованные клиенты и посетители сайта
                    </p>

                    <div className="mb-4 grid grid-cols-2 gap-2 text-sm">
                        <div className="rounded-lg border border-purple-300 bg-purple-50 p-3 text-purple-700 dark:border-purple-700 dark:bg-purple-950/20 dark:text-purple-300">
                            CRM: <span className="font-bold">{crmUsersCount}</span>
                        </div>
                        <div className="rounded-lg border border-cyan-300 bg-cyan-50 p-3 text-cyan-700 dark:border-cyan-700 dark:bg-cyan-950/20 dark:text-cyan-300">
                            ЛК клиентов: <span className="font-bold">{clientUsersCount}</span>
                        </div>
                        <div className="rounded-lg border border-blue-300 bg-blue-50 p-3 text-blue-700 dark:border-blue-700 dark:bg-blue-950/20 dark:text-blue-300">
                            Гости: <span className="font-bold">{guestUsersCount}</span>
                        </div>
                        <div className="rounded-lg border border-green-300 bg-green-50 p-3 text-green-700 dark:border-green-700 dark:bg-green-950/20 dark:text-green-300">
                            Посетители сайта: <span className="font-bold">{siteVisitorsCount}</span>
                        </div>
                    </div>

                    <div className="max-h-96 space-y-3 overflow-y-auto">
                        {onlineUsers.length === 0 && (
                            <div className="py-8 text-center text-slate-500 dark:text-slate-400">Нет активных пользователей</div>
                        )}
                        {onlineUsers.map(session => {
                            const isGuest = !session.userId;
                            const isCrmUser = Boolean(session.isCrmUser);
                            const isClient = session.isSiteVisitor && !isCrmUser && Boolean(session.userId);
                            const isPotential = isGuest && session.isSiteVisitor && getPageName(session.currentPage) === 'Главная страница';

                            const badge =
                                (isCrmUser && (
                                    <span className="rounded-full bg-gradient-to-r from-purple-600 to-purple-700 px-2 py-0.5 text-xs font-semibold text-white shadow">
                                        CRM
                                    </span>
                                )) ||
                                (isClient && (
                                    <span className="rounded-full bg-gradient-to-r from-cyan-600 to-cyan-700 px-2 py-0.5 text-xs font-semibold text-white shadow">
                                        ЛК клиента
                                    </span>
                                )) ||
                                (isPotential && (
                                    <span className="rounded-full bg-gradient-to-r from-green-600 to-green-700 px-2 py-0.5 text-xs font-semibold text-white shadow">
                                        🎯 Потенциальный
                                    </span>
                                )) ||
                                (isGuest && (
                                    <span className="rounded-full bg-gradient-to-r from-blue-600 to-blue-700 px-2 py-0.5 text-xs font-semibold text-white shadow">
                                        Гость
                                    </span>
                                ));

                            return (
                                <div
                                    key={session.id}
                                    className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <div className="mb-2 flex items-start justify-between gap-3">
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-white">{getUserDisplayName(session)}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">{getPageName(session.currentPage)}</p>
                                        </div>
                                        {badge}
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
                                        <div>
                                            <span className="font-semibold">Просмотров:</span> {session.pageViews}
                                        </div>
                                        <div>
                                            <span className="font-semibold">Активность:</span> {formatTimeAgo(session.lastActivity)}
                                        </div>
                                        <div className="col-span-2">
                                            <span className="font-semibold">Старт:</span> {getPageName(session.entryPage)}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <h3 className="text-xl font-bold text-slate-900 dark:text-white">Популярные страницы</h3>
                    <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
                        {stats?.topPages?.length ? (
                            stats.topPages.map((page, index) => (
                                <div
                                    key={page.page}
                                    className="rounded-lg border border-slate-200 bg-slate-100 p-4 dark:border-slate-700 dark:bg-slate-800"
                                >
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <p className="font-semibold text-slate-900 dark:text-white">
                                                {page.page === '/' ? 'Главная' : page.page}
                                            </p>
                                            <p className="text-sm text-slate-500 dark:text-slate-400">
                                                {page.views} просмотр{page.views > 1 ? (page.views < 5 ? 'а' : 'ов') : ''}
                                            </p>
                                        </div>
                                        <span className="text-2xl font-bold text-cyan-500">#{index + 1}</span>
                                    </div>
                                    <div className="mt-2 h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700">
                                        <div
                                            className="h-2 rounded-full bg-cyan-500"
                                            style={{
                                                width: `${Math.min(
                                                    100,
                                                    (page.views / (stats.topPages[0]?.views || 1)) * 100,
                                                )}%`,
                                            }}
                                        />
                                    </div>
                                </div>
                            ))
                        ) : (
                            <div className="py-8 text-center text-slate-500 dark:text-slate-400">Нет данных о посещениях</div>
                        )}
                    </div>
                </div>
            </div>

            {stats && (
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    <h3 className="mb-4 text-xl font-bold text-slate-900 dark:text-white">Дополнительная статистика</h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-slate-100 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <p className="text-sm text-slate-600 dark:text-slate-400">Средняя длительность сессии</p>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">
                                {formatDuration(stats.averageSessionDuration || 0)}
                            </p>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-100 p-4 dark:border-slate-700 dark:bg-slate-800">
                            <p className="text-sm text-slate-600 dark:text-slate-400">Всего уникальных посетителей</p>
                            <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.uniqueVisitors}</p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

