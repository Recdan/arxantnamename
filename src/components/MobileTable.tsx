/**
 * Mobile Table Component
 * Адаптивная таблица для мобильных устройств
 * На мобильных отображается как карточки, на десктопе - как таблица
 */

import React from 'react';

interface Column<T> {
    key: string;
    label: string;
    render?: (item: T) => React.ReactNode;
    mobilePriority?: number; // Приоритет отображения на мобильных (1-5, где 1 - самый важный)
    mobileLabel?: string; // Короткая метка для мобильных
}

interface MobileTableProps<T> {
    data: T[];
    columns: Column<T>[];
    onEdit?: (item: T) => void;
    onDelete?: (id: number) => void;
    onPrint?: (item: T) => void;
    onPayment?: (item: T) => void;
    getItemId: (item: T) => number;
    emptyMessage?: string;
}

export function MobileTable<T extends { id?: number }>({
    data,
    columns,
    onEdit,
    onDelete,
    onPrint,
    onPayment,
    getItemId,
    emptyMessage = 'Нет данных'
}: MobileTableProps<T>) {
    // Сортируем колонки по приоритету для мобильных
    const sortedColumns = [...columns].sort((a, b) => {
        const priorityA = a.mobilePriority ?? 999;
        const priorityB = b.mobilePriority ?? 999;
        return priorityA - priorityB;
    });

    // Основные колонки для мобильных (первые 2-3)
    const primaryColumns = sortedColumns.slice(0, 3);
    const secondaryColumns = sortedColumns.slice(3);

    if (data.length === 0) {
        return (
            <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                {emptyMessage}
            </div>
        );
    }

    return (
        <>
            {/* Десктопная версия (скрыта на мобильных) */}
            <div className="hidden md:block bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            {columns.map(col => (
                                <th 
                                    key={col.key} 
                                    className="p-3 md:p-4 text-sm md:text-base font-semibold text-slate-900 dark:text-white"
                                >
                                    {col.label}
                                </th>
                            ))}
                            {(onEdit || onDelete || onPrint || onPayment) && (
                                <th className="p-3 md:p-4 text-sm md:text-base font-semibold text-slate-900 dark:text-white text-center">
                                    Действия
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {data.map(item => (
                            <tr 
                                key={getItemId(item)} 
                                className="border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            >
                                {columns.map(col => (
                                    <td 
                                        key={`${getItemId(item)}-${col.key}`} 
                                        className="p-3 md:p-4 text-sm md:text-base text-slate-700 dark:text-slate-300"
                                    >
                                        {col.render ? col.render(item) : (item as any)[col.key]}
                                    </td>
                                ))}
                                {(onEdit || onDelete || onPrint || onPayment) && (
                                    <td className="p-3 md:p-4">
                                        <div className="flex justify-center items-center gap-2 md:gap-4">
                                            {onPayment && (
                                                <button 
                                                    onClick={() => onPayment(item)} 
                                                    className="text-slate-500 hover:text-emerald-500 dark:hover:text-emerald-400 transition-colors" 
                                                    title="Платежи"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                                                    </svg>
                                                </button>
                                            )}
                                            {onPrint && (
                                                <button 
                                                    onClick={() => onPrint(item)} 
                                                    className="text-slate-500 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors"
                                                    title="Печать"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                                                    </svg>
                                                </button>
                                            )}
                                            {onEdit && (
                                                <button 
                                                    onClick={() => onEdit(item)} 
                                                    className="text-slate-500 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors"
                                                    title="Редактировать"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                    </svg>
                                                </button>
                                            )}
                                            {onDelete && (
                                                <button 
                                                    onClick={() => onDelete(getItemId(item))} 
                                                    className="text-slate-500 hover:text-red-500 transition-colors"
                                                    title="Удалить"
                                                >
                                                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                    </svg>
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Мобильная версия (скрыта на десктопе) */}
            <div className="md:hidden space-y-3">
                {data.map(item => (
                    <div 
                        key={getItemId(item)}
                        className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-4 shadow-sm"
                    >
                        {/* Основная информация */}
                        <div className="space-y-2 mb-3">
                            {primaryColumns.map(col => (
                                <div key={col.key} className="flex justify-between items-start">
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                        {col.mobileLabel || col.label}:
                                    </span>
                                    <span className="text-sm font-medium text-slate-900 dark:text-white text-right flex-1 ml-2">
                                        {col.render ? col.render(item) : (item as any)[col.key]}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {/* Дополнительная информация (раскрывается по клику) */}
                        {secondaryColumns.length > 0 && (
                            <details className="mt-3">
                                <summary className="text-xs text-slate-500 dark:text-slate-400 cursor-pointer hover:text-slate-700 dark:hover:text-slate-300">
                                    Подробнее
                                </summary>
                                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2">
                                    {secondaryColumns.map(col => (
                                        <div key={col.key} className="flex justify-between items-start">
                                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                                                {col.mobileLabel || col.label}:
                                            </span>
                                            <span className="text-sm text-slate-700 dark:text-slate-300 text-right flex-1 ml-2">
                                                {col.render ? col.render(item) : (item as any)[col.key]}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </details>
                        )}

                        {/* Действия */}
                        {(onEdit || onDelete || onPrint || onPayment) && (
                            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-700 flex justify-center gap-3">
                                {onPayment && (
                                    <button 
                                        onClick={() => onPayment(item)} 
                                        className="flex-1 px-3 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold rounded-lg transition-colors"
                                    >
                                        Платежи
                                    </button>
                                )}
                                {onPrint && (
                                    <button 
                                        onClick={() => onPrint(item)} 
                                        className="flex-1 px-3 py-2 bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-semibold rounded-lg transition-colors"
                                    >
                                        Печать
                                    </button>
                                )}
                                {onEdit && (
                                    <button 
                                        onClick={() => onEdit(item)} 
                                        className="flex-1 px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white text-xs font-semibold rounded-lg transition-colors"
                                    >
                                        Редактировать
                                    </button>
                                )}
                                {onDelete && (
                                    <button 
                                        onClick={() => onDelete(getItemId(item))} 
                                        className="flex-1 px-3 py-2 bg-red-500 hover:bg-red-600 text-white text-xs font-semibold rounded-lg transition-colors"
                                    >
                                        Удалить
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </>
    );
}

