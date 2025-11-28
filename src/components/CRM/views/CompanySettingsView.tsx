import React from 'react';
import type { CompanySettings } from '../../../types';

type CompanySettingsViewProps = {
    companySettings: CompanySettings;
    onChange: React.Dispatch<React.SetStateAction<CompanySettings>>;
    onSave?: (settings: CompanySettings) => Promise<void> | void;
};

const inputClasses =
    'w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500';

export const CompanySettingsView: React.FC<CompanySettingsViewProps> = ({ companySettings, onChange, onSave }) => {
    const handleInput = (name: keyof CompanySettings, value: string) => {
        onChange(prev => ({ ...prev, [name]: value }));
    };

    const handleSave = async () => {
        try {
            if (onSave) {
                await onSave(companySettings);
            } else {
                localStorage.setItem('companySettings', JSON.stringify(companySettings));
            }
            alert('Настройки сохранены');
        } catch (error) {
            console.error('Ошибка сохранения настроек:', error);
            alert('Не удалось сохранить настройки');
        }
    };

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Настройки компании</h2>
                <p className="text-slate-500 dark:text-slate-400">Реквизиты, контакты и банковские данные</p>
            </div>
            <section className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6 shadow dark:border-[#30363d] dark:bg-[#161b22]">
                <div className="space-y-5">
                    {[
                        { label: 'Название компании', key: 'name', placeholder: 'ООО «Архант Авто»' },
                        { label: 'Юр. лицо / Полное название', key: 'fullName', placeholder: 'Общество с ограниченной ответственностью «Архант Авто»' },
                        { label: 'Адрес', key: 'address', placeholder: 'г. Москва, ул. Примерная, д. 1' },
                        { label: 'Телефон', key: 'phone', placeholder: '+7 (___) ___-__-__' },
                    ].map(field => (
                        <div key={field.key}>
                            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{field.label}</label>
                            <input
                                type="text"
                                value={(companySettings as any)[field.key] || ''}
                                onChange={e => handleInput(field.key as keyof CompanySettings, e.target.value)}
                                placeholder={field.placeholder}
                                className={inputClasses}
                            />
                        </div>
                    ))}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        {[
                            { label: 'ИНН', key: 'inn' },
                            { label: 'ОГРН', key: 'ogrn' },
                            { label: 'БИК банка', key: 'bik' },
                            { label: 'Расчётный счёт', key: 'accountNumber' as keyof CompanySettings },
                        ].map(field => (
                            <div key={field.key}>
                                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">{field.label}</label>
                                <input
                                    type="text"
                                    value={(companySettings as any)[field.key] || ''}
                                    onChange={e => handleInput(field.key, e.target.value)}
                                    className={inputClasses}
                                />
                            </div>
                        ))}
                    </div>

                    <div className="pt-4">
                        <button
                            type="button"
                            onClick={handleSave}
                            className="rounded-md bg-cyan-500 px-6 py-2 font-bold text-black transition hover:bg-cyan-400"
                        >
                            Сохранить
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
};

