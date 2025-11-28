import React from 'react';
import { XIcon } from './Icons';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
    children: React.ReactNode;
    size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | '4xl' | '5xl' | '6xl' | '7xl' | 'fit';
}

export const Modal = React.memo(({ isOpen, onClose, title, children, size = 'lg' }: ModalProps) => {
    if (!isOpen) return null;

    const sizeClasses: {[key:string]: string} = {
        sm: 'max-w-sm',
        md: 'max-w-md',
        lg: 'max-w-lg',
        xl: 'max-w-xl',
        '2xl': 'max-w-2xl',
        '3xl': 'max-w-3xl',
        '4xl': 'max-w-4xl',
        '5xl': 'max-w-5xl',
        '6xl': 'max-w-6xl',
        '7xl': 'max-w-7xl',
        'fit': 'w-auto'
    }

    return (
        <div 
            className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] backdrop-blur-sm p-2 sm:p-4"
        >
            <div 
                className={`printable-area bg-white dark:bg-[#161b22] border border-slate-200 dark:border-[#30363d] rounded-lg p-4 sm:p-6 w-full max-w-[95vw] sm:max-w-[90vw] ${sizeClasses[size]} shadow-2xl shadow-cyan-500/10 dark:shadow-cyan-500/20 flex flex-col max-h-[95vh] sm:max-h-[90vh]`} 
                onClick={e => e.stopPropagation()}
                onMouseDown={e => e.stopPropagation()}
            >
                <div className="flex-shrink-0 flex justify-between items-center mb-4 sm:mb-6 print-only:hidden">
                    <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 dark:text-white pr-2">{title}</h3>
                    <button 
                        onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            onClose();
                        }}
                        onMouseDown={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                        }}
                        className="text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors flex-shrink-0"
                        type="button"
                        aria-label="Закрыть"
                    >
                        <XIcon className="w-5 h-5 sm:w-6 sm:h-6" />
                    </button>
                </div>
                <div className="flex-grow overflow-y-auto pr-2 -mr-2 min-h-0">
                 {children}
                </div>
            </div>
        </div>
    );
});

Modal.displayName = 'Modal';

