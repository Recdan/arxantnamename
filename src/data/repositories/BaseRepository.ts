/**
 * Базовый репозиторий для работы с данными
 * Реализует паттерн Repository для абстракции доступа к данным
 */

export interface Repository<T> {
    getAll(): Promise<T[]>;
    getById(id: number): Promise<T | null>;
    create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T>;
    update(id: number, data: Partial<T>): Promise<T>;
    delete(id: number): Promise<boolean>;
}

export abstract class BaseRepository<T> implements Repository<T> {
    protected abstract endpoint: string;

    protected async getApiService() {
        const { apiService } = await import('../api/ApiService');
        return apiService;
    }

    async getAll(): Promise<T[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<T[]>(this.endpoint);
        } catch (error) {
            throw new Error(`Ошибка при получении данных: ${error}`);
        }
    }

    async getById(id: number): Promise<T | null> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<T>(`${this.endpoint}/${id}`);
        } catch (error) {
            throw new Error(`Ошибка при получении записи: ${error}`);
        }
    }

    async create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'>): Promise<T> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<T>(this.endpoint, {
                method: 'POST',
                body: JSON.stringify(data)
            });
        } catch (error) {
            throw new Error(`Ошибка при создании записи: ${error}`);
        }
    }

    async update(id: number, data: Partial<T>): Promise<T> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<T>(`${this.endpoint}/${id}`, {
                method: 'PUT',
                body: JSON.stringify(data)
            });
        } catch (error) {
            throw new Error(`Ошибка при обновлении записи: ${error}`);
        }
    }

    async delete(id: number): Promise<boolean> {
        try {
            const apiService = await this.getApiService();
            await apiService.request(`${this.endpoint}/${id}`, {
                method: 'DELETE'
            });
            return true;
        } catch (error) {
            throw new Error(`Ошибка при удалении записи: ${error}`);
        }
    }
}

