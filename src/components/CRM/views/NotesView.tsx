import React, { useMemo, useState } from 'react';
import { Note } from '../../../types';
import { apiService } from '../../../services/ApiService';

type NotesViewProps = {
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
};

export const NotesView: React.FC<NotesViewProps> = ({ notes, setNotes }) => {
    const today = new Date().toISOString().split('T')[0];
    const [formNote, setFormNote] = useState<Pick<Note, 'name' | 'phone' | 'comment' | 'dueDate' | 'dueTime'>>({
        name: '',
        phone: '',
        comment: '',
        dueDate: today,
        dueTime: '10:00',
    });

    const inputClasses =
        'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition';

    const handleAddNote = () => {
        if (!formNote.phone.trim()) {
            alert('Укажите телефон');
            return;
        }
        const newNote: Note = {
            id: 0,
            name: formNote.name?.trim(),
            phone: formNote.phone.trim(),
            comment: formNote.comment?.trim(),
            status: 'Запланировано',
            createdAt: new Date().toISOString(),
            dueDate: formNote.dueDate,
            dueTime: formNote.dueTime,
        };
        setNotes(prev => [newNote, ...prev]);
        setFormNote({ name: '', phone: '', comment: '', dueDate: today, dueTime: '10:00' });
    };

    const setStatus = async (id: number, status: Note['status']) => {
        try {
            const updatedNote = await apiService.updateNote(id, { status });
            setNotes(prev => prev.map(n => (n.id === updatedNote.id ? updatedNote : n)));
        } catch (error: any) {
            console.error('Ошибка при обновлении заметки:', error);
            alert('Ошибка при обновлении заметки: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const removeNote = async (id: number) => {
        if (!window.confirm('Удалить заметку?')) return;
        try {
            await apiService.deleteNote(id);
            setNotes(prev => prev.filter(n => n.id !== id));
        } catch (error: any) {
            console.error('Ошибка при удалении заметки:', error);
            alert('Ошибка при удалении заметки: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const isToday = (dateStr?: string) => !!dateStr && dateStr === today;

    const todayPlanned = useMemo(
        () => notes.filter(n => n.status === 'Запланировано' && (isToday(n.dueDate) || isToday(n.createdAt.split('T')[0]))),
        [notes]
    );
    const inProgress = useMemo(() => notes.filter(n => n.status === 'В работе'), [notes]);
    const doneToday = useMemo(
        () => notes.filter(n => n.status === 'Выполнено' && n.completedAt && n.completedAt.split('T')[0] === today),
        [notes]
    );

    const Section = ({ title, items }: { title: string; items: Note[] }) => (
        <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-2xl shadow-lg">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
                <span className="text-xs px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {items.length}
                </span>
            </div>
            {items.length === 0 ? (
                <div className="text-sm text-slate-500 dark:text-slate-400">Нет записей</div>
            ) : (
                <div className="space-y-2">
                    {items.map(n => (
                        <div
                            key={n.id}
                            className="flex items-center justify-between p-3 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700"
                        >
                            <div>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={`tel:${n.phone}`}
                                        className="text-cyan-600 dark:text-cyan-400 font-bold hover:underline"
                                    >
                                        {n.phone}
                                    </a>
                                    {n.name && <span className="text-slate-600 dark:text-slate-300 text-sm">• {n.name}</span>}
                                </div>
                                {n.comment && <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{n.comment}</div>}
                                <div className="text-xs text-slate-400 mt-1">
                                    {n.dueDate ? (
                                        <>
                                            Назначено: {n.dueDate}
                                            {n.dueTime ? ` ${n.dueTime}` : ''}
                                        </>
                                    ) : (
                                        <>Создано: {new Date(n.createdAt).toLocaleString('ru-RU')}</>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {n.status !== 'В работе' && (
                                    <button
                                        type="button"
                                        onClick={() => setStatus(n.id, 'В работе')}
                                        className="text-xs px-2 py-1 rounded bg-amber-500/10 text-amber-600 border border-amber-500/30 hover:bg-amber-500/20"
                                    >
                                        В работу
                                    </button>
                                )}
                                {n.status !== 'Выполнено' && (
                                    <button
                                        type="button"
                                        onClick={() => setStatus(n.id, 'Выполнено')}
                                        className="text-xs px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/20"
                                    >
                                        Готово
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => removeNote(n.id)}
                                    className="text-xs px-2 py-1 rounded bg-red-500/10 text-red-600 border border-red-500/30 hover:bg-red-500/20"
                                >
                                    Удалить
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    return (
        <div>
            <div className="mb-6">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Заметки / Звонки</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Добавляйте номера для звонка. Автодобавление из заявок включено.</p>
            </div>
            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 p-4 sm:p-6 rounded-2xl shadow-lg mb-6">
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                    <input
                        placeholder="Имя"
                        value={formNote.name}
                        onChange={e => setFormNote(s => ({ ...s, name: e.target.value }))}
                        className={inputClasses}
                    />
                    <input
                        placeholder="Телефон"
                        value={formNote.phone}
                        onChange={e => setFormNote(s => ({ ...s, phone: e.target.value }))}
                        className={inputClasses}
                    />
                    <input
                        type="date"
                        value={formNote.dueDate}
                        onChange={e => setFormNote(s => ({ ...s, dueDate: e.target.value }))}
                        className={inputClasses}
                    />
                    <input
                        type="time"
                        value={formNote.dueTime}
                        onChange={e => setFormNote(s => ({ ...s, dueTime: e.target.value }))}
                        className={inputClasses}
                    />
                    <button
                        type="button"
                        onClick={handleAddNote}
                        className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-3 px-4 rounded-md transition"
                    >
                        Добавить
                    </button>
                </div>
                <textarea
                    placeholder="Комментарий"
                    value={formNote.comment}
                    onChange={e => setFormNote(s => ({ ...s, comment: e.target.value }))}
                    className={`${inputClasses} mt-3`}
                    rows={2}
                />
            </div>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <Section title="На сегодня" items={todayPlanned} />
                <Section title="В работе" items={inProgress} />
                <Section title="Выполнено сегодня" items={doneToday} />
            </div>
        </div>
    );
};

