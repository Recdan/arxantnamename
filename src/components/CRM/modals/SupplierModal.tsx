import React, { useState, useEffect } from 'react';
import { Supplier } from '../../../types';
import { Modal } from '../../Modal';

type SupplierModalProps = {
    isOpen: boolean;
    onClose: () => void;
    onSave: (supplier: Supplier) => void;
    item: Supplier | null;
};

export const SupplierModal: React.FC<SupplierModalProps> = ({ isOpen, onClose, onSave, item }) => {
    const emptyForm: Omit<Supplier, 'id'> = {
        companyName: '',
        contactPerson: '',
        phone: '',
        email: '',
        apiEndpointUrl: '',
        apiKey: '',
        apiSecret: '',
        autoSyncEnabled: false,
        lastSyncAt: undefined,
    };

    const [formData, setFormData] = useState<Omit<Supplier, 'id'>>(emptyForm);
    const [showApiSettings, setShowApiSettings] = useState(false);

    useEffect(() => {
        if (item) {
            setFormData({
                companyName: item.companyName,
                contactPerson: item.contactPerson,
                phone: item.phone,
                email: item.email,
                apiEndpointUrl: item.apiEndpointUrl || '',
                apiKey: item.apiKey || '',
                apiSecret: item.apiSecret || '',
                autoSyncEnabled: item.autoSyncEnabled || false,
                lastSyncAt: item.lastSyncAt,
            });
            setShowApiSettings(Boolean(item.apiEndpointUrl));
        } else {
            setFormData(emptyForm);
            setShowApiSettings(false);
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value,
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const supplierToSave: Supplier = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (supplierToSave as any).id;
        }
        onSave(supplierToSave);
        onClose();
    };

    const inputClasses =
        'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500';

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать поставщика' : 'Добавить поставщика'} size="2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Основная информация</h3>
                <input type="text" name="companyName" value={formData.companyName} onChange={handleChange} placeholder="Название компании" required className={inputClasses} />
                <input type="text" name="contactPerson" value={formData.contactPerson} onChange={handleChange} placeholder="Контактное лицо" required className={inputClasses} />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Телефон" required className={inputClasses} />
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email" required className={inputClasses} />

                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Интеграция с API</h3>
                        <button
                            type="button"
                            onClick={() => setShowApiSettings(prev => !prev)}
                            className="text-sm text-cyan-500 hover:text-cyan-400"
                        >
                            {showApiSettings ? 'Скрыть' : 'Показать'} настройки API
                        </button>
                    </div>

                    {showApiSettings && (
                        <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL API поставщика</label>
                                <input
                                    type="url"
                                    name="apiEndpointUrl"
                                    value={formData.apiEndpointUrl || ''}
                                    onChange={handleChange}
                                    placeholder="https://api.supplier.com/v1"
                                    className={inputClasses}
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">URL для получения товаров от поставщика</p>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Key</label>
                                    <input type="text" name="apiKey" value={formData.apiKey || ''} onChange={handleChange} placeholder="API ключ" className={inputClasses} />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Secret</label>
                                    <input
                                        type="password"
                                        name="apiSecret"
                                        value={formData.apiSecret || ''}
                                        onChange={handleChange}
                                        placeholder="API секрет"
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                            <label className="flex items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
                                <input type="checkbox" name="autoSyncEnabled" checked={formData.autoSyncEnabled || false} onChange={handleChange} className="h-4 w-4 text-cyan-500" />
                                Автоматически синхронизировать товары
                            </label>
                        </div>
                    )}
                </div>

                <div className="flex justify-end gap-3 pt-4">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                    >
                        Отмена
                    </button>
                    <button
                        type="submit"
                        className="px-6 py-2 rounded-md bg-cyan-500 text-black font-semibold hover:bg-cyan-400 transition-colors"
                    >
                        Сохранить
                    </button>
                </div>
            </form>
        </Modal>
    );
};


