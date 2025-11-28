/**
 * Smart Appointment Service
 * Алгоритм "Умной записи" с проверкой загрузки и наличия запчастей
 * 
 * Этот сервис реализует логику из Модуля 2.2:
 * - Проверка загрузки постов/механиков
 * - Проверка наличия запчастей на складе
 * - Предложение только доступных слотов
 */

import type { Service, InventoryItem, Appointment, Resource, User } from '../types/core';

export interface AvailableSlot {
    date: string; // YYYY-MM-DD
    time: string; // HH:mm
    resourceId: number;
    resourceName: string;
    employeeId: number;
    employeeName: string;
    duration: number; // минуты
    canProceed: boolean; // Все проверки пройдены
    missingParts?: Array<{ name: string; required: number; available: number }>;
}

export interface AppointmentRequest {
    serviceIds: number[]; // Список услуг
    clientId: number;
    vehicleId: number;
    preferredDate?: string; // YYYY-MM-DD
    preferredTime?: string; // HH:mm
    dateFrom: string; // Начало диапазона поиска
    dateTo: string; // Конец диапазона поиска
}

export class SmartAppointmentService {
    /**
     * Алгоритм "Умной записи"
     * 
     * Шаг 1: Получить список услуг запроса
     * Шаг 2: Проверить требуемые запчасти
     * Шаг 3: Проверить наличие на складе
     * Шаг 4: Найти доступные слоты (ресурсы + механики)
     * Шаг 5: Отфильтровать слоты, где одновременно:
     *        - Свободен ресурс
     *        - Свободен механик
     *        - Есть все необходимые запчасти
     * Шаг 6: Вернуть отфильтрованные слоты
     */
    static async getAvailableSlots(
        request: AppointmentRequest,
        services: Service[],
        inventory: InventoryItem[],
        existingAppointments: Appointment[],
        resources: Resource[],
        employees: User[],
        servicePartsRequirements: Array<{ serviceId: number; inventoryItemId?: number; partName: string; quantity: number }>
    ): Promise<AvailableSlot[]> {
        const availableSlots: AvailableSlot[] = [];
        
        // Шаг 1: Получить услуги запроса
        const requestedServices = services.filter(s => request.serviceIds.includes(s.id));
        
        if (requestedServices.length === 0) {
            throw new Error('Услуги не найдены');
        }
        
        // Шаг 2-3: Проверить требуемые запчасти и наличие на складе
        const requiredParts = this.calculateRequiredParts(
            requestedServices,
            servicePartsRequirements,
            inventory
        );
        
        // Шаг 4-5: Найти доступные слоты
        const dateRange = this.generateDateRange(request.dateFrom, request.dateTo);
        
        for (const date of dateRange) {
            // Получить рабочие слоты для этого дня
            const daySlots = this.generateTimeSlots(date, '09:00', '18:00', 60); // Слоты по 60 минут
            
            for (const slot of daySlots) {
                // Проверить каждый ресурс
                for (const resource of resources.filter(r => r.isActive)) {
                    // Проверить каждого механика
                    for (const employee of employees.filter(e => 
                        e.role === 'employee' && 
                        e.isActive &&
                        (e.position === 'Мастер' || e.position === 'Автоэлектрик') // Подходящие специалисты
                    )) {
                        // Проверить, свободен ли ресурс и механик в это время
                        const isResourceAvailable = this.isResourceAvailable(
                            resource.id,
                            slot.startTime,
                            slot.endTime,
                            date,
                            existingAppointments,
                            requestedServices
                        );
                        
                        const isEmployeeAvailable = this.isEmployeeAvailable(
                            employee.id,
                            slot.startTime,
                            slot.endTime,
                            date,
                            existingAppointments
                        );
                        
                        // Проверить наличие запчастей
                        const partsCheck = this.checkPartsAvailability(requiredParts, inventory);
                        
                        if (isResourceAvailable && isEmployeeAvailable && partsCheck.allAvailable) {
                            availableSlots.push({
                                date,
                                time: slot.startTime,
                                resourceId: resource.id,
                                resourceName: resource.name,
                                employeeId: employee.id,
                                employeeName: employee.name,
                                duration: this.calculateTotalDuration(requestedServices),
                                canProceed: true
                            });
                        } else if (isResourceAvailable && isEmployeeAvailable && !partsCheck.allAvailable) {
                            // Ресурс и механик свободны, но не хватает запчастей
                            availableSlots.push({
                                date,
                                time: slot.startTime,
                                resourceId: resource.id,
                                resourceName: resource.name,
                                employeeId: employee.id,
                                employeeName: employee.name,
                                duration: this.calculateTotalDuration(requestedServices),
                                canProceed: false,
                                missingParts: partsCheck.missing
                            });
                        }
                    }
                }
            }
        }
        
        // Сортировка: сначала доступные слоты, потом по дате/времени
        availableSlots.sort((a, b) => {
            if (a.canProceed !== b.canProceed) {
                return a.canProceed ? -1 : 1;
            }
            if (a.date !== b.date) {
                return a.date.localeCompare(b.date);
            }
            return a.time.localeCompare(b.time);
        });
        
        return availableSlots;
    }
    
    /**
     * Расчет требуемых запчастей для списка услуг
     */
    private static calculateRequiredParts(
        services: Service[],
        requirements: Array<{ serviceId: number; inventoryItemId?: number; partName: string; quantity: number }>,
        inventory: InventoryItem[]
    ): Array<{ itemId?: number; name: string; quantity: number; available: number }> {
        const partsMap = new Map<number | string, { name: string; quantity: number; available: number }>();
        
        for (const service of services) {
            const serviceRequirements = requirements.filter(r => r.serviceId === service.id);
            
            for (const req of serviceRequirements) {
                const key = req.inventoryItemId || req.partName;
                const inventoryItem = req.inventoryItemId 
                    ? inventory.find(i => i.id === req.inventoryItemId)
                    : null;
                
                const available = inventoryItem ? inventoryItem.quantity : 0;
                
                if (partsMap.has(key)) {
                    const existing = partsMap.get(key)!;
                    existing.quantity += req.quantity;
                } else {
                    partsMap.set(key, {
                        name: req.partName,
                        quantity: req.quantity,
                        available
                    });
                }
            }
        }
        
        return Array.from(partsMap.entries()).map(([key, value]) => ({
            itemId: typeof key === 'number' ? key : undefined,
            name: value.name,
            quantity: value.quantity,
            available: value.available
        }));
    }
    
    /**
     * Проверка доступности ресурса
     */
    private static isResourceAvailable(
        resourceId: number,
        startTime: string,
        endTime: string,
        date: string,
        appointments: Appointment[],
        services: Service[]
    ): boolean {
        // Проверить существующие записи на этот ресурс в это время
        const conflictingAppointments = appointments.filter(apt => {
            if (apt.resourceId !== resourceId) return false;
            if (apt.scheduledDate !== date) return false;
            if (apt.status === 'cancelled' || apt.status === 'completed') return false;
            
            const aptStart = apt.scheduledTime || '00:00';
            const aptDuration = apt.services?.reduce((sum, s) => sum + (s.duration || 60), 0) || 60;
            const aptEnd = this.addMinutes(aptStart, aptDuration);
            
            // Проверка пересечения временных интервалов
            return this.timeRangesOverlap(startTime, endTime, aptStart, aptEnd);
        });
        
        return conflictingAppointments.length === 0;
    }
    
    /**
     * Проверка доступности механика
     */
    private static isEmployeeAvailable(
        employeeId: number,
        startTime: string,
        endTime: string,
        date: string,
        appointments: Appointment[]
    ): boolean {
        const conflictingAppointments = appointments.filter(apt => {
            if (apt.employeeId !== employeeId) return false;
            if (apt.scheduledDate !== date) return false;
            if (apt.status === 'cancelled' || apt.status === 'completed') return false;
            
            const aptStart = apt.scheduledTime || '00:00';
            const aptDuration = apt.services?.reduce((sum, s) => sum + (s.duration || 60), 0) || 60;
            const aptEnd = this.addMinutes(aptStart, aptDuration);
            
            return this.timeRangesOverlap(startTime, endTime, aptStart, aptEnd);
        });
        
        return conflictingAppointments.length === 0;
    }
    
    /**
     * Проверка наличия запчастей
     */
    private static checkPartsAvailability(
        requiredParts: Array<{ itemId?: number; name: string; quantity: number; available: number }>,
        inventory: InventoryItem[]
    ): { allAvailable: boolean; missing: Array<{ name: string; required: number; available: number }> } {
        const missing: Array<{ name: string; required: number; available: number }> = [];
        
        for (const part of requiredParts) {
            if (part.available < part.quantity) {
                missing.push({
                    name: part.name,
                    required: part.quantity,
                    available: part.available
                });
            }
        }
        
        return {
            allAvailable: missing.length === 0,
            missing
        };
    }
    
    /**
     * Генерация диапазона дат
     */
    private static generateDateRange(startDate: string, endDate: string): string[] {
        const dates: string[] = [];
        const start = new Date(startDate);
        const end = new Date(endDate);
        
        for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
            dates.push(d.toISOString().split('T')[0]);
        }
        
        return dates;
    }
    
    /**
     * Генерация временных слотов
     */
    private static generateTimeSlots(
        date: string,
        startTime: string,
        endTime: string,
        slotDuration: number
    ): Array<{ startTime: string; endTime: string }> {
        const slots: Array<{ startTime: string; endTime: string }> = [];
        const [startHour, startMin] = startTime.split(':').map(Number);
        const [endHour, endMin] = endTime.split(':').map(Number);
        
        let current = new Date();
        current.setHours(startHour, startMin, 0, 0);
        const end = new Date();
        end.setHours(endHour, endMin, 0, 0);
        
        while (current < end) {
            const slotStart = `${String(current.getHours()).padStart(2, '0')}:${String(current.getMinutes()).padStart(2, '0')}`;
            const slotEndTime = new Date(current.getTime() + slotDuration * 60000);
            const slotEnd = `${String(slotEndTime.getHours()).padStart(2, '0')}:${String(slotEndTime.getMinutes()).padStart(2, '0')}`;
            
            slots.push({ startTime: slotStart, endTime: slotEnd });
            
            current.setTime(current.getTime() + slotDuration * 60000);
        }
        
        return slots;
    }
    
    /**
     * Расчет общей длительности услуг
     */
    private static calculateTotalDuration(services: Service[]): number {
        return services.reduce((sum, s) => sum + (s.durationMinutes || 60), 0);
    }
    
    /**
     * Проверка пересечения временных интервалов
     */
    private static timeRangesOverlap(
        start1: string,
        end1: string,
        start2: string,
        end2: string
    ): boolean {
        const [h1, m1] = start1.split(':').map(Number);
        const [h2, m2] = end1.split(':').map(Number);
        const [h3, m3] = start2.split(':').map(Number);
        const [h4, m4] = end2.split(':').map(Number);
        
        const time1 = h1 * 60 + m1;
        const time2 = h2 * 60 + m2;
        const time3 = h3 * 60 + m3;
        const time4 = h4 * 60 + m4;
        
        return !(time2 <= time3 || time4 <= time1);
    }
    
    /**
     * Добавить минуты к времени
     */
    private static addMinutes(time: string, minutes: number): string {
        const [h, m] = time.split(':').map(Number);
        const totalMinutes = h * 60 + m + minutes;
        const newH = Math.floor(totalMinutes / 60);
        const newM = totalMinutes % 60;
        return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`;
    }
    
    /**
     * Создание записи с автоматическим резервированием запчастей
     */
    static async createAppointmentWithReservation(
        request: AppointmentRequest,
        slot: AvailableSlot,
        services: Service[],
        inventory: InventoryItem[],
        servicePartsRequirements: Array<{ serviceId: number; inventoryItemId?: number; partName: string; quantity: number }>
    ): Promise<{ appointment: Partial<Appointment>; reservations: Array<{ itemId: number; quantity: number }> }> {
        if (!slot.canProceed) {
            throw new Error('Невозможно создать запись: не хватает запчастей');
        }
        
        // Создать appointment
        const appointment: Partial<Appointment> = {
            clientId: request.clientId,
            vehicleId: request.vehicleId,
            scheduledDate: slot.date,
            scheduledTime: slot.time,
            resourceId: slot.resourceId,
            employeeId: slot.employeeId,
            serviceIds: request.serviceIds,
            status: 'pending_confirmation'
        };
        
        // Рассчитать резервирования
        const requiredParts = this.calculateRequiredParts(
            services.filter(s => request.serviceIds.includes(s.id)),
            servicePartsRequirements,
            inventory
        );
        
        const reservations = requiredParts
            .filter(p => p.itemId !== undefined)
            .map(p => ({
                itemId: p.itemId!,
                quantity: p.quantity
            }));
        
        return { appointment, reservations };
    }
}

