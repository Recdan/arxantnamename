/**
 * Репозиторий для работы с автомобилями
 */

import { BaseRepository } from './BaseRepository';
import { Vehicle } from '../../shared/types';

export class VehicleRepository extends BaseRepository<Vehicle> {
    protected endpoint = '/vehicles';

    /**
     * Получить автомобили владельца
     */
    async getByOwnerId(ownerId: number): Promise<Vehicle[]> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<Vehicle[]>(`${this.endpoint}?ownerId=${ownerId}`);
        } catch (error) {
            throw new Error(`Ошибка при получении автомобилей владельца: ${error}`);
        }
    }

    /**
     * Получить автомобиль по VIN
     */
    async getByVIN(vin: string): Promise<Vehicle | null> {
        try {
            const apiService = await this.getApiService();
            return await apiService.request<Vehicle>(`${this.endpoint}/vin/${vin}`);
        } catch (error) {
            return null;
        }
    }
}

export const vehicleRepository = new VehicleRepository();

