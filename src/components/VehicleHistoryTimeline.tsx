// ============================================
// VehicleHistoryTimeline - Таймлайн истории транспортного средства
// ============================================

import React from 'react';
import type { VehicleHistory, HistoryEvent } from '../services/VehicleHistoryService';

interface VehicleHistoryTimelineProps {
    history: VehicleHistory;
    onEventClick?: (event: HistoryEvent) => void;
}

export const VehicleHistoryTimeline: React.FC<VehicleHistoryTimelineProps> = ({ 
    history, 
    onEventClick 
}) => {
    const getEventIcon = (type: HistoryEvent['type']) => {
        switch (type) {
            case 'work_order':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                );
            case 'appointment':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                );
            case 'service':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                );
            case 'part_replacement':
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                    </svg>
                );
            default:
                return (
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
        }
    };

    const getStatusColor = (status: string) => {
        const statusMap: Record<string, string> = {
            'Завершено': 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30',
            'В работе': 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 border-cyan-500/30',
            'confirmed': 'bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/30',
            'completed': 'bg-green-500/20 text-green-600 dark:text-green-400 border-green-500/30',
            'cancelled': 'bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30',
            'pending_confirmation': 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-400 border-yellow-500/30',
        };
        return statusMap[status] || 'bg-slate-500/20 text-slate-600 dark:text-slate-300 border-slate-500/30';
    };

    return (
        <div className="space-y-8">
            {/* Статистика */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Всего заказов</div>
                    <div className="text-2xl font-black text-slate-900 dark:text-white">
                        {history.statistics.totalOrders}
                    </div>
                </div>
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Потрачено</div>
                    <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                        {history.statistics.totalSpent.toLocaleString('ru-RU')} ₽
                    </div>
                </div>
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Услуг</div>
                    <div className="text-2xl font-black text-blue-600 dark:text-blue-400">
                        {history.statistics.totalServices}
                    </div>
                </div>
                <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 rounded-xl">
                    <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Запчастей</div>
                    <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
                        {history.statistics.totalPartsReplaced}
                    </div>
                </div>
            </div>

            {/* Таймлайн */}
            <div className="relative">
                {/* Вертикальная линия */}
                <div className="absolute left-8 top-0 bottom-0 w-0.5 bg-gradient-to-b from-cyan-500 via-cyan-400 to-transparent"></div>

                {/* События */}
                <div className="space-y-6">
                    {history.timeline.map((event, index) => (
                        <div
                            key={event.id}
                            onClick={() => onEventClick?.(event)}
                            className={`relative flex items-start gap-6 group ${
                                onEventClick ? 'cursor-pointer' : ''
                            }`}
                        >
                            {/* Иконка на линии */}
                            <div className={`relative z-10 flex items-center justify-center w-16 h-16 rounded-full border-2 transition-all ${
                                event.type === 'work_order' ? 'bg-blue-500 border-blue-500 text-white' :
                                event.type === 'appointment' ? 'bg-yellow-500 border-yellow-500 text-white' :
                                event.type === 'service' ? 'bg-cyan-500 border-cyan-500 text-white' :
                                'bg-purple-500 border-purple-500 text-white'
                            } ${onEventClick ? 'group-hover:scale-110' : ''}`}>
                                {getEventIcon(event.type)}
                            </div>

                            {/* Содержимое события */}
                            <div className="flex-1 bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-lg hover:shadow-xl transition-all">
                                <div className="flex items-start justify-between mb-3">
                                    <div className="flex-1">
                                        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                                            {event.title}
                                        </h3>
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {new Date(event.date).toLocaleDateString('ru-RU', {
                                                day: 'numeric',
                                                month: 'long',
                                                year: 'numeric',
                                                hour: event.type === 'appointment' ? '2-digit' : undefined,
                                                minute: event.type === 'appointment' ? '2-digit' : undefined
                                            })}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {event.cost && (
                                            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400">
                                                {event.cost.toLocaleString('ru-RU')} ₽
                                            </span>
                                        )}
                                        <span className={`py-1 px-3 rounded-full text-xs font-bold border ${getStatusColor(event.status)}`}>
                                            {event.status}
                                        </span>
                                    </div>
                                </div>
                                <p className="text-slate-700 dark:text-slate-300 mb-3">
                                    {event.description}
                                </p>
                                
                                {/* Дополнительная информация */}
                                {event.metadata && (
                                    <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-slate-200 dark:border-slate-700">
                                        {Object.entries(event.metadata).map(([key, value]) => (
                                            <span
                                                key={key}
                                                className="text-xs px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 rounded"
                                            >
                                                {key}: {String(value)}
                                            </span>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>

                {/* Если нет событий */}
                {history.timeline.length === 0 && (
                    <div className="text-center py-12 text-slate-500 dark:text-slate-400">
                        История обслуживания пуста
                    </div>
                )}
            </div>
        </div>
    );
};

