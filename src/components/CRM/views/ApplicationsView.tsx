import React, { useEffect, useMemo, useState } from 'react';
import { Application } from '../../../types';

type ApplicationsViewProps = {
    applications: Application[];
    onCreate: (payload: {
        clientName: string;
        phone: string;
        description?: string;
        brand?: string;
        model?: string;
        notes?: string;
    }) => Promise<void> | void;
    onUpdate: (id: number, updates: Partial<Application>) => Promise<void> | void;
    onDelete: (id: number) => Promise<void> | void;
};

const statusOptions: Application['status'][] = ['Новая', 'Обработана', 'Выполнена', 'Отклонена'];

const statusColors: Record<Application['status'], string> = {
    'Новая': 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/10 dark:text-cyan-300',
    'Обработана': 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    'Выполнена': 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300',
    'Отклонена': 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-200',
};

const defaultForm = {
    clientName: '',
    phone: '',
    brand: '',
    model: '',
    description: '',
    notes: '',
};

export const ApplicationsView: React.FC<ApplicationsViewProps> = ({
    applications,
    onCreate,
    onUpdate,
    onDelete,
}) => {
    const [formData, setFormData] = useState(defaultForm);
    const [statusFilter, setStatusFilter] = useState<'all' | Application['status']>('all');
    const [search, setSearch] = useState('');
    const [noteDrafts, setNoteDrafts] = useState<Record<number, string>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [savingNotes, setSavingNotes] = useState<number | null>(null);
    const [updatingStatus, setUpdatingStatus] = useState<number | null>(null);
    const [deletingId, setDeletingId] = useState<number | null>(null);

    useEffect(() => {
        setNoteDrafts(prev => {
            const next = { ...prev };
            applications.forEach(app => {
                next[app.id] = app.notes ?? '';
            });
            return next;
        });
    }, [applications]);

    const stats = useMemo(() => {
        const total = applications.length;
        const byStatus = applications.reduce<Record<Application['status'], number>>(
            (acc, app) => {
                acc[app.status] = (acc[app.status] || 0) + 1;
                return acc;
            },
            {
                'Новая': 0,
                'Обработана': 0,
                'Выполнена': 0,
                'Отклонена': 0,
            }
        );
        return { total, byStatus };
    }, [applications]);

    const filteredApplications = useMemo(() => {
        return applications
            .filter(app => (statusFilter === 'all' ? true : app.status === statusFilter))
            .filter(app => {
                if (!search.trim()) return true;
                const q = search.toLowerCase();
                return (
                    app.clientName.toLowerCase().includes(q) ||
                    (app.phone || '').toLowerCase().includes(q) ||
                    (app.brand || '').toLowerCase().includes(q) ||
                    (app.model || '').toLowerCase().includes(q) ||
                    (app.description || '').toLowerCase().includes(q)
                );
            })
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }, [applications, search, statusFilter]);

    const handleCreate = async () => {
        if (!formData.clientName.trim() || !formData.phone.trim()) {
            alert('Заполните имя и телефон клиента');
            return;
        }
        setIsSubmitting(true);
        try {
            await onCreate({
                clientName: formData.clientName.trim(),
                phone: formData.phone.trim(),
                brand: formData.brand.trim() || undefined,
                model: formData.model.trim() || undefined,
                description: formData.description.trim() || 'Без описания',
                notes: formData.notes.trim() || undefined,
            });
            setFormData(defaultForm);
        } catch (error: any) {
            alert(error?.message || 'Не удалось создать заявку');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleStatusChange = async (applicationId: number, status: Application['status']) => {
        setUpdatingStatus(applicationId);
        try {
            await onUpdate(applicationId, { status, processedAt: status !== 'Новая' ? new Date().toISOString() : undefined });
        } catch (error: any) {
            alert(error?.message || 'Не удалось обновить статус');
        } finally {
            setUpdatingStatus(null);
        }
    };

    const handleSaveNotes = async (applicationId: number) => {
        setSavingNotes(applicationId);
        try {
            await onUpdate(applicationId, { notes: noteDrafts[applicationId] || undefined });
        } catch (error: any) {
            alert(error?.message || 'Не удалось сохранить заметку');
        } finally {
            setSavingNotes(null);
        }
    };

    const handleDelete = async (applicationId: number) => {
        if (!window.confirm('Удалить заявку?')) return;
        setDeletingId(applicationId);
        try {
            await onDelete(applicationId);
        } catch (error: any) {
            alert(error?.message || 'Не удалось удалить заявку');
        } finally {
            setDeletingId(null);
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">Заявки с сайта</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-2xl">
                    Контролируйте обращения клиентов, быстро меняйте статус и оставляйте заметки. Новые заявки автоматически добавляются
                    из сайта и CRM.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                    <p className="text-xs text-slate-500 uppercase mb-1">Всего</p>
                    <p className="text-3xl font-bold text-slate-900 dark:text-white">{stats.total}</p>
                </div>
                {statusOptions.map(status => (
                    <button
                        key={status}
                        type="button"
                        onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
                        className={`rounded-2xl border p-4 text-left transition ${
                            statusFilter === status
                                ? 'border-cyan-500 bg-cyan-500/10 text-slate-900 dark:text-white'
                                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                        }`}
                    >
                        <p className="text-xs text-slate-500 uppercase mb-1">{status}</p>
                        <p className="text-3xl font-bold">{stats.byStatus[status]}</p>
                    </button>
                ))}
            </div>

            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg p-4 sm:p-6 space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Создать заявку вручную</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <input
                        placeholder="Имя клиента"
                        value={formData.clientName}
                        onChange={e => setFormData(prev => ({ ...prev, clientName: e.target.value }))}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                    />
                    <input
                        placeholder="Телефон"
                        value={formData.phone}
                        onChange={e => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                    />
                    <input
                        placeholder="Марка"
                        value={formData.brand}
                        onChange={e => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                    />
                    <input
                        placeholder="Модель"
                        value={formData.model}
                        onChange={e => setFormData(prev => ({ ...prev, model: e.target.value }))}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                    />
                </div>
                <textarea
                    placeholder="Описание проблемы"
                    value={formData.description}
                    onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                    rows={3}
                />
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <textarea
                        placeholder="Внутренняя заметка"
                        value={formData.notes}
                        onChange={e => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                        className="flex-1 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-3 rounded-lg"
                        rows={2}
                    />
                    <button
                        type="button"
                        onClick={handleCreate}
                        disabled={isSubmitting}
                        className="whitespace-nowrap bg-cyan-500 hover:bg-cyan-400 disabled:bg-cyan-500/60 text-black font-semibold py-3 px-5 rounded-lg"
                    >
                        {isSubmitting ? 'Создаем...' : 'Добавить заявку'}
                    </button>
                </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1 relative">
                    <input
                        placeholder="Поиск по имени, телефону, авто или описанию"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-3 pl-10 pr-4"
                    />
                    <span className="material-icons absolute left-3 top-3 text-slate-400">search</span>
                </div>
                <select
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl py-3 px-4"
                >
                    <option value="all">Все статусы</option>
                    {statusOptions.map(status => (
                        <option key={status} value={status}>
                            {status}
                        </option>
                    ))}
                </select>
            </div>

            <div className="space-y-4">
                {filteredApplications.length === 0 ? (
                    <div className="text-center text-slate-500 dark:text-slate-400 py-12 border border-dashed border-slate-300 dark:border-slate-700 rounded-2xl">
                        Заявок не найдено
                    </div>
                ) : (
                    filteredApplications.map(application => (
                        <div
                            key={application.id}
                            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-sm"
                        >
                            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
                                <div>
                                    <div className="flex items-center gap-3">
                                        <p className="text-lg font-semibold text-slate-900 dark:text-white">{application.clientName}</p>
                                        <span className={`px-2 py-0.5 text-xs font-semibold rounded-full ${statusColors[application.status]}`}>
                                            {application.status}
                                        </span>
                                    </div>
                                    <div className="text-sm text-slate-500 dark:text-slate-400">
                                        {new Date(application.createdAt).toLocaleString('ru-RU')}
                                    </div>
                                    <a
                                        href={`tel:${application.phone}`}
                                        className="text-cyan-600 dark:text-cyan-400 font-semibold inline-flex items-center gap-1 mt-1"
                                    >
                                        {application.phone}
                                    </a>
                                    <p className="text-slate-600 dark:text-slate-300 mt-2">{application.description}</p>
                                    {(application.brand || application.model) && (
                                        <p className="text-sm text-slate-500 dark:text-slate-400">
                                            {application.brand} {application.model}
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col gap-3 w-full lg:w-auto">
                                    <select
                                        value={application.status}
                                        onChange={e => handleStatusChange(application.id, e.target.value as Application['status'])}
                                        disabled={updatingStatus === application.id}
                                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg p-2"
                                    >
                                        {statusOptions.map(status => (
                                            <option key={status} value={status}>
                                                {status}
                                            </option>
                                        ))}
                                    </select>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(application.id)}
                                        disabled={deletingId === application.id}
                                        className="text-sm text-red-600 dark:text-red-400 hover:text-red-500"
                                    >
                                        {deletingId === application.id ? 'Удаляем...' : 'Удалить'}
                                    </button>
                                </div>
                            </div>
                            <div className="mt-4 space-y-3">
                                <textarea
                                    value={noteDrafts[application.id] ?? ''}
                                    onChange={e => setNoteDrafts(prev => ({ ...prev, [application.id]: e.target.value }))}
                                    placeholder="Ваши внутренние комментарии по заявке"
                                    rows={2}
                                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm"
                                />
                                <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                                    <div>
                                        {application.processedAt ? (
                                            <>Обработана: {new Date(application.processedAt).toLocaleString('ru-RU')}</>
                                        ) : (
                                            <>Ещё не обработана</>
                                        )}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => handleSaveNotes(application.id)}
                                        disabled={savingNotes === application.id}
                                        className="text-cyan-600 dark:text-cyan-400 font-semibold"
                                    >
                                        {savingNotes === application.id ? 'Сохраняем...' : 'Сохранить заметку'}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

