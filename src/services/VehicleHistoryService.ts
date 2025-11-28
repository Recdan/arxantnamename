// ============================================
// VehicleHistoryService - Полная история транспортного средства
// Агрегирует данные из WorkOrders, Appointments, Inventory
// ============================================

export interface WorkOrder {
    id: number;
    orderNumber: string;
    clientId: number;
    clientName: string;
    vehicleId: number;
    description: string;
    status: string;
    createdAt: string;
    completedAt?: string;
    services: Array<{
        id: number;
        name: string;
        price: number;
    }>;
    parts: Array<{
        id: number;
        name: string;
        price: number;
        quantity: number;
    }>;
    totalPrice: number;
    employeeId?: number;
}

export interface Appointment {
    id: number;
    clientName: string;
    vehicleInfo: string;
    serviceName: string;
    scheduledDate: string;
    scheduledTime: string;
    status: string;
    createdAt: string;
}

export interface InventoryItem {
    id: number;
    name: string;
}

export interface HistoryEvent {
    id: string;
    type: 'work_order' | 'appointment' | 'service' | 'part_replacement';
    date: string;
    title: string;
    description: string;
    status: string;
    cost?: number;
    metadata?: Record<string, any>;
}

export interface VehicleHistory {
    vehicleId: number;
    vehicleInfo: {
        brand: string;
        model: string;
        year: number;
        plate?: string;
        vin: string;
    };
    ownerInfo: {
        id: number;
        name: string;
    };
    timeline: HistoryEvent[];
    statistics: {
        totalOrders: number;
        totalSpent: number;
        totalServices: number;
        totalPartsReplaced: number;
        lastServiceDate?: string;
        nextServiceDue?: string;
    };
}

export class VehicleHistoryService {
    /**
     * Получить полную историю транспортного средства
     */
    static getVehicleHistory(
        vehicleId: number,
        workOrders: WorkOrder[],
        appointments: Appointment[] = [],
        vehicles: Array<{
            id: number;
            brand: string;
            model: string;
            year: number;
            plate?: string;
            vin: string;
            ownerId: number;
        }>,
        users: Array<{
            id: number;
            name: string;
        }>
    ): VehicleHistory {
        const vehicle = vehicles.find(v => v.id === vehicleId);
        if (!vehicle) {
            throw new Error('Транспортное средство не найдено');
        }

        const owner = users.find(u => u.id === vehicle.ownerId);
        
        // Получаем все заказ-наряды для этого ТС
        const vehicleOrders = workOrders
            .filter(wo => wo.vehicleId === vehicleId)
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

        // Получаем все записи
        const vehicleAppointments = appointments
            .filter(apt => apt.vehicleInfo.includes(vehicle.brand) || apt.vehicleInfo.includes(vehicle.plate || ''))
            .sort((a, b) => new Date(b.scheduledDate).getTime() - new Date(a.scheduledDate).getTime());

        // Создаем таймлайн событий
        const timeline: HistoryEvent[] = [];

        // Добавляем заказ-наряды
        vehicleOrders.forEach(order => {
            timeline.push({
                id: `wo-${order.id}`,
                type: 'work_order',
                date: order.completedAt || order.createdAt,
                title: `Заказ-наряд №${order.orderNumber}`,
                description: order.description,
                status: order.status,
                cost: order.totalPrice,
                metadata: {
                    orderId: order.id,
                    servicesCount: order.services.length,
                    partsCount: order.parts.length,
                    employeeId: order.employeeId
                }
            });

            // Добавляем каждую услугу как отдельное событие
            order.services.forEach(service => {
                timeline.push({
                    id: `service-${order.id}-${service.id}`,
                    type: 'service',
                    date: order.completedAt || order.createdAt,
                    title: service.name,
                    description: `Выполнена в рамках заказа №${order.orderNumber}`,
                    status: 'completed',
                    cost: service.price,
                    metadata: {
                        orderId: order.id,
                        serviceId: service.id
                    }
                });
            });

            // Добавляем каждую установленную запчасть
            order.parts.forEach(part => {
                timeline.push({
                    id: `part-${order.id}-${part.id}`,
                    type: 'part_replacement',
                    date: order.completedAt || order.createdAt,
                    title: `Заменена: ${part.name}`,
                    description: `Количество: ${part.quantity}. В рамках заказа №${order.orderNumber}`,
                    status: 'completed',
                    cost: part.price * part.quantity,
                    metadata: {
                        orderId: order.id,
                        partId: part.id,
                        quantity: part.quantity
                    }
                });
            });
        });

        // Добавляем записи на прием
        vehicleAppointments.forEach(apt => {
            timeline.push({
                id: `apt-${apt.id}`,
                type: 'appointment',
                date: `${apt.scheduledDate}T${apt.scheduledTime}`,
                title: `Запись: ${apt.serviceName}`,
                description: `Запланирована на ${new Date(apt.scheduledDate).toLocaleDateString('ru-RU')} в ${apt.scheduledTime}`,
                status: apt.status,
                metadata: {
                    appointmentId: apt.id
                }
            });
        });

        // Сортируем по дате (новые сверху)
        timeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        // Рассчитываем статистику
        const totalOrders = vehicleOrders.length;
        const totalSpent = vehicleOrders.reduce((sum, order) => sum + order.totalPrice, 0);
        const totalServices = vehicleOrders.reduce((sum, order) => sum + order.services.length, 0);
        const totalPartsReplaced = vehicleOrders.reduce((sum, order) => sum + order.parts.length, 0);
        
        const completedOrders = vehicleOrders.filter(wo => wo.status === 'Завершено');
        const lastServiceDate = completedOrders.length > 0 
            ? completedOrders[0].completedAt || completedOrders[0].createdAt
            : undefined;

        return {
            vehicleId,
            vehicleInfo: {
                brand: vehicle.brand,
                model: vehicle.model,
                year: vehicle.year,
                plate: vehicle.plate,
                vin: vehicle.vin
            },
            ownerInfo: {
                id: vehicle.ownerId,
                name: owner?.name || 'Неизвестно'
            },
            timeline,
            statistics: {
                totalOrders,
                totalSpent,
                totalServices,
                totalPartsReplaced,
                lastServiceDate,
                // nextServiceDue можно рассчитать на основе рекомендаций из заказ-нарядов
            }
        };
    }

    /**
     * Получить историю клиента (все его автомобили)
     */
    static getClientHistory(
        clientId: number,
        workOrders: WorkOrder[],
        appointments: Appointment[],
        vehicles: Array<{
            id: number;
            brand: string;
            model: string;
            year: number;
            ownerId: number;
        }>,
        users: Array<{
            id: number;
            name: string;
        }>
    ): VehicleHistory[] {
        const clientVehicles = vehicles.filter(v => v.ownerId === clientId);
        
        return clientVehicles.map(vehicle => 
            this.getVehicleHistory(
                vehicle.id,
                workOrders,
                appointments,
                vehicles,
                users
            )
        );
    }
}

