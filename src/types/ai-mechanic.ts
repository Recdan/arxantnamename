// ============================================
// ТИПЫ ДАННЫХ ДЛЯ ИИ-МЕХАНИКА
// ============================================

export interface ChatMessage {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: string;
    metadata?: {
        intent?: string;
        entities?: Record<string, any>;
        suggestedActions?: string[];
    };
}

export interface CostEstimate {
    serviceName: string;
    servicePrice: number;
    parts: Array<{
        name: string;
        price: number;
        quantity: number;
    }>;
    totalEstimate: number;
    currency: string;
    note?: string;
}

export interface AvailableSlot {
    date: string;
    time: string;
    available?: boolean;
    employeeName?: string;
    resourceName?: string;
    resourceId?: number;
    employeeId?: number;
}

export interface AppointmentRequest {
    serviceId?: number;
    serviceName: string;
    vehicleBrand?: string;
    vehicleModel?: string;
    preferredDate?: string;
    preferredTime?: string;
    clientName?: string;
    clientPhone?: string;
}

export interface AiMechanicResponse {
    message: string;
    type: 'text' | 'cost_estimate' | 'appointment_slots' | 'appointment_confirmed';
    data?: CostEstimate | AvailableSlot[] | { appointmentId: number };
    suggestedActions?: string[];
}

export interface AiMechanicContext {
    clientName?: string;
    clientPhone?: string;
    vehicleId?: number;
    vehicleInfo?: string;
    services?: Array<{
        id: number;
        name: string;
        price: number;
        category: string;
    }>;
    inventory?: Array<{
        id: number;
        name: string;
        price: number;
        quantity: number;
    }>;
    availableSlots?: AvailableSlot[];
}

export interface AppointmentRequestFull extends AppointmentRequest {
    preferredDate: string;
    preferredTime: string;
    vehicleId?: number;
    vehicleInfo?: string;
    resourceId?: number;
    employeeId?: number;
}

