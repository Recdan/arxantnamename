import React from 'react';
import type { Notification, WorkOrder, InventoryItem } from '../../../types';

type NotificationsViewProps = {
    notifications: Notification[];
    workOrders: WorkOrder[];
    inventory: InventoryItem[];
    onEditWorkOrder: (order: WorkOrder) => void;
    onEditInventoryItem: (item: InventoryItem) => void;
    onSetActiveView: (view: string) => void;
    onMarkAsRead: (id: number) => Promise<void> | void;
    onMarkAllAsRead: () => Promise<void> | void;
    onDelete: (id: number) => Promise<void> | void;
};

const NotificationIcon: React.FC<{ type: Notification['type'] }> = ({ type }) => {
    const normalized = type.toUpperCase();
    const baseClass = 'w-10 h-10 rounded-full flex items-center justify-center';
    switch (normalized) {
        case 'NEW_APPLICATION':
            return (
                <div className={`${baseClass} bg-blue-500/20`}>
                    <svg className="h-5 w-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
            );
        case 'ORDER_STATUS_CHANGED':
            return (
                <div className={`${baseClass} bg-cyan-500/20`}>
                    <svg className="h-5 w-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                </div>
            );
        case 'NEW_PRODUCT_FROM_API':
            return (
                <div className={`${baseClass} bg-emerald-500/20`}>
                    <svg className="h-5 w-5 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                    </svg>
                </div>
            );
        default:
            return (
                <div className={`${baseClass} bg-slate-500/20`}>
                    <svg className="h-5 w-5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
            );
    }
};

export const NotificationsView: React.FC<NotificationsViewProps> = ({
    notifications,
    workOrders,
    inventory,
    onEditWorkOrder,
    onEditInventoryItem,
    onSetActiveView,
    onMarkAsRead,
    onMarkAllAsRead,
    onDelete,
}) => {
    const unreadCount = notifications.filter(notification => !notification.isRead).length;
    const sortedNotifications = [...notifications].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    const handleNotificationClick = (notification: Notification) => {
        onMarkAsRead(notification.id);
        if (notification.relatedType === 'application' && notification.relatedId) {
            onSetActiveView('applications');
        } else if (notification.relatedType === 'work_order' && notification.relatedId) {
            const order = workOrders.find(item => item.id === notification.relatedId);
            if (order) {
                onSetActiveView('work_orders');
                onEditWorkOrder(order);
            }
        } else if (notification.relatedType === 'inventory_item' && notification.relatedId) {
            const inventoryItem = inventory.find(item => item.id === notification.relatedId);
            if (inventoryItem) {
                onSetActiveView('inventory');
                onEditInventoryItem(inventoryItem);
            }
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Уведомления</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        {unreadCount > 0 ? `${unreadCount} непрочитанных` : 'Все уведомления прочитаны'}
                    </p>
                </div>
                {unreadCount > 0 && (
                    <button
                        type="button"
                        onClick={onMarkAllAsRead}
                        className="inline-flex items-center gap-2 rounded-md bg-cyan-500 px-4 py-2 font-semibold text-black transition hover:bg-cyan-400"
                    >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        Отметить все как прочитанные
                    </button>
                )}
            </div>

            {sortedNotifications.length ? (
                <div className="space-y-4">
                    {sortedNotifications.map(notification => (
                        <div
                            key={notification.id}
                            onClick={() => handleNotificationClick(notification)}
                            className={`cursor-pointer rounded-2xl border p-4 shadow-sm transition hover:shadow-md ${
                                notification.isRead
                                    ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                                    : 'border-cyan-400 bg-cyan-50 dark:border-cyan-500/30 dark:bg-cyan-950/20'
                            }`}
                        >
                            <div className="flex items-start gap-4">
                                <NotificationIcon type={notification.type} />
                                <div className="flex-1">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p
                                                className={`text-base font-semibold ${
                                                    notification.isRead
                                                        ? 'text-slate-700 dark:text-slate-300'
                                                        : 'text-slate-900 dark:text-white'
                                                }`}
                                            >
                                                {notification.title}
                                            </p>
                                            <p
                                                className={`mt-1 text-sm ${
                                                    notification.isRead
                                                        ? 'text-slate-600 dark:text-slate-400'
                                                        : 'text-slate-700 dark:text-slate-200'
                                                }`}
                                            >
                                                {notification.message}
                                            </p>
                                        </div>
                                        {!notification.isRead && (
                                            <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-500"></span>
                                        )}
                                    </div>
                                    <div className="mt-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                                        <span>
                                            {new Date(notification.createdAt).toLocaleString('ru-RU', {
                                                day: '2-digit',
                                                month: '2-digit',
                                                year: 'numeric',
                                                hour: '2-digit',
                                                minute: '2-digit',
                                            })}
                                        </span>
                                        <button
                                            type="button"
                                            onClick={event => {
                                                event.stopPropagation();
                                                onDelete(notification.id);
                                            }}
                                            className="rounded p-1 text-red-500 hover:text-red-600 dark:hover:text-red-400"
                                        >
                                            ✕
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-12 text-center text-slate-500 dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                    Уведомлений нет
                </div>
            )}
        </div>
    );
};

