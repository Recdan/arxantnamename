/**
 * Mobile Menu Component
 * Мобильное меню с выдвижной панелью
 */

import React, { useEffect } from 'react';
import { XIcon } from './Icons';

interface MobileMenuProps {
    isOpen: boolean;
    onClose: () => void;
    children: React.ReactNode;
    title?: string;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({ isOpen, onClose, children, title }) => {
    // Блокируем скролл body когда меню открыто
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => {
            document.body.style.overflow = '';
        };
    }, [isOpen]);

    return (
        <>
            {/* Overlay */}
            <div
                className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-300 lg:hidden ${
                    isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
                }`}
                onClick={onClose}
            />

            {/* Menu Panel */}
            <div
                className={`fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-white dark:bg-[#161b22] border-r border-slate-200 dark:border-slate-800 z-50 transform transition-transform duration-300 ease-in-out lg:hidden ${
                    isOpen ? 'translate-x-0' : '-translate-x-full'
                }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-800">
                    {title && (
                        <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                            {title}
                        </h2>
                    )}
                    <button
                        onClick={onClose}
                        className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
                        aria-label="Закрыть меню"
                    >
                        <XIcon className="w-6 h-6" />
                    </button>
                </div>

                {/* Content */}
                <div className="h-[calc(100%-73px)] overflow-y-auto">
                    {children}
                </div>
            </div>
        </>
    );
};

