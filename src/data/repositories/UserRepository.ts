/**
 * Репозиторий для работы с пользователями
 */

import { BaseRepository } from './BaseRepository';
import { User } from '../../shared/types';

export class UserRepository extends BaseRepository<User> {
    protected endpoint = '/users';

    /**
     * Получить пользователей по роли
     */
    async getByRole(role: User['role']): Promise<User[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<User[]>(`${this.endpoint}?role=${role}`);
        } catch (error) {
            throw new Error(`Ошибка при получении пользователей по роли: ${error}`);
        }
    }

    /**
     * Получить пользователя по email
     */
    async getByEmail(email: string): Promise<User | null> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<User>(`${this.endpoint}/email/${email}`);
        } catch (error) {
            return null;
        }
    }
}

export const userRepository = new UserRepository();

