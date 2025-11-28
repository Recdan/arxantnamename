/**
 * ApiService
 * Сервис для синхронизации данных с backend API
 */

import { requestThrottler } from './RequestThrottler';
import { logger } from './Logger';
import { WorkOrderPayment } from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3001/api';

class ApiService {
    private baseUrl: string;
    private serverHealthStatus: 'unknown' | 'healthy' | 'unhealthy' = 'unknown';
    private lastHealthCheck: number = 0;
    private readonly HEALTH_CHECK_INTERVAL = 30000; // 30 секунд
    private readonly HEALTH_CHECK_TIMEOUT = 5000; // 5 секунд

    constructor() {
        this.baseUrl = API_BASE_URL;
    }

    /**
     * Проверить доступность сервера (health check)
     */
    async checkServerHealth(): Promise<boolean> {
        const now = Date.now();
        
        // Используем кэш, если проверка была недавно
        if (this.serverHealthStatus === 'healthy' && (now - this.lastHealthCheck) < this.HEALTH_CHECK_INTERVAL) {
            return true;
        }

        try {
            const baseUrlWithoutApi = this.baseUrl.replace('/api', '');
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.HEALTH_CHECK_TIMEOUT);

            const response = await fetch(`${baseUrlWithoutApi}/health`, {
                method: 'GET',
                credentials: 'include',
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (response.ok) {
                this.serverHealthStatus = 'healthy';
                this.lastHealthCheck = now;
                return true;
            } else {
                this.serverHealthStatus = 'unhealthy';
                this.lastHealthCheck = now;
                return false;
            }
        } catch (error: any) {
            this.serverHealthStatus = 'unhealthy';
            this.lastHealthCheck = now;
            logger.debug('Health check не прошел', { error: error.message || 'Unknown' }, 'ApiService.checkServerHealth');
            return false;
        }
    }

    /**
     * Получить токен из localStorage (если есть)
     */
    private getAuthToken(): string | null {
        return localStorage.getItem('authToken');
    }

    /**
     * Базовый метод для выполнения запросов с улучшенной обработкой ошибок
     */
    private async request<T>(
        endpoint: string,
        options: RequestInit = {},
        isCritical: boolean = false // Критичные запросы требуют health check
    ): Promise<T> {
        // Для критичных запросов проверяем доступность сервера
        if (isCritical) {
            const isHealthy = await this.checkServerHealth();
            if (!isHealthy) {
                logger.warn(`Сервер недоступен, пропускаем критичный запрос: ${endpoint}`, {}, 'ApiService.request');
                throw new Error('Сервер временно недоступен. Пожалуйста, попробуйте позже.');
            }
        }

        const token = this.getAuthToken();
        const headers: HeadersInit = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        const method = options.method || 'GET';

        const requestContext = `${options.method || 'GET'} ${this.baseUrl}${endpoint}`;

        try {
            // Используем throttler для ограничения частоты запросов
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.baseUrl}${endpoint}`, {
                    ...options,
                    headers,
                    credentials: 'include', // Важно для отправки cookies с CSRF токеном
                    // Добавляем таймаут для запросов (увеличено для медленных соединений)
                    signal: AbortSignal.timeout(30000) // 30 секунд
                });
            }, requestContext);

            logger.debug(`Ответ API: ${response.status} ${response.statusText}`, {}, 'ApiService.request');

            if (!response.ok) {
                const errorText = await response.text();
                logger.error(`Ошибка API: ${response.status} - ${errorText}`, {}, 'ApiService.request');
                
                let errorMessage = `HTTP error! status: ${response.status}`;
                try {
                    const errorJson = JSON.parse(errorText);
                    errorMessage = errorJson.error || errorMessage;
                } catch {
                    errorMessage = errorText || errorMessage;
                }
                
                throw new Error(errorMessage);
            }

            const data = await response.json();
            const dataInfo = Array.isArray(data.data || data) ? `${(data.data || data).length} элементов` : 'объект';
            logger.debug(`Данные получены для ${endpoint}: ${dataInfo}`, {}, 'ApiService.request');
            return data.data || data;
        } catch (error: any) {
            // Улучшенная обработка различных типов ошибок
            if (error.name === 'TimeoutError' || error.name === 'AbortError') {
                const errorMsg = `Таймаут запроса к серверу (${endpoint}). Сервер не отвечает в течение 30 секунд.`;
                logger.error(errorMsg, { error: error.message }, 'ApiService.request');
                throw new Error(errorMsg);
            } else if (error.name === 'TypeError' && error.message.includes('fetch')) {
                // Обработка сетевых ошибок, включая ERR_CONNECTION_TIMED_OUT
                const isTimeout = error.message.includes('TIMED_OUT') || 
                                error.message.includes('timeout') ||
                                error.message.includes('ERR_CONNECTION_TIMED_OUT');
                
                const errorMsg = isTimeout 
                    ? `Таймаут соединения с сервером (${endpoint}). Проверьте подключение к интернету.`
                    : `Ошибка подключения к серверу (${endpoint}). Проверьте интернет-соединение.`;
                
                logger.error(errorMsg, { error: error.message }, 'ApiService.request');
                throw new Error(errorMsg);
            }
            
            logger.error(`Ошибка запроса к ${endpoint}`, { error: error.message || error }, 'ApiService.request');
            throw error;
        }
    }

    // ============================================
    // Users
    // ============================================

    async getUsers(): Promise<any[]> {
        return this.request<any[]>('/users');
    }

    async getUser(id: number): Promise<any> {
        // Добавляем таймаут для getUser, чтобы избежать долгого ожидания
        return this.request<any>(`/users/${id}`, {
            signal: AbortSignal.timeout(10000) // 10 секунд таймаут
        });
    }

    async createUser(data: any): Promise<any> {
        return this.request<any>('/users', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateUser(id: number, data: any): Promise<any> {
        return this.request<any>(`/users/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteUser(id: number): Promise<void> {
        return this.request<void>(`/users/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Vehicles
    // ============================================

    async getVehicles(): Promise<any[]> {
        return this.request<any[]>('/vehicles');
    }

    async getVehicle(id: number): Promise<any> {
        return this.request<any>(`/vehicles/${id}`);
    }

    async createVehicle(data: any): Promise<any> {
        return this.request<any>('/vehicles', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateVehicle(id: number, data: any): Promise<any> {
        return this.request<any>(`/vehicles/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteVehicle(id: number): Promise<void> {
        return this.request<void>(`/vehicles/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Inventory
    // ============================================

    async getInventory(): Promise<any[]> {
        return this.request<any[]>('/inventory');
    }

    async getInventoryItem(id: number): Promise<any> {
        return this.request<any>(`/inventory/${id}`);
    }

    async createInventoryItem(data: any): Promise<any> {
        return this.request<any>('/inventory', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateInventoryItem(id: number, data: any): Promise<any> {
        return this.request<any>(`/inventory/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteInventoryItem(id: number): Promise<void> {
        return this.request<void>(`/inventory/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Work Orders
    // ============================================

    async getWorkOrders(): Promise<any[]> {
        return this.request<any[]>('/work-orders');
    }

    async getWorkOrder(id: number): Promise<any> {
        return this.request<any>(`/work-orders/${id}`);
    }

    async createWorkOrder(data: any): Promise<any> {
        return this.request<any>('/work-orders', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateWorkOrder(id: number, data: any): Promise<any> {
        return this.request<any>(`/work-orders/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteWorkOrder(id: number): Promise<void> {
        return this.request<void>(`/work-orders/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Services
    // ============================================

    async getServices(): Promise<any[]> {
        return this.request<any[]>('/services');
    }

    async getService(id: number): Promise<any> {
        return this.request<any>(`/services/${id}`);
    }

    async createService(data: any): Promise<any> {
        return this.request<any>('/services', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateService(id: number, data: any): Promise<any> {
        return this.request<any>(`/services/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteService(id: number): Promise<void> {
        return this.request<void>(`/services/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Authentication
    // ============================================

    /**
     * Авторизация пользователя
     */
    async login(email: string, password: string): Promise<{ user: any; token: string }> {
        try {
            logger.debug('Начало авторизации', { email }, 'ApiService.login');
            
            // Проверяем доступность сервера перед авторизацией (неблокирующая проверка с коротким таймаутом)
            // Используем Promise.race чтобы не ждать дольше 3 секунд
            const healthCheckPromise = this.checkServerHealth().catch(() => false);
            const timeoutPromise = new Promise<boolean>((resolve) => {
                setTimeout(() => resolve(false), 3000); // Максимум 3 секунды на health check
            });
            
            const isHealthy = await Promise.race([healthCheckPromise, timeoutPromise]);
            if (!isHealthy) {
                logger.warn('Health check не прошел или превысил таймаут, но продолжаем попытку авторизации', {}, 'ApiService.login');
            } else {
                logger.debug('Health check прошел успешно', {}, 'ApiService.login');
            }
            
            // Используем прямой fetch для login, так как это публичный endpoint и не требует CSRF
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.baseUrl}/auth/login`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ email, password }),
                    credentials: 'include', // Важно для cookies
                    signal: AbortSignal.timeout(45000) // 45 секунд таймаут
                });
            }, 'POST /auth/login');

            logger.debug('Ответ получен', { status: response.status, statusText: response.statusText }, 'ApiService.login');

            if (!response.ok) {
                let errorMessage = 'Ошибка авторизации';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorData.message || errorMessage;
                    logger.error('Ошибка авторизации', { status: response.status, error: errorMessage }, 'ApiService.login');
                } catch (e) {
                    const errorText = await response.text();
                    errorMessage = errorText || errorMessage;
                    logger.error('Ошибка при парсинге ответа', { status: response.status, errorText }, 'ApiService.login');
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();
            logger.debug('Данные авторизации получены', { hasData: !!data.data, hasToken: !!data.data?.token }, 'ApiService.login');

            if (!data.success) {
                throw new Error(data.error || 'Ошибка авторизации');
            }

            // Сохраняем токен
            if (data.data?.token) {
                localStorage.setItem('authToken', data.data.token);
                logger.debug('Токен сохранен в localStorage', {}, 'ApiService.login');
            } else {
                logger.warn('Токен не получен в ответе', { data }, 'ApiService.login');
            }

            if (!data.data || !data.data.user) {
                logger.error('Ответ не содержит данные пользователя', { data }, 'ApiService.login');
                throw new Error('Ошибка авторизации: неверный ответ сервера');
            }

            return data.data;
        } catch (error: any) {
            logger.error('Ошибка при авторизации', { error: error.message || error }, 'ApiService.login');
            
            // Улучшенная обработка ошибок таймаута и сети
            if (error.name === 'TimeoutError' || error.name === 'AbortError') {
                throw new Error('Сервер не отвечает в течение 45 секунд. Проверьте подключение к интернету или попробуйте позже.');
            }
            
            const errorMsg = error.message || '';
            if (errorMsg.includes('Failed to fetch') || 
                errorMsg.includes('network') || 
                errorMsg.includes('ERR_CONNECTION_TIMED_OUT') ||
                errorMsg.includes('TIMED_OUT')) {
                throw new Error('Не удалось подключиться к серверу. Проверьте подключение к интернету и попробуйте снова.');
            }
            
            throw error;
        }
    }

    /**
     * Регистрация нового пользователя
     * ВАЖНО: Роль всегда CLIENT при регистрации через сайт
     */
    async register(userData: {
        name: string;
        email: string;
        password: string;
        phone?: string;
    }): Promise<{ user: any; token: string }> {
        try {
            logger.debug('Начало регистрации', { email: userData.email }, 'ApiService.register');
            
            // Проверяем доступность сервера перед регистрацией (но не блокируем, если проверка не прошла)
            const isHealthy = await this.checkServerHealth().catch(() => false);
            if (!isHealthy) {
                logger.warn('Health check не прошел, но продолжаем попытку регистрации', {}, 'ApiService.register');
            }
            
            // Используем прямой fetch для register, так как это публичный endpoint и не требует CSRF
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.baseUrl}/auth/register`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(userData),
                    credentials: 'include', // Важно для cookies
                    signal: AbortSignal.timeout(45000) // 45 секунд таймаут
                });
            }, 'POST /auth/register');

            logger.debug('Ответ получен', { status: response.status, statusText: response.statusText }, 'ApiService.register');

            if (!response.ok) {
                let errorMessage = 'Ошибка регистрации';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorData.message || errorMessage;
                    logger.error('Ошибка регистрации', { status: response.status, error: errorMessage }, 'ApiService.register');
                } catch (e) {
                    const errorText = await response.text();
                    errorMessage = errorText || errorMessage;
                    logger.error('Ошибка при парсинге ответа', { status: response.status, errorText }, 'ApiService.register');
                }
                throw new Error(errorMessage);
            }

            const data = await response.json();
            logger.debug('Данные регистрации получены', { hasData: !!data.data, hasToken: !!data.data?.token }, 'ApiService.register');

            if (!data.success) {
                throw new Error(data.error || 'Ошибка регистрации');
            }

            // Сохраняем токен
            if (data.data?.token) {
                localStorage.setItem('authToken', data.data.token);
                logger.debug('Токен сохранен в localStorage', {}, 'ApiService.register');
            } else {
                logger.warn('Токен не получен в ответе', { data }, 'ApiService.register');
            }

            if (!data.data || !data.data.user) {
                logger.error('Ответ не содержит данные пользователя', { data }, 'ApiService.register');
                throw new Error('Ошибка регистрации: неверный ответ сервера');
            }

            return data.data;
        } catch (error: any) {
            logger.error('Ошибка при регистрации', { error: error.message || error }, 'ApiService.register');
            
            // Улучшенная обработка ошибок таймаута и сети
            if (error.name === 'TimeoutError' || error.name === 'AbortError') {
                throw new Error('Сервер не отвечает в течение 45 секунд. Проверьте подключение к интернету или попробуйте позже.');
            }
            
            const errorMsg = error.message || '';
            if (errorMsg.includes('Failed to fetch') || 
                errorMsg.includes('network') || 
                errorMsg.includes('ERR_CONNECTION_TIMED_OUT') ||
                errorMsg.includes('TIMED_OUT')) {
                throw new Error('Не удалось подключиться к серверу. Проверьте подключение к интернету и попробуйте снова.');
            }
            
            throw error;
        }
    }

    /**
     * Выход из системы
     */
    logout(): void {
        localStorage.removeItem('authToken');
    }

    // ============================================
    // Car Wash Orders
    // ============================================

    async getCarWashOrders(): Promise<any[]> {
        return this.request<any[]>('/car-wash');
    }

    async getCarWashOrder(id: number): Promise<any> {
        return this.request<any>(`/car-wash/${id}`);
    }

    async createCarWashOrder(data: any): Promise<any> {
        return this.request<any>('/car-wash', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateCarWashOrder(id: number, data: any): Promise<any> {
        return this.request<any>(`/car-wash/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteCarWashOrder(id: number): Promise<void> {
        return this.request<void>(`/car-wash/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Suppliers
    // ============================================

    async getSuppliers(): Promise<any[]> {
        return this.request<any[]>('/suppliers');
    }

    async getSupplier(id: number): Promise<any> {
        return this.request<any>(`/suppliers/${id}`);
    }

    async createSupplier(data: any): Promise<any> {
        return this.request<any>('/suppliers', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateSupplier(id: number, data: any): Promise<any> {
        return this.request<any>(`/suppliers/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteSupplier(id: number): Promise<void> {
        return this.request<void>(`/suppliers/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Expenses
    // ============================================

    async getExpenses(): Promise<any[]> {
        return this.request<any[]>('/expenses');
    }

    async getExpense(id: number): Promise<any> {
        return this.request<any>(`/expenses/${id}`);
    }

    async createExpense(data: any): Promise<any> {
        return this.request<any>('/expenses', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateExpense(id: number, data: any): Promise<any> {
        return this.request<any>(`/expenses/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteExpense(id: number): Promise<void> {
        return this.request<void>(`/expenses/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Applications
    // ============================================

    async getApplications(): Promise<any[]> {
        return this.request<any[]>('/applications');
    }

    async getApplication(id: number): Promise<any> {
        return this.request<any>(`/applications/${id}`);
    }

    async createApplication(data: any): Promise<any> {
        // Публичный endpoint, не требует токена
        const response = await fetch(`${this.baseUrl}/applications`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data),
        });

        const result = await response.json();
        if (!response.ok) {
            throw new Error(result.error || 'Ошибка создания заявки');
        }
        return result.data || result;
    }

    async updateApplication(id: number, data: any): Promise<any> {
        return this.request<any>(`/applications/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteApplication(id: number): Promise<void> {
        return this.request<void>(`/applications/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Notes
    // ============================================

    async getNotes(): Promise<any[]> {
        return this.request<any[]>('/notes');
    }

    async getNote(id: number): Promise<any> {
        return this.request<any>(`/notes/${id}`);
    }

    async createNote(data: any): Promise<any> {
        return this.request<any>('/notes', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateNote(id: number, data: any): Promise<any> {
        return this.request<any>(`/notes/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteNote(id: number): Promise<void> {
        return this.request<void>(`/notes/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Notifications
    // ============================================

    async getNotifications(isRead?: boolean): Promise<any[]> {
        const query = isRead !== undefined ? `?isRead=${isRead}` : '';
        return this.request<any[]>(`/notifications${query}`);
    }

    async createNotification(data: {
        type: string;
        title: string;
        message: string;
        relatedId?: number;
        relatedType?: string;
        userId?: number;
    }): Promise<any> {
        return this.request<any>('/notifications', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async markNotificationAsRead(id: number): Promise<any> {
        return this.request<any>(`/notifications/${id}/read`, {
            method: 'PUT',
        });
    }

    async markAllNotificationsAsRead(): Promise<void> {
        return this.request<void>('/notifications/read-all', {
            method: 'PUT',
        });
    }

    async deleteNotification(id: number): Promise<void> {
        return this.request<void>(`/notifications/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Invoices
    // ============================================

    async getInvoices(): Promise<any[]> {
        return this.request<any[]>('/invoices');
    }

    async getInvoice(id: number): Promise<any> {
        return this.request<any>(`/invoices/${id}`);
    }

    async createInvoice(data: any): Promise<any> {
        return this.request<any>('/invoices', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateInvoice(id: number, data: any): Promise<any> {
        return this.request<any>(`/invoices/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteInvoice(id: number): Promise<void> {
        return this.request<void>(`/invoices/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Reviews
    // ============================================

    async getReviews(): Promise<any[]> {
        return this.request<any[]>('/reviews');
    }

    async getPublishedReviews(): Promise<any[]> {
        return this.request<any[]>('/reviews/published');
    }

    async getReview(id: number): Promise<any> {
        return this.request<any>(`/reviews/${id}`);
    }

    async createReview(data: any): Promise<any> {
        return this.request<any>('/reviews', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateReview(id: number, data: any): Promise<any> {
        return this.request<any>(`/reviews/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteReview(id: number): Promise<void> {
        return this.request<void>(`/reviews/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Cash Register
    // ============================================

    async getCashRegister(): Promise<{ balance: number; transactions: any[] }> {
        return this.request<{ balance: number; transactions: any[] }>('/cash-register');
    }

    async addCashTransaction(data: any): Promise<any> {
        return this.request<any>('/cash-register/transactions', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async deleteCashTransaction(id: number): Promise<void> {
        return this.request<void>(`/cash-register/transactions/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Calculations
    // ============================================

    async getCalculations(): Promise<any[]> {
        return this.request<any[]>('/calculations');
    }

    async getCalculation(id: number): Promise<any> {
        return this.request<any>(`/calculations/${id}`);
    }

    async createCalculation(data: any): Promise<any> {
        return this.request<any>('/calculations', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateCalculation(id: number, data: any): Promise<any> {
        return this.request<any>(`/calculations/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteCalculation(id: number): Promise<void> {
        return this.request<void>(`/calculations/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Self Service Car Wash
    // ============================================

    async getSelfServiceCarWashOrders(): Promise<any[]> {
        return this.request<any[]>('/self-service-car-wash');
    }

    async getSelfServiceCarWashOrder(id: number): Promise<any> {
        return this.request<any>(`/self-service-car-wash/${id}`);
    }

    async createSelfServiceCarWashOrder(data: any): Promise<any> {
        return this.request<any>('/self-service-car-wash', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    }

    async updateSelfServiceCarWashOrder(id: number, data: any): Promise<any> {
        return this.request<any>(`/self-service-car-wash/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });
    }

    async deleteSelfServiceCarWashOrder(id: number): Promise<void> {
        return this.request<void>(`/self-service-car-wash/${id}`, {
            method: 'DELETE',
        });
    }

    // ============================================
    // Visitors
    // ============================================

    async trackVisit(data: {
        sessionId: string;
        userId?: number;
        isCrmUser?: boolean;
        currentPage?: string;
        entryPage?: string;
        referrer?: string;
        ipAddress?: string;
    }): Promise<any> {
        // Публичный endpoint, не требует токена - некритичный запрос, используем throttler с таймаутом
        try {
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.baseUrl}/visitors/track`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data),
                    credentials: 'include',
                    signal: AbortSignal.timeout(10000) // 10 секунд таймаут для некритичных запросов
                });
            }, 'POST /visitors/track');

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Ошибка отслеживания визита');
            }
            return result.data || result;
        } catch (error: any) {
            // Graceful degradation: не блокируем работу приложения при ошибках трекинга
            logger.error('Ошибка при отслеживании визита', { error: error.message || error }, 'ApiService.trackVisit');
            // Возвращаем пустой объект вместо выброса ошибки
            return {};
        }
    }

    async updateVisitorActivity(data: {
        sessionId: string;
        isCrmUser?: boolean;
        currentPage?: string;
    }): Promise<any> {
        // Публичный endpoint, не требует токена - некритичный запрос, используем throttler с таймаутом
        try {
            const response = await requestThrottler.throttle(async () => {
                return await fetch(`${this.baseUrl}/visitors/activity`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data),
                    credentials: 'include',
                    signal: AbortSignal.timeout(10000) // 10 секунд таймаут для некритичных запросов
                });
            }, 'POST /visitors/activity');

            const result = await response.json();
            if (!response.ok) {
                throw new Error(result.error || 'Ошибка обновления активности');
            }
            return result.data || result;
        } catch (error: any) {
            // Graceful degradation: не блокируем работу приложения при ошибках обновления активности
            logger.error('Ошибка при обновлении активности', { error: error.message || error }, 'ApiService.updateVisitorActivity');
            // Возвращаем пустой объект вместо выброса ошибки
            return {};
        }
    }

    async getOnlineUsers(onlySiteVisitors: boolean = false): Promise<any[]> {
        return this.request<any[]>(`/visitors/online${onlySiteVisitors ? '?onlySiteVisitors=true' : ''}`);
    }

    async getVisitorStats(): Promise<any> {
        return this.request<any>('/visitors/stats');
    }

    async deleteVisitorSession(sessionId: string): Promise<void> {
        return this.request<void>(`/visitors/sessions/${sessionId}`, {
            method: 'DELETE',
        });
    }

    async cleanupOldVisitorSessions(): Promise<any> {
        return this.request<any>('/visitors/cleanup', {
            method: 'POST',
        });
    }

    /**
     * Проверить доступность API
     */
    async checkHealth(): Promise<boolean> {
        try {
            return await requestThrottler.throttle(async () => {
                const response = await fetch(`${this.baseUrl.replace('/api', '')}/health`);
                return response.ok;
            }, 'GET /health');
        } catch {
            return false;
        }
    }

    // ============================================
    // User Settings (замена localStorage)
    // ============================================

    async getUserSettings(): Promise<Record<string, any>> {
        return this.request<Record<string, any>>('/user-settings');
    }

    async getUserSetting(key: string): Promise<any> {
        return this.request<any>(`/user-settings/${key}`);
    }

    async setUserSetting(key: string, value: any): Promise<void> {
        return this.request<void>('/user-settings', {
            method: 'POST',
            body: JSON.stringify({ key, value }),
        });
    }

    async setBatchUserSettings(settings: Record<string, any>): Promise<void> {
        return this.request<void>('/user-settings/batch', {
            method: 'PUT',
            body: JSON.stringify({ settings }),
        });
    }

    async deleteUserSetting(key: string): Promise<void> {
        return this.request<void>(`/user-settings/${key}`, {
            method: 'DELETE',
        });
    }

    async deleteAllUserSettings(): Promise<void> {
        return this.request<void>('/user-settings', {
            method: 'DELETE',
        });
    }

    // ============================================
    // User Sessions (замена localStorage)
    // ============================================

    async createUserSession(): Promise<any> {
        return { success: true };
    }

    async getUserSessions(): Promise<any[]> {
        return [];
    }

    async validateUserSession(): Promise<any> {
        return { success: false };
    }

    async refreshUserSession(): Promise<any> {
        return { success: false };
    }

    async deleteUserSession(): Promise<void> {
        return;
    }

    async logoutAllUserSessions(): Promise<void> {
        return;
    }

    // ============================================
    // PAYROLL API METHODS
    // ============================================

    // Настройки сотрудников
    async getPayrollEmployeeSettings(): Promise<any[]> {
        return this.request('/payroll-server/employee-settings');
    }

    async getPayrollEmployeeSettingsByEmployee(employeeId: number): Promise<any> {
        return this.request(`/payroll-server/employee-settings/${employeeId}`);
    }

    async savePayrollEmployeeSettings(settings: any): Promise<any> {
        return this.request('/payroll-server/employee-settings', {
            method: 'POST',
            body: JSON.stringify(settings)
        });
    }

    // Расчетные периоды
    async getPayrollPeriods(): Promise<any[]> {
        return this.request('/payroll-server/periods');
    }

    async getPayrollPeriod(periodId: number): Promise<any> {
        return this.request(`/payroll-server/periods/${periodId}`);
    }

    async savePayrollPeriod(period: any): Promise<any> {
        return this.request('/payroll-server/periods', {
            method: 'POST',
            body: JSON.stringify(period)
        });
    }

    // Расчетные листы
    async getPayrollEntries(periodId?: number): Promise<any[]> {
        const url = periodId ? `/payroll-server/entries?periodId=${periodId}` : '/payroll-server/entries';
        return this.request(url);
    }

    async savePayrollEntry(entry: any): Promise<any> {
        return this.request('/payroll-server/entries', {
            method: 'POST',
            body: JSON.stringify(entry)
        });
    }

    async updatePayrollEntry(entryId: number, updates: any): Promise<any> {
        return this.request(`/payroll-server/entries/${entryId}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deletePayrollEntry(entryId: number): Promise<void> {
        return this.request(`/payroll-server/entries/${entryId}`, {
            method: 'DELETE'
        });
    }

    // Бонусы
    async getPayrollBonuses(): Promise<any[]> {
        return this.request('/payroll-server/bonuses');
    }

    async getPayrollBonusesByPeriod(employeeId: number, startDate: string, endDate: string): Promise<any[]> {
        return this.request(`/payroll-server/bonuses/period?employeeId=${employeeId}&startDate=${startDate}&endDate=${endDate}`);
    }

    async savePayrollBonus(bonus: any): Promise<any> {
        return this.request('/payroll-server/bonuses', {
            method: 'POST',
            body: JSON.stringify(bonus)
        });
    }

    async updatePayrollBonus(bonusId: number, updates: any): Promise<any> {
        return this.request(`/payroll-server/bonuses/${bonusId}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deletePayrollBonus(bonusId: number): Promise<void> {
        return this.request(`/payroll-server/bonuses/${bonusId}`, {
            method: 'DELETE'
        });
    }

    // Удержания
    async getPayrollDeductions(): Promise<any[]> {
        return this.request('/payroll-server/deductions');
    }

    async getPayrollDeductionsByPeriod(employeeId: number, startDate: string, endDate: string): Promise<any[]> {
        return this.request(`/payroll-server/deductions/period?employeeId=${employeeId}&startDate=${startDate}&endDate=${endDate}`);
    }

    async savePayrollDeduction(deduction: any): Promise<any> {
        return this.request('/payroll-server/deductions', {
            method: 'POST',
            body: JSON.stringify(deduction)
        });
    }

    async updatePayrollDeduction(deductionId: number, updates: any): Promise<any> {
        return this.request(`/payroll-server/deductions/${deductionId}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    }

    async deletePayrollDeduction(deductionId: number): Promise<void> {
        return this.request(`/payroll-server/deductions/${deductionId}`, {
            method: 'DELETE'
        });
    }

    // Расчет зарплаты
    async calculatePayroll(data: any): Promise<any> {
        return this.request('/payroll-server/calculate', {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    /**
     * Получить платежи по заказ-наряду
     */
    async getWorkOrderPayments(workOrderId: number): Promise<WorkOrderPayment[]> {
        const response = await this.request<{ success: boolean; data: WorkOrderPayment[] }>(
            `/work-orders/${workOrderId}/payments`
        );
        return response.data || [];
    }

    /**
     * Создать платеж по заказ-наряду
     */
    async createWorkOrderPayment(
        workOrderId: number,
        data: {
            amount: number;
            paymentMethod?: 'cash' | 'card' | 'transfer';
            notes?: string;
        }
    ): Promise<WorkOrderPayment> {
        const response = await this.request<{ success: boolean; data: WorkOrderPayment }>(
            `/work-orders/${workOrderId}/payments`,
            {
                method: 'POST',
                body: JSON.stringify(data)
            }
        );
        return response.data;
    }

    /**
     * Удалить платеж
     */
    async deleteWorkOrderPayment(workOrderId: number, paymentId: number): Promise<void> {
        await this.request(
            `/work-orders/${workOrderId}/payments/${paymentId}`,
            {
                method: 'DELETE'
            }
        );
    }

    /**
     * Получить логи активности
     */
    async getActivityLogs(params?: {
        page?: number;
        limit?: number;
        action?: string;
        entityType?: string;
        entityId?: number;
        userId?: number;
        startDate?: string;
        endDate?: string;
        search?: string;
    }): Promise<{ logs: any[]; pagination: any }> {
        const queryParams = new URLSearchParams();
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, String(value));
                }
            });
        }
        const response = await this.request<{ success: boolean; data: { logs: any[]; pagination: any } }>(
            `/activity-logs?${queryParams.toString()}`
        );
        if (response.success && response.data) {
            return response.data;
        }
        return { logs: [], pagination: {} };
    }

    /**
     * Получить бизнес-метрики
     */
    async getBusinessMetrics(params?: {
        startDate?: string;
        endDate?: string;
    }): Promise<any> {
        const queryParams = new URLSearchParams();
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, String(value));
                }
            });
        }
        const response = await this.request<{ success: boolean; data: any }>(
            `/business-metrics${queryParams.toString() ? `?${queryParams.toString()}` : ''}`
        );
        return response.data || {};
    }

    /**
     * Получить все задолженности
     */
    async getDebts(): Promise<any[]> {
        const response = await this.request<{ success: boolean; data: any[] }>(
            '/debts'
        );
        return response.data || [];
    }

    /**
     * Получить статистику по задолженностям
     */
    async getDebtStatistics(): Promise<any> {
        const response = await this.request<{ success: boolean; data: any }>(
            '/debts/statistics'
        );
        return response.data || {};
    }

    /**
     * Отправить напоминание о задолженности
     */
    async sendDebtReminder(workOrderId: number): Promise<void> {
        await this.request(`/debts/${workOrderId}/remind`, {
            method: 'POST'
        });
    }

    /**
     * Отправить напоминания для всех задолженностей
     */
    async sendAllDebtReminders(): Promise<void> {
        await this.request('/debts/remind-all', {
            method: 'POST'
        });
    }

    /**
     * Получить статистику по логам
     */
    async getActivityLogsStats(params?: {
        startDate?: string;
        endDate?: string;
    }): Promise<any> {
        const queryParams = new URLSearchParams();
        if (params) {
            Object.entries(params).forEach(([key, value]) => {
                if (value !== undefined && value !== null && value !== '') {
                    queryParams.append(key, String(value));
                }
            });
        }
        const response = await this.request<{ success: boolean; data: any }>(
            `/activity-logs/stats?${queryParams.toString()}`
        );
        return response.data || {};
    }
}

export const apiService = new ApiService();

