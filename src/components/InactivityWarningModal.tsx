/**
 * InactivityWarningModal
 * Модальное окно с предупреждением о неактивности пользователя
 */

import React, { useState, useEffect } from 'react';
import { Modal } from './Modal';
import { logger } from '../services/Logger';

interface InactivityWarningModalProps {
    /**
     * Оставшееся время до автоматического logout (в миллисекундах)
     */
    remainingTime: number;
    
    /**
     * Callback при нажатии "Продолжить работу"
     */
    onContinue: () => void;
    
    /**
     * Callback при нажатии "Выйти"
     */
    onLogout: () => void;
}

/**
 * Форматирование времени в читаемый формат
 */
function formatTime(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    
    if (minutes > 0) {
        return `${minutes} мин ${seconds} сек`;
    }
    return `${seconds} сек`;
}

export const InactivityWarningModal: React.FC<InactivityWarningModalProps> = React.memo(({
    remainingTime,
    onContinue,
    onLogout
}) => {
    const [displayTime, setDisplayTime] = useState(remainingTime);

    // Обновляем отображаемое время каждую секунду
    useEffect(() => {
        setDisplayTime(remainingTime);
        
        const interval = setInterval(() => {
            setDisplayTime(prev => {
                const newTime = prev - 1000;
                return newTime > 0 ? newTime : 0;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, [remainingTime]);

    const handleContinue = () => {
        logger.info('Пользователь продолжил работу после предупреждения о неактивности', 'InactivityWarningModal');
        onContinue();
    };

    const handleLogout = () => {
        logger.info('Пользователь выбрал выход после предупреждения о неактивности', 'InactivityWarningModal');
        onLogout();
    };

    return (
        <Modal isOpen={true} onClose={handleContinue} title="Предупреждение о неактивности">
            <div className="p-6">
                <div className="mb-4">
                    <div className="flex items-center justify-center mb-4">
                        <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center">
                            <svg
                                className="w-8 h-8 text-yellow-600"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2}
                                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                />
                            </svg>
                        </div>
                    </div>
                    <h3 className="text-lg font-semibold text-gray-900 text-center mb-2">
                        Вы неактивны
                    </h3>
                    <p className="text-gray-600 text-center mb-4">
                        Из-за неактивности вы будете автоматически выйдены из системы через:
                    </p>
                    <div className="text-center mb-6">
                        <div className="inline-block bg-yellow-50 border-2 border-yellow-300 rounded-lg px-6 py-3">
                            <span className="text-3xl font-bold text-yellow-700">
                                {formatTime(displayTime)}
                            </span>
                        </div>
                    </div>
                    <p className="text-sm text-gray-500 text-center mb-6">
                        Нажмите "Продолжить работу", чтобы остаться в системе, или "Выйти", чтобы выйти сейчас.
                    </p>
                </div>
                <div className="flex gap-3">
                    <button
                        onClick={handleContinue}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                        Продолжить работу
                    </button>
                    <button
                        onClick={handleLogout}
                        className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-800 font-medium py-2 px-4 rounded-lg transition-colors"
                    >
                        Выйти
                    </button>
                </div>
            </div>
        </Modal>
    );
});

InactivityWarningModal.displayName = 'InactivityWarningModal';

