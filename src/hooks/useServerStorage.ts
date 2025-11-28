/**
 * useServerStorage
 * Хук для хранения данных ТОЛЬКО на сервере (без localStorage)
 * Все данные загружаются с сервера и сохраняются на сервер
 */

import { useState, useEffect, useCallback } from 'react';
import { DataSyncService, DataSyncKey } from '../services/DataSyncService';
import { logger } from '../services/Logger';

type SyncType = 'workOrder' | 'user' | 'vehicle' | 'inventory' | 'service' | 'carWashOrder' | 'supplier' | 'expense' | 'application' | 'note' | 'notification' | 'invoice' | 'calculation' | 'review' | 'cashRegister' | 'selfServiceCarWash';

const syncTypeToDataKey: Record<SyncType, DataSyncKey> = {
    workOrder: 'workOrders',
    user: 'users',
    vehicle: 'vehicles',
    inventory: 'inventory',
    service: 'services',
    carWashOrder: 'carWashOrders',
    supplier: 'suppliers',
    expense: 'expenses',
    application: 'applications',
    note: 'notes',
    notification: 'notifications',
    invoice: 'invoices',
    calculation: 'calculations',
    review: 'reviews',
    cashRegister: 'cashRegister',
    selfServiceCarWash: 'selfServiceCarWashOrders',
};

interface UseServerStorageOptions {
    syncType: SyncType;
    apiEnabled?: boolean;
}

export function useServerStorage<T extends { id: number }>(
    key: string,
    initialValue: T[],
    options: UseServerStorageOptions
): [T[], (value: T[] | ((prevState: T[]) => T[])) => void, boolean, boolean] {
    const { syncType, apiEnabled = true } = options;
    const dataKey = syncTypeToDataKey[syncType];
    
    // Начинаем с пустого массива, чтобы не показывать старые данные
    const [storedValue, setStoredValue] = useState<T[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // Загрузка данных с сервера при монтировании и периодическая синхронизация
    useEffect(() => {
        if (!apiEnabled) {
            setIsLoading(false);
            return;
        }

        const loadFromServer = async () => {
            logger.debug(`Начинаем загрузку ${key}`, 'useServerStorage.loadFromServer');
            setIsLoading(true);
            setIsError(false);
            
            // Добавляем таймаут для предотвращения бесконечной загрузки (увеличено для медленных соединений)
            const timeoutId = setTimeout(() => {
                logger.warn(`Timeout loading ${key} from server - using fallback data`, 'useServerStorage.loadFromServer');
                setIsLoading(false);
                setIsError(true);
                // Используем initialValue как fallback при таймауте
                if (storedValue.length === 0) {
                    logger.debug(`Using initialValue for ${key}`, 'useServerStorage.loadFromServer', { initialValue });
                    setStoredValue(initialValue);
                }
            }, 30000); // 30 секунд таймаут (увеличено с 10 секунд)
            
            try {
                logger.debug(`Вызываем DataSyncService.syncFromServer() для ${key}`, 'useServerStorage.loadFromServer');
                const syncedData = await DataSyncService.syncFromServer([dataKey]);
                
                // Очищаем таймаут если запрос успешен
                clearTimeout(timeoutId);
                logger.debug(`Данные получены для ${key}`, 'useServerStorage.loadFromServer', { dataCount: Object.keys(syncedData).length });
                
                let serverData: T[] = [];
                switch (syncType) {
                    case 'workOrder':
                        // Преобразуем статусы из формата Prisma в формат фронтенда
                        const workOrdersFromServer = (syncedData.workOrders || []) as any[];
                        serverData = workOrdersFromServer.map((order: any) => {
                            const statusMap: { [key: string]: string } = {
                                'NEW': 'Новая',
                                'IN_PROGRESS': 'В работе',
                                'AWAITING_PARTS': 'Ожидает запчастей',
                                'READY_FOR_PICKUP': 'Готов к выдаче',
                                'COMPLETED': 'Завершено',
                                'CANCELLED': 'Отменено'
                            };
                            return {
                                ...order,
                                status: statusMap[order.status] || 'Новая'
                            };
                        }) as T[];
                        break;
                    case 'user':
                        // ВАЖНО: Преобразуем роли из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
                        const usersFromServer = (syncedData.users || []) as any[];
                        serverData = usersFromServer.map((user: any) => {
                            let role: string;
                            const roleFromServer = user.role?.toString().toUpperCase();
                            if (roleFromServer === 'ADMIN') {
                                role = 'admin';
                            } else if (roleFromServer === 'EMPLOYEE') {
                                role = 'employee';
                            } else {
                                role = 'client'; // По умолчанию CLIENT
                            }
                            return {
                                ...user,
                                role
                            };
                        }) as T[];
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
                    case 'carWashOrder':
                        // Преобразуем статусы из формата Prisma в формат фронтенда
                        const carWashOrdersFromServer = (syncedData.carWashOrders || []) as any[];
                        serverData = carWashOrdersFromServer.map((order: any) => {
                            const statusMap: { [key: string]: string } = {
                                'SCHEDULED': 'Записано',
                                'IN_PROGRESS': 'В работе',
                                'READY': 'Готово',
                                'COMPLETED': 'Завершено'
                            };
                            return {
                                ...order,
                                status: statusMap[order.status] || 'Записано'
                            };
                        }) as T[];
                        break;
                    case 'review':
                        serverData = (syncedData.reviews || []) as T[];
                        break;
                    case 'application':
                        // Преобразуем статусы из формата Prisma в формат фронтенда
                        const applicationsFromServer = (syncedData.applications || []) as any[];
                        serverData = applicationsFromServer.map((app: any) => {
                            const statusMap: { [key: string]: string } = {
                                'NEW': 'Новая',
                                'PROCESSED': 'Обработана',
                                'REJECTED': 'Отклонена',
                                'COMPLETED': 'Выполнена'
                            };
                            return {
                                ...app,
                                status: statusMap[app.status] || 'Новая'
                            };
                        }) as T[];
                        break;
                    case 'selfServiceCarWash':
                        // Преобразуем статусы из формата Prisma в формат фронтенда
                        const selfServiceCarWashFromServer = (syncedData.selfServiceCarWashOrders || []) as any[];
                        serverData = selfServiceCarWashFromServer.map((order: any) => {
                            const statusMap: { [key: string]: string } = {
                                'ACTIVE': 'Активна',
                                'COMPLETED': 'Завершена'
                            };
                            return {
                                ...order,
                                status: statusMap[order.status] || 'Активна'
                            };
                        }) as T[];
                        break;
                    case 'cashRegister':
                        // Касса - это объект с balance и transactions, не массив
                        // Для кассы используем специальную обработку
                        const cashData = syncedData.cashRegister;
                        if (cashData && cashData.transactions) {
                            serverData = cashData.transactions as T[];
                        } else {
                            serverData = [] as T[];
                        }
                        break;
                    case 'notification':
                        // Преобразуем типы уведомлений из формата бэкенда в формат фронтенда
                        const notificationsFromServer = (syncedData.notifications || []) as any[];
                        serverData = notificationsFromServer.map((n: any) => {
                            // Преобразуем типы из UPPER_CASE в lowercase (для обратной совместимости)
                            let type = n.type;
                            if (type === 'NEW_APPLICATION') {
                                type = 'new_application';
                            } else if (type === 'ORDER_STATUS_CHANGED') {
                                type = 'order_status_changed';
                            } else if (type === 'NEW_PRODUCT_FROM_API') {
                                type = 'new_product_from_api';
                            }
                            return {
                                ...n,
                                type
                            };
                        }) as T[];
                        break;
                    case 'invoice':
                        // Счета уже приходят в правильном формате с сервера
                        serverData = (syncedData.invoices || []) as T[];
                        break;
                }

                // Обновляем данные с сервера
                // Если сервер вернул пустой массив, это нормально (нет данных)
                logger.debug(`Устанавливаем данные для ${key}: ${serverData.length} элементов`, 'useServerStorage.loadFromServer');
                setStoredValue(serverData);
            } catch (error) {
                logger.error(`Error loading ${key} from server`, 'useServerStorage.loadFromServer', error);
                clearTimeout(timeoutId); // Очищаем таймаут при ошибке
                setIsError(true);
                // При ошибке используем initialValue как fallback
                if (storedValue.length === 0) {
                    setStoredValue(initialValue);
                }
            } finally {
                logger.debug(`Загрузка ${key} завершена`, 'useServerStorage.loadFromServer');
                setIsLoading(false);
            }
        };

        // Загружаем сразу при монтировании
        loadFromServer();
        
        // Автообновление убрано - данные обновляются только при:
        // 1. Ручном обновлении страницы
        // 2. Изменении данных через интерфейс (setValue)
        // 3. Переключении между вкладками (если нужно, можно добавить ручное обновление)
    }, [key, syncType, apiEnabled]);

    // Функция для обновления значения с синхронизацией на сервер
    const setValue = useCallback(
        async (value: T[] | ((prevState: T[]) => T[])) => {
            try {
                const valueToStore = value instanceof Function ? value(storedValue) : value;
                
                // Оптимистичное обновление UI
                setStoredValue(valueToStore);

                // Синхронизируем с сервером
                if (apiEnabled) {
                    const previousValue = storedValue;
                    
                    // Находим новые элементы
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
                    for (const item of newItems) {
                        try {
                            await DataSyncService.syncToServer(syncType, 'create', item);
                        } catch (error) {
                            logger.error(`Error syncing new ${syncType}`, 'useServerStorage.setValue', error);
                            // При ошибке откатываем изменения
                            setStoredValue(previousValue);
                            throw error;
                        }
                    }

                    // Синхронизируем обновленные элементы
                    for (const item of updatedItems) {
                        try {
                            await DataSyncService.syncToServer(syncType, 'update', item, item.id);
                        } catch (error) {
                            logger.error(`Error syncing updated ${syncType}`, 'useServerStorage.setValue', error);
                            // При ошибке откатываем изменения
                            setStoredValue(previousValue);
                            throw error;
                        }
                    }

                    // Синхронизируем удаленные элементы
                    for (const item of deletedItems) {
                        try {
                            await DataSyncService.syncToServer(syncType, 'delete', {}, item.id);
                        } catch (error) {
                            logger.error(`Error syncing deleted ${syncType}`, 'useServerStorage.setValue', error);
                            // При ошибке откатываем изменения
                            setStoredValue(previousValue);
                            throw error;
                        }
                    }
                    
                    // После успешной синхронизации перезагружаем данные с сервера
                    // чтобы получить актуальные ID и другие поля
                    const syncedData = await DataSyncService.syncFromServer([dataKey]);
                    let serverData: T[] = [];
                    switch (syncType) {
                        case 'workOrder':
                            serverData = (syncedData.workOrders || []) as T[];
                            break;
                        case 'user':
                            // ВАЖНО: Преобразуем роли из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
                            const usersFromServerAfterSync = (syncedData.users || []) as any[];
                            serverData = usersFromServerAfterSync.map((user: any) => {
                                let role: string;
                                const roleFromServer = user.role?.toString().toUpperCase();
                                if (roleFromServer === 'ADMIN') {
                                    role = 'admin';
                                } else if (roleFromServer === 'EMPLOYEE') {
                                    role = 'employee';
                                } else {
                                    role = 'client'; // По умолчанию CLIENT
                                }
                                return {
                                    ...user,
                                    role
                                };
                            }) as T[];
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
                    setStoredValue(serverData);
                }
            } catch (error) {
                logger.error(`Error setting ${key}`, 'useServerStorage.setValue', error);
                setIsError(true);
            }
        },
        [key, storedValue, syncType, apiEnabled]
    );

    return [storedValue, setValue, isLoading, isError];
}

