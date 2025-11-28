/**
 * Confirmation Modal
 * Модальное окно для подтверждения критических действий
 */

import React from 'react';
import { XIcon, TrashIcon, AlertTriangleIcon } from './Icons';

interface ConfirmationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
    isLoading?: boolean;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = 'Подтвердить',
    cancelText = 'Отмена',
    type = 'danger',
    isLoading = false
}) => {
    if (!isOpen) return null;

    const typeStyles = {
        danger: {
            icon: TrashIcon,
            iconColor: 'text-red-600 dark:text-red-400',
            buttonBg: 'bg-red-600 hover:bg-red-700',
            buttonText: 'text-white'
        },
        warning: {
            icon: AlertTriangleIcon,
            iconColor: 'text-yellow-600 dark:text-yellow-400',
            buttonBg: 'bg-yellow-600 hover:bg-yellow-700',
            buttonText: 'text-white'
        },
        info: {
            icon: AlertTriangleIcon,
            iconColor: 'text-blue-600 dark:text-blue-400',
            buttonBg: 'bg-blue-600 hover:bg-blue-700',
            buttonText: 'text-white'
        }
    };

    const styles = typeStyles[type];
    const Icon = styles.icon;

    const handleConfirm = () => {
        onConfirm();
    };

    const handleCancel = () => {
        if (!isLoading) {
            onClose();
        }
    };

    return (
        <div 
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[200] backdrop-blur-sm p-3 sm:p-4"
            onClick={handleCancel}
        >
            <div 
                className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-[#30363d] rounded-lg sm:rounded-xl p-4 sm:p-6 w-full max-w-md shadow-2xl"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
                    <div className={`flex-shrink-0 ${styles.iconColor}`}>
                        <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                        <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mb-2">
                            {title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 break-words">
                            {message}
                        </p>
                    </div>
                    <button
                        onClick={handleCancel}
                        disabled={isLoading}
                        className="flex-shrink-0 p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        aria-label="Закрыть"
                    >
                        <XIcon className="w-5 h-5" />
                    </button>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
                    <button
                        onClick={handleCancel}
                        disabled={isLoading}
                        className="w-full sm:w-auto px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {cancelText}
                    </button>
                    <button
                        onClick={handleConfirm}
                        disabled={isLoading}
                        className={`w-full sm:w-auto px-4 py-2.5 text-sm font-medium ${styles.buttonBg} ${styles.buttonText} rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Обработка...
                            </>
                        ) : (
                            confirmText
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
};

