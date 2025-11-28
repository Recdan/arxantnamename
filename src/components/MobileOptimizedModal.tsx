/**
 * Mobile Optimized Modal
 * Оптимизированное модальное окно для мобильных устройств
 */

import React, { useEffect } from 'react';
import { XIcon } from './Icons';

interface MobileOptimizedModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';
}

export const MobileOptimizedModal: React.FC<MobileOptimizedModalProps> = ({
    isOpen,
    onClose,
    title,
    children,
    size = 'lg'
}) => {
    if (!isOpen) return null;

    // Блокируем скролл body когда модальное окно открыто
    useEffect(() => {
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    // Закрытие по Escape
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        if (isOpen) {
            document.addEventListener('keydown', handleEscape);
        }
        return () => {
            document.removeEventListener('keydown', handleEscape);
        };
    }, [isOpen, onClose]);

    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        fullscreen: 'max-w-full h-full rounded-none'
    };

    return (
        <div 
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] backdrop-blur-sm p-0 sm:p-2 md:p-4"
            onClick={onClose}
        >
            <div 
                className={`bg-white dark:bg-[#161b22] border border-slate-200 dark:border-[#30363d] rounded-lg sm:rounded-xl w-full h-full sm:h-auto sm:max-h-[95vh] ${sizeClasses[size]} shadow-2xl flex flex-col ${
                    size === 'fullscreen' ? 'sm:rounded-none' : ''
                }`}
                onClick={e => e.stopPropagation()}
            >
                {/* Header - фиксированный */}
                <div className="flex-shrink-0 flex justify-between items-center p-4 sm:p-6 border-b border-slate-200 dark:border-slate-800">
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white pr-2 flex-1">
                        {title}
                    </h3>
                    <button 
                        onClick={onClose}
                        className="flex-shrink-0 p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                        aria-label="Закрыть"
                    >
                        <XIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>

                {/* Content - прокручиваемый */}
                <div className="flex-grow overflow-y-auto p-4 sm:p-6 min-h-0">
                    {children}
                </div>
            </div>
        </div>
    );
};

