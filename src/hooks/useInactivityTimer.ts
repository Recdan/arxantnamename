/**
 * useInactivityTimer
 * Хук для отслеживания неактивности пользователя и автоматического logout
 */

import { useEffect, useRef, useCallback } from 'react';
import { logger } from '../services/Logger';

export interface InactivityTimerOptions {
    /**
     * Время неактивности в миллисекундах перед автоматическим logout
     * По умолчанию: 30 минут
     */
    timeout?: number;
    
    /**
     * Время до logout для показа предупреждения (в миллисекундах)
     * По умолчанию: 2 минуты
     */
    warningTime?: number;
    
    /**
     * События, которые считаются активностью
     * По умолчанию: все основные события пользователя
     */
    events?: string[];
    
    /**
     * Callback при показе предупреждения
     */
    onWarning?: (remainingTime: number) => void;
    
    /**
     * Callback при logout из-за неактивности
     */
    onLogout?: () => void;
    
    /**
     * Включить/выключить таймер
     * По умолчанию: true
     */
    enabled?: boolean;
}

const DEFAULT_TIMEOUT = 30 * 60 * 1000; // 30 минут
const DEFAULT_WARNING_TIME = 2 * 60 * 1000; // 2 минуты
const DEFAULT_EVENTS = [
    'mousedown',
    'mousemove',
    'keypress',
    'scroll',
    'touchstart',
    'click',
    'keydown'
];

/**
 * Хук для отслеживания неактивности пользователя
 */
export function useInactivityTimer(options: InactivityTimerOptions = {}) {
    const {
        timeout = DEFAULT_TIMEOUT,
        warningTime = DEFAULT_WARNING_TIME,
        events = DEFAULT_EVENTS,
        onWarning,
        onLogout,
        enabled = true
    } = options;

    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const warningTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastActivityRef = useRef<number>(Date.now());
    const isWarningShownRef = useRef<boolean>(false);

    /**
     * Сброс таймера неактивности
     */
    const resetTimer = useCallback(() => {
        if (!enabled) return;

        const now = Date.now();
        lastActivityRef.current = now;
        isWarningShownRef.current = false;

        // Очищаем существующие таймеры
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        if (warningTimeoutRef.current) {
            clearTimeout(warningTimeoutRef.current);
            warningTimeoutRef.current = null;
        }

        // Устанавливаем таймер для предупреждения
        const warningTimeout = timeout - warningTime;
        if (warningTimeout > 0) {
            warningTimeoutRef.current = setTimeout(() => {
                if (onWarning) {
                    isWarningShownRef.current = true;
                    onWarning(warningTime);
                }
            }, warningTimeout);
        }

        // Устанавливаем таймер для logout
        timeoutRef.current = setTimeout(() => {
            logger.info('Автоматический logout из-за неактивности', 'useInactivityTimer');
            if (onLogout) {
                onLogout();
            }
        }, timeout);
    }, [enabled, timeout, warningTime, onWarning, onLogout]);

    /**
     * Обработчик активности пользователя
     */
    const handleActivity = useCallback(() => {
        if (!enabled) return;

        const now = Date.now();
        const timeSinceLastActivity = now - lastActivityRef.current;

        // Обновляем таймер только если прошло достаточно времени (минимум 1 секунда)
        // Это предотвращает слишком частые обновления при быстрых действиях
        if (timeSinceLastActivity >= 1000) {
            resetTimer();
        }
    }, [enabled, resetTimer]);

    /**
     * Принудительный сброс таймера (можно вызвать извне)
     */
    const reset = useCallback(() => {
        resetTimer();
    }, [resetTimer]);

    /**
     * Остановка таймера
     */
    const stop = useCallback(() => {
        if (timeoutRef.current) {
            clearTimeout(timeoutRef.current);
            timeoutRef.current = null;
        }
        if (warningTimeoutRef.current) {
            clearTimeout(warningTimeoutRef.current);
            warningTimeoutRef.current = null;
        }
        isWarningShownRef.current = false;
    }, []);

    // Установка слушателей событий
    useEffect(() => {
        if (!enabled) {
            stop();
            return;
        }

        // Добавляем слушатели для всех указанных событий
        events.forEach(event => {
            window.addEventListener(event, handleActivity, { passive: true });
        });

        // Инициализируем таймер
        resetTimer();

        // Очистка при размонтировании
        return () => {
            events.forEach(event => {
                window.removeEventListener(event, handleActivity);
            });
            stop();
        };
    }, [enabled, events, handleActivity, resetTimer, stop]);

    return {
        reset,
        stop,
        isWarningShown: isWarningShownRef.current
    };
}

