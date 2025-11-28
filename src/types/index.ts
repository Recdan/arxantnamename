// Типы данных для всей системы

export type UserRole = 'admin' | 'employee' | 'client';

export interface User {
    id: number;
    name: string;
    email: string;
    password?: string;
    role: UserRole;
    position?: 'Начальник' | 'Мастер' | 'Мойщик' | 'Автоэлектрик' | 'Менеджер' | string; // string для совместимости с API
    workPercentage?: number;
    address?: string;
    phone?: string;
    discountCard?: number; // Постоянная скидка клиента в процентах (0-100)
}

export interface Vehicle {
    id: number;
    ownerId: number;
    brand: string;
    model: string;
    year: number;
    vin: string;
    plate: string;
    mileage?: number;
    engineNo?: string;
    bodyNo?: string;
    color?: string;
    vehicleType?: string;
}

export interface Service {
    id: number;
    name: string;
    pricingType: 'fixed' | 'standardHours'; // Тип ценообразования: фиксированная цена или норма-час
    price?: number; // Фиксированная цена (если pricingType === 'fixed')
    standardHours?: number; // Норма-час (если pricingType === 'standardHours')
    category: string;
    code?: string;
}

export interface InventoryItem {
    id: number;
    name: string;
    sku: string;
    quantity: number;
    price: number; // Цена продажи (рассчитывается автоматически)
    costPrice?: number; // Себестоимость (цена закупа) - всегда указывается для расчета прибыли
    isExistingStock?: boolean; // true = старый товар (себестоимость не считается расходом), false = новый товар (себестоимость считается расходом)
    markupType?: 'percent' | 'fixed'; // Тип наценки: процент или фиксированная сумма
    markupValue?: number; // Значение наценки (процент или сумма)
    minQuantity: number;
    unit: 'шт.' | 'л.' | 'кг.';
    // Новые поля для автоматического заказа
    min_stock_level?: number;
    reorder_quantity?: number;
    auto_reorder_enabled?: boolean;
    supplier_id?: number;
}

export interface WorkOrderService {
    id: number; // ID записи в work_order_services (или ID услуги из справочника для новых записей)
    serviceId?: number; // ID услуги из справочника services (null для кастомных услуг)
    name: string;
    code?: string;
    description?: string;
    quantity: number;
    coefficient: number;
    price: number;
    pricingType?: 'fixed' | 'standardHours'; // Тип ценообразования
    standardHours?: number; // Норма-час (если pricingType === 'standardHours')
    discount: number;
}

export interface WorkOrderPart {
    id: number; // ID записи в work_order_parts (или ID товара из склада для новых записей)
    inventoryItemId?: number; // ID товара из справочника inventory_items (null для кастомных товаров)
    name: string;
    quantity: number;
    price: number;
    costPrice?: number; // Себестоимость (из InventoryItem)
    discount: number;
    unit: string;
}

export interface WorkOrderPhoto {
    id: number;
    url: string;
    type: 'before' | 'after' | 'process';
    description?: string;
    uploadedAt: string;
}

export interface WorkOrderPayment {
    id: number;
    workOrderId: number;
    amount: number;
    paymentMethod: 'cash' | 'card' | 'transfer';
    paymentDate: string;
    notes?: string;
    createdBy?: number;
    creator?: {
        id: number;
        name: string;
        email: string;
    };
    createdAt: string;
    updatedAt: string;
}

export interface CarWashOrder {
    id: number;
    orderNumber: string;
    clientId?: number; // Необязательное поле
    clientName: string;
    vehicleId?: number; // Необязательное поле
    vehicleInfo?: string; // Марка, модель, номер
    serviceType: string; // Тип мойки: "Комплекс", "Стандарт", "Экспресс" и т.д.
    price: number;
    status: 'Записано' | 'В работе' | 'Готово' | 'Завершено';
    employeeId?: number; // Исполнитель (любой работник)
    managerId?: number; // Менеджер (получает 10% от мойки)
    scheduledDate?: string; // Дата записи
    scheduledTime?: string; // Время записи
    completedAt?: string; // Дата завершения
    createdAt: string;
    description?: string;
}

export interface SelfServiceCarWashOrder {
    id: number;
    orderNumber: string;
    serviceType: string; // Тип мойки: "Самообслуживание", "Пылесос", "Компрессор" и т.д.
    price: number;
    status: 'Активна' | 'Завершена';
    paymentMethod: 'cash' | 'card' | 'transfer'; // Способ оплаты
    createdAt: string;
    completedAt?: string; // Дата завершения
    description?: string;
}

export interface Invoice {
    id: number;
    invoiceNumber: string;
    clientId: number;
    clientName: string;
    workOrderId?: number; // Связь с заказ-нарядом (опционально)
    services: Array<{
        id: number;
        name: string;
        quantity: number;
        price: number;
        total: number;
    }>;
    parts: Array<{
        id: number;
        name: string;
        quantity: number;
        price: number;
        total: number;
    }>;
    subtotal: number;
    discount: number; // Общая скидка в процентах
    total: number;
    status: 'Выставлен' | 'Оплачен' | 'Просрочен' | 'Отменен';
    createdAt: string;
    dueDate: string; // Срок оплаты
    paidAt?: string; // Дата оплаты
    paymentMethod?: 'cash' | 'card' | 'transfer';
    notes?: string;
    accountNumber?: string; // Расчетный счет
    bik?: string; // БИК банка
    kpp?: string; // КПП
    recipientBank?: string; // Банк получателя
    vat?: number; // НДС в процентах (0-100)
}

export interface Review {
    id: number;
    name: string;
    rating: number; // 1-5
    text: string;
    date: string;
    service?: string;
    isPublished: boolean;
}

export interface CalculationService {
    id: number;
    serviceId?: number;
    name: string;
    quantity: number;
    coefficient: number;
    price: number;
    discount: number;
}

export interface CalculationPart {
    id: number;
    partId?: number;
    name: string;
    quantity: number;
    price: number;
    discount: number;
}

export interface Calculation {
    id: number;
    name: string;
    clientId?: number;
    clientName?: string;
    services: CalculationService[];
    parts: CalculationPart[];
    serviceDiscount: number;
    partsDiscount: number;
    totalPrice: number;
    createdAt: string;
    updatedAt: string;
}

export interface WorkOrder {
    id: number;
    orderNumber: string;
    clientId: number;
    clientName: string;
    vehicleId: number;
    description: string;
    recommendations?: string;
    status: 'Новая' | 'В работе' | 'Ожидает запчастей' | 'Готов к выдаче' | 'Завершено' | 'Не оплачен';
    createdAt: string; // Should be in 'YYYY-MM-DD' format
    scheduledDate?: string; // Дата планируемого обслуживания
    scheduledTime?: string; // Время планируемого обслуживания
    services: WorkOrderService[];
    parts: WorkOrderPart[];
    totalPrice: number;
    paidAmount?: number; // Оплаченная сумма
    remainingAmount?: number; // Остаток к оплате
    payments?: WorkOrderPayment[]; // Платежи по заказ-наряду
    employeeId?: number; // Исполнитель (мастер, мойщик, электрик)
    managerId?: number; // Менеджер (для расчета бонусов от продаж)
    serviceDiscount?: number; // Общая скидка на услуги в процентах (0-100)
    partsDiscount?: number; // Общая скидка на товары в процентах (0-100)
    photos?: WorkOrderPhoto[];
    completedAt?: string;
    estimatedCompletionDate?: string;
    mileage?: number; // Пробег автомобиля на момент обслуживания
    paymentMethod?: 'cash' | 'card' | 'transfer'; // Способ оплаты: Наличный расчет, Банковская карта, Безналичный расчет
    isLegalEntity?: boolean; // Юридическое лицо
    inn?: string; // ИНН
    ogrn?: string; // ОГРН
    kpp?: string; // КПП
    bik?: string; // БИК
    okpo?: string; // ОКПО
    accountNumber?: string; // Расчетный счет клиента
}

export interface CompanySettings {
    name: string;
    fullName: string;
    inn: string;
    ogrn: string;
    address: string;
    phone: string;
    bik?: string; // БИК банка предприятия
}

export interface Supplier {
    id: number;
    companyName: string;
    contactPerson: string;
    phone: string;
    email: string;
    apiEndpointUrl?: string; // URL API поставщика
    apiKey?: string; // API ключ для доступа
    apiSecret?: string; // API секрет для доступа
    autoSyncEnabled?: boolean; // Автоматическая синхронизация товаров
    lastSyncAt?: string; // Дата последней синхронизации
}

export interface Expense {
    id: number;
    category: string;
    description: string;
    amount: number;
    date: string;
    createdAt: string;
    paymentMethod?: 'cash' | 'card' | 'transfer';
}

export interface Notification {
    id: number;
    userId?: number; // ID пользователя, для которого предназначено уведомление
    type: 'NEW_APPLICATION' | 'ORDER_STATUS_CHANGED' | 'NEW_PRODUCT_FROM_API' | 'LOW_STOCK' | 'PAYROLL_CALCULATED' | 'new_application' | 'order_status_changed' | 'new_product_from_api'; // Поддержка старых и новых типов
    title: string;
    message: string;
    relatedId?: number; // ID связанного объекта (заявка, заказ, товар)
    relatedType?: 'application' | 'work_order' | 'inventory_item';
    isRead: boolean;
    createdAt: string;
}

export interface Application {
    id: number;
    clientName: string;
    phone: string;
    brand?: string;
    model?: string;
    description: string;
    status: 'Новая' | 'Обработана' | 'Отклонена' | 'Выполнена';
    createdAt: string;
    processedAt?: string;
    notes?: string;
}

// Заметки/звонки
export interface Note {
    id: number;
    name?: string;
    phone: string;
    comment?: string;
    status: 'Запланировано' | 'В работе' | 'Выполнено';
    createdAt: string;
    dueDate?: string; // YYYY-MM-DD
    dueTime?: string; // HH:mm
    completedAt?: string;
    applicationId?: number; // связь с заявкой с сайта
}

export interface SiteService {
    id: number;
    title: string;
    description: string;
}

export interface SiteSettings {
    heroTitle: string;
    heroSubtitle: string;
    servicesTitle: string;
    servicesSubtitle: string;
    services: SiteService[];
    contactPhone: string;
    contactEmail: string;
    contactAddress: string;
    socialTelegram?: string;
    socialWhatsApp?: string;
    socialVK?: string;
    socialInstagram?: string;
    aboutTitle: string;
    aboutDescription: string;
    aboutItems: Array<{ title: string; description: string }>;
}

// Касса (наличный учет)
export interface CashTransaction {
    id: number;
    type: 'income' | 'expense';
    amount: number;
    date: string;
    description: string;
    source?: 'expense' | 'manual';
    refId?: number;
}

export interface CashRegister {
    balance: number;
    transactions: CashTransaction[];
}

export interface LoyaltyProgram {
    clientId: number;
    points: number;
    totalSpent: number;
    visits: number;
    level: 'bronze' | 'silver' | 'gold' | 'platinum';
    discount: number;
}

export interface CalendarEvent {
    id: number;
    workOrderId: number;
    title: string;
    date: string;
    time: string;
    duration: number; // в минутах
    clientName: string;
    vehicleInfo: string;
    status: WorkOrder['status'];
    employeeId?: number;
}

export interface CalendarAppointmentPayload {
    date: string;
    time: string;
    clientId?: number;
    clientName?: string;
    clientPhone?: string;
    vehicleId?: number;
    description?: string;
    employeeId?: number;
}

export type Theme = 'light' | 'dark' | 'system';

