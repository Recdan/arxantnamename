





import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useServerSettings } from './src/hooks/useServerSettings';
import { useServerSession } from './src/hooks/useServerSession';
import { useInactivityTimer } from './src/hooks/useInactivityTimer';
import { VehicleHistoryService } from './src/services/VehicleHistoryService';
import { VehicleHistoryTimeline } from './src/components/VehicleHistoryTimeline';
import { InventoryAutoOrderService } from './src/services/InventoryAutoOrderService';
import { PayrollModule } from './src/components/PayrollModule';
import { DataSyncService } from './src/services/DataSyncService';
import { useSyncedStorage } from './src/hooks/useSyncedStorage';
import { useServerStorage } from './src/hooks/useServerStorage';
import { apiService } from './src/services/ApiService';
import {
    ArhantLogoIcon, MaintenanceIcon, TireIcon, DiagnosticsIcon, ATVIcon, SherpArhantIcon,
    CarWashIcon, MapPinIcon, TelegramIcon, InstagramIcon, WhatsappIcon, VkIcon,
    RibbonIcon, SnowflakeIcon, BRPIcon, OilCanIcon, TruckIcon, TagIcon, SelfServiceCarWashIcon,
    CreditCardIcon, ParkingIcon, ShieldCheckIcon, WifiIcon, TrashIcon, PencilIcon, PlusIcon,
    SearchIcon, XIcon, PrintIcon, HomeIcon, BookingsIcon, ClientsIcon, CarIcon, EmployeesIcon,
    WrenchScrewdriverIcon, CalendarIcon, AnalyticsIcon, UsersOnlineIcon, ReportsIcon,
    ChartPieIcon, ExpensesIcon, InventoryIcon, UsersSettingsIcon, CogIcon, GlobeIcon,
    LogoutIcon, WebsiteIcon, SunIcon, MoonIcon, DesktopIcon, SupplierIcon, PayrollIcon
} from './src/components/Icons';
import { Header, Hero, Benefits, Services, About, BookingForm, Reviews, Contact, Footer } from './src/components/PublicSite';
import { AdminDashboard, ClientDashboard, CalculationModal, RenderView } from './src/components/CRM';
import { AuthModal } from './src/components/AuthModal';
import { Modal } from './src/components/Modal';
import { InactivityWarningModal } from './src/components/InactivityWarningModal';
import { PWAInstallButton } from './src/components/PWAInstallButton';
import { logger } from './src/services/Logger';
import { User, UserRole, Vehicle, Service, InventoryItem, WorkOrder, SiteSettings, Theme } from './src/types';

// --- ДАННЫЕ И ТИПЫ ---

// Дополнительные типы, не определенные в types/index.ts
interface WorkOrderService {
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




interface WorkOrderService {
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

interface WorkOrderPart {
    id: number; // ID записи в work_order_parts (или ID товара из склада для новых записей)
    inventoryItemId?: number; // ID товара из справочника inventory_items (null для кастомных товаров)
    name: string;
    quantity: number;
    price: number;
    costPrice?: number; // Себестоимость (из InventoryItem)
    discount: number;
    unit: string;
}

interface WorkOrderPhoto {
    id: number;
    url: string;
    type: 'before' | 'after' | 'process';
    description?: string;
    uploadedAt: string;
}

interface CarWashOrder {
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

interface SelfServiceCarWashOrder {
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

interface Invoice {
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

interface Review {
    id: number;
    name: string;
    rating: number; // 1-5
    text: string;
    date: string;
    service?: string;
    isPublished: boolean;
}

interface CalculationService {
    id: number;
    serviceId?: number;
    name: string;
    quantity: number;
    coefficient: number;
    price: number;
    discount: number;
}

interface CalculationPart {
    id: number;
    partId?: number;
    name: string;
    quantity: number;
    price: number;
    discount: number;
}

interface Calculation {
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



interface CompanySettings {
    name: string;
    fullName: string;
    inn: string;
    ogrn: string;
    address: string;
    phone: string;
    bik?: string; // БИК банка предприятия
}

interface Supplier {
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

interface Expense {
    id: number;
    category: string;
    description: string;
    amount: number;
    date: string;
    createdAt: string;
    paymentMethod?: 'cash' | 'card' | 'transfer';
}

interface Notification {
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

interface Application {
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
interface Note {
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

interface SiteService {
    id: number;
    title: string;
    description: string;
}


// Касса (наличный учет)
interface CashTransaction {
    id: number;
    type: 'income' | 'expense';
    amount: number;
    date: string;
    description: string;
    source?: 'expense' | 'manual';
    refId?: number;
}
interface CashRegister {
    balance: number;
    transactions: CashTransaction[];
}

interface LoyaltyProgram {
    clientId: number;
    points: number;
    totalSpent: number;
    visits: number;
    level: 'bronze' | 'silver' | 'gold' | 'platinum';
    discount: number;
}

interface CalendarEvent {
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

// Мок-данные (имитация базы данных)
const initialUsers: User[] = [
    { id: 1, name: 'Сергей Иванов', email: 'admin@arxant.ru', password: 'admin', role: 'admin', position: 'Начальник', workPercentage: 10 },
    { id: 2, name: 'Иван Петров', email: 'master@arxant.ru', password: 'password', role: 'employee', position: 'Мастер', workPercentage: 40 },
    { id: 3, name: 'Елена Сидорова', email: 'client@test.ru', password: 'client', role: 'client' },
    { id: 4, name: 'Nikolay Runge', email: 'nrunge@yandex.ru', password: 'Mama030499', role: 'admin', position: 'Начальник', workPercentage: 10 },
    { id: 5, name: 'Алексей Петров', email: 'client2@test.ru', password: 'client', role: 'client' },
    // Fix: Removed duplicate 'name' property
    { id: 6, name: 'ООО "Транс Нафта Газдобыча"', address: '115093, Россия, Москва, Щипок, 4, 1 эт 1, 126', email: 'client3@test.ru', password: 'client', role: 'client' },
    { id: 7, name: 'Дмитрий Васильев', email: 'master2@arxant.ru', password: 'password', role: 'employee', position: 'Автоэлектрик', workPercentage: 45 },
];

const initialVehicles: Vehicle[] = [
    { id: 1, ownerId: 3, brand: 'Toyota', model: 'Camry', year: 2020, vin: 'JT1BFREC4J0000001', plate: 'А123БВ777' },
    { id: 2, ownerId: 5, brand: 'BMW', model: 'X5', year: 2021, vin: 'WBAJU8358M0C00002', plate: 'Р456СТ777' },
    { id: 3, ownerId: 6, brand: 'Снегоболотоход', model: 'АРХАНТ', year: 2025, vin: 'X8918262SSHFY1008', plate: '', mileage: 498, engineNo: '', bodyNo: 'N080', color: '', vehicleType: ''},
];

const initialWorkOrders: WorkOrder[] = [
    { id: 101, orderNumber: "101", clientId: 3, clientName: 'Елена Сидорова', vehicleId: 1, description: 'Плановое ТО, замена масла и фильтров.', status: 'Завершено', createdAt: '2023-10-15', services: [{id: 1, name: 'Замена масла ДВС', quantity: 1, price: 1500, discount: 0, coefficient: 1}], parts: [{id: 1, name: 'Моторное масло 5W-30 (4л)', quantity: 1, price: 4500, discount: 0, unit: 'шт.'}, {id: 2, name: 'Фильтр масляный', quantity: 1, price: 800, discount: 0, unit: 'шт.'}], totalPrice: 6800, employeeId: 2 },
    { id: 380, orderNumber: "380", clientId: 6, clientName: 'ООО "Транс Нафта Газдобыча"', vehicleId: 3, description: 'Плановое ТО-500', recommendations: "", status: "Завершено", createdAt: "2025-10-29", employeeId: 2,
        services: [
            { id: 10, name: 'Мойка комплекс', code: '', quantity: 1, coefficient: 1.00, price: 10000, discount: 0 },
            { id: 11, name: 'ТО 500', code: 'ТО 500', description: 'Замена топливных фильтров, регулировка управления стояночным тормозом, замена томозных колодок, мойка двигателя, продувка системы охлаждения и интеркуллера, регулировка рабочих цилиндров', quantity: 1, coefficient: 1.00, price: 1.00, discount: 0 },
            { id: 12, name: 'ТО 500', code: 'ТО 500', description: 'Замена масла в ДВС, замена масленного фильтра, проверка топливной магистрали, проверка состояния шин и протяжки, проверка переключателей и индикаторов, проверка тоирозной системы, проверка выхлопа, проверка герметичности систем, проверка акб', quantity: 1, coefficient: 1.00, price: 63158.00, discount: 0 },
        ],
        parts: [
            { id: 101, name: "Колодки тормозные дисковые Архант", unit: "шт.", quantity: 2, price: 2300.00, discount: 0 },
            { id: 102, name: "Масло моторное ВМПАВТО10w40 (CI4)", unit: "шт.", quantity: 6, price: 900.00, discount: 0 },
            { id: 103, name: "Масляный фильтр DOOSAN (N)", unit: "шт.", quantity: 1, price: 7170.00, discount: 0 },
            { id: 104, name: "Очиститель", unit: "шт.", quantity: 1, price: 337.40, discount: 0 },
            { id: 105, name: "Смазка подшипниковая высокотемпературная", unit: "шт.", quantity: 1, price: 1050.00, discount: 0 },
            { id: 106, name: "Топливный фильтр 400504-00478 Doosan(00522)", unit: "шт.", quantity: 1, price: 26760.00, discount: 0 },
            { id: 107, name: "Топливный фильтр Doosan (грубый) N", unit: "шт.", quantity: 1, price: 29960.00, discount: 0 },
            { id: 108, name: "Фильтр воздушный Doosan 400504-00390", unit: "шт.", quantity: 1, price: 14080.00, discount: 0 },
            { id: 109, name: "Фильтр воздушный Doosan 400504-00391", unit: "шт.", quantity: 1, price: 7570.00, discount: 0 },
        ],
        totalPrice: 170086.40,
    }
];

const initialInventory: InventoryItem[] = [
    { id: 1, name: 'Моторное масло 5W-30 (4л)', sku: 'OIL-5W30-4L', quantity: 25, price: 4500, minQuantity: 10, unit: 'шт.' },
    { id: 2, name: 'Фильтр масляный', sku: 'FLTR-OIL-001', quantity: 50, price: 800, minQuantity: 20, unit: 'шт.' },
    { id: 3, name: 'Тормозные колодки (передние)', sku: 'PAD-BRK-FRT-012', quantity: 8, price: 3200, minQuantity: 10, unit: 'шт.' },
    { id: 4, name: 'Тормозные колодки (задние)', sku: 'PAD-BRK-RR-012', quantity: 18, price: 2800, minQuantity: 10, unit: 'шт.' },
    { id: 5, name: 'Свеча зажигания', sku: 'SPRK-PLG-IR', quantity: 120, price: 950, minQuantity: 50, unit: 'шт.' },
    { id: 6, name: 'Фильтр воздушный', sku: 'FLTR-AIR-025', quantity: 40, price: 1200, minQuantity: 15, unit: 'шт.' },
];

const initialServices: Service[] = [
    { id: 1, name: 'Замена масла ДВС', pricingType: 'fixed', price: 1500, category: "ТО", code: "ТО-1" },
    { id: 2, name: 'Шиномонтаж R17', pricingType: 'fixed', price: 3500, category: "Шиномонтаж" },
    { id: 3, name: 'Диагностика подвески', pricingType: 'fixed', price: 2000, category: "Диагностика" },
    { id: 4, name: 'Компьютерная диагностика', pricingType: 'fixed', price: 2500, category: "Диагностика" },
    { id: 5, name: 'Замена тормозных колодок (перед)', pricingType: 'fixed', price: 2500, category: "Тормозная система" },
    { id: 6, name: 'Замена тормозных колодок (зад)', pricingType: 'fixed', price: 2500, category: "Тормозная система" },
    { id: 7, name: 'Замена свечей зажигания', pricingType: 'fixed', price: 3000, category: "Ремонт ДВС" },
    { id: 10, name: 'Мойка комплекс', pricingType: 'fixed', price: 10000, category: 'Мойка' },
    { id: 11, name: 'ТО 500 - Осмотр', pricingType: 'fixed', price: 1.00, category: 'ТО Вездеход', code: 'ТО 500' },
    { id: 12, name: 'ТО 500 - Работы', pricingType: 'fixed', price: 63158.00, category: 'ТО Вездеход', code: 'ТО 500' },
];

const initialCompanySettings: CompanySettings = {
    name: "АРХАНТ СЕРВИС",
    fullName: "ИП Соколова Елена Николаевна",
    inn: "ИНН 862202372478",
    ogrn: "ОГРН 324861700095585",
    address: "268263, Россия, Ханты-Мансийский Автономный Округ, Югорск, Торговая, 27, стр. 1",
    phone: "Тел.: 89223245555, 89324258888",
    bik: ""
}

const initialSuppliers: Supplier[] = [
    { id: 1, companyName: "Авто-Опт", contactPerson: "Михаил Захаров", phone: "+7(495)123-45-67", email: "zakaz@auto-opt.ru" },
    { id: 2, companyName: "Парт-Сервис", contactPerson: "Ольга Новикова", phone: "+7(812)987-65-43", email: "info@part-service.com" },
    { id: 3, companyName: "Масла и Смазки", contactPerson: "Игорь Титов", phone: "+7(343)555-12-12", email: "oil@masla-sm.ru" },
];


const carData: { [key: string]: string[] } = {
  "Снегоболотоход": ["АРХАНТ", "ШЕРП"],
  // Снегоходы
  "BRP Ski-Doo": ["MX Z", "Renegade", "Summit", "Expedition", "Grand Touring", "Backcountry", "Freeride", "Lynx", "Mach Z", "Tundra", "Skandic", "Elite", "Sport", "GSX", "GSX Limited", "MX Z X", "Renegade X", "Summit X", "Expedition X"],
  "BRP Lynx": ["Rave", "Comander", "Boondocker", "Xtrim", "Sport", "Adventure", "Scout"],
  "Arctic Cat": ["ZR", "M", "ProCross", "XC", "Bearcat", "Mountain Cat", "Thunder Cat", "ZR 6000", "ZR 8000", "ZR 9000", "M 8000", "ProCross 6000", "ProCross 8000", "XC 6000", "XC 8000", "Bearcat 2000", "Mountain Cat 8000"],
  "Polaris": ["Indy", "Switchback", "Rush", "Assault", "Pro-RMK", "SKS", "Titan", "Voyageur", "Widetrak", "600", "800", "850", "9000", "IQ", "Fusion", "Edge", "Classic"],
  "Yamaha Snowmobile": ["Viper", "Sidewinder", "Phazer", "Venture", "RS Vector", "Apex", "SRX", "VK Professional", "VK540", "FX Nytro", "RS Venture", "VK540 II", "RS Nytro", "Vector", "RS Venture GT", "VK540 III"],
  "Taiga Motors": ["Nomad", "Orca", "Ekko"],
  // Квадроциклы
  "BRP Can-Am": ["Outlander", "Renegade", "Defender", "Maverick", "Commander", "Traxter", "DS 250", "DS 450", "DS 650", "DS 90", "Outlander MAX", "Renegade X", "Maverick X3", "Maverick X3 MAX", "Defender MAX", "Commander MAX", "Traxter MAX"],
  "Polaris ATV": ["Sportsman", "Scrambler", "Outlaw", "Predator", "Phoenix", "Magnum", "Trail Boss", "Xplorer", "Hawkeye", "Trail Blazer", "Ranger", "RZR", "General"],
  "Yamaha ATV": ["Grizzly", "Kodiak", "Raptor", "YFZ", "Wolverine", "Banshee", "Blaster", "Warrior", "Big Bear", "Bruin", "Kodiak 450", "Grizzly 700", "Raptor 700", "YFZ450", "Wolverine RMAX"],
  "Honda ATV": ["FourTrax", "Rancher", "Foreman", "Ruben", "Recon", "TRX", "Rancher 420", "Foreman 500", "FourTrax Rancher", "TRX250X", "TRX450R", "TRX700XX"],
  "Kawasaki ATV": ["Brute Force", "KFX", "Prairie", "Bayou", "Mule", "Teryx", "Brute Force 750", "KFX450R", "KFX700", "Prairie 360", "Bayou 220", "Mule Pro"],
  "Arctic Cat ATV": ["Prowler", "Wildcat", "DVX", "400", "500", "650", "700", "1000", "Prowler 1000", "Wildcat 1000", "DVX 400"],
  "CFMOTO": ["CFORCE", "ZFORCE", "UFORCE", "CFORCE 400", "CFORCE 500", "CFORCE 600", "CFORCE 800", "CFORCE 1000", "ZFORCE 500", "ZFORCE 800", "ZFORCE 1000", "UFORCE 500", "UFORCE 1000"],
  "Kymco": ["MXU", "MXV", "MXU 150", "MXU 250", "MXU 300", "MXU 400", "MXU 500", "MXU 700", "MXV 300", "MXV 500"],
  "Acura": ["MDX", "RDX", "TLX", "ILX", "NSX", "RLX", "ZDX"],
  "Alfa Romeo": ["Giulia", "Stelvio", "Tonale", "Giulietta", "4C", "8C"],
  "Audi": ["A3", "A4", "A5", "A6", "A7", "A8", "Q3", "Q5", "Q7", "Q8", "e-tron", "TT", "R8", "RS3", "RS4", "RS5", "RS6", "RS7", "S3", "S4", "S5", "S6", "S7", "S8", "Q2", "Q4 e-tron", "SQ5", "SQ7", "SQ8"],
  "BAIC": ["BJ20", "BJ40", "BJ80", "BJ90", "X25", "X35", "X55", "U5", "U7"],
  "BMW": ["1 Series", "2 Series", "3 Series", "4 Series", "5 Series", "6 Series", "7 Series", "8 Series", "X1", "X2", "X3", "X4", "X5", "X6", "X7", "Z4", "i3", "i4", "iX", "iX3", "M2", "M3", "M4", "M5", "M6", "M8", "X3 M", "X4 M", "X5 M", "X6 M"],
  "Brilliance": ["V3", "V5", "V6", "V7", "H230", "H330", "H530"],
  "BYD": ["Atto 3", "Dolphin", "Han", "Qin", "Song", "Tang", "Yuan", "E2", "E6", "F3", "F5", "F6", "G3", "G5", "S6", "S7", "Seal"],
  "Cadillac": ["CT4", "CT5", "CT6", "Escalade", "XT4", "XT5", "XT6", "XTS", "ATS", "CTS"],
  "Changan": ["Alsvin", "CS35 Plus", "CS55 Plus", "CS75", "CS85", "CS95", "Eado", "Hunter", "UNI-K", "UNI-T", "UNI-V", "CS15", "CS55", "CS75 Plus", "Benben", "Raeton"],
  "Chery": ["Arrizo 8", "Arrizo 5", "Arrizo 6", "Tiggo 4 Pro", "Tiggo 7 Pro", "Tiggo 8", "Tiggo 8 Pro", "Tiggo 8 Pro Max", "Tiggo 9", "QQ", "A3", "E5", "Tiggo 2", "Tiggo 3", "Tiggo 5"],
  "Chevrolet": ["Aveo", "Blazer", "Camaro", "Cobalt", "Corvette", "Cruze", "Equinox", "Malibu", "Niva", "Silverado", "Suburban", "Tahoe", "Traverse", "Trailblazer", "Spark", "Sonic", "Impala", "Tahoe", "Colorado", "Trax"],
  "Chrysler": ["300", "Pacifica", "Voyager", "200", "Pacifica Hybrid"],
  "Citroen": ["C3", "C4", "C5 Aircross", "Berlingo", "Jumper", "C5", "C6", "DS3", "DS4", "DS5"],
  "Dacia": ["Duster", "Logan", "Sandero", "Lodgy", "Dokker"],
  "Dodge": ["Challenger", "Charger", "Durango", "Grand Caravan", "Journey", "Dart", "Viper"],
  "Dongfeng": ["AX7", "AX3", "AX5", "S30", "A30", "H30", "Fengshen", "E70"],
  "Exeed": ["LX", "RX", "TXL", "VX", "TX"],
  "FAW": ["Bestune T77", "Bestune T99", "Besturn X40", "Besturn X80", "B30", "B50", "B70", "Oley"],
  "Fiat": ["500", "500X", "Ducato", "Panda", "Tipo", "Bravo", "Punto", "Doblo", "Fullback"],
  "Ford": ["Bronco", "Edge", "Escape", "Explorer", "F-150", "Fiesta", "Focus", "Fusion", "Kuga", "Mondeo", "Mustang", "Ranger", "Transit", "EcoSport", "Expedition", "F-250", "F-350", "Edge ST", "Bronco Sport"],
  "GAC": ["GS5", "GS8", "GA4", "GA6", "GA8", "GN8", "M8"],
  "GAZ": ["Газель", "Соболь", "Валдай", "Газель Next", "Соболь Next", "Волга", "3102", "3110", "31105"],
  "Geely": ["Atlas", "Atlas Pro", "Coolray", "Emgrand", "Monjaro", "Okavango", "Preface", "Tugella", "Monjaro", "Geometry A", "Geometry C", "Boyue", "Vision", "MK", "GC9"],
  "Genesis": ["G70", "G80", "G90", "GV70", "GV80", "GV60", "G90"],
  "GMC": ["Acadia", "Canyon", "Sierra 1500", "Terrain", "Yukon", "Sierra 2500", "Sierra 3500", "Yukon XL", "Envoy"],
  "Great Wall": ["Poer", "Wingle 7", "Haval H6", "Haval H9", "Wingle 5", "Steed", "Cannon"],
  "Haval": ["Dargo", "F7", "F7x", "H5", "H9", "Jolion", "M6", "H2", "H3", "H6", "H8", "F5", "Big Dog"],
  "Honda": ["Accord", "Civic", "CR-V", "HR-V", "Insight", "Jazz", "Odyssey", "Passport", "Pilot", "Ridgeline", "Fit", "City", "HR-V", "Element"],
  "Hongqi": ["H5", "H7", "H9", "HS5", "HS7", "E-HS9", "L5"],
  "Hyundai": ["Accent", "Creta", "Elantra", "Ioniq 5", "Kona", "Palisade", "Santa Cruz", "Santa Fe", "Solaris", "Sonata", "Tucson", "Veloster", "Genesis", "i20", "i30", "i40", "H-1", "Staria", "Ioniq 6"],
  "Infiniti": ["Q50", "Q60", "QX50", "QX55", "QX60", "QX80", "Q70", "QX30", "QX70"],
  "JAC": ["J7", "JS4", "JS6", "T6", "T8 Pro", "S2", "S3", "S5", "J2", "J3", "J5"],
  "Jaguar": ["E-Pace", "F-Pace", "F-Type", "I-Pace", "XF", "XJ", "XE", "XK"],
  "Jeep": ["Cherokee", "Compass", "Gladiator", "Grand Cherokee", "Renegade", "Wrangler", "Commander", "Patriot", "Liberty"],
  "Jetour": ["Dashing", "T2", "X70", "X70 Plus", "X90 Plus", "X95"],
  "Kaiyi": ["E5", "X3", "X3 Pro", "X5"],
  "Kia": ["Ceed", "EV6", "Forte", "K5", "Optima", "Rio", "Seltos", "Sorento", "Soul", "Sportage", "Stinger", "Telluride", "Cerato", "Picanto", "Carnival", "Mohave"],
  "Lada": ["Granta", "Granta Sedan", "Granta Liftback", "Granta Sport", "Vesta", "Vesta Sedan", "Vesta SW", "Vesta SW Cross", "Vesta Cross", "XRay", "XRay Cross", "Niva", "Niva Legend", "Niva Travel", "Largus", "Largus Cross", "Kalina", "Kalina Hatchback", "Kalina Cross", "Kalina Sport", "Priora", "Priora Sedan", "Priora Hatchback", "Priora Coupe", "2110", "2111", "2112", "2107", "2105", "2104", "2106", "2101", "2102", "2103", "4x4", "Samara", "2108", "2109", "21099", "Oka", "Niva Urban"],
  "Land Rover": ["Defender", "Discovery", "Discovery Sport", "Range Rover", "Range Rover Evoque", "Range Rover Sport", "Range Rover Velar", "Freelander"],
  "Lexus": ["ES", "GX", "IS", "LC", "LS", "LX", "NX", "RC", "RX", "UX", "CT", "GS"],
  "Lifan": ["X50", "X60", "X70", "X80", "Solano", "Smily", "Breez", "Cebrium"],
  "Lincoln": ["Aviator", "Corsair", "Nautilus", "Navigator", "Continental", "MKZ", "MKC", "MKT"],
  "Lixiang (Li Auto)": ["L7", "L8", "L9", "One"],
  "Mazda": ["3", "6", "CX-3", "CX-30", "CX-5", "CX-9", "MX-5 Miata", "CX-8", "CX-4", "BT-50"],
  "Mercedes-Benz": ["A-Class", "C-Class", "CLA", "CLS", "E-Class", "G-Class", "GLA", "GLB", "GLC", "GLE", "GLS", "S-Class", "SL", "Sprinter", "Vito", "B-Class", "GL", "ML", "R-Class", "AMG GT", "EQC", "EQS", "EQE"],
  "MG": ["3", "5", "6", "HS", "ZS", "RX5", "RX8"],
  "Mitsubishi": ["ASX", "Eclipse Cross", "L200", "Lancer", "Mirage", "Outlander", "Pajero Sport", "Pajero", "Montero", "Galant", "Eclipse"],
  "NIO": ["ET5", "ET7", "ES6", "ES7", "ES8", "EC6", "EC7"],
  "Nissan": ["Altima", "Armada", "Frontier", "Juke", "Kicks", "Maxima", "Murano", "Pathfinder", "Qashqai", "Rogue", "Sentra", "Terrano", "Titan", "Versa", "X-Trail", "Leaf", "370Z", "GT-R", "Navara", "Patrol"],
  "OMODA": ["C5", "S5", "E5"],
  "Opel": ["Astra", "Corsa", "Crossland", "Grandland", "Insignia", "Mokka", "Vectra", "Meriva", "Zafira", "Combo"],
  "Peugeot": ["208", "308", "2008", "3008", "5008", "Boxer", "Partner", "407", "508", "3008", "4008", "Expert"],
  "Porsche": ["718 Boxster", "718 Cayman", "911", "Cayenne", "Macan", "Panamera", "Taycan", "Cayman", "Boxster"],
  "Ram": ["1500", "2500", "3500", "ProMaster", "ProMaster City", "1500 Classic"],
  "Renault": ["Arkana", "Captur", "Clio", "Duster", "Kadjar", "Kaptur", "Koleos", "Logan", "Megane", "Sandero", "Fluence", "Symbol", "Koleos", "Scenic"],
  "Skoda": ["Fabia", "Kamiq", "Karoq", "Kodiaq", "Octavia", "Rapid", "Scala", "Superb", "Yeti", "Kodiaq"],
  "Subaru": ["Ascent", "BRZ", "Crosstrek", "Forester", "Impreza", "Legacy", "Outback", "WRX", "XV", "Tribeca"],
  "Suzuki": ["Grand Vitara", "Jimny", "Swift", "SX4", "Vitara", "SX4 S-Cross", "Baleno", "Celerio", "Ignis"],
  "Tank": ["300", "500", "700", "800"],
  "Tesla": ["Model 3", "Model S", "Model X", "Model Y", "Cybertruck", "Roadster"],
  "Toyota": ["4Runner", "Avalon", "Camry", "C-HR", "Corolla", "Highlander", "Land Cruiser", "Prado", "Prius", "RAV4", "Sequoia", "Sienna", "Supra", "Tacoma", "Tundra", "Yaris", "Aygo", "Venza", "FJ Cruiser", "Hilux", "Fortuner"],
  "UAZ": ["Патриот", "Хантер", "Буханка", "Профи", "Pickup", "Патриот Коммерческий"],
  "Volkswagen": ["Arteon", "Atlas", "Golf", "ID.4", "Jetta", "Passat", "Polo", "Taos", "Tiguan", "Touareg", "ID.3", "ID.6", "Amarok", "Touran", "Sharan", "T-Cross", "T-Roc"],
  "Volvo": ["S60", "S90", "V60", "V90", "XC40", "XC60", "XC90", "XC70", "V40", "S40", "C30"],
  "Voyah": ["Dream", "Free", "Passion", "Chasing Light"],
  "XPeng": ["P5", "P7", "G3", "G9", "P7i"],
  "Zeekr": ["001", "009", "X", "Zeekr 007"]
};

// --- Утилиты ---
function numberToWordsRu(number: number): string {
    const a = [
        ['', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
        ['', 'одна', 'две', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'],
    ];
    const b = ['', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
    const c = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
    const d = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
    const e = [
        ['рубль', 'рубля', 'рублей', 1],
        ['тысяча', 'тысячи', 'тысяч', 0],
        ['миллион', 'миллиона', 'миллионов', 1],
    ];

    const [rubles, kopeks] = number.toFixed(2).split('.').map(Number);
    
    if (rubles === 0) {
        return `Ноль рублей ${kopeks.toString().padStart(2, '0')} копеек`;
    }

    let str = [];
    let num = rubles;
    let level = 0;

    while (num > 0) {
        let n = num % 1000;
        num = Math.floor(num / 1000);
        if (n === 0 && level > 0) {
            level++;
            continue;
        }
        let r = [];
        let t = n;
        r.push(d[Math.floor(t / 100)]);
        t %= 100;
        if (t > 9 && t < 20) {
            r.push(b[t - 9]);
        } else {
            r.push(c[Math.floor(t / 10)]);
            r.push(a[e[level][3]][t % 10]);
        }

        let i = n % 10;
        if (n > 4 && n < 21) r.push(e[level][2]);
        else if (i === 1) r.push(e[level][0]);
        else if (i > 1 && i < 5) r.push(e[level][1]);
        else r.push(e[level][2]);

        str.unshift(r.join(' '));
        level++;
    }

    let result = str.join(' ').replace(/\s+/g, ' ').trim();
    result = result.charAt(0).toUpperCase() + result.slice(1);
    
    return `${result} ${kopeks.toString().padStart(2, '0')} копеек`;
}




// --- Хуки ---

// Хук для работы с localStorage
function useLocalStorage<T>(key: string, initialValue: T): [T, (value: T | ((prevState: T) => T)) => void] {
    const [storedValue, setStoredValue] = useState<T>(() => {
        try {
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            logger.error('Ошибка чтения из localStorage', 'useLocalStorage', error);
            return initialValue;
        }
    });

    const setValue = (value: T | ((prevState: T) => T)) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            window.localStorage.setItem(key, JSON.stringify(valueToStore));
        } catch (error) {
            logger.error('Ошибка записи в localStorage', 'useLocalStorage', error);
        }
    };

    return [storedValue, setValue];
}


// Хук для управления темой (теперь через серверные настройки)
const useTheme = (): [Theme, (theme: Theme) => void] => {
    const [theme, setTheme] = useServerSettings<Theme>('theme', 'system');

    useEffect(() => {
        const root = window.document.documentElement;
        const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
        
        if (isDark) {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }

    }, [theme]);
    
    return [theme, setTheme];
};

const LoginModal = AuthModal; // Для обратной совместимости

// Интерфейс для сессии пользователя
interface UserSession {
    user: User;
    expiresAt: number; // timestamp в миллисекундах
}

const App = () => {
    const [theme, setTheme] = useServerSettings<Theme>('theme', 'system');
    const [currentUser, userSession, createSession, endSession, sessionLoading, sessionError] = useServerSession();
    const [isLoginOpen, setIsLoginOpen] = useState(false);
    const [showCrm, setShowCrm] = useServerSettings<boolean>('showCrm', false);
    const shouldLoadClientData = !!currentUser && showCrm && currentUser.role === 'client';
    
    // Состояние для предупреждения о неактивности
    const [inactivityWarning, setInactivityWarning] = useState<{
        show: boolean;
        remainingTime: number;
    }>({ show: false, remainingTime: 0 });
    
    // Проверка сессии теперь происходит автоматически в useServerSession
    // Дополнительная логика при изменении пользователя
  useEffect(() => {
        if (!currentUser) {
            setShowCrm(false);
        }
        
    }, [currentUser, setShowCrm]);
    // В главном компоненте App используем useServerStorage для загрузки данных
    // Эти данные нужны для ClientDashboard и других компонентов
    const [workOrders, setWorkOrders, workOrdersLoading, workOrdersError] = useServerStorage<WorkOrder>('workOrders', initialWorkOrders, { syncType: 'workOrder', apiEnabled: shouldLoadClientData });
    const [services, setServices, servicesLoading, servicesError] = useServerStorage<Service>('services', initialServices, { syncType: 'service', apiEnabled: shouldLoadClientData });
    const [inventory, setInventory, inventoryLoading, inventoryError] = useServerStorage<InventoryItem>('inventory', initialInventory, { syncType: 'inventory', apiEnabled: shouldLoadClientData });
    const [users, setUsers, usersLoading, usersError] = useServerStorage<User>('users', initialUsers, { syncType: 'user', apiEnabled: shouldLoadClientData });
    const [vehicles, setVehicles, vehiclesLoading, vehiclesError] = useServerStorage<Vehicle>('vehicles', initialVehicles, { syncType: 'vehicle', apiEnabled: shouldLoadClientData });
    // applications теперь загружаются через useServerStorage в AdminDashboard
    
    // Мемоизируем начальные настройки сайта, чтобы не создавать объект на каждом рендере
    const initialSiteSettings = useMemo<SiteSettings>(() => ({
        heroTitle: 'ВАШ НАДЕЖНЫЙ ПАРТНЕР',
        heroSubtitle: 'Профессиональный автокомплекс в Югорске. Ремонт автомобилей, снегоходов, техники BRP и вездеходов АРХАНТ/ШЕРП.',
        servicesTitle: 'Премиальные услуги',
        servicesSubtitle: 'Полный спектр услуг для вашего автомобиля с использованием современного оборудования',
        services: [
            { id: 1, title: 'Техническое обслуживание', description: 'Регламентное ТО, замена масла, фильтров и технических жидкостей для всех марок авто.' },
            { id: 2, title: 'Ремонт вездеходов ШЕРП и АРХАНТ', description: 'Специализированный ремонт и обслуживание вездеходной техники ШЕРП и АРХАНТ.' },
            { id: 3, title: 'Шиномонтаж', description: 'Сезонная смена шин, балансировка, ремонт проколов и боковых порезов.' },
            { id: 4, title: 'Комплексная диагностика', description: 'Полная проверка всех систем автомобиля на высокоточном оборудовании.' },
            { id: 5, title: 'Автомойка и Детейлинг', description: 'Профессиональная мойка, химчистка салона, полировка и защитные покрытия.' },
            { id: 6, title: 'МОЙ САМ', description: 'Современные посты самообслуживания с качественной химией и удобной оплатой.' },
        ],
        contactPhone: '89223245555',
        contactEmail: 'info@arxant.ru',
        contactAddress: '268263, Россия, Ханты-Мансийский Автономный Округ, Югорск, Торговая, 27, стр. 1',
        socialTelegram: 'https://t.me/arxant',
        socialWhatsApp: 'https://wa.me/79223245555',
        socialVK: 'https://vk.com/arxant',
        socialInstagram: 'https://instagram.com/arxant',
        aboutTitle: 'О компании',
        aboutDescription: 'АРХАНТ СЕРВИС — официальный дилер и сервисный центр техники АРХАНТ и ШЕРП',
        aboutItems: [
            { title: 'Официальный дилер Архант и Шерп', description: 'Авторизованное обслуживание и ремонт техники АРХАНТ и ШЕРП' },
            { title: 'Обслуживание техники BRP', description: 'Профессиональный ремонт снегоходов и квадроциклов BRP' },
            { title: 'Масла и тех.жидкости в наличии', description: 'Широкий ассортимент качественных расходных материалов' },
        ]
    }), []);
    const [siteSettings] = useServerSettings<SiteSettings>('siteSettings', initialSiteSettings);

    const handleLogin = useCallback(async (user: User) => {
        // ИСПРАВЛЕНИЕ: Используем данные из ответа login напрямую, без дополнительного запроса getUser
        // Это ускоряет авторизацию и избегает таймаутов
        
        // Преобразуем роль из формата Prisma в формат фронтенда (если нужно)
        let userRole: UserRole = user.role;
        if (user.role) {
            const roleStr = user.role.toString().toUpperCase();
            if (roleStr === 'ADMIN') {
                    userRole = 'admin';
            } else if (roleStr === 'EMPLOYEE') {
                    userRole = 'employee';
                } else {
                    userRole = 'client';
                }
        }
        
        // Используем данные из ответа login
        const actualUser: User = {
            id: user.id,
            name: user.name,
            email: user.email,
            role: userRole,
            position: user.position,
            phone: user.phone,
            address: user.address,
            discountCard: user.discountCard
        };
        
        // Определяем время жизни сессии в зависимости от роли
        let sessionDuration: number;
        if (actualUser.role === 'client') {
            // Для клиента: 2 часа
            sessionDuration = 2 * 60 * 60 * 1000; // 2 часа в миллисекундах
            } else {
            // Для администратора и менеджера: 24 часа
            sessionDuration = 24 * 60 * 60 * 1000; // 24 часа в миллисекундах
        }
        
        // КРИТИЧНО: Сразу устанавливаем пользователя и закрываем модальное окно
        // Не ждем создания сессии - это блокирует авторизацию
        logger.info('✅ Устанавливаем пользователя и закрываем модальное окно', { email: actualUser.email });
        
        // СРАЗУ устанавливаем пользователя через createSession (синхронно устанавливает состояние)
        // Но не ждем завершения запроса на сервер
        createSession(actualUser, sessionDuration).catch((error: any) => {
            // Если создание сессии не удалось, это не критично - пользователь уже авторизован через токен
            logger.warn('⚠️ Не удалось создать сессию на сервере (не критично):', error);
        });
        
        // СРАЗУ отправляем событие login-complete для AuthModal
        window.dispatchEvent(new CustomEvent('login-complete', { detail: { user: actualUser } }));
        logger.debug('✅ Событие login-complete отправлено');
        
        // СРАЗУ закрываем модальное окно и показываем CRM
        setIsLoginOpen(false);
        setShowCrm(true);
        logger.debug('✅ Модальное окно закрыто, CRM показан');
        
        // ВАЖНО: Сбрасываем индикатор загрузки в AuthModal после завершения handleLogin
        // Это делается через setTimeout, чтобы дать время на обновление состояния
        setTimeout(() => {
            // Индикатор будет сброшен в AuthModal через setIsLoggingIn(false)
            // Но мы не можем напрямую вызвать setIsLoggingIn здесь, так как это другой компонент
            // Поэтому индикатор должен сбрасываться в AuthModal после вызова onLogin
        }, 100);
    }, [createSession, currentUser, setShowCrm, setIsLoginOpen]);

    const handleLogout = useCallback(async () => {
        await endSession();
        setShowCrm(false);
        setInactivityWarning({ show: false, remainingTime: 0 });
    }, [endSession, setShowCrm]);

    const handleCloseLoginModal = useCallback(() => {
        setIsLoginOpen(false);
    }, [setIsLoginOpen]);

    const handleGoToSite = useCallback(() => {
        setShowCrm(false);
    }, [setShowCrm]);

    const handleUserUpdate = useCallback((updatedUser: User) => {
        let sessionDuration: number;
        if (updatedUser.role === 'client') {
            sessionDuration = 2 * 60 * 60 * 1000;
        } else {
            sessionDuration = 24 * 60 * 60 * 1000;
        }

        const userWithCorrectPosition: User = {
            ...updatedUser,
            position: updatedUser.position && typeof updatedUser.position === 'string'
                ? (updatedUser.position as 'Начальник' | 'Мастер' | 'Мойщик' | 'Автоэлектрик' | 'Менеджер')
                : updatedUser.position
        };

        createSession(userWithCorrectPosition, sessionDuration).catch(err => {
            logger.error('Ошибка при обновлении сессии:', err);
        });
    }, [createSession]);
    
    // Обработчик предупреждения о неактивности
    const handleInactivityWarning = useCallback((remainingTime: number) => {
        setInactivityWarning({ show: true, remainingTime });
    }, []);
    
    // Обработчик продолжения работы после предупреждения
    const handleContinueWork = useCallback(() => {
        setInactivityWarning({ show: false, remainingTime: 0 });
        // Таймер автоматически сбросится при активности пользователя
    }, []);
    
    // Интеграция таймера неактивности
    // Таймер активен только для авторизованных пользователей
    const inactivityTimer = useInactivityTimer({
        timeout: 30 * 60 * 1000, // 30 минут неактивности
        warningTime: 2 * 60 * 1000, // Предупреждение за 2 минуты до logout
        onWarning: handleInactivityWarning,
        onLogout: handleLogout,
        enabled: !!currentUser // Включаем только для авторизованных пользователей
    });
    
    // Сброс таймера неактивности при создании новой сессии
    useEffect(() => {
        if (currentUser && inactivityTimer) {
            inactivityTimer.reset();
            setInactivityWarning({ show: false, remainingTime: 0 });
        } else if (!currentUser) {
            // Останавливаем таймер, если пользователь вышел
            if (inactivityTimer) {
                inactivityTimer.stop();
            }
            setInactivityWarning({ show: false, remainingTime: 0 });
        }
    }, [currentUser, inactivityTimer]);

    const handleCrmClick = useCallback(() => {
        if (!currentUser) {
            setIsLoginOpen(true);
            } else {
            // Если пользователь авторизован, переключаемся в CRM
            setShowCrm(true);
        }
    }, [currentUser, setIsLoginOpen, setShowCrm]);
    
    const handleNewBooking = useCallback(async (newBooking: Omit<WorkOrder, 'id' | 'status' | 'createdAt' | 'clientId' | 'price' | 'services' | 'parts' | 'totalPrice' | 'orderNumber'> & {clientName: string; phone: string; brand?: string; model?: string}) => {
        // Создаем заявку через API (без временного ID)
        try {
                const createData: any = {
                clientName: newBooking.clientName,
                phone: newBooking.phone,
                brand: newBooking.brand || null,
                model: newBooking.model || null,
                description: newBooking.description
                // status не передаем - сервер установит 'NEW' по умолчанию
            };
            
            const response = await apiService.createApplication(createData);
            
            // Преобразуем ответ в формат фронтенда (если нужно)
            const formattedApplication = {
                ...response,
                status: response.status || 'Новая',
                brand: response.brand || '',
                model: response.model || '',
                notes: response.notes || ''
            };
            
            // Уведомления будут созданы автоматически на сервере при создании заявки
            // Данные также будут синхронизированы через useServerStorage при следующей загрузке
        } catch (error: any) {
            logger.error('Ошибка при создании заявки:', error);
            alert('Ошибка при создании заявки: ' + (error.message || 'Неизвестная ошибка'));
        }
    }, []);

    // Инициализация трекинга посетителей
    // Отслеживаем визиты на публичный сайт и работу в CRM
                useEffect(() => {
        const initTracking = async () => {
                        try {
                            const { VisitorTrackingService } = await import('./src/services/VisitorTrackingService');
                            
                // Определяем, это визит сайта или работа в CRM
                // isCrmUser = true только для администраторов и сотрудников в CRM
                // Клиенты в личном кабинете отслеживаются как посетители сайта (isSiteVisitor = true)
                const isCrmUser = showCrm && currentUser && (currentUser.role === 'admin' || currentUser.role === 'employee');
                
                // Отслеживаем визит при загрузке или изменении пользователя (асинхронно)
                // Если пользователь - клиент, он отслеживается как посетитель сайта, даже в личном кабинете
                // Если пользователь - админ/сотрудник в CRM, он отслеживается как пользователь CRM
                // Важно: передаем userId даже для клиентов, чтобы они отображались в списке онлайн пользователей
                if (currentUser || !showCrm) {
                    VisitorTrackingService.trackVisit(currentUser?.id, isCrmUser).catch(err => {
                        logger.error('Ошибка при отслеживании визита:', err);
                    });
                }
                
                // Обновляем активность при взаимодействии пользователя
                // Используем throttling чтобы не вызывать слишком часто
                let lastUpdateTime = 0;
                const UPDATE_THROTTLE = 30000; // Увеличено до 30 секунд для уменьшения нагрузки
                let updateActivityTimeout: NodeJS.Timeout | null = null;
                
                const updateActivity = () => {
                    const now = Date.now();
                    if (now - lastUpdateTime < UPDATE_THROTTLE) {
                        return; // Пропускаем если прошло меньше 30 секунд
                    }
                    lastUpdateTime = now;
                    
                    // Пересчитываем isCrmUser на основе текущего состояния
                    const currentIsCrmUser = showCrm && currentUser && (currentUser.role === 'admin' || currentUser.role === 'employee');
                    VisitorTrackingService.updateActivity(currentIsCrmUser).catch(err => {
                        logger.error('Ошибка при обновлении активности', err);
                    });
                };
                
                // Очистка старых сессий при загрузке (асинхронно, не блокируем)
                VisitorTrackingService.cleanupOldSessions().catch(err => {
                    logger.error('Ошибка при очистке старых сессий', err);
                });
                
                // Обновляем активность при различных событиях
                // Для публичного сайта и личного кабинета клиентов - при взаимодействии пользователя (с throttling и debounce)
                // Для CRM (админы/сотрудники) - ТОЛЬКО периодически (ПОЛНОСТЬЮ БЕЗ обработчиков событий, чтобы избежать фантомных кликов)
                if (!isCrmUser) {
                    // На публичном сайте и в личном кабинете клиентов обновляем при взаимодействии
                    // Используем debounce для группировки событий и уменьшения количества вызовов
                    const debouncedUpdateActivity = () => {
                        // Отменяем предыдущий таймаут
                        if (updateActivityTimeout) {
                            clearTimeout(updateActivityTimeout);
                        }
                        
                        // Устанавливаем новый таймаут (debounce 2 секунды)
                        updateActivityTimeout = setTimeout(() => {
                            const now = Date.now();
                            if (now - lastUpdateTime >= UPDATE_THROTTLE) {
                                updateActivity();
                            }
                        }, 2000);
                    };
                    
                    // Используем только scroll для обновления активности (наименее конфликтный)
                    // Убираем mousemove и keydown, чтобы избежать конфликтов с интерфейсом
                    window.addEventListener('scroll', debouncedUpdateActivity, { passive: true, capture: false });
                    
                    // Также обновляем периодически (каждые 60 секунд) для гарантии
                    const periodicUpdate = setInterval(() => {
                        updateActivity();
                    }, 60000);
                    
                    return () => {
                        if (updateActivityTimeout) {
                            clearTimeout(updateActivityTimeout);
                        }
                        window.removeEventListener('scroll', debouncedUpdateActivity);
                        clearInterval(periodicUpdate);
                    };
                    } else {
                    // В CRM (только для админов/сотрудников) обновляем ТОЛЬКО периодически (каждые 60 секунд)
                    // ПОЛНОСТЬЮ ОТКЛЮЧАЕМ все обработчики событий (включая scroll), чтобы избежать фантомных кликов
                    // Это критично для стабильности интерфейса CRM
                    const activityInterval = setInterval(() => {
                        // Пересчитываем isCrmUser на основе текущего состояния
                        const currentIsCrmUser = showCrm && currentUser && (currentUser.role === 'admin' || currentUser.role === 'employee');
                        VisitorTrackingService.updateActivity(currentIsCrmUser).catch(err => {
                            logger.error('Ошибка при обновлении активности:', err);
                        });
                    }, 60000);
                    
                    return () => {
                        clearInterval(activityInterval);
                    };
                }
            } catch (error) {
                logger.error('Ошибка инициализации трекинга:', error);
            }
        };
        
        initTracking();
    }, [currentUser, showCrm]);

    // Если пользователь авторизован и нужно показать CRM
    if (currentUser && showCrm) {
        const isClientDashboard = currentUser.role === 'client';

        if (isClientDashboard) {
            const isMainDataLoading = workOrdersLoading || usersLoading || vehiclesLoading || inventoryLoading || servicesLoading;
            const hasMainDataErrors = workOrdersError || usersError || vehiclesError || inventoryError || servicesError;
            
            logger.info('🔍 [App] CRM Render Check (client):', {
                currentUser: currentUser?.name || currentUser?.email,
                showCrm,
                workOrdersLoading,
                usersLoading,
                vehiclesLoading,
                inventoryLoading,
                servicesLoading,
                isMainDataLoading,
                workOrdersError,
                usersError,
                vehiclesError,
                inventoryError,
                servicesError,
                workOrdersCount: workOrders.length,
                usersCount: users.length,
                vehiclesCount: vehicles.length,
                inventoryCount: inventory.length,
                servicesCount: services.length
            });
            
            if (isMainDataLoading) {
                return (
                    <div className="h-screen overflow-hidden bg-slate-100 dark:bg-[#0a0e14] text-slate-700 dark:text-slate-300 flex items-center justify-center">
                        <div className="text-center">
                            <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-cyan-500 border-t-transparent mb-4"></div>
                            <p className="text-slate-600 dark:text-slate-400 text-lg">Загрузка CRM системы...</p>
                            <p className="text-slate-500 dark:text-slate-500 text-sm mt-2">
                                Подключение к серверу и загрузка данных
                            </p>
                            <p className="text-slate-400 dark:text-slate-600 text-xs mt-4">
                                Если загрузка затянулась, откройте debug.html для диагностики
                            </p>
                        </div>
                    </div>
                );
            }
            
            const hasMainCriticalData = !hasMainDataErrors && (users.length > 0 || workOrders.length > 0 || vehicles.length > 0 || inventory.length > 0 || services.length > 0);
            
            if (!isMainDataLoading && (!hasMainCriticalData || hasMainDataErrors)) {
                return (
                    <div className="h-screen overflow-hidden bg-slate-100 dark:bg-[#0a0e14] text-slate-700 dark:text-slate-300 flex items-center justify-center">
                        <div className="text-center max-w-md">
                            <div className="text-red-500 text-6xl mb-4">⚠️</div>
                            <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
                                Ошибка подключения к серверу
                            </h2>
                            <p className="text-slate-600 dark:text-slate-400 mb-6">
                                Не удалось загрузить данные с сервера. Проверьте подключение к интернету и состояние сервера.
                            </p>
                            <div className="space-y-3">
                                <button
                                    onClick={() => window.location.reload()}
                                    className="w-full bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-3 px-6 rounded-lg transition-colors"
                                >
                                    Обновить страницу
                                </button>
                                <button
                                    onClick={() => window.open('/debug.html', '_blank')}
                                    className="w-full bg-blue-500 hover:bg-blue-400 text-white font-bold py-3 px-6 rounded-lg transition-colors"
                                >
                                    Открыть диагностику
                                </button>
                                <button
                                    onClick={() => setShowCrm(false)}
                                    className="w-full bg-slate-500 hover:bg-slate-400 text-white font-bold py-3 px-6 rounded-lg transition-colors"
                                >
                                    Вернуться на сайт
                                </button>
                            </div>
                            <p className="text-slate-500 dark:text-slate-500 text-xs mt-4">
                                Если проблема повторяется, обратитесь к администратору
                            </p>
                        </div>
                    </div>
                );
            }
            
            return <ClientDashboard user={currentUser} workOrders={workOrders} vehicles={vehicles} users={users} onLogout={handleLogout} />;
        }

        return (
            <AdminDashboard
                user={currentUser}
                onLogout={handleLogout}
                theme={theme}
                setTheme={setTheme}
                onGoToSite={handleGoToSite}
                onUserUpdate={handleUserUpdate}
                initialWorkOrders={initialWorkOrders}
                initialUsers={initialUsers}
                initialVehicles={initialVehicles}
                initialInventory={initialInventory}
                initialServices={initialServices}
                initialCompanySettings={initialCompanySettings}
                initialSuppliers={initialSuppliers}
                carDataSeed={carData}
            />
        );
    }

    return (
        <div className="bg-black">
            <Header onCrmClick={handleCrmClick} />
            <main>
                <Hero settings={siteSettings} />
                <Services settings={siteSettings} />
                <Benefits />
                <About settings={siteSettings} />
                <Reviews />
                <BookingForm onNewBooking={handleNewBooking} />
                <Contact settings={siteSettings} />
            </main>
            <Footer />
            <AuthModal isOpen={isLoginOpen} onClose={handleCloseLoginModal} onLogin={handleLogin} />
            
            {/* Модальное окно предупреждения о неактивности */}
            {inactivityWarning.show && (
                <InactivityWarningModal
                    remainingTime={inactivityWarning.remainingTime}
                    onContinue={handleContinueWork}
                    onLogout={handleLogout}
                />
            )}
            
            <PWAInstallButton />
        </div>
    );
};

export default App;
