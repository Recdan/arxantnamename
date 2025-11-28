/**
 * DataSyncService
 * Сервис для синхронизации данных с API (только серверное хранение)
 */

import { apiService } from './ApiService';
import { requestThrottler } from './RequestThrottler';
import { logger } from './Logger';

export type DataSyncKey =
    | 'workOrders'
    | 'users'
    | 'vehicles'
    | 'inventory'
    | 'services'
    | 'carWashOrders'
    | 'suppliers'
    | 'expenses'
    | 'applications'
    | 'notes'
    | 'notifications'
    | 'invoices'
    | 'calculations'
    | 'reviews'
    | 'cashRegister'
    | 'selfServiceCarWashOrders';

export type DataSyncPayload = {
    workOrders: any[];
    users: any[];
    vehicles: any[];
    inventory: any[];
    services: any[];
    carWashOrders: any[];
    suppliers: any[];
    expenses: any[];
    applications: any[];
    notes: any[];
    notifications: any[];
    invoices: any[];
    calculations: any[];
    reviews: any[];
    cashRegister: { balance: number; transactions: any[] };
    selfServiceCarWashOrders: any[];
};

const ALL_DATA_KEYS: DataSyncKey[] = [
    'workOrders',
    'users',
    'vehicles',
    'inventory',
    'services',
    'carWashOrders',
    'suppliers',
    'expenses',
    'applications',
    'notes',
    'notifications',
    'invoices',
    'calculations',
    'reviews',
    'cashRegister',
    'selfServiceCarWashOrders',
];

export class DataSyncService {
    private static syncEnabled = true;
    private static apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';
    private static healthStatus: 'unknown' | 'healthy' | 'unhealthy' = 'unknown';
    private static lastHealthCheck = 0;
    private static readonly HEALTH_CHECK_INTERVAL = 15000; // 15 секунд кеширования статуса

    /**
     * Включить/выключить синхронизацию
     */
    static setSyncEnabled(enabled: boolean) {
        this.syncEnabled = enabled;
    }

    /**
     * Проверить доступность API
     */
    static async checkApiHealth(): Promise<boolean> {
        const now = Date.now();

        if (this.healthStatus === 'healthy' && now - this.lastHealthCheck < this.HEALTH_CHECK_INTERVAL) {
            return true;
        }

        try {
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.apiUrl.replace('/api', '')}/health`);
            }, 'GET /health');

            this.healthStatus = response.ok ? 'healthy' : 'unhealthy';
            this.lastHealthCheck = now;
            return response.ok;
        } catch {
            this.healthStatus = 'unhealthy';
            this.lastHealthCheck = now;
            return false;
        }
    }

    private static getEmptyPayload(): DataSyncPayload {
        return {
            workOrders: [],
            users: [],
            vehicles: [],
            inventory: [],
            services: [],
            carWashOrders: [],
            suppliers: [],
            expenses: [],
            applications: [],
            notes: [],
            notifications: [],
            invoices: [],
            calculations: [],
            reviews: [],
            cashRegister: { balance: 0, transactions: [] },
            selfServiceCarWashOrders: [],
        };
    }

    private static dataFetchers: { [K in DataSyncKey]: () => Promise<DataSyncPayload[K]> } = {
        workOrders: () => apiService.getWorkOrders(),
        users: () => apiService.getUsers(),
        vehicles: () => apiService.getVehicles(),
        inventory: () => apiService.getInventory(),
        services: () => apiService.getServices(),
        carWashOrders: () => apiService.getCarWashOrders(),
        suppliers: () => apiService.getSuppliers(),
        expenses: () => apiService.getExpenses(),
        applications: () => apiService.getApplications(),
        notes: () => apiService.getNotes(),
        notifications: () => apiService.getNotifications(),
        invoices: () => apiService.getInvoices(),
        calculations: () => apiService.getCalculations(),
        reviews: () => apiService.getReviews(),
        cashRegister: () => apiService.getCashRegister(),
        selfServiceCarWashOrders: () => apiService.getSelfServiceCarWashOrders(),
    };

    /**
     * Синхронизировать данные с сервера в localStorage
     */
    static async syncFromServer(keys?: DataSyncKey[]): Promise<DataSyncPayload> {
        if (!this.syncEnabled) {
            return this.getEmptyPayload();
        }

        const requestedKeys = keys && keys.length ? Array.from(new Set(keys)) : ALL_DATA_KEYS;
        const result = this.getEmptyPayload();

        try {
            logger.debug(`Начинаем синхронизацию (${requestedKeys.join(', ')})`, 'DataSyncService.syncFromServer');

            const isApiAvailable = await this.checkApiHealth();
            if (!isApiAvailable) {
                logger.error('API недоступен, невозможно загрузить данные', 'DataSyncService.syncFromServer');
                throw new Error('API недоступен');
            }

            await Promise.all(
                requestedKeys.map(async key => {
                    try {
                        const data = await this.dataFetchers[key]();
                        result[key] = data ?? result[key];
                    } catch (error) {
                        logger.error(`Ошибка загрузки ${key}`, 'DataSyncService.syncFromServer', error);
                    }
                })
            );

            logger.info('Данные загружены', 'DataSyncService.syncFromServer', {
                requestedKeys: requestedKeys.length,
            });

            return result;
        } catch (error) {
            logger.error('Критическая ошибка синхронизации с сервера', 'DataSyncService.syncFromServer', error);
            logger.error('Невозможно загрузить данные без API', 'DataSyncService.syncFromServer');
            throw error;
        }
    }


    /**
     * Синхронизировать данные на сервер
     */
    static async syncToServer(
        type: 'workOrder' | 'user' | 'vehicle' | 'inventory' | 'service' | 'carWashOrder' | 'supplier' | 'expense' | 'application' | 'note' | 'notification' | 'invoice' | 'calculation',
        action: 'create' | 'update' | 'delete',
        data: any,
        id?: number
    ): Promise<boolean> {
        if (!this.syncEnabled) {
            return false;
        }

        try {
            const isApiAvailable = await this.checkApiHealth();
            if (!isApiAvailable) {
                logger.error('API недоступен, невозможно сохранить данные', 'DataSyncService.syncToServer');
                return false;
            }

            // Преобразуем данные для API (убираем локальные id, если это создание)
            let apiData = { ...data };
            
            // Для создания - убираем локальный id (сервер создаст свой)
            if (action === 'create' && apiData.id && apiData.id > 1000000) {
                // Локальные id обычно большие (Date.now()), серверные - маленькие
                delete apiData.id;
            }

            switch (type) {
                case 'workOrder':
                    if (action === 'create') {
                        // Преобразуем структуру для API
                        const workOrderData = {
                            orderNumber: apiData.orderNumber || `ORD-${Date.now()}`,
                            clientId: apiData.clientId,
                            clientName: apiData.clientName,
                            vehicleId: apiData.vehicleId,
                            employeeId: apiData.employeeId,
                            managerId: apiData.managerId,
                            description: apiData.description,
                            recommendations: apiData.recommendations,
                            status: apiData.status || 'NEW',
                            scheduledDate: apiData.scheduledDate,
                            scheduledTime: apiData.scheduledTime,
                            totalPrice: apiData.totalPrice || 0,
                            serviceDiscount: apiData.serviceDiscount || 0,
                            partsDiscount: apiData.partsDiscount || 0,
                            services: apiData.services?.map((s: any) => ({
                                name: s.name,
                                code: s.code,
                                description: s.description,
                                quantity: s.quantity || 1,
                                coefficient: s.coefficient || 1,
                                price: s.price || 0,
                                pricingType: s.pricingType || 'fixed',
                                standardHours: s.standardHours,
                                discount: s.discount || 0,
                                serviceId: s.serviceId
                            })) || [],
                            parts: apiData.parts?.map((p: any) => ({
                                name: p.name,
                                quantity: p.quantity || 1,
                                sellingPrice: p.price || p.sellingPrice || 0,
                                costPrice: p.costPrice,
                                discount: p.discount || 0,
                                unit: p.unit || 'шт.',
                                inventoryItemId: p.inventoryItemId
                            })) || []
                        };
                        await apiService.createWorkOrder(workOrderData);
                    } else if (action === 'update' && id) {
                        await apiService.updateWorkOrder(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteWorkOrder(id);
                    }
                    break;
                case 'user':
                    if (action === 'create') {
                        await apiService.createUser(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateUser(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteUser(id);
                    }
                    break;
                case 'vehicle':
                    if (action === 'create') {
                        await apiService.createVehicle(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateVehicle(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteVehicle(id);
                    }
                    break;
                case 'inventory':
                    if (action === 'create') {
                        await apiService.createInventoryItem(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateInventoryItem(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteInventoryItem(id);
                    }
                    break;
                case 'service':
                    if (action === 'create') {
                        await apiService.createService(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateService(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteService(id);
                    }
                    break;
                case 'carWashOrder':
                    if (action === 'create') {
                        await apiService.createCarWashOrder(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateCarWashOrder(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteCarWashOrder(id);
                    }
                    break;
                case 'supplier':
                    if (action === 'create') {
                        await apiService.createSupplier(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateSupplier(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteSupplier(id);
                    }
                    break;
                case 'expense':
                    if (action === 'create') {
                        await apiService.createExpense(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateExpense(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteExpense(id);
                    }
                    break;
                case 'application':
                    if (action === 'create') {
                        await apiService.createApplication(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateApplication(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteApplication(id);
                    }
                    break;
                case 'note':
                    if (action === 'create') {
                        await apiService.createNote(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateNote(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteNote(id);
                    }
                    break;
                case 'notification':
                    if (action === 'delete' && id) {
                        await apiService.deleteNotification(id);
                    }
                    break;
                case 'invoice':
                    if (action === 'create') {
                        await apiService.createInvoice(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateInvoice(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteInvoice(id);
                    }
                    break;
                case 'calculation':
                    if (action === 'create') {
                        await apiService.createCalculation(apiData);
                    } else if (action === 'update' && id) {
                        await apiService.updateCalculation(id, apiData);
                    } else if (action === 'delete' && id) {
                        await apiService.deleteCalculation(id);
                    }
                    break;
            }

            return true;
        } catch (error) {
            logger.error(`Ошибка синхронизации ${type} на сервер`, 'DataSyncService.syncToServer', error);
            return false;
        }
    }
}

