/**
 * useConfirmation Hook
 * Хук для управления модальным окном подтверждения
 */

import { useState, useCallback } from 'react';

interface ConfirmationOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
}

interface ConfirmationState extends ConfirmationOptions {
    isOpen: boolean;
    onConfirm: (() => void) | null;
    isLoading: boolean;
}

export const useConfirmation = () => {
    const [state, setState] = useState<ConfirmationState>({
        isOpen: false,
        title: '',
        message: '',
        confirmText: 'Подтвердить',
        cancelText: 'Отмена',
        type: 'danger',
        onConfirm: null,
        isLoading: false
    });

    const confirm = useCallback((options: ConfirmationOptions): Promise<boolean> => {
        return new Promise((resolve) => {
            setState({
                isOpen: true,
                ...options,
                onConfirm: () => {
                    resolve(true);
                    setState(prev => ({ ...prev, isOpen: false, onConfirm: null }));
                },
                isLoading: false
            });
        });
    }, []);

    const close = useCallback(() => {
        setState(prev => ({ ...prev, isOpen: false, onConfirm: null, isLoading: false }));
    }, []);

    const setLoading = useCallback((loading: boolean) => {
        setState(prev => ({ ...prev, isLoading: loading }));
    }, []);

    const handleConfirm = useCallback(() => {
        if (state.onConfirm) {
            state.onConfirm();
        }
    }, [state.onConfirm]);

    return {
        isOpen: state.isOpen,
        title: state.title,
        message: state.message,
        confirmText: state.confirmText,
        cancelText: state.cancelText,
        type: state.type,
        isLoading: state.isLoading,
        confirm,
        close,
        setLoading,
        handleConfirm
    };
};

