/**
 * Core Types для CRM системы
 * Центральные типы данных для всех модулей
 */

export interface User {
    id: number;
    name: string;
    email: string;
    role: 'admin' | 'employee' | 'client';
    position?: string;
    phone?: string;
    isActive: boolean;
}

export interface Vehicle {
    id: number;
    ownerId: number;
    brand: string;
    model: string;
    year?: number;
    vin?: string;
    plate?: string;
    mileage?: number;
    vehicleType?: string;
    vinDecodedId?: number;
}

export interface Service {
    id: number;
    name: string;
    code?: string;
    category: string;
    price: number;
    durationMinutes?: number;
    isActive: boolean;
}

export interface InventoryItem {
    id: number;
    name: string;
    sku: string;
    quantity: number;
    price: number;
    minQuantity: number;
    unit: 'шт.' | 'л.' | 'кг.' | 'м.';
    minStockLevel?: number;
    reorderQuantity?: number;
    autoReorderEnabled?: boolean;
    supplierId?: number;
}

export interface Resource {
    id: number;
    name: string;
    type: 'lift' | 'bay' | 'tool' | 'wash' | 'other';
    isActive: boolean;
    capacity?: number;
}

export interface WorkOrder {
    id: number;
    orderNumber: string;
    clientId: number;
    vehicleId: number;
    employeeId?: number;
    status: string;
    description?: string;
    mileage?: number;
    scheduledDate?: string;
    scheduledTime?: string;
    completedAt?: string;
    totalPrice: number;
    services?: Array<{ id: number; name: string; duration?: number }>;
    parts?: Array<{ id: number; name: string; quantity: number }>;
    appointmentId?: number;
}

export interface Appointment {
    id?: number;
    clientId: number;
    vehicleId: number;
    resourceId?: number;
    employeeId?: number;
    scheduledDate: string;
    scheduledTime?: string;
    status: 'pending_confirmation' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';
    serviceIds?: number[];
    services?: Array<{ id: number; name: string; duration?: number }>;
    notes?: string;
}

export interface InventoryTransaction {
    id?: number;
    inventoryItemId: number;
    type: 'in' | 'out' | 'adjustment' | 'return';
    quantity: number;
    unit: string;
    price: number;
    totalCost: number;
    relatedWorkOrderId?: number;
    reservationId?: number;
    autoTriggered?: boolean;
    notes?: string;
    createdBy?: number;
    createdAt: Date;
}

export interface VinDecodedData {
    vin: string;
    make?: string;
    model?: string;
    year?: number;
    engineType?: string;
    transmissionType?: string;
    driveType?: string;
    trimLevel?: string;
    bodyType?: string;
    fuelType?: string;
    rawData?: any;
}

export interface DiagnosticCode {
    code: string;
    system?: string;
    description?: string;
    severity?: 'critical' | 'warning' | 'info';
    scannerType?: string;
    workOrderId: number;
    readAt: Date;
    clearedAt?: Date;
}

export interface InspectionChecklist {
    id: number;
    name: string;
    category?: string;
    items: Array<{
        id: number;
        text: string;
        type: 'photo' | 'video' | 'text' | 'checkbox';
    }>;
}

export interface TimeTracking {
    id?: number;
    workOrderId: number;
    workOrderServiceId?: number;
    mechanicId: number;
    taskName?: string;
    startedAt: Date;
    finishedAt?: Date;
    plannedDurationMinutes?: number;
    actualDurationMinutes?: number;
    efficiencyPercent?: number;
    status: 'in_progress' | 'completed' | 'paused' | 'cancelled';
}

export interface NotificationTemplate {
    name: string;
    channel: 'sms' | 'whatsapp' | 'email' | 'push';
    subject?: string;
    bodyTemplate: string;
    variables?: string[];
}

