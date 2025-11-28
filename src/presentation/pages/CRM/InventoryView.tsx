/**
 * View для работы со складом
 * Вынесено из RenderView для модульности
 */

import React, { useState, useMemo } from 'react';
import { InventoryItem } from '../../../shared/types';
import { InventoryService } from '../../../domain/services/InventoryService';
import { inventoryRepository } from '../../../data/repositories';
import { logger } from '../../../services/Logger';

interface InventoryViewProps {
    inventory: InventoryItem[];
    onRefresh: () => void;
}

export const InventoryView: React.FC<InventoryViewProps> = React.memo(({
    inventory,
    onRefresh
}) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [showLowStock, setShowLowStock] = useState(false);

    const filteredInventory = useMemo(() => {
        let filtered = inventory;

        // Фильтр по поиску
        if (searchTerm) {
            const term = searchTerm.toLowerCase();
            filtered = filtered.filter(item =>
                item.name.toLowerCase().includes(term) ||
                item.sku?.toLowerCase().includes(term)
            );
        }

        // Фильтр по низкому остатку
        if (showLowStock) {
            filtered = filtered.filter(item =>
                (item.quantity || 0) <= (item.minQuantity || 0)
            );
        }

        return filtered;
    }, [inventory, searchTerm, showLowStock]);

    const lowStockItems = useMemo(() => {
        return inventory.filter(item => (item.quantity || 0) <= (item.minQuantity || 0));
    }, [inventory]);

    return (
        <div>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Склад</h2>
                <div className="flex gap-2">
                    <input
                        type="text"
                        placeholder="Поиск..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 p-2 rounded"
                    />
                    <label className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={showLowStock}
                            onChange={(e) => setShowLowStock(e.target.checked)}
                        />
                        <span className="text-sm">Низкий остаток</span>
                    </label>
                </div>
            </div>

            {lowStockItems.length > 0 && (
                <div className="bg-yellow-500/20 border border-yellow-500/50 rounded-lg p-4 mb-4">
                    <p className="text-yellow-700 dark:text-yellow-300 font-semibold">
                        Внимание: {lowStockItems.length} товар(ов) с низким остатком
                    </p>
                </div>
            )}

            <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-900 dark:to-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-lg overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b border-slate-200 dark:border-slate-800">
                        <tr>
                            <th className="p-4">Название</th>
                            <th className="p-4">Артикул</th>
                            <th className="p-4">Количество</th>
                            <th className="p-4">Мин. остаток</th>
                            <th className="p-4">Цена</th>
                            <th className="p-4">Себестоимость</th>
                            <th className="p-4 text-right">Прибыль (ед.)</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredInventory.map(item => {
                            const profit = InventoryService.calculateProfit(item, 1);
                            const isLowStock = (item.quantity || 0) <= (item.minQuantity || 0);
                            
                            return (
                                <tr
                                    key={item.id}
                                    className={`border-b border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                                        isLowStock ? 'bg-yellow-500/10' : ''
                                    }`}
                                >
                                    <td className="p-4 font-semibold">{item.name}</td>
                                    <td className="p-4 text-slate-500">{item.sku || '-'}</td>
                                    <td className={`p-4 font-bold ${isLowStock ? 'text-red-600' : ''}`}>
                                        {item.quantity} {item.unit}
                                    </td>
                                    <td className="p-4">{item.minQuantity} {item.unit}</td>
                                    <td className="p-4">{item.price.toLocaleString('ru-RU')} ₽</td>
                                    <td className="p-4">{item.costPrice?.toLocaleString('ru-RU') || '-'} ₽</td>
                                    <td className={`p-4 text-right font-bold ${profit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                        {profit.toLocaleString('ru-RU')} ₽
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
});

InventoryView.displayName = 'InventoryView';

