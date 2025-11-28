/**
 * ScheduleServerService
 * Сервис для работы с расписанием через серверное API (замена localStorage)
 */

import { apiService } from './ApiService';
import { logger } from './Logger';

export interface AvailableSlot {
    time: string;
    available: boolean;
    resourceId?: number;
    employeeId?: number;
}

export interface AppointmentData {
    clientName: string;
    clientPhone: string;
    serviceType: string;
    date: string;
    time: string;
    resourceId?: number;
    employeeId?: number;
    notes?: string;
}

export interface Appointment {
    id: number;
    clientName: string;
    clientPhone: string;
    serviceType: string;
    date: string;
    time: string;
    resourceId?: number;
    employeeId?: number;
    notes?: string;
    status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled';
    createdAt: string;
    updatedAt: string;
}

export class ScheduleServerService {
    /**
     * Получить доступные слоты для записи
     */
    static async getAvailableSlots(date: string): Promise<AvailableSlot[]> {
        try {
            // Пока используем серверные настройки для хранения расписания
            const response = await apiService.getUserSetting('schedule_appointments');
            const appointments = response.success && response.data ? response.data.value : [];
            
            const resourcesResponse = await apiService.getUserSetting('schedule_resources');
            const resources = resourcesResponse.success && resourcesResponse.data ? resourcesResponse.data.value : [
                { id: 1, name: 'Подъемник 1', type: 'lift' },
                { id: 2, name: 'Подъемник 2', type: 'lift' },
                { id: 3, name: 'Мойка', type: 'wash' }
            ];

            // Генерируем слоты с 9:00 до 18:00 с интервалом в 1 час
            const slots: AvailableSlot[] = [];
            for (let hour = 9; hour < 18; hour++) {
                const time = `${hour.toString().padStart(2, '0')}:00`;
                
                // Проверяем, занят ли слот
                const isBooked = appointments.some((apt: any) => 
                    apt.date === date && apt.time === time
                );

                slots.push({
                    time,
                    available: !isBooked,
                    resourceId: resources[0]?.id,
                    employeeId: undefined
                });
            }

            return slots;
        } catch (error) {
            logger.error('Ошибка при получении доступных слотов:', error);
            // Возвращаем базовые слоты в случае ошибки
            const slots: AvailableSlot[] = [];
            for (let hour = 9; hour < 18; hour++) {
                const time = `${hour.toString().padStart(2, '0')}:00`;
                slots.push({
                    time,
                    available: true
                });
            }
            return slots;
        }
    }

    /**
     * Создать новую запись
     */
    static async createAppointment(appointmentData: AppointmentData): Promise<{ id: number } | null> {
        try {
            // Получаем существующие записи
            const response = await apiService.getUserSetting('schedule_appointments');
            const appointments = response.success && response.data ? response.data.value : [];

            // Создаем новую запись
            const newAppointment: Appointment = {
                id: Date.now(), // Временный ID
                ...appointmentData,
                status: 'scheduled',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            };

            // Добавляем к существующим записям
            const updatedAppointments = [...appointments, newAppointment];

            // Сохраняем обновленный список
            await apiService.setUserSetting('schedule_appointments', updatedAppointments);

            return { id: newAppointment.id };
        } catch (error) {
            logger.error('Ошибка при создании записи:', error);
            return null;
        }
    }

    /**
     * Получить все записи
     */
    static async getAllAppointments(): Promise<Appointment[]> {
        try {
            const response = await apiService.getUserSetting('schedule_appointments');
            return response.success && response.data ? response.data.value : [];
        } catch (error) {
            logger.error('Ошибка при получении записей:', error);
            return [];
        }
    }

    /**
     * Обновить запись
     */
    static async updateAppointment(id: number, updates: Partial<AppointmentData & { status: string }>): Promise<boolean> {
        try {
            const response = await apiService.getUserSetting('schedule_appointments');
            const appointments = response.success && response.data ? response.data.value : [];

            const appointmentIndex = appointments.findIndex((apt: Appointment) => apt.id === id);
            if (appointmentIndex === -1) {
                return false;
            }

            // Обновляем запись
            appointments[appointmentIndex] = {
                ...appointments[appointmentIndex],
                ...updates,
                updatedAt: new Date().toISOString()
            };

            // Сохраняем обновленный список
            await apiService.setUserSetting('schedule_appointments', appointments);

            return true;
        } catch (error) {
            logger.error('Ошибка при обновлении записи:', error);
            return false;
        }
    }

    /**
     * Удалить запись
     */
    static async deleteAppointment(id: number): Promise<boolean> {
        try {
            const response = await apiService.getUserSetting('schedule_appointments');
            const appointments = response.success && response.data ? response.data.value : [];

            const filteredAppointments = appointments.filter((apt: Appointment) => apt.id !== id);

            // Сохраняем обновленный список
            await apiService.setUserSetting('schedule_appointments', filteredAppointments);

            return true;
        } catch (error) {
            logger.error('Ошибка при удалении записи:', error);
            return false;
        }
    }

    /**
     * Проверить доступность слота
     */
    static async checkAvailability(
        date: string,
        time: string,
        resourceId?: number,
        employeeId?: number
    ): Promise<boolean> {
        try {
            const appointments = await this.getAllAppointments();

            // Проверяем конфликты
            const conflicting = appointments.find((apt: Appointment) => 
                apt.date === date && 
                apt.time === time &&
                apt.status !== 'cancelled' &&
                (resourceId ? apt.resourceId === resourceId : true) &&
                (employeeId ? apt.employeeId === employeeId : true)
            );

            return !conflicting;
        } catch (error) {
            logger.error('Ошибка при проверке доступности:', error);
            return false;
        }
    }

    /**
     * Получить записи за определенный период
     */
    static async getAppointmentsByDateRange(startDate: string, endDate: string): Promise<Appointment[]> {
        try {
            const appointments = await this.getAllAppointments();
            
            return appointments.filter((apt: Appointment) => 
                apt.date >= startDate && 
                apt.date <= endDate &&
                apt.status !== 'cancelled'
            );
        } catch (error) {
            logger.error('Ошибка при получении записей за период:', error);
            return [];
        }
    }

    /**
     * Получить записи для конкретного сотрудника
     */
    static async getAppointmentsByEmployee(employeeId: number, date?: string): Promise<Appointment[]> {
        try {
            const appointments = await this.getAllAppointments();
            
            return appointments.filter((apt: Appointment) => 
                apt.employeeId === employeeId &&
                (date ? apt.date === date : true) &&
                apt.status !== 'cancelled'
            );
        } catch (error) {
            logger.error('Ошибка при получении записей сотрудника:', error);
            return [];
        }
    }

    /**
     * Получить статистику записей
     */
    static async getAppointmentStats(startDate: string, endDate: string): Promise<{
        total: number;
        completed: number;
        cancelled: number;
        scheduled: number;
        byService: Record<string, number>;
    }> {
        try {
            const appointments = await this.getAppointmentsByDateRange(startDate, endDate);
            
            const stats = {
                total: appointments.length,
                completed: 0,
                cancelled: 0,
                scheduled: 0,
                byService: {} as Record<string, number>
            };

            appointments.forEach(apt => {
                // Подсчет по статусам
                if (apt.status === 'completed') stats.completed++;
                else if (apt.status === 'cancelled') stats.cancelled++;
                else stats.scheduled++;

                // Подсчет по услугам
                if (stats.byService[apt.serviceType]) {
                    stats.byService[apt.serviceType]++;
                } else {
                    stats.byService[apt.serviceType] = 1;
                }
            });

            return stats;
        } catch (error) {
            logger.error('Ошибка при получении статистики:', error);
            return {
                total: 0,
                completed: 0,
                cancelled: 0,
                scheduled: 0,
                byService: {}
            };
        }
    }
}
