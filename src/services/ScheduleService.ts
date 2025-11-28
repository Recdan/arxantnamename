// ============================================
// ScheduleService - Управление расписанием и записями
// ============================================

import { apiService } from './ApiService';
import { logger } from './Logger';

export interface AvailableSlot {
    date: string;
    time: string;
    resourceId?: number;
    employeeId?: number;
    available: boolean;
}

export interface AppointmentData {
    serviceId: number;
    serviceName: string;
    preferredDate: string;
    preferredTime: string;
    clientName: string;
    clientPhone: string;
    vehicleId?: number;
    vehicleInfo?: string;
    resourceId?: number;
    employeeId?: number;
    status?: string;
    source?: string;
    notes?: string;
}

export class ScheduleService {
    private static storageKey = {
        appointments: 'appointments',
        resources: 'resources',
        schedule: 'schedule'
    };

    /**
     * Получить доступные слоты на дату
     */
    static async getAvailableSlots(date: string): Promise<AvailableSlot[]> {
        // В реальной системе это обращение к БД
        // Здесь эмуляция через серверное хранение
        
        const appointments = await this.getAllAppointments();
        const resources = await this.getAllResources();
        
        // Фильтруем существующие записи на эту дату
        const busySlots = appointments
            .filter(apt => apt.scheduled_date === date && apt.status !== 'cancelled')
            .map(apt => `${apt.scheduled_date}T${apt.scheduled_time}`);
        
        // Генерируем стандартные слоты (9:00 - 18:00, каждый час)
        const slots: AvailableSlot[] = [];
        const hours = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18];
        
        for (const hour of hours) {
            const time = `${hour.toString().padStart(2, '0')}:00`;
            const slotKey = `${date}T${time}`;
            
            slots.push({
                date,
                time,
                available: !busySlots.includes(slotKey)
            });
        }
        
        return slots.filter(slot => slot.available || slots.length < 3); // Показываем хотя бы 3 слота
    }

    /**
     * Создать запись на прием
     */
    static async createAppointment(data: AppointmentData): Promise<{ id: number }> {
        const appointments = await this.getAllAppointments();
        
        const newAppointment = {
            id: Date.now(), // Временный ID
            client_name: data.clientName,
            client_phone: data.clientPhone,
            vehicle_id: data.vehicleId,
            vehicle_info: data.vehicleInfo || '',
            resource_id: data.resourceId,
            employee_id: data.employeeId,
            service_id: data.serviceId,
            service_name: data.serviceName,
            scheduled_date: data.preferredDate,
            scheduled_time: data.preferredTime,
            duration_minutes: 60,
            status: data.status || 'pending_confirmation',
            source: data.source || 'manual',
            notes: data.notes,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        };
        
        appointments.push(newAppointment);
        await apiService.saveUserSetting('schedule_appointments', appointments);
        
        return { id: newAppointment.id };
    }

    /**
     * Проверить доступность ресурса и мастера
     */
    static async checkAvailability(
        date: string,
        time: string,
        resourceId?: number,
        employeeId?: number
    ): Promise<boolean> {
        const appointments = await this.getAllAppointments();
        
        const conflicting = appointments.find(apt => 
            apt.scheduled_date === date &&
            apt.scheduled_time === time &&
            apt.status !== 'cancelled' &&
            (resourceId ? apt.resource_id === resourceId : true) &&
            (employeeId ? apt.employee_id === employeeId : true)
        );
        
        return !conflicting;
    }

    private static async getAllAppointments(): Promise<any[]> {
        try {
            const response = await apiService.getUserSetting('schedule_appointments');
            return response.success && response.data ? response.data.value : [];
        } catch (error) {
            logger.error('Ошибка получения записей:', error);
            return [];
        }
    }

    private static async getAllResources(): Promise<any[]> {
        try {
            const response = await apiService.getUserSetting('schedule_resources');
            return response.success && response.data ? response.data.value : [];
        } catch (error) {
            logger.error('Ошибка получения ресурсов:', error);
            return [];
        }
    }
}

