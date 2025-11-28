import React, { useState } from 'react';
import type { SiteService, SiteSettings } from '../../../types';

type SiteSettingsViewProps = {
    siteSettings: SiteSettings;
    onChange: React.Dispatch<React.SetStateAction<SiteSettings>>;
};

type ServiceFormState = {
    id?: number;
    title: string;
    description: string;
};

type AboutFormState = {
    title: string;
    description: string;
};

const inputClasses =
    'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500';

export const SiteSettingsView: React.FC<SiteSettingsViewProps> = ({ siteSettings, onChange }) => {
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    const [serviceForm, setServiceForm] = useState<ServiceFormState>({ title: '', description: '' });

    const [isAboutModalOpen, setIsAboutModalOpen] = useState(false);
    const [aboutForm, setAboutForm] = useState<AboutFormState>({ title: '', description: '' });
    const [editingService, setEditingService] = useState<SiteService | null>(null);
    const [editingAboutIndex, setEditingAboutIndex] = useState<number | null>(null);

    const updateSettings = (updater: (prev: SiteSettings) => SiteSettings) => {
        onChange(prev => updater(prev));
    };

    const handleServiceSave = () => {
        if (!serviceForm.title || !serviceForm.description) {
            alert('Заполните все поля услуги');
            return;
        }

        updateSettings(prev => {
            if (editingService) {
                return {
                    ...prev,
                    services: prev.services.map(service =>
                        service.id === editingService.id ? { ...service, ...serviceForm } : service,
                    ),
                };
            }

            const nextId = Math.max(0, ...prev.services.map(service => service.id)) + 1;
            return {
                ...prev,
                services: [...prev.services, { id: nextId, ...serviceForm }],
            };
        });

        setIsServiceModalOpen(false);
        setEditingService(null);
        setServiceForm({ title: '', description: '' });
    };

    const handleServiceDelete = (id: number) => {
        if (!window.confirm('Удалить эту услугу?')) {
            return;
        }
        updateSettings(prev => ({
            ...prev,
            services: prev.services.filter(service => service.id !== id),
        }));
    };

    const handleAboutSave = () => {
        if (!aboutForm.title || !aboutForm.description) {
            alert('Заполните все поля');
            return;
        }

        updateSettings(prev => {
            const items = [...prev.aboutItems];
            if (editingAboutIndex !== null) {
                items[editingAboutIndex] = aboutForm;
            } else {
                items.push(aboutForm);
            }
            return { ...prev, aboutItems: items };
        });

        setIsAboutModalOpen(false);
        setEditingAboutIndex(null);
        setAboutForm({ title: '', description: '' });
    };

    const handleAboutDelete = (index: number) => {
        if (!window.confirm('Удалить пункт?')) {
            return;
        }
        updateSettings(prev => ({
            ...prev,
            aboutItems: prev.aboutItems.filter((_, i) => i !== index),
        }));
    };

    const renderModal = (
        isOpen: boolean,
        onClose: () => void,
        title: string,
        content: React.ReactNode,
        onSave: () => void,
        saveLabel: string,
    ) => {
        if (!isOpen) return null;
        return (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#161b22]">
                    <div className="mb-4 flex items-center justify-between">
                        <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h3>
                        <button
                            type="button"
                            onClick={onClose}
                            className="text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                            ✕
                        </button>
                    </div>
                    <div className="space-y-4">{content}</div>
                    <div className="mt-5 flex gap-3">
                        <button
                            type="button"
                            onClick={onSave}
                            className="flex-1 rounded-lg bg-cyan-500 py-2 font-bold text-black transition hover:bg-cyan-400"
                        >
                            {saveLabel}
                        </button>
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-lg bg-slate-200 py-2 font-bold text-slate-900 transition hover:bg-slate-300 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
                        >
                            Отмена
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Настройки сайта</h2>
                <p className="text-slate-500 dark:text-slate-400">Контент лендинга, услуги, контакты и соцсети</p>
            </div>

            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Главный экран (Hero)</h3>
                <div className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Заголовок</label>
                        <input
                            type="text"
                            value={siteSettings.heroTitle}
                            onChange={e => onChange(prev => ({ ...prev, heroTitle: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Подзаголовок</label>
                        <input
                            type="text"
                            value={siteSettings.heroSubtitle}
                            onChange={e => onChange(prev => ({ ...prev, heroSubtitle: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">Услуги</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                            Управляйте списком услуг, отображаемых на лендинге
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingService(null);
                            setServiceForm({ title: '', description: '' });
                            setIsServiceModalOpen(true);
                        }}
                        className="rounded-lg bg-cyan-500 px-4 py-2 font-semibold text-black transition hover:bg-cyan-400"
                    >
                        Добавить услугу
                    </button>
                </div>
                <div className="space-y-4">
                    <div className="space-y-3">
                        {siteSettings.services.map(service => (
                            <div
                                key={service.id}
                                className="flex items-start justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800"
                            >
                                <div>
                                    <p className="font-semibold text-slate-900 dark:text-white">{service.title}</p>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">{service.description}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingService(service);
                                            setServiceForm({ title: service.title, description: service.description });
                                            setIsServiceModalOpen(true);
                                        }}
                                        className="text-cyan-500 transition hover:text-cyan-400"
                                    >
                                        Редактировать
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleServiceDelete(service.id)}
                                        className="text-red-500 transition hover:text-red-400"
                                    >
                                        Удалить
                                    </button>
                                </div>
                            </div>
                        ))}
                        {siteSettings.services.length === 0 && (
                            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                                Список услуг пуст. Добавьте первую услугу.
                            </div>
                        )}
                    </div>
                    <div className="space-y-3">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Заголовок блока услуг
                            </label>
                            <input
                                type="text"
                                value={siteSettings.servicesTitle}
                                onChange={e => onChange(prev => ({ ...prev, servicesTitle: e.target.value }))}
                                className={inputClasses}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Подзаголовок блока
                            </label>
                            <textarea
                                value={siteSettings.servicesSubtitle}
                                onChange={e => onChange(prev => ({ ...prev, servicesSubtitle: e.target.value }))}
                                className={inputClasses}
                                rows={2}
                            />
                        </div>
                    </div>
                </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Контакты</h3>
                <div className="space-y-4">
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Телефон</label>
                        <input
                            type="text"
                            value={siteSettings.contactPhone}
                            onChange={e => onChange(prev => ({ ...prev, contactPhone: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Email</label>
                        <input
                            type="email"
                            value={siteSettings.contactEmail}
                            onChange={e => onChange(prev => ({ ...prev, contactEmail: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Адрес</label>
                        <textarea
                            value={siteSettings.contactAddress}
                            onChange={e => onChange(prev => ({ ...prev, contactAddress: e.target.value }))}
                            className={inputClasses}
                            rows={2}
                        />
                    </div>
                </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Социальные сети</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[
                        { label: 'Telegram', key: 'socialTelegram', placeholder: 'https://t.me/...' },
                        { label: 'WhatsApp', key: 'socialWhatsApp', placeholder: 'https://wa.me/...' },
                        { label: 'VK', key: 'socialVK', placeholder: 'https://vk.com/...' },
                        { label: 'Instagram', key: 'socialInstagram', placeholder: 'https://instagram.com/...' },
                    ].map(field => (
                        <div key={field.key}>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                {field.label}
                            </label>
                            <input
                                type="url"
                                value={(siteSettings as any)[field.key] || ''}
                                onChange={e =>
                                    onChange(prev => ({ ...prev, [field.key]: e.target.value || undefined } as SiteSettings))
                                }
                                placeholder={field.placeholder}
                                className={inputClasses}
                            />
                        </div>
                    ))}
                </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <div className="mb-4 flex items-center justify-between">
                    <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white">О компании</h3>
                        <p className="text-sm text-slate-500 dark:text-slate-400">Ключевые факты о сервисе</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            setEditingAboutIndex(null);
                            setAboutForm({ title: '', description: '' });
                            setIsAboutModalOpen(true);
                        }}
                        className="rounded-lg bg-cyan-500 px-4 py-2 font-semibold text-black transition hover:bg-cyan-400"
                    >
                        Добавить пункт
                    </button>
                </div>
                <div className="space-y-4">
                    <div className="space-y-3">
                        {siteSettings.aboutItems.map((item, index) => (
                            <div
                                key={`${item.title}-${index}`}
                                className="flex items-start justify-between rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-800"
                            >
                                <div>
                                    <p className="font-semibold text-slate-900 dark:text-white">{item.title}</p>
                                    <p className="text-sm text-slate-600 dark:text-slate-400">{item.description}</p>
                                </div>
                                <div className="flex gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingAboutIndex(index);
                                            setAboutForm(item);
                                            setIsAboutModalOpen(true);
                                        }}
                                        className="text-cyan-500 transition hover:text-cyan-400"
                                    >
                                        Редактировать
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleAboutDelete(index)}
                                        className="text-red-500 transition hover:text-red-400"
                                    >
                                        Удалить
                                    </button>
                                </div>
                            </div>
                        ))}
                        {siteSettings.aboutItems.length === 0 && (
                            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                                Секция пуста. Добавьте первый пункт.
                            </div>
                        )}
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Заголовок</label>
                            <input
                                type="text"
                                value={siteSettings.aboutTitle}
                                onChange={e => onChange(prev => ({ ...prev, aboutTitle: e.target.value }))}
                                className={inputClasses}
                            />
                        </div>
                        <div>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                                Описание блока
                            </label>
                            <textarea
                                value={siteSettings.aboutDescription}
                                onChange={e => onChange(prev => ({ ...prev, aboutDescription: e.target.value }))}
                                className={inputClasses}
                                rows={2}
                            />
                        </div>
                    </div>
                </div>
            </section>

            {renderModal(
                isServiceModalOpen,
                () => {
                    setIsServiceModalOpen(false);
                    setEditingService(null);
                },
                editingService ? 'Редактировать услугу' : 'Добавить услугу',
                <>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Название</label>
                        <input
                            type="text"
                            value={serviceForm.title}
                            onChange={e => setServiceForm(prev => ({ ...prev, title: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Описание</label>
                        <textarea
                            rows={3}
                            value={serviceForm.description}
                            onChange={e => setServiceForm(prev => ({ ...prev, description: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                </>,
                handleServiceSave,
                editingService ? 'Сохранить' : 'Добавить',
            )}

            {renderModal(
                isAboutModalOpen,
                () => {
                    setIsAboutModalOpen(false);
                    setEditingAboutIndex(null);
                },
                editingAboutIndex !== null ? 'Редактировать пункт' : 'Добавить пункт',
                <>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Заголовок</label>
                        <input
                            type="text"
                            value={aboutForm.title}
                            onChange={e => setAboutForm(prev => ({ ...prev, title: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">Описание</label>
                        <textarea
                            rows={3}
                            value={aboutForm.description}
                            onChange={e => setAboutForm(prev => ({ ...prev, description: e.target.value }))}
                            className={inputClasses}
                        />
                    </div>
                </>,
                handleAboutSave,
                editingAboutIndex !== null ? 'Сохранить' : 'Добавить',
            )}
        </div>
    );
};

