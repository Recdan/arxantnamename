import React, { useEffect, useState } from 'react';
import { Review } from '../../../types';

type ReviewModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (review: Review) => void;
    item: Review | null;
};

const defaultState = {
    name: '',
    rating: 5,
    text: '',
    service: '',
    date: new Date().toISOString().split('T')[0],
    isPublished: true,
};

export const ReviewModal: React.FC<ReviewModalProps> = ({ isOpen, onClose, onSave, item }) => {
    const [formState, setFormState] = useState(defaultState);

    useEffect(() => {
        if (item) {
            setFormState({
                name: item.name || '',
                rating: item.rating || 5,
                text: item.text || '',
                service: item.service || '',
                date: item.date || defaultState.date,
                isPublished: item.isPublished ?? true,
            });
        } else {
            setFormState(defaultState);
        }
    }, [item]);

    if (!isOpen) {
        return null;
    }

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        onSave({
            id: item?.id ?? 0,
            name: formState.name.trim(),
            rating: Number(formState.rating) as Review['rating'],
            text: formState.text.trim(),
            service: formState.service.trim(),
            date: formState.date,
            isPublished: formState.isPublished,
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
            <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                        {item ? 'Редактирование отзыва' : 'Новый отзыв'}
                    </h3>
                    <button type="button" onClick={onClose} className="text-slate-500 hover:text-slate-700">
                        ✕
                    </button>
                </div>

                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="text-xs uppercase text-slate-500">Имя клиента</label>
                            <input
                                required
                                value={formState.name}
                                onChange={e => setFormState(prev => ({ ...prev, name: e.target.value }))}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            />
                        </div>
                        <div>
                            <label className="text-xs uppercase text-slate-500">Рейтинг</label>
                            <select
                                value={formState.rating}
                                onChange={e => setFormState(prev => ({ ...prev, rating: Number(e.target.value) }))}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            >
                                {[5, 4, 3, 2, 1].map(value => (
                                    <option key={value} value={value}>
                                        {value}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="text-xs uppercase text-slate-500">Услуга</label>
                        <input
                            value={formState.service}
                            onChange={e => setFormState(prev => ({ ...prev, service: e.target.value }))}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                        />
                    </div>

                    <div>
                        <label className="text-xs uppercase text-slate-500">Текст отзыва</label>
                        <textarea
                            required
                            value={formState.text}
                            onChange={e => setFormState(prev => ({ ...prev, text: e.target.value }))}
                            rows={4}
                            className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="text-xs uppercase text-slate-500">Дата</label>
                            <input
                                type="date"
                                value={formState.date}
                                onChange={e => setFormState(prev => ({ ...prev, date: e.target.value }))}
                                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                            />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
                            <input
                                type="checkbox"
                                checked={formState.isPublished}
                                onChange={e => setFormState(prev => ({ ...prev, isPublished: e.target.checked }))}
                                className="rounded border-slate-300 text-cyan-500 focus:ring-cyan-500"
                            />
                            Опубликовать на сайте
                        </label>
                    </div>

                    <div className="flex justify-end gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            className="rounded-xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400"
                        >
                            Сохранить
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

