import React, { useMemo } from 'react';
import { type User } from '../../../types';
import { PlusIcon, PencilIcon, TrashIcon } from '../../Icons';

type ClientsViewProps = {
    users: User[];
    onAddClient: () => void;
    onEditClient: (client: User) => void;
    onDeleteClient: (clientId: number) => void;
    onSaveClient: (client: User) => Promise<void> | void;
};

const REQUIRED_HEADERS = ['Имя', 'Email'];

export const ClientsView: React.FC<ClientsViewProps> = ({
    users,
    onAddClient,
    onEditClient,
    onDeleteClient,
    onSaveClient
}) => {
    const clients = useMemo(() => users.filter(user => user.role === 'client'), [users]);

    const handleExport = async () => {
        try {
            const XLSX = await import('xlsx');
            const headers = ['ID', 'Имя', 'Email', 'Телефон', 'Адрес', 'Дисконтная карта (%)'];
            const rows = clients.map(client => [
                client.id,
                client.name || '',
                client.email || '',
                client.phone || '',
                client.address || '',
                client.discountCard || 0
            ]);

            const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows]);
            worksheet['!cols'] = [
                { wch: 10 },
                { wch: 30 },
                { wch: 30 },
                { wch: 20 },
                { wch: 40 },
                { wch: 20 }
            ];

            const workbook = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(workbook, worksheet, 'Клиенты');

            const date = new Date().toISOString().split('T')[0];
            XLSX.writeFile(workbook, `клиенты_${date}.xlsx`);
        } catch (error) {
            console.error('Ошибка экспорта клиентов:', error);
            alert('Не удалось экспортировать клиентов. Убедитесь, что библиотека xlsx установлена.');
        }
    };

    const handleImport = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.xlsx,.xls,.csv';
        input.onchange = async event => {
            const file = (event.target as HTMLInputElement).files?.[0];
            if (!file) return;

            try {
                const XLSX = await import('xlsx');
                const reader = new FileReader();
                reader.onload = async loadEvent => {
                    try {
                        const fileName = file.name.toLowerCase();
                        const isCSV = fileName.endsWith('.csv');
                        let rawRows: any[][];

                        if (isCSV) {
                            const text = (loadEvent.target?.result as string).replace(/^\uFEFF/, '');
                            const workbook = XLSX.read(text, { type: 'string', codepage: 65001 });
                            const firstSheet = workbook.SheetNames[0];
                            rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1, defval: '' }) as any[][];
                        } else {
                            const data = new Uint8Array(loadEvent.target?.result as ArrayBuffer);
                            const workbook = XLSX.read(data, { type: 'array' });
                            const firstSheet = workbook.SheetNames[0];
                            rawRows = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet], { header: 1, defval: '' }) as any[][];
                        }

                        if (!rawRows.length) {
                            alert('Файл пуст. Добавьте данные и повторите попытку.');
                            return;
                        }

                        const headers = (rawRows[0] || []).map(cell => String(cell || '').trim());
                        if (!REQUIRED_HEADERS.every(header => headers.some(h => h.toLowerCase().includes(header.toLowerCase())))) {
                            alert('Файл должен содержать колонки "Имя" и "Email".');
                            return;
                        }

                        let imported = 0;
                        let updated = 0;
                        let skipped = 0;

                        for (let i = 1; i < rawRows.length; i++) {
                            const row = rawRows[i] || [];
                            if (!row.length || row.every(cell => !cell)) continue;

                            const normalized = row.map(value => String(value || '').trim());

                            const getValue = (matchers: string[]) => {
                                const index = headers.findIndex(header =>
                                    matchers.some(matcher => header.toLowerCase().includes(matcher))
                                );
                                return index >= 0 ? normalized[index] : '';
                            };

                            const name = getValue(['имя', 'name', 'фио', 'ф.и.о']);
                            const email = getValue(['email', 'почта', 'e-mail']);

                            if (!name || !email) {
                                skipped++;
                                continue;
                            }

                            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                            if (!emailRegex.test(email)) {
                                skipped++;
                                continue;
                            }

                            const phone = getValue(['телефон', 'phone', 'tel']);
                            const address = getValue(['адрес', 'address']);
                            const discountRaw = getValue(['дисконт', 'discount', 'скидка']);
                            const discount = discountRaw ? Number.parseFloat(discountRaw.replace(',', '.')) : undefined;

                            const existingClient = users.find(user => user.role === 'client' && user.email === email);

                            if (existingClient) {
                                await onSaveClient({
                                    ...existingClient,
                                    name,
                                    phone: phone || existingClient.phone,
                                    address: address || existingClient.address,
                                    discountCard: Number.isFinite(discount) ? discount : existingClient.discountCard
                                });
                                updated++;
                            } else {
                                await onSaveClient({
                                    id: 0,
                                    name,
                                    email,
                                    password: 'client',
                                    role: 'client',
                                    phone: phone || undefined,
                                    address: address || undefined,
                                    discountCard: Number.isFinite(discount) ? discount : undefined
                                } as User);
                                imported++;
                            }
                        }

                        let message = `Импорт завершен.\nДобавлено: ${imported}\nОбновлено: ${updated}`;
                        if (skipped) {
                            message += `\nПропущено строк: ${skipped}`;
                        }
                        alert(message);
                    } catch (error) {
                        console.error('Ошибка импорта клиентов:', error);
                        alert('Не удалось импортировать клиентов. Проверьте формат файла.');
                    }
                };

                if (file.name.toLowerCase().endsWith('.csv')) {
                    reader.readAsText(file, 'UTF-8');
                } else {
                    reader.readAsArrayBuffer(file);
                }
            } catch (error) {
                console.error('Ошибка подготовки импорта:', error);
                alert('Не удалось загрузить библиотеку для импорта. Убедитесь, что xlsx установлен.');
            }
        };

        input.click();
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Клиенты</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">Управление базой клиентов и дисконтными картами</p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <button
                        type="button"
                        onClick={handleExport}
                        className="flex items-center gap-2 rounded-md bg-green-500 px-4 py-2 font-semibold text-white transition hover:bg-green-400"
                    >
                        Экспорт в Excel
                    </button>
                    <button
                        type="button"
                        onClick={handleImport}
                        className="flex items-center gap-2 rounded-md bg-blue-500 px-4 py-2 font-semibold text-white transition hover:bg-blue-400"
                    >
                        Импорт из Excel
                    </button>
                    <button
                        type="button"
                        onClick={onAddClient}
                        className="flex items-center gap-2 rounded-md bg-cyan-500 px-4 py-2 font-semibold text-black transition hover:bg-cyan-400"
                    >
                        <PlusIcon className="h-4 w-4" /> Добавить клиента
                    </button>
                </div>
            </div>

            <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700 dark:border-blue-800 dark:bg-blue-900/20 dark:text-blue-300">
                <p className="font-semibold mb-2">Файловые форматы</p>
                <ul className="list-disc space-y-1 pl-5">
                    <li>Экспорт: XLSX (Excel 2007+)</li>
                    <li>Импорт: XLSX, XLS, CSV</li>
                    <li>Обязательные колонки: Имя, Email</li>
                    <li>Опциональные: Телефон, Адрес, Дисконтная карта (%)</li>
                    <li>При импорте существующие клиенты определяются по email и обновляются</li>
                </ul>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Имя
                            </th>
                            <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Email
                            </th>
                            <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Телефон
                            </th>
                            <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Адрес
                            </th>
                            <th className="p-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Дисконтная карта
                            </th>
                            <th className="p-4 text-center text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                                Действия
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {clients.length === 0 && (
                            <tr>
                                <td colSpan={6} className="p-8 text-center text-slate-500 dark:text-slate-400">
                                    Клиенты отсутствуют. Добавьте первый контакт.
                                </td>
                            </tr>
                        )}
                        {clients.map(client => (
                            <tr
                                key={client.id}
                                className="border-b border-slate-200 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                            >
                                <td className="p-4 text-slate-700 dark:text-slate-300">{client.name || 'Без имени'}</td>
                                <td className="p-4 text-slate-700 dark:text-slate-300">{client.email}</td>
                                <td className="p-4 text-slate-700 dark:text-slate-300">{client.phone || '—'}</td>
                                <td className="p-4 text-slate-700 dark:text-slate-300">{client.address || '—'}</td>
                                <td className="p-4 text-slate-700 dark:text-slate-300">
                                    {client.discountCard ? `${client.discountCard}%` : '—'}
                                </td>
                                <td className="p-4">
                                    <div className="flex items-center justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => onEditClient(client)}
                                            className="text-slate-500 transition hover:text-cyan-500 dark:hover:text-cyan-400"
                                            title="Редактировать клиента"
                                        >
                                            <PencilIcon className="h-4 w-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onDeleteClient(client.id)}
                                            className="text-slate-500 transition hover:text-red-500"
                                            title="Удалить клиента"
                                        >
                                            <TrashIcon className="h-4 w-4" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

