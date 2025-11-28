import React, { useMemo, useState } from 'react';
import { Review } from '../../../types';
import { PlusIcon, PencilIcon, TrashIcon } from '../../Icons';

type ReviewsViewProps = {
    reviews: Review[];
    onAdd: () => void;
    onEdit: (review: Review) => void;
    onDelete: (reviewId: number) => void;
    onTogglePublished: (reviewId: number, currentStatus: boolean) => void;
};

const filterButtons: Array<{ id: 'all' | 'published' | 'unpublished'; label: string }> = [
    { id: 'all', label: 'Все' },
    { id: 'published', label: 'Опубликованные' },
    { id: 'unpublished', label: 'Неопубликованные' },
];

const StarIcon = ({ filled }: { filled: boolean }) => (
    <svg className={`h-4 w-4 ${filled ? 'text-yellow-400' : 'text-slate-300 dark:text-slate-600'}`} fill="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
    </svg>
);

export const ReviewsView: React.FC<ReviewsViewProps> = ({ reviews, onAdd, onEdit, onDelete, onTogglePublished }) => {
    const [filter, setFilter] = useState<'all' | 'published' | 'unpublished'>('all');
    const [search, setSearch] = useState('');

    const filteredReviews = useMemo(() => {
        return reviews
            .filter(review => {
                if (filter === 'published') return review.isPublished;
                if (filter === 'unpublished') return !review.isPublished;
                return true;
            })
            .filter(review => {
                if (!search.trim()) return true;
                const q = search.toLowerCase();
                return (
                    review.name.toLowerCase().includes(q) ||
                    (review.text || '').toLowerCase().includes(q) ||
                    (review.service || '').toLowerCase().includes(q)
                );
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }, [reviews, filter, search]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Отзывы клиентов</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                        Управляйте репутацией: публикуйте отзывы и отвечайте на них.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onAdd}
                    className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-black hover:bg-cyan-400 transition"
                >
                    <PlusIcon className="h-5 w-5" />
                    Добавить отзыв
                </button>
            </div>

            <div className="flex flex-wrap gap-2">
                {filterButtons.map(button => (
                    <button
                        key={button.id}
                        type="button"
                        onClick={() => setFilter(button.id)}
                        className={`rounded-full px-4 py-1 text-sm font-semibold ${
                            filter === button.id
                                ? 'bg-cyan-500 text-black'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                    >
                        {button.label}
                    </button>
                ))}
                <div className="relative flex-1 min-w-[200px]">
                    <input
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        placeholder="Поиск по имени, услуге или тексту"
                        className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 py-2 pl-10 pr-4 text-sm"
                    />
                    <span className="material-icons absolute left-3 top-1.5 text-slate-400">search</span>
                </div>
            </div>

            <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow overflow-x-auto">
                <table className="w-full text-sm">
                    <thead className="text-left border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                        <tr>
                            <th className="px-4 py-3">Имя</th>
                            <th className="px-4 py-3">Рейтинг</th>
                            <th className="px-4 py-3">Текст</th>
                            <th className="px-4 py-3 hidden md:table-cell">Услуга</th>
                            <th className="px-4 py-3 hidden lg:table-cell">Дата</th>
                            <th className="px-4 py-3 text-center">Статус</th>
                            <th className="px-4 py-3 text-center">Действия</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReviews.length ? (
                            filteredReviews.map(review => (
                                <tr key={review.id} className="border-b border-slate-100 dark:border-slate-800/60">
                                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">{review.name}</td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-0.5">
                                            {[1, 2, 3, 4, 5].map(star => (
                                                <StarIcon key={star} filled={star <= review.rating} />
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">{review.text}</td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden md:table-cell">
                                        {review.service || '—'}
                                    </td>
                                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400 hidden lg:table-cell">
                                        {new Date(review.date).toLocaleDateString('ru-RU')}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <button
                                            type="button"
                                            onClick={() => onTogglePublished(review.id, review.isPublished)}
                                            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                                                review.isPublished
                                                    ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/30'
                                                    : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'
                                            }`}
                                        >
                                            {review.isPublished ? 'Опубликован' : 'Черновик'}
                                        </button>
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex justify-center gap-2 text-slate-500">
                                            <button
                                                type="button"
                                                onClick={() => onEdit(review)}
                                                className="hover:text-cyan-500"
                                            >
                                                <PencilIcon className="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => onDelete(review.id)}
                                                className="hover:text-red-500"
                                            >
                                                <TrashIcon className="h-4 w-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={7} className="px-4 py-8 text-center text-slate-500 dark:text-slate-400">
                                    Отзывы не найдены. Снимите фильтры или добавьте новый отзыв.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

