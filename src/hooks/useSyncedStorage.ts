/**
 * useSyncedStorage
 * Хук для хранения данных с автоматической синхронизацией с API
 * Работает как useLocalStorage, но автоматически синхронизирует изменения с сервером
 */

import { useState, useEffect, useCallback } from 'react';
import { DataSyncService, DataSyncKey } from '../services/DataSyncService';
import { logger } from '../services/Logger';

type SyncType = 'workOrder' | 'user' | 'vehicle' | 'inventory' | 'service';

const syncTypeToDataKey: Record<SyncType, DataSyncKey> = {
    workOrder: 'workOrders',
    user: 'users',
    vehicle: 'vehicles',
    inventory: 'inventory',
    service: 'services',
};

interface UseSyncedStorageOptions {
    syncType: SyncType;
    apiEnabled?: boolean;
}

export function useSyncedStorage<T extends { id: number }>(
    key: string,
    initialValue: T[],
    options: UseSyncedStorageOptions
): [T[], (value: T[] | ((prevState: T[]) => T[])) => void] {
    const { syncType, apiEnabled = true } = options;
    const dataKey = syncTypeToDataKey[syncType];
    
    // Загружаем из localStorage как fallback
    const [storedValue, setStoredValue] = useState<T[]>(() => {
        try {
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            logger.error(`Error loading ${key} from localStorage:`, error);
            return initialValue;
        }
    });

    // Синхронизация с сервером при загрузке
    useEffect(() => {
        if (!apiEnabled) return;

        const syncFromServer = async () => {
            try {
                const syncedData = await DataSyncService.syncFromServer([dataKey]);
                
                let serverData: T[] = [];
                switch (syncType) {
                    case 'workOrder':
                        serverData = (syncedData.workOrders || []) as T[];
                        break;
                    case 'user':
                        serverData = (syncedData.users || []) as T[];
                        break;
                    case 'vehicle':
                        serverData = (syncedData.vehicles || []) as T[];
                        break;
                    case 'inventory':
                        serverData = (syncedData.inventory || []) as T[];
                        break;
                    case 'service':
                        serverData = (syncedData.services || []) as T[];
                        break;
                }

                // Обновляем данные с сервера, даже если массив пустой
                // Это нормально - значит на сервере просто нет данных
                // НЕ обнуляем данные, если сервер вернул пустой массив при первой загрузке
                // Только если у нас уже были данные и сервер вернул пустой массив - это ошибка
                if (serverData.length > 0 || storedValue.length === 0) {
                    setStoredValue(serverData);
                    window.localStorage.setItem(key, JSON.stringify(serverData));
                } else {
                    // Если сервер вернул пустой массив, но у нас уже были данные
                    // Это может быть ошибка - не обнуляем данные
                    logger.warn(`Server returned empty array for ${key}, keeping existing data`);
                }
            } catch (error) {
                logger.error(`Error syncing ${key} from server:`, error);
            }
        };

        syncFromServer();
    }, [key, syncType, apiEnabled]);

    // Функция для обновления значения с синхронизацией
    const setValue = useCallback(
        (value: T[] | ((prevState: T[]) => T[])) => {
            try {
                const valueToStore = value instanceof Function ? value(storedValue) : value;
                
                // Сохраняем в localStorage
                setStoredValue(valueToStore);
                window.localStorage.setItem(key, JSON.stringify(valueToStore));

                // Синхронизируем с сервером (асинхронно, не блокируем UI)
                if (apiEnabled) {
                    // Определяем, какая операция была выполнена
                    const previousValue = storedValue;
                    
                    // Находим новые/обновленные элементы
                    const newItems = valueToStore.filter(
                        item => !previousValue.find(prev => prev.id === item.id)
                    );
                    
                    // Находим обновленные элементы
                    const updatedItems = valueToStore.filter(item => {
                        const prev = previousValue.find(p => p.id === item.id);
                        return prev && JSON.stringify(prev) !== JSON.stringify(item);
                    });
                    
                    // Находим удаленные элементы
                    const deletedItems = previousValue.filter(
                        prev => !valueToStore.find(item => item.id === prev.id)
                    );

                    // Синхронизируем новые элементы
                    newItems.forEach(async (item) => {
                        try {
                            await DataSyncService.syncToServer(syncType, 'create', item);
                        } catch (error) {
                            logger.error(`Error syncing new ${syncType}:`, error);
                        }
                    });

                    // Синхронизируем обновленные элементы
                    updatedItems.forEach(async (item) => {
                        try {
                            await DataSyncService.syncToServer(syncType, 'update', item, item.id);
                        } catch (error) {
                            logger.error(`Error syncing updated ${syncType}:`, error);
                        }
                    });

                    // Синхронизируем удаленные элементы
                    deletedItems.forEach(async (item) => {
                        try {
                            await DataSyncService.syncToServer(syncType, 'delete', {}, item.id);
                        } catch (error) {
                            logger.error(`Error syncing deleted ${syncType}:`, error);
                        }
                    });
                }
            } catch (error) {
                logger.error(`Error setting ${key}:`, error);
            }
        },
        [key, storedValue, syncType, apiEnabled]
    );

    return [storedValue, setValue];
}

