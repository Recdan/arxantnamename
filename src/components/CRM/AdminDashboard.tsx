import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
    User,
    UserRole,
    Theme,
    WorkOrder,
    Vehicle,
    InventoryItem,
    Service,
    CompanySettings,
    Supplier,
    Review,
    Invoice,
    CarWashOrder,
    SelfServiceCarWashOrder,
    CalendarAppointmentPayload,
    SiteSettings,
    Expense,
    Application,
    Calculation,
    Notification,
    Note,
    CashRegister,
} from '../../types';
import { useServerSettings } from '../../hooks/useServerSettings';
import { useServerStorage } from '../../hooks/useServerStorage';
import { RenderView } from './RenderView';
import { CalculationModal } from './CalculationModal';
import { ReviewModal } from './modals/ReviewModal';
import { CarWashModal } from './modals/CarWashModal';
import { SelfServiceCarWashModal } from './modals/SelfServiceCarWashModal';
import { SupplierModal } from './modals/SupplierModal';
import { ExpenseModal } from './modals/ExpenseModal';
import { ServiceModal } from './modals/ServiceModal';
import { ConfirmationModal } from '../ConfirmationModal';
import { useConfirmation } from '../../hooks/useConfirmation';
import { useSwipeNavigation } from '../../hooks/useSwipeNavigation';
import { logger } from '../../services/Logger';
import { apiService } from '../../services/ApiService';
import {
    LogoutIcon, WebsiteIcon, HomeIcon, BookingsIcon, ClientsIcon, CarIcon, EmployeesIcon,
    WrenchScrewdriverIcon, CalendarIcon, AnalyticsIcon, UsersOnlineIcon, ReportsIcon,
    ChartPieIcon, ExpensesIcon, InventoryIcon, UsersSettingsIcon, CogIcon, GlobeIcon,
    SunIcon, MoonIcon, DesktopIcon, SupplierIcon, PayrollIcon, SparklesIcon,
    ApplicationsIcon, ShiftIcon, CalculatorIcon, NotificationsIcon, NotesIcon,
    CashIcon, InvoiceIcon, ReviewsIcon, SelfServiceCarWashIcon, TruckIcon, CreditCardIcon
} from '../Icons';

type AdminDashboardProps = {
    user: User;
    onLogout: () => void;
    theme: Theme;
    setTheme: (theme: Theme) => void;
    onGoToSite: () => void;
    onUserUpdate?: (updatedUser: User) => void;
    initialWorkOrders?: WorkOrder[];
    initialUsers?: User[];
    initialVehicles?: Vehicle[];
    initialInventory?: InventoryItem[];
    initialServices?: Service[];
    initialCompanySettings?: CompanySettings;
    initialSuppliers?: Supplier[];
    carDataSeed?: Record<string, string[]>;
};

export const AdminDashboard = ({
    user,
    onLogout,
    theme,
    setTheme,
    onGoToSite,
    onUserUpdate,
    initialWorkOrders = [],
    initialUsers = [],
    initialVehicles = [],
    initialInventory = [],
    initialServices = [],
    initialCompanySettings = {
        name: '',
        fullName: '',
        inn: '',
        ogrn: '',
        address: '',
        phone: '',
        bik: '',
    },
    initialSuppliers = [],
    carDataSeed = {},
}: AdminDashboardProps) => {
    const [activeView, setActiveView] = useServerSettings<string>('adminActiveView', 'dashboard');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const confirmation = useConfirmation();
    
    // Навигация жестами (свайп влево/вправо для переключения вкладок)
    const menuItems = [
        { id: 'dashboard', name: 'Главная', icon: HomeIcon },
        { id: 'notifications', name: 'Уведомления', icon: NotificationsIcon },
        { id: 'applications', name: 'Заявки', icon: ApplicationsIcon },
        { id: 'notes', name: 'Заметки', icon: NotesIcon },
        { id: 'cash_register', name: 'Касса', icon: CashIcon },
        { id: 'work_orders', name: 'Заказы', icon: BookingsIcon },
        { id: 'invoices', name: 'Счета', icon: InvoiceIcon },
        { id: 'reviews', name: 'Отзывы', icon: ReviewsIcon },
        { id: 'car_wash', name: 'Мойка', icon: SparklesIcon },
        { id: 'self_service_wash', name: 'Мойка самообслуживания', icon: SelfServiceCarWashIcon },
        { id: 'shift', name: 'Смена', icon: ShiftIcon },
        { id: 'calculation', name: 'Калькуляция', icon: CalculatorIcon },
        { id: 'calendar', name: 'Календарь', icon: CalendarIcon },
        { id: 'clients', name: 'Клиенты', icon: ClientsIcon },
        { id: 'vehicles', name: 'Автомобили', icon: CarIcon },
        { id: 'inventory', name: 'Склад', icon: InventoryIcon },
        { id: 'services', name: 'Услуги', icon: WrenchScrewdriverIcon },
        { id: 'suppliers', name: 'Поставщики', icon: TruckIcon },
        { id: 'finance', name: 'Финансы', icon: ChartPieIcon },
        { id: 'expenses', name: 'Расходы', icon: ExpensesIcon },
        { id: 'employees', name: 'Сотрудники', icon: EmployeesIcon },
        { id: 'payroll', name: 'Расчет ЗП', icon: PayrollIcon },
        { id: 'reports', name: 'Отчеты', icon: ReportsIcon },
        { id: 'analytics', name: 'Аналитика', icon: AnalyticsIcon },
        { id: 'debts', name: 'Задолженности', icon: CreditCardIcon },
        { id: 'visitors', name: 'Онлайн пользователи', icon: UsersOnlineIcon },
        { id: 'users', name: 'Пользователи', icon: UsersSettingsIcon },
        { id: 'activity_logs', name: 'Изменения', icon: ReportsIcon },
        { id: 'settings', name: 'Настройки', icon: CogIcon },
    ];
    
    const handleSwipeLeft = useCallback(() => {
        const currentIndex = menuItems.findIndex(item => item.id === activeView);
        if (currentIndex < menuItems.length - 1) {
            setActiveView(menuItems[currentIndex + 1].id);
        }
    }, [activeView, setActiveView]);
    
    const handleSwipeRight = useCallback(() => {
        const currentIndex = menuItems.findIndex(item => item.id === activeView);
        if (currentIndex > 0) {
            setActiveView(menuItems[currentIndex - 1].id);
        }
    }, [activeView, setActiveView]);
    
    const navigationRef = useSwipeNavigation({
        onSwipeLeft: handleSwipeLeft,
        onSwipeRight: handleSwipeRight,
        enabled: true,
        threshold: 100
    });
    
    // Используем useServerStorage для работы ТОЛЬКО с сервером (без localStorage)
    // Все данные загружаются с сервера и сохраняются на сервер
    const [workOrders, setWorkOrders, workOrdersLoading, workOrdersError] = useServerStorage<WorkOrder>('workOrders', initialWorkOrders, { syncType: 'workOrder' });
    const [users, setUsers, usersLoading, usersError] = useServerStorage<User>('users', initialUsers, { syncType: 'user' });
    const [vehicles, setVehicles, vehiclesLoading, vehiclesError] = useServerStorage<Vehicle>('vehicles', initialVehicles, { syncType: 'vehicle' });
    const [inventory, setInventory, inventoryLoading, inventoryError] = useServerStorage<InventoryItem>('inventory', initialInventory, { syncType: 'inventory' });
    const [services, setServices, servicesLoading, servicesError] = useServerStorage<Service>('services', initialServices, { syncType: 'service' });
    const [companySettings, setCompanySettings] = useServerSettings<CompanySettings>('companySettings', initialCompanySettings);
    // Все критические данные теперь используют useServerStorage - данные хранятся только на сервере
    const [suppliers, setSuppliers, suppliersLoading, suppliersError] = useServerStorage<Supplier>('suppliers', initialSuppliers, { syncType: 'supplier' });
    const [expenses, setExpenses, expensesLoading, expensesError] = useServerStorage<Expense>('expenses', [], { syncType: 'expense' });
    const [applications, setApplications, applicationsLoading, applicationsError] = useServerStorage<Application>('applications', [], { syncType: 'application' });
    const [calculations, setCalculations, calculationsLoading, calculationsError] = useServerStorage<Calculation>('calculations', [], { syncType: 'calculation' });
    const [notifications, setNotifications, notificationsLoading, notificationsError] = useServerStorage<Notification>('notifications', [], { syncType: 'notification' });
    const [invoices, setInvoices, invoicesLoading, invoicesError] = useServerStorage<Invoice>('invoices', [], { syncType: 'invoice' });
    const [reviews, setReviews, reviewsLoading, reviewsError] = useServerStorage<Review>('reviews', [], { syncType: 'review' });
    // Используем серверные настройки для carData
    const [carDataState, setCarDataState] = useServerSettings<{ [key: string]: string[] }>('carData', carDataSeed);
    // Заметки/звонки - теперь на сервере
    const [notes, setNotes, notesLoading, notesError] = useServerStorage<Note>('notes', [], { syncType: 'note' });
    const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
    const [editingReview, setEditingReview] = useState<Review | null>(null);
    // Касса - теперь на сервере (через CashTransaction)
    const [cashTransactions, setCashTransactions, cashTransactionsLoading, cashTransactionsError] = useServerStorage<any>('cashTransactions', [], { syncType: 'cashRegister' });
    
    // Вычисляем balance из transactions
    const cashRegister: CashRegister = {
        balance: cashTransactions.reduce((sum: number, t: any) => {
            return sum + (t.type === 'income' ? t.amount : -t.amount);
        }, 0),
        transactions: cashTransactions
    };
    
    // useServerStorage автоматически загружает данные с сервера и синхронизирует изменения
    // Периодическая синхронизация встроена в useServerStorage
    // Показываем индикатор загрузки, если данные еще загружаются
    const isDataLoading =
        workOrdersLoading ||
        usersLoading ||
        vehiclesLoading ||
        inventoryLoading ||
        servicesLoading ||
        suppliersLoading ||
        expensesLoading ||
        applicationsLoading ||
        calculationsLoading ||
        notificationsLoading ||
        invoicesLoading ||
        reviewsLoading ||
        notesLoading ||
        cashTransactionsLoading ||
        carWashOrdersLoading ||
        selfServiceCarWashOrdersLoading;
    const hasDataErrors =
        workOrdersError ||
        usersError ||
        vehiclesError ||
        inventoryError ||
        servicesError ||
        suppliersError ||
        expensesError ||
        applicationsError ||
        calculationsError ||
        notificationsError ||
        invoicesError ||
        reviewsError ||
        notesError ||
        cashTransactionsError ||
        carWashOrdersError ||
        selfServiceCarWashOrdersError;
    
    // Проверяем, есть ли критические данные для работы CRM
    const hasCriticalData = !hasDataErrors && (users.length > 0 || workOrders.length > 0 || vehicles.length > 0 || inventory.length > 0 || services.length > 0);
    
    const normalizeNotificationType = (type: string): Notification['type'] => {
        if (type === 'NEW_APPLICATION') return 'new_application';
        if (type === 'ORDER_STATUS_CHANGED') return 'order_status_changed';
        if (type === 'NEW_PRODUCT_FROM_API') return 'new_product_from_api';
        return (type as Notification['type']) || 'new_application';
    };

    const createNotification = async (
        type: Notification['type'],
        title: string,
        message: string,
        relatedId?: number,
        relatedType?: Notification['relatedType']
    ) => {
        try {
            const saved = await apiService.createNotification({
                type,
                title,
                message,
                relatedId,
                relatedType,
            });
            if (saved) {
                const formatted: Notification = {
                    ...saved,
                    type: normalizeNotificationType(saved.type),
                    createdAt: saved.createdAt || new Date().toISOString(),
                };
                setNotifications(prev => [formatted, ...prev]);
            }
        } catch (error: any) {
            logger.error('Ошибка при создании уведомления:', error);
        }
    };
    
    // Функция для отметки уведомления как прочитанного
    const markNotificationAsRead = async (notificationId: number) => {
        try {
            // Оптимистичное обновление UI
            setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n));
            // Синхронизация с сервером
            await apiService.markNotificationAsRead(notificationId);
        } catch (error) {
            logger.error('Ошибка при отметке уведомления как прочитанного:', error);
            // Откатываем изменения при ошибке
            setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, isRead: false } : n));
        }
    };
    
    // Функция для отметки всех уведомлений как прочитанных
    const markAllNotificationsAsRead = async () => {
        try {
            // Оптимистичное обновление UI
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            // Синхронизация с сервером
            await apiService.markAllNotificationsAsRead();
        } catch (error) {
            logger.error('Ошибка при отметке всех уведомлений как прочитанных:', error);
        }
    };
    
    // Функция для удаления уведомления
    const deleteNotification = async (notificationId: number) => {
        try {
            // Оптимистичное обновление UI
            setNotifications(prev => prev.filter(n => n.id !== notificationId));
            // Синхронизация с сервером
            await apiService.deleteNotification(notificationId);
        } catch (error) {
            logger.error('Ошибка при удалении уведомления:', error);
        }
    };
    
    const initialSiteSettings: SiteSettings = {
        heroTitle: 'ВАШ НАДЕЖНЫЙ ПАРТНЕР',
        heroSubtitle: 'Профессиональный автокомплекс в Югорске. Ремонт автомобилей, снегоходов, техники BRP и вездеходов АРХАНТ/ШЕРП.',
        servicesTitle: 'Премиальные услуги',
        servicesSubtitle: 'Полный спектр услуг для вашего автомобиля с использованием современного оборудования',
        services: [
            { id: 1, title: 'Техническое обслуживание', description: 'Регламентное ТО, замена масла, фильтров и технических жидкостей для всех марок авто.' },
            { id: 2, title: 'Ремонт вездеходов АРХАНТ и ШЕРП', description: 'Специализированный ремонт и обслуживание вездеходной техники ШЕРП и АРХАНТ.' },
            { id: 3, title: 'Шиномонтаж', description: 'Сезонная смена шин, балансировка, ремонт проколов и боковых порезов.' },
            { id: 4, title: 'Комплексная диагностика', description: 'Полная проверка всех систем автомобиля на высокоточном оборудовании.' },
            { id: 5, title: 'Автомойка и Детейлинг', description: 'Профессиональная мойка, химчистка салона, полировка и защитные покрытия.' },
            { id: 6, title: 'МОЙ САМ', description: 'Современные посты самообслуживания с качественной химией и удобной оплатой.' },
        ],
        contactPhone: '79223245555',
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
    };
    const [siteSettings, setSiteSettings] = useServerSettings<SiteSettings>('siteSettings', initialSiteSettings);
    
    // Состояния для модальных окон
    const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
    const [editingInventoryItem, setEditingInventoryItem] = useState<InventoryItem | null>(null);
    const [isUserModalOpen, setIsUserModalOpen] = useState(false);
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [userModalDefaultRole, setUserModalDefaultRole] = useState<UserRole>('client');
    const [isVehicleModalOpen, setIsVehicleModalOpen] = useState(false);
    const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
    const [isServiceModalOpen, setIsServiceModalOpen] = useState(false);
    const [editingService, setEditingService] = useState<Service | null>(null);
    const [isWorkOrderModalOpen, setIsWorkOrderModalOpen] = useState(false);
    const [editingWorkOrder, setEditingWorkOrder] = useState<WorkOrder | null>(null);
    const [isSupplierModalOpen, setIsSupplierModalOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
    const [syncingSupplier, setSyncingSupplier] = useState<number | null>(null);
    const [syncMessage, setSyncMessage] = useState<{supplierId: number; message: string; type: 'success' | 'error'} | null>(null);
    const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
    const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
    const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
    // ВАЖНО: carWashOrders теперь на сервере, не в localStorage
    const [carWashOrders, setCarWashOrders, carWashOrdersLoading, carWashOrdersError] = useServerStorage<CarWashOrder>('carWashOrders', [], { syncType: 'carWashOrder' });
    const [isCarWashModalOpen, setIsCarWashModalOpen] = useState(false);
    const [editingCarWashOrder, setEditingCarWashOrder] = useState<CarWashOrder | null>(null);
    
    const [selfServiceCarWashOrders, setSelfServiceCarWashOrders, selfServiceCarWashOrdersLoading, selfServiceCarWashOrdersError] = useServerStorage<SelfServiceCarWashOrder>('selfServiceCarWashOrders', [], { syncType: 'selfServiceCarWash' });
    const [isSelfServiceWashModalOpen, setIsSelfServiceWashModalOpen] = useState(false);
    const [editingSelfServiceWashOrder, setEditingSelfServiceWashOrder] = useState<SelfServiceCarWashOrder | null>(null);
    const [isCalculationModalOpen, setIsCalculationModalOpen] = useState(false);
    const [editingCalculation, setEditingCalculation] = useState<Calculation | null>(null);
    
    // Состояние для логотипа в base64
    const [logoBase64, setLogoBase64] = useState<string>('');

    // Автодобавление заметок из новых заявок (по телефону)
    useEffect(() => {
        if (!applications || applications.length === 0) return;
        setNotes(prev => {
            const byAppId = new Set(prev.filter(n => n.applicationId).map(n => n.applicationId as number));
            const todayStr = new Date().toISOString().split('T')[0];
            const toAdd: Note[] = [];
            for (const app of applications) {
                if (!app.phone) continue;
                if (byAppId.has(app.id)) continue;
                // Добавляем только новые/актуальные заявки
                // ВАЖНО: Не создаем временный ID - заметка будет создана через API
                toAdd.push({
                    id: 0, // 0 означает новый элемент, сервер сгенерирует ID
                    name: app.clientName,
                    phone: app.phone,
                    comment: app.description,
                    status: 'Запланировано',
                    createdAt: new Date().toISOString(),
                    dueDate: todayStr,
                    applicationId: app.id,
                });
            }
            if (toAdd.length === 0) return prev;
            return [...toAdd, ...prev];
        });
    }, [applications, setNotes]);
    
    // Загрузка логотипа при инициализации компонента
    useEffect(() => {
        const loadLogo = async () => {
            // Список возможных путей к логотипу
            const logoPaths = [
                '/arxantlogo.jpg',
                'arxantlogo.jpg',
                './arxantlogo.jpg',
                `${window.location.origin}/arxantlogo.jpg`
            ];
            
            for (const path of logoPaths) {
                try {
                    const response = await fetch(path);
                    if (response.ok) {
                        const blob = await response.blob();
                        const reader = new FileReader();
                        reader.onloadend = () => {
                            setLogoBase64(reader.result as string);
                        };
                        reader.onerror = () => {
                            logger.error('Ошибка при чтении логотипа');
                        };
                        reader.readAsDataURL(blob);
                        return; // Успешно загружено, выходим
                    }
                } catch (error) {
                    // Пробуем следующий путь
                    continue;
                }
            }
            logger.warn('Логотип не найден ни по одному из путей:', logoPaths);
        };
        loadLogo();
    }, []);

    // --- Управление заявками ---
    const handleCreateApplication = async (payload: {
        clientName: string;
        phone: string;
        description?: string;
        brand?: string;
        model?: string;
        notes?: string;
    }) => {
        try {
            const data = {
                clientName: payload.clientName?.trim() || 'Без имени',
                phone: payload.phone.trim(),
                brand: payload.brand?.trim() || undefined,
                model: payload.model?.trim() || undefined,
                description: payload.description?.trim() || 'Без описания',
                status: 'Новая' as Application['status'],
                notes: payload.notes?.trim() || undefined,
            };
            const saved = await apiService.createApplication(data);
            setApplications(prev => [saved, ...prev.filter(app => app.id !== saved.id)]);
        } catch (error: any) {
            logger.error('Ошибка создания заявки:', error);
            throw error;
        }
    };

    const handleUpdateApplication = async (id: number, updates: Partial<Application>) => {
        try {
            const data: Partial<Application> = {};
            if (typeof updates.clientName === 'string') data.clientName = updates.clientName.trim() || 'Без имени';
            if (typeof updates.phone === 'string') data.phone = updates.phone.trim();
            if (typeof updates.brand === 'string') data.brand = updates.brand.trim() || undefined;
            if (typeof updates.model === 'string') data.model = updates.model.trim() || undefined;
            if (typeof updates.description === 'string') data.description = updates.description.trim() || 'Без описания';
            if (typeof updates.notes === 'string') data.notes = updates.notes.trim() || undefined;
            if (updates.status) data.status = updates.status;
            if (updates.processedAt) data.processedAt = updates.processedAt;

            const updated = await apiService.updateApplication(id, data);
            setApplications(prev => prev.map(app => (app.id === id ? updated : app)));
        } catch (error: any) {
            logger.error('Ошибка обновления заявки:', error);
            throw error;
        }
    };

    const handleDeleteApplication = async (applicationId: number) => {
        try {
            await apiService.deleteApplication(applicationId);
            setApplications(prev => prev.filter(app => app.id !== applicationId));
        } catch (error: any) {
            logger.error('Ошибка удаления заявки:', error);
            throw error;
        }
    };
    
    // Состояния для вкладки "Смена"
    const today = new Date().toISOString().split('T')[0];
    const [shiftStartDate, setShiftStartDate] = useState(today);
    const [shiftEndDate, setShiftEndDate] = useState(today);

    const inventorySearch = useRef("");
    const [inventoryFilter, setInventoryFilter] = useState('');

    const roleMap: {[key in UserRole]: string} = {
        admin: 'Администратор',
        employee: 'Сотрудник',
        client: 'Клиент',
    };

    const getStatusClass = (status: WorkOrder['status']) => {
        switch (status) {
            case 'Новая': return 'bg-blue-500/20 text-blue-500 dark:text-blue-300 border-blue-500/30';
            case 'В работе': return 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border-cyan-500/30';
            case 'Ожидает запчастей': return 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/30';
            case 'Готов к выдаче': return 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-300 border-yellow-500/30';
            case 'Завершено': return 'bg-green-500/20 text-green-600 dark:text-green-300 border-green-500/30';
            case 'Не оплачен': return 'bg-orange-500/20 text-orange-600 dark:text-orange-300 border-orange-500/30';
            default: return 'bg-slate-500/20 text-slate-600 dark:text-slate-300 border-slate-500/30';
        }
    };
    
    const filteredInventory = useMemo(() =>
        inventory.filter(item =>
            item.name.toLowerCase().includes(inventoryFilter.toLowerCase()) ||
            item.sku.toLowerCase().includes(inventoryFilter.toLowerCase())
        ), [inventory, inventoryFilter]);

    // --- CRUD-операции ---
    const handleSaveInventory = async (item: InventoryItem) => {
        try {
            const isValidId = item.id && item.id < 1000000;
            if (isValidId) {
                const updatedItem = await apiService.updateInventoryItem(item.id, item);
                setInventory(prev => prev.some(i => i.id === updatedItem.id) ? prev.map(i => i.id === updatedItem.id ? updatedItem : i) : [...prev, updatedItem]);
            } else {
                const createData: any = { ...item };
                delete (createData as any).id;
                const newItem = await apiService.createInventoryItem(createData);
                setInventory(prev => [...prev, newItem]);
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении товара:', error);
            alert('Ошибка при сохранении товара: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteInventory = async (itemId: number) => {
        const item = inventory.find(i => i.id === itemId);
        const confirmed = await confirmation.confirm({
            title: 'Удаление товара',
            message: `Вы уверены, что хотите удалить товар "${item?.name || 'неизвестный'}"? Это действие нельзя отменить.`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            type: 'danger'
        });
        if (!confirmed) return;
        
        try {
            confirmation.setLoading(true);
            await apiService.deleteInventoryItem(itemId);
            setInventory(prev => prev.filter(i => i.id !== itemId));
        } catch (error: any) {
            logger.error('Ошибка при удалении товара:', error);
            alert('Ошибка при удалении товара: ' + (error.message || 'Неизвестная ошибка'));
        } finally {
            confirmation.setLoading(false);
        }
    };
    
    const handleSaveUser = async (userToSave: User) => {
        try {
            // Проверяем, является ли id валидным (не временным)
            const isValidId = userToSave.id && userToSave.id < 1000000;
            
            // Сохраняем через API
            if (isValidId) {
                // Обновление существующего пользователя
                const updateData: any = {
                    name: userToSave.name,
                    email: userToSave.email,
                    role: userToSave.role.toUpperCase(), // Преобразуем в формат Prisma (ADMIN, EMPLOYEE, CLIENT)
                    phone: userToSave.phone,
                    address: userToSave.address,
                    position: userToSave.position,
                    discountCard: userToSave.discountCard
                };
                
                // Если пароль указан и не пустой, добавляем его
                if (userToSave.password && userToSave.password.trim() !== '') {
                    updateData.password = userToSave.password;
                }
                
                const updatedUser = await apiService.updateUser(userToSave.id, updateData);
                
                // Преобразуем роль из формата Prisma (ADMIN, EMPLOYEE, CLIENT) в формат фронтенда (admin, employee, client)
                let userRole: UserRole;
                const roleFromServer = updatedUser.role?.toString().toUpperCase();
                if (roleFromServer === 'ADMIN') {
                    userRole = 'admin';
                } else if (roleFromServer === 'EMPLOYEE') {
                    userRole = 'employee';
                } else {
                    userRole = 'client';
                }
                
                const updatedUserFrontend: User = {
                    ...updatedUser,
                    role: userRole
                };
                
                // Обновляем локальное состояние
                setUsers(prev => prev.some(u => u.id === updatedUserFrontend.id) 
                    ? prev.map(u => u.id === updatedUserFrontend.id ? updatedUserFrontend : u) 
                    : [...prev, updatedUserFrontend]
                );
                
                // ВАЖНО: Если изменяется текущий пользователь, обновляем currentUser и сессию
                if (user && user.id === updatedUserFrontend.id) {
                    // Вызываем callback для обновления currentUser в родительском компоненте
                    if (onUserUpdate) {
                        onUserUpdate(updatedUserFrontend);
                    }
                }
            } else {
                // Создание нового пользователя
                // ВАЖНО: Не передаем id - сервер сгенерирует его автоматически
                const createData: any = {
                    name: userToSave.name,
                    email: userToSave.email,
                    role: (userToSave.role || 'CLIENT').toUpperCase(),
                    phone: userToSave.phone,
                    address: userToSave.address,
                    position: userToSave.position,
                    discountCard: userToSave.discountCard
                };
                
                // НЕ добавляем id в createData - сервер сгенерирует его автоматически
                
                if (userToSave.password && userToSave.password.trim() !== '') {
                    createData.password = userToSave.password;
                } else if (!userToSave.id) {
                    // Если создаем нового пользователя без пароля, генерируем случайный
                    createData.password = Math.random().toString(36).slice(-8) + 'A1!';
                }
                
                const newUser = await apiService.createUser(createData);
                const userRole = newUser.role.toLowerCase() as UserRole;
                const newUserFrontend: User = {
                    ...newUser,
                    role: userRole
                };
                
                // Обновляем список пользователей - useServerStorage автоматически обновит данные
                setUsers(prev => {
                    // Проверяем, нет ли уже такого пользователя
                    const exists = prev.find(u => u.id === newUserFrontend.id || u.email === newUserFrontend.email);
                    if (exists) {
                        return prev.map(u => u.id === newUserFrontend.id || u.email === newUserFrontend.email ? newUserFrontend : u);
                    }
                    return [...prev, newUserFrontend];
                });
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении пользователя:', error);
            alert('Ошибка при сохранении пользователя: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    const handleDeleteUser = async (userId: number) => {
        const userToDelete = users.find(u => u.id === userId);
        const confirmed = await confirmation.confirm({
            title: 'Удаление пользователя',
            message: `Вы уверены, что хотите удалить пользователя "${userToDelete?.name || 'неизвестный'}"? Это действие нельзя отменить.`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            type: 'danger'
        });
        if (!confirmed) return;
        
        try {
            confirmation.setLoading(true);
            await apiService.deleteUser(userId);
            setUsers(prev => prev.filter(u => u.id !== userId));
        } catch (error: any) {
            logger.error('Ошибка при удалении пользователя:', error);
            alert('Ошибка при удалении пользователя: ' + (error.message || 'Неизвестная ошибка'));
        } finally {
            confirmation.setLoading(false);
        }
    };

    const handleSaveVehicle = async (item: Vehicle) => {
        try {
            // Проверяем, является ли id валидным (не временным)
            const isValidId = item.id && item.id < 1000000;
            
            if (isValidId) {
                // Обновление существующего автомобиля
                const updateData: any = {
                    ownerId: item.ownerId,
                    brand: item.brand,
                    model: item.model,
                    year: item.year || null,
                    vin: item.vin || null,
                    plate: item.plate || null,
                    mileage: item.mileage || null,
                    engineNo: item.engineNo || null,
                    bodyNo: item.bodyNo || null,
                    color: item.color || null,
                    vehicleType: item.vehicleType || null
                };
                
                const updatedVehicle = await apiService.updateVehicle(item.id, updateData);
                
                // Обновляем локальное состояние
                setVehicles(prev => prev.some(v => v.id === updatedVehicle.id) 
                    ? prev.map(v => v.id === updatedVehicle.id ? updatedVehicle : v) 
                    : [...prev, updatedVehicle]
                );
            } else {
                // Создание нового автомобиля
                // ВАЖНО: Не передаем id - сервер сгенерирует его автоматически
                const createData: any = {
                    ownerId: item.ownerId,
                    brand: item.brand,
                    model: item.model,
                    year: item.year || null,
                    vin: item.vin || null,
                    plate: item.plate || null,
                    mileage: item.mileage || null,
                    engineNo: item.engineNo || null,
                    bodyNo: item.bodyNo || null,
                    color: item.color || null,
                    vehicleType: item.vehicleType || null
                };
                
                const newVehicle = await apiService.createVehicle(createData);
                
                // Обновляем локальное состояние
                setVehicles(prev => {
                    // Проверяем, нет ли уже такого автомобиля
                    const exists = prev.find(v => v.id === newVehicle.id || (v.vin && v.vin === newVehicle.vin));
                    if (exists) {
                        return prev.map(v => v.id === newVehicle.id || (v.vin && v.vin === newVehicle.vin) ? newVehicle : v);
                    }
                    return [...prev, newVehicle];
                });
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении автомобиля:', error);
            alert('Ошибка при сохранении автомобиля: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteVehicle = async (itemId: number) => {
        const vehicle = vehicles.find(v => v.id === itemId);
        const confirmed = await confirmation.confirm({
            title: 'Удаление автомобиля',
            message: `Вы уверены, что хотите удалить автомобиль "${vehicle?.brand || ''} ${vehicle?.model || ''}" (${vehicle?.plate || 'без номера'})? Это действие нельзя отменить.`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            type: 'danger'
        });
        if (!confirmed) return;
        
        try {
            confirmation.setLoading(true);
            await apiService.deleteVehicle(itemId);
            setVehicles(prev => prev.filter(i => i.id !== itemId));
        } catch (error: any) {
            logger.error('Ошибка при удалении автомобиля:', error);
            alert('Ошибка при удалении автомобиля: ' + (error.message || 'Неизвестная ошибка'));
        } finally {
            confirmation.setLoading(false);
        }
    };

    const handleSaveService = async (item: Service) => {
        try {
            const isValidId = item.id && item.id < 1000000;
            if (isValidId) {
                const updatedService = await apiService.updateService(item.id, item);
                setServices(prev => prev.some(i => i.id === updatedService.id) ? prev.map(i => i.id === updatedService.id ? updatedService : i) : [...prev, updatedService]);
            } else {
                const createData: any = { ...item };
                delete (createData as any).id;
                const newService = await apiService.createService(createData);
                setServices(prev => [...prev, newService]);
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении услуги:', error);
            alert('Ошибка при сохранении услуги: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteService = async (itemId: number) => {
        const service = services.find(s => s.id === itemId);
        const confirmed = await confirmation.confirm({
            title: 'Удаление услуги',
            message: `Вы уверены, что хотите удалить услугу "${service?.name || 'неизвестная'}"? Это действие нельзя отменить.`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            type: 'danger'
        });
        if (!confirmed) return;
        
        try {
            confirmation.setLoading(true);
            await apiService.deleteService(itemId);
            setServices(prev => prev.filter(i => i.id !== itemId));
        } catch (error: any) {
            logger.error('Ошибка при удалении услуги:', error);
            alert('Ошибка при удалении услуги: ' + (error.message || 'Неизвестная ошибка'));
        } finally {
            confirmation.setLoading(false);
        }
    };

    const handleSaveSupplier = async (item: Supplier) => {
        try {
            const isValidId = item.id && item.id < 1000000;
            if (isValidId) {
                const updatedSupplier = await apiService.updateSupplier(item.id, item);
                setSuppliers(prev => prev.some(i => i.id === updatedSupplier.id) ? prev.map(i => i.id === updatedSupplier.id ? updatedSupplier : i) : [...prev, updatedSupplier]);
            } else {
                const createData: any = { ...item };
                delete (createData as any).id;
                const newSupplier = await apiService.createSupplier(createData);
                setSuppliers(prev => [...prev, newSupplier]);
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении поставщика:', error);
            alert('Ошибка при сохранении поставщика: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteSupplier = async (itemId: number) => {
        if (window.confirm('Вы уверены?')) {
            try {
                await apiService.deleteSupplier(itemId);
                setSuppliers(prev => prev.filter(i => i.id !== itemId));
            } catch (error: any) {
                logger.error('Ошибка при удалении поставщика:', error);
                alert('Ошибка при удалении поставщика: ' + (error.message || 'Неизвестная ошибка'));
            }
        }
    };

    const handleSaveExpense = async (expense: Expense) => {
        try {
            const payload = {
                category: expense.category?.trim() || 'Прочие расходы',
                description: expense.description?.trim() || 'Без описания',
                amount: Number(expense.amount) || 0,
                date: expense.date || new Date().toISOString().split('T')[0],
                paymentMethod: expense.paymentMethod || 'cash',
            };

            if (expense.id && expense.id < 1000000) {
                const updatedExpense = await apiService.updateExpense(expense.id, payload);
                setExpenses(prev =>
                    prev.some(e => e.id === updatedExpense.id)
                        ? prev.map(e => (e.id === updatedExpense.id ? updatedExpense : e))
                        : [...prev, updatedExpense]
                );
            } else {
                const newExpense = await apiService.createExpense(payload);
                setExpenses(prev => [...prev, newExpense]);
            }

            setIsExpenseModalOpen(false);
            setEditingExpense(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении расхода:', error);
            alert('Ошибка при сохранении расхода: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleDeleteExpense = async (expenseId: number) => {
        if (!window.confirm('Удалить выбранный расход?')) {
            return;
        }
        try {
            await apiService.deleteExpense(expenseId);
            setExpenses(prev => prev.filter(expense => expense.id !== expenseId));
        } catch (error: any) {
            logger.error('Ошибка при удалении расхода:', error);
            alert('Ошибка при удалении расхода: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleSaveCalculation = async (calc: Calculation) => {
        // Автоматически сохраняем кастомные услуги в базу услуг
        calc.services.forEach(service => {
            // Если услуга не найдена в базе по ID, значит она кастомная
            if (service.name && service.name.trim() !== '') {
                const serviceExists = services.find(s => s.id === service.serviceId);
                if (!serviceExists && !service.serviceId) {
                    // Создаем новую услугу в базе через API (без временного ID)
                    // ВАЖНО: Услуги создаются на сервере, не используем временные ID
                    const serviceData = {
                        name: service.name,
                        pricingType: 'fixed' as const,
                        price: service.price || 0,
                        category: 'Другие',
                        code: ''
                    };
                    // Создаем через API
                    apiService.createService(serviceData).then(newService => {
                        setServices(prev => {
                            // Проверяем, нет ли уже такой услуги по названию
                            const existingByName = prev.find(s => s.name.toLowerCase() === service.name.toLowerCase());
                            if (!existingByName) {
                                return [...prev, newService];
                            }
                            return prev;
                        });
                    }).catch(error => {
                        logger.error('Ошибка при создании услуги:', error);
                    });
                }
            }
        });
        
        // Автоматически сохраняем кастомные запчасти в склад
        calc.parts.forEach(part => {
            // Если запчасть не найдена в складе по ID, значит она кастомная
            if (part.name && part.name.trim() !== '') {
                const partExists = inventory.find(p => p.id === part.partId);
                if (!partExists && !part.partId) {
                    // Создаем новую запчасть в складе через API (без временного ID)
                    // ВАЖНО: Запчасти создаются на сервере, не используем временные ID
                    const partData = {
                        name: part.name,
                        sku: `CUSTOM-${Date.now()}`, // SKU можно генерировать, но не ID
                        quantity: 0, // Кастомные запчасти не добавляются на склад автоматически
                        price: part.price || 0,
                        minQuantity: 0,
                        unit: 'шт.',
                        costPrice: 0,
                        markupType: 'percent' as const,
                        markupValue: 0
                    };
                    // Создаем через API
                    apiService.createInventoryItem(partData).then(newPart => {
                        setInventory(prev => {
                            // Проверяем, нет ли уже такой запчасти по названию
                            const existingByName = prev.find(p => p.name.toLowerCase() === part.name.toLowerCase());
                            if (!existingByName) {
                                return [...prev, newPart];
                            }
                            return prev;
                        });
                    }).catch(error => {
                        logger.error('Ошибка при создании запчасти:', error);
                    });
                }
            }
        });
        
        // Сохраняем калькуляцию через API
        try {
            const isValidId = calc.id && calc.id < 1000000;
            if (isValidId) {
                // Обновление существующей калькуляции
                const updatedCalc = await apiService.updateCalculation(calc.id, calc);
                setCalculations(prev => prev.some(c => c.id === updatedCalc.id) 
                    ? prev.map(c => c.id === updatedCalc.id ? updatedCalc : c) 
                    : [...prev, updatedCalc]
                );
            } else {
                // Создание новой калькуляции
                const createData: any = { ...calc };
                delete (createData as any).id;
                const newCalc = await apiService.createCalculation(createData);
                setCalculations(prev => [...prev, newCalc]);
            }
            setIsCalculationModalOpen(false);
            setEditingCalculation(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении калькуляции:', error);
            alert('Ошибка при сохранении калькуляции: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleDeleteCalculation = async (calcId: number) => {
        const calc = calculations.find(c => c.id === calcId);
        const confirmed = await confirmation.confirm({
            title: 'Удаление калькуляции',
            message: `Удалить калькуляцию «${calc?.name || 'Без названия'}»? Это действие нельзя отменить.`,
            confirmText: 'Удалить',
            cancelText: 'Отмена',
            type: 'danger',
        });
        if (!confirmed) return;

        try {
            confirmation.setLoading(true);
            await apiService.deleteCalculation(calcId);
            setCalculations(prev => prev.filter(c => c.id !== calcId));
        } catch (error: any) {
            logger.error('Ошибка при удалении калькуляции:', error);
            alert('Ошибка при удалении калькуляции: ' + (error.message || 'Неизвестная ошибка'));
        } finally {
            confirmation.setLoading(false);
        }
    };
    
    const handleTransferToOrderFromModal = async (calc: Calculation) => {
        if (!calc.clientId) {
            alert('Выберите клиента в калькуляции перед переносом в заказ-наряд');
            return;
        }
        
        const client = users.find(u => u.id === calc.clientId);
        if (!client) {
            alert('Клиент не найден');
            return;
        }
        
        const clientVehicles = vehicles.filter(v => v.ownerId === calc.clientId);
        if (clientVehicles.length === 0) {
            alert('У клиента нет автомобилей. Добавьте автомобиль перед созданием заказа.');
            return;
        }
        
        // Сначала сохраняем кастомные услуги и запчасти в базу данных
        calc.services.forEach(service => {
            if (service.name && service.name.trim() !== '' && !service.serviceId) {
                const serviceExists = services.find(s => s.name.toLowerCase() === service.name.toLowerCase());
                if (!serviceExists) {
                    // Создаем услугу через API (без временного ID)
                    const serviceData = {
                        name: service.name,
                        pricingType: 'fixed' as const,
                        price: service.price || 0,
                        category: 'Другие',
                        code: ''
                    };
                    apiService.createService(serviceData).then(newService => {
                        setServices(prev => [...prev, newService]);
                    }).catch(error => {
                        logger.error('Ошибка при создании услуги:', error);
                    });
                }
            }
        });
        
        calc.parts.forEach(part => {
            if (part.name && part.name.trim() !== '' && !part.partId) {
                const partExists = inventory.find(p => p.name.toLowerCase() === part.name.toLowerCase());
                if (!partExists) {
                    // Создаем запчасть через API (без временного ID)
                    const partData = {
                        name: part.name,
                        sku: `CUSTOM-${Date.now()}`, // SKU можно генерировать, но не ID
                        quantity: 0,
                        price: part.price || 0,
                        minQuantity: 0,
                        unit: 'шт.',
                        costPrice: 0,
                        markupType: 'percent' as const,
                        markupValue: 0
                    };
                    apiService.createInventoryItem(partData).then(newPart => {
                        setInventory(prev => [...prev, newPart]);
                    }).catch(error => {
                        logger.error('Ошибка при создании запчасти:', error);
                    });
                }
            }
        });
        
        // Создаем заказ-наряд из калькуляции
        const getNextOrderNumber = (): string => {
            if (workOrders.length === 0) return '1';
            const maxNumber = workOrders.reduce((max, order) => {
                const num = parseInt(order.orderNumber, 10);
                return isNaN(num) ? max : Math.max(max, num);
            }, 0);
            return (maxNumber + 1).toString();
        };
        
        // ВАЖНО: Не создаем временный ID - заказ-наряд будет создан через API
        const newOrderData: Omit<WorkOrder, 'id'> = {
            orderNumber: getNextOrderNumber(),
            clientId: calc.clientId,
            clientName: calc.clientName || client.name,
            vehicleId: clientVehicles[0].id,
            description: `Создано из калькуляции: ${calc.name}`,
            status: 'Новая',
            createdAt: new Date().toISOString().split('T')[0],
            services: calc.services.map(s => {
                // Находим услугу в базе по названию, если serviceId не указан
                let serviceId = s.serviceId;
                if (!serviceId) {
                    const foundService = services.find(svc => svc.name.toLowerCase() === s.name.toLowerCase());
                    serviceId = foundService?.id;
                }
                return {
                    id: serviceId || s.id,
                    name: s.name,
                    code: '',
                    description: '',
                    quantity: s.quantity,
                    coefficient: s.coefficient,
                    price: s.price,
                    pricingType: 'fixed' as const,
                    discount: s.discount
                };
            }),
            parts: calc.parts.map(p => {
                // Находим запчасть в складе по названию, если partId не указан
                let partId = p.partId;
                if (!partId) {
                    const foundPart = inventory.find(prt => prt.name.toLowerCase() === p.name.toLowerCase());
                    partId = foundPart?.id;
                }
                const foundPart = inventory.find(prt => prt.id === partId);
                return {
                    id: partId || p.id,
                    name: p.name,
                    quantity: p.quantity,
                    unit: 'шт.',
                    price: p.price,
                    costPrice: foundPart?.costPrice,
                    discount: p.discount
                };
            }),
            totalPrice: calc.totalPrice,
            serviceDiscount: calc.serviceDiscount,
            partsDiscount: calc.partsDiscount,
            paymentMethod: 'cash',
            isLegalEntity: false
        };
        
        // Создаем заказ-наряд через API (без временного ID)
        try {
            const newOrder = await apiService.createWorkOrder(newOrderData);
            setWorkOrders(prev => [...prev, newOrder]);
            setIsCalculationModalOpen(false);
            setEditingCalculation(null);
            alert('Заказ-наряд создан из калькуляции!');
            setActiveView('work_orders');
        } catch (error: any) {
            logger.error('Ошибка при создании заказ-наряда:', error);
            alert('Ошибка при создании заказ-наряда: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleTransferCalculationToOrder = (calc: Calculation) => {
        handleTransferToOrderFromModal(calc);
    };
    
    // --- Логика связи Заказ-наряд <-> Склад ---
    const handleSaveWorkOrder = async (updatedOrder: WorkOrder, originalOrder?: WorkOrder, andPrint = false) => {
        try {
            // Преобразуем статус из формата фронтенда в формат Prisma
            const statusMap: { [key: string]: string } = {
                'Новая': 'NEW',
                'В работе': 'IN_PROGRESS',
                'Ожидает запчастей': 'AWAITING_PARTS',
                'Готов к выдаче': 'READY_FOR_PICKUP',
                'Завершено': 'COMPLETED'
            };
            const prismaStatus = statusMap[updatedOrder.status] || 'NEW';
            
            // Проверяем, изменился ли статус заказа
            if (originalOrder && originalOrder.status !== updatedOrder.status) {
                await createNotification(
                    'order_status_changed',
                    `Изменен статус заказа-наряда #${updatedOrder.orderNumber}`,
                    `Статус заказа-наряда #${updatedOrder.orderNumber} изменен с "${originalOrder.status}" на "${updatedOrder.status}"`,
                    updatedOrder.id,
                    'work_order'
                );
            }
            
            // Автоматически сохраняем кастомные услуги в базу услуг
            const customServices = updatedOrder.services.filter(s => {
                // Проверяем, что услуга кастомная (не найдена в базе услуг по ID)
                const serviceExists = services.find(svc => svc.id === s.id);
                return !serviceExists && s.name && s.name.trim() !== '';
            });
            
            if (customServices.length > 0) {
                // Сохраняем кастомные услуги через API
                for (const customService of customServices) {
                    const existingByName = services.find(s => s.name === customService.name);
                    if (!existingByName) {
                        try {
                            const newService = await apiService.createService({
                                name: customService.name,
                                code: customService.code,
                                pricingType: customService.pricingType || 'fixed',
                                price: customService.pricingType === 'fixed' ? customService.price : undefined,
                                standardHours: customService.pricingType === 'standardHours' ? customService.standardHours : undefined,
                                category: 'Другие'
                            });
                            setServices(prev => [...prev, newService]);
                        } catch (error) {
                            logger.error('Ошибка при создании кастомной услуги:', error);
                        }
                    }
                }
            }
            
            // При завершении заказа и оплате наличными — зачислить в кассу (однократно при смене статуса)
            // "Не оплачен" приравнивается к "Завершено" для расчетов, но не зачисляется в кассу
            const becameCompleted = (updatedOrder.status === 'Завершено' || updatedOrder.status === 'Не оплачен') && 
                                   originalOrder?.status !== 'Завершено' && originalOrder?.status !== 'Не оплачен';
            if (becameCompleted && updatedOrder.status === 'Завершено' && (updatedOrder.paymentMethod || 'cash') === 'cash') {
                // ВАЖНО: Кассовые транзакции теперь обрабатываются через API
                try {
                    await apiService.addCashTransaction({
                        type: 'income',
                        amount: updatedOrder.totalPrice || 0,
                        date: new Date().toISOString().split('T')[0],
                        description: `Поступление по заказ-наряду #${updatedOrder.orderNumber}`,
                        source: 'work_order',
                        refId: updatedOrder.id
                    });
                    // Обновим данные кассы через перезагрузку с сервера
                    // useServerStorage автоматически обновит данные при следующей синхронизации
                } catch (error: any) {
                    logger.error('Ошибка при добавлении транзакции в кассу:', error);
                }
            }
            
            // Преобразуем данные для API (только нужные поля, без лишних)
            const orderData: any = {
                orderNumber: updatedOrder.orderNumber,
                clientId: updatedOrder.clientId || null,
                clientName: updatedOrder.clientName || 'Не указан',
                vehicleId: updatedOrder.vehicleId || null,
                employeeId: updatedOrder.employeeId || null, // Правильное имя поля
                managerId: updatedOrder.managerId || null,
                description: updatedOrder.description || null,
                recommendations: updatedOrder.recommendations || null,
                status: prismaStatus,
                scheduledDate: updatedOrder.scheduledDate || null,
                scheduledTime: updatedOrder.scheduledTime || null,
                totalPrice: updatedOrder.totalPrice || 0,
                serviceDiscount: updatedOrder.serviceDiscount || 0,
                partsDiscount: updatedOrder.partsDiscount || 0,
                paymentMethod: updatedOrder.paymentMethod || 'cash',
                isLegalEntity: updatedOrder.isLegalEntity || false,
                services: updatedOrder.services.map(s => ({
                    name: s.name || '',
                    code: s.code || null,
                    description: s.description || null,
                    quantity: s.quantity || 1,
                    coefficient: s.coefficient || 1,
                    price: s.price || 0,
                    pricingType: s.pricingType || 'fixed',
                    standardHours: s.standardHours || null,
                    discount: s.discount || 0,
                    serviceId: s.id && s.id < 1000000 ? s.id : null // ID услуги из базы (только валидные ID)
                })),
                parts: updatedOrder.parts.map(p => ({
                    name: p.name || '',
                    quantity: p.quantity || 1,
                    sellingPrice: p.price || 0,
                    costPrice: p.costPrice || 0,
                    discount: p.discount || 0,
                    unit: p.unit || 'шт.',
                    inventoryItemId: p.id && p.id < 1000000 ? p.id : null // ID запчасти из склада (только валидные ID)
                }))
            };
            
            // Удаляем null/undefined значения для опциональных полей
            if (!orderData.employeeId) delete orderData.employeeId;
            if (!orderData.managerId) delete orderData.managerId;
            if (!orderData.description) delete orderData.description;
            if (!orderData.recommendations) delete orderData.recommendations;
            if (!orderData.scheduledDate) delete orderData.scheduledDate;
            if (!orderData.scheduledTime) delete orderData.scheduledTime;
            
            // Удаляем лишние поля, которые не должны отправляться на сервер
            if (orderData.client) delete orderData.client;
            if (orderData.vehicle && typeof orderData.vehicle === 'object') delete orderData.vehicle;
            if (orderData.employee && typeof orderData.employee === 'object') delete orderData.employee;
            
            // Если id существует и это валидный ID с сервера (не временный)
            if (updatedOrder.id && updatedOrder.id < 1000000) {
                // Обновление существующего заказа через API
                const savedOrder = await apiService.updateWorkOrder(updatedOrder.id, orderData);
                
                // Преобразуем статус обратно в формат фронтенда
                const statusMapReverse: { [key: string]: string } = {
                    'NEW': 'Новая',
                    'IN_PROGRESS': 'В работе',
                    'AWAITING_PARTS': 'Ожидает запчастей',
                    'READY_FOR_PICKUP': 'Готов к выдаче',
                    'COMPLETED': 'Завершено',
                    'CANCELLED': 'Отменено'
                };
                
                // Преобразуем ответ сервера в формат фронтенда
                const formattedOrder = formatWorkOrderFromServer(savedOrder, statusMapReverse);
                
                // Обновляем локальное состояние
                setWorkOrders(prev => prev.map(wo => wo.id === formattedOrder.id ? formattedOrder : wo));
            } else {
                // Создание нового заказа через API (БЕЗ ID - сервер сгенерирует)
                const savedOrder = await apiService.createWorkOrder(orderData);
                
                // Преобразуем статус обратно в формат фронтенда
                const statusMapReverse: { [key: string]: string } = {
                    'NEW': 'Новая',
                    'IN_PROGRESS': 'В работе',
                    'AWAITING_PARTS': 'Ожидает запчастей',
                    'READY_FOR_PICKUP': 'Готов к выдаче',
                    'COMPLETED': 'Завершено',
                    'CANCELLED': 'Отменено'
                };
                
                // Преобразуем ответ сервера в формат фронтенда
                const formattedOrder = formatWorkOrderFromServer(savedOrder, statusMapReverse);
                
                // Обновляем локальное состояние
                setWorkOrders(prev => [...prev, formattedOrder]);
            }
            
            // Обновляем склад при изменении запчастей
            const oldPartsMap = new Map(originalOrder?.parts.map(p => [p.id, p.quantity]));
            const newPartsMap = new Map(updatedOrder.parts.map(p => [p.id, p.quantity]));
            const allPartIds = new Set([...oldPartsMap.keys(), ...newPartsMap.keys()]);
            const inventoryChanges = new Map<number, number>();
            for (const partId of allPartIds) {
                const oldQty = oldPartsMap.get(partId) || 0;
                const newQty = newPartsMap.get(partId) || 0;
                const diff = oldQty - newQty;
                if (diff !== 0) inventoryChanges.set(partId, diff);
            }
            if (inventoryChanges.size > 0) {
                // Обновляем склад через API
                for (const [partId, diff] of inventoryChanges.entries()) {
                    const item = inventory.find(i => i.id === partId);
                    if (item) {
                        const newQuantity = item.quantity + diff;
                        if (newQuantity >= 0) {
                            try {
                                await apiService.updateInventoryItem(partId, {
                                    quantity: newQuantity
                                });
                                setInventory(currentInventory => 
                                    currentInventory.map(i => i.id === partId ? { ...i, quantity: newQuantity } : i)
                                );
                            } catch (error) {
                                logger.error('Ошибка при обновлении склада:', error);
                            }
                        }
                    }
                }
            }
            
            if (andPrint) {
                openPrintModal(updatedOrder);
            }
        } catch (error: any) {
            logger.error('Ошибка при сохранении заказ-наряда:', error);
            alert('Ошибка при сохранении заказ-наряда: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    // Вспомогательная функция для преобразования заказ-наряда с сервера в формат фронтенда
    const formatWorkOrderFromServer = (serverOrder: any, statusMap: { [key: string]: string }): WorkOrder => {
        return {
            id: serverOrder.id,
            orderNumber: serverOrder.orderNumber,
            clientId: serverOrder.clientId,
            clientName: serverOrder.clientName,
            vehicleId: serverOrder.vehicleId,
            description: serverOrder.description || '',
            recommendations: serverOrder.recommendations || '',
            status: (statusMap[serverOrder.status] || 'Новая') as WorkOrder['status'],
            createdAt: serverOrder.createdAt ? (typeof serverOrder.createdAt === 'string' ? serverOrder.createdAt : new Date(serverOrder.createdAt).toISOString().split('T')[0]) : new Date().toISOString().split('T')[0],
            scheduledDate: serverOrder.scheduledDate ? (typeof serverOrder.scheduledDate === 'string' ? serverOrder.scheduledDate : new Date(serverOrder.scheduledDate).toISOString().split('T')[0]) : undefined,
            scheduledTime: serverOrder.scheduledTime || undefined,
            services: serverOrder.services ? serverOrder.services.map((s: any) => ({
                id: s.serviceId || s.id,
                name: s.name,
                code: s.code,
                description: s.description,
                quantity: s.quantity || 1,
                coefficient: s.coefficient || 1,
                price: Number(s.price) || 0,
                pricingType: s.pricingType || 'fixed',
                standardHours: s.standardHours ? Number(s.standardHours) : undefined,
                discount: s.discount || 0
            })) : [],
            parts: serverOrder.parts ? serverOrder.parts.map((p: any) => ({
                id: p.inventoryItemId || p.id,
                name: p.name,
                quantity: p.quantity || 1,
                price: Number(p.sellingPrice) || 0,
                costPrice: Number(p.costPrice) || 0,
                discount: p.discount || 0,
                unit: p.unit || 'шт.'
            })) : [],
            totalPrice: Number(serverOrder.totalPrice) || 0,
            employeeId: serverOrder.employeeId,
            managerId: serverOrder.managerId,
            serviceDiscount: serverOrder.serviceDiscount || 0,
            partsDiscount: serverOrder.partsDiscount || 0,
            paymentMethod: serverOrder.paymentMethod || 'cash',
            isLegalEntity: serverOrder.isLegalEntity || false
        };
    };
    const handleDeleteWorkOrder = async (orderId: number) => {
      const orderToDelete = workOrders.find(wo => wo.id === orderId);
      const confirmed = await confirmation.confirm({
        title: 'Удаление заказ-наряда',
        message: `Вы уверены, что хотите удалить заказ-наряд №${orderToDelete?.orderNumber || orderId}? Это действие вернет запчасти на склад и его нельзя отменить.`,
        confirmText: 'Удалить',
        cancelText: 'Отмена',
        type: 'danger'
      });
      if (!confirmed) return;
      
      try {
        confirmation.setLoading(true);
        if (orderToDelete) {
          // Возвращаем запчасти на склад
          for (const part of orderToDelete.parts) {
            const item = inventory.find(i => i.id === part.id);
            if (item) {
              const newQuantity = item.quantity + part.quantity;
              try {
                await apiService.updateInventoryItem(part.id, {
                  quantity: newQuantity
                });
                setInventory(currentInventory => 
                  currentInventory.map(i => i.id === part.id ? { ...i, quantity: newQuantity } : i)
                );
              } catch (error) {
                logger.error('Ошибка при возврате запчасти на склад:', error);
              }
            }
          }
          
          // Удаляем заказ через API
          await apiService.deleteWorkOrder(orderId);
          setWorkOrders(prev => prev.filter(wo => wo.id !== orderId));
        }
      } catch (error: any) {
        logger.error('Ошибка при удалении заказ-наряда:', error);
        alert('Ошибка при удалении заказ-наряда: ' + (error.message || 'Неизвестная ошибка'));
      } finally {
        confirmation.setLoading(false);
      }
    }

    // Функция для изменения статуса заказ-наряда
    const handleWorkOrderStatusChange = async (orderId: number, newStatus: WorkOrder['status']) => {
        try {
            const order = workOrders.find(wo => wo.id === orderId);
            if (!order) {
                alert('Заказ-наряд не найден');
                return;
            }

            // Подготавливаем данные для обновления (только нужные поля)
            // ВАЖНО: Отправляем статус в формате фронтенда ('Новая', 'В работе' и т.д.)
            // Бэкенд сам преобразует его в формат Prisma
            const orderData: any = {
                orderNumber: order.orderNumber,
                clientId: order.clientId || null,
                clientName: order.clientName || 'Не указан',
                vehicleId: order.vehicleId || null,
                employeeId: order.employeeId || null,
                managerId: order.managerId || null,
                description: order.description || null,
                recommendations: order.recommendations || null,
                status: newStatus, // Отправляем статус в формате фронтенда
                scheduledDate: order.scheduledDate || null,
                scheduledTime: order.scheduledTime || null,
                totalPrice: order.totalPrice || 0,
                serviceDiscount: order.serviceDiscount || 0,
                partsDiscount: order.partsDiscount || 0,
                paymentMethod: order.paymentMethod || 'cash',
                isLegalEntity: order.isLegalEntity || false,
                services: order.services.map(s => ({
                    name: s.name || '',
                    code: s.code || null,
                    description: s.description || null,
                    quantity: s.quantity || 1,
                    coefficient: s.coefficient || 1,
                    price: s.price || 0,
                    pricingType: s.pricingType || 'fixed',
                    standardHours: s.standardHours || null,
                    discount: s.discount || 0,
                    serviceId: s.id && s.id < 1000000 ? s.id : null
                })),
                parts: order.parts.map(p => ({
                    name: p.name || '',
                    quantity: p.quantity || 1,
                    sellingPrice: p.price || 0,
                    costPrice: p.costPrice || 0,
                    discount: p.discount || 0,
                    unit: p.unit || 'шт.',
                    inventoryItemId: p.id && p.id < 1000000 ? p.id : null
                }))
            };

            // Удаляем null/undefined значения для опциональных полей
            if (!orderData.employeeId) delete orderData.employeeId;
            if (!orderData.managerId) delete orderData.managerId;
            if (!orderData.description) delete orderData.description;
            if (!orderData.recommendations) delete orderData.recommendations;
            if (!orderData.scheduledDate) delete orderData.scheduledDate;
            if (!orderData.scheduledTime) delete orderData.scheduledTime;

            // Обновляем заказ-наряд через API
            const updatedOrder = await apiService.updateWorkOrder(orderId, orderData);

            // Преобразуем ответ сервера в формат фронтенда
            const statusMapReverse: { [key: string]: string } = {
                'NEW': 'Новая',
                'IN_PROGRESS': 'В работе',
                'AWAITING_PARTS': 'Ожидает запчастей',
                'READY_FOR_PICKUP': 'Готов к выдаче',
                'COMPLETED': 'Завершено',
                'CANCELLED': 'Отменено'
            };

            const formattedOrder = formatWorkOrderFromServer(updatedOrder, statusMapReverse);
            
            // Обновляем состояние
            setWorkOrders(prev => prev.map(wo => wo.id === formattedOrder.id ? formattedOrder : wo));

            // Создаем уведомление об изменении статуса
            if (order.status !== newStatus) {
                await createNotification(
                    'order_status_changed',
                    `Изменен статус заказа-наряда #${order.orderNumber}`,
                    `Статус заказа-наряда #${order.orderNumber} изменен с "${order.status}" на "${newStatus}"`,
                    orderId,
                    'work_order'
                );
            }

            // Если статус изменился на "Завершено" и оплата наличными, зачисляем в кассу
            // "Не оплачен" приравнивается к "Завершено" для расчетов, но не зачисляется в кассу
            if (newStatus === 'Завершено' && order.status !== 'Завершено' && order.status !== 'Не оплачен' && (order.paymentMethod || 'cash') === 'cash') {
                try {
                    await apiService.addCashTransaction({
                        type: 'income',
                        amount: order.totalPrice || 0,
                        date: new Date().toISOString().split('T')[0],
                        description: `Поступление по заказ-наряду #${order.orderNumber}`,
                        source: 'work_order',
                        refId: orderId
                    });
                } catch (error: any) {
                    logger.error('Ошибка при добавлении транзакции в кассу:', error);
                }
            }
        } catch (error: any) {
            logger.error('Ошибка при изменении статуса заказ-наряда:', error);
            alert('Ошибка при изменении статуса: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleCreateCalendarAppointment = async (payload: CalendarAppointmentPayload) => {
        try {
            if (!payload.date || !payload.time) {
                throw new Error('Укажите дату и время записи');
            }

            let clientId = payload.clientId;
            let clientName = payload.clientName?.trim();
            const clientPhone = payload.clientPhone?.trim();

            if (!clientId) {
                if (!clientName) {
                    throw new Error('Укажите имя клиента');
                }
                const fallbackEmailLocalPart =
                    (clientPhone?.replace(/\D/g, '') || `client-${Date.now()}`) + Math.floor(Math.random() * 1000);
                const newClient = await apiService.createUser({
                    name: clientName,
                    email: `${fallbackEmailLocalPart}@autocrm.local`,
                    role: 'CLIENT',
                    phone: clientPhone || undefined,
                });
                const normalizedRole = typeof newClient.role === 'string' ? newClient.role.toLowerCase() : 'client';
                const newClientFrontend: User = {
                    ...newClient,
                    role: (normalizedRole as UserRole) || 'client',
                };
                setUsers(prev => [...prev, newClientFrontend]);
                clientId = newClientFrontend.id;
                clientName = newClientFrontend.name;
            } else if (!clientName) {
                clientName = users.find(u => u.id === clientId)?.name;
            }

            const orderData: any = {
                orderNumber: getNextWorkOrderNumber(),
                clientId: clientId || 0,
                clientName: clientName || 'Новый клиент',
                vehicleId: payload.vehicleId || null,
                description: payload.description || 'Запись на обслуживание',
                status: 'Новая',
                createdAt: new Date().toISOString().split('T')[0],
                scheduledDate: payload.date,
                scheduledTime: payload.time,
                services: [],
                parts: [],
                totalPrice: 0,
                employeeId: payload.employeeId || null,
                managerId: undefined,
            };

            if (!orderData.vehicleId) delete orderData.vehicleId;
            if (!orderData.employeeId) delete orderData.employeeId;

            const newOrder = await apiService.createWorkOrder(orderData);

            const statusMapReverse: { [key: string]: string } = {
                NEW: 'Новая',
                IN_PROGRESS: 'В работе',
                AWAITING_PARTS: 'Ожидает запчастей',
                READY_FOR_PICKUP: 'Готов к выдаче',
                COMPLETED: 'Завершено',
                CANCELLED: 'Отменено',
            };

            const formattedOrder = formatWorkOrderFromServer(newOrder, statusMapReverse);
            setWorkOrders(prev => [...prev, formattedOrder]);
        } catch (error: any) {
            logger.error('Ошибка при создании записи в календаре:', error);
            throw error;
        }
    };

    // --- Открытие модальных окон ---
    const openInventoryAddModal = () => { setEditingInventoryItem(null); setIsInventoryModalOpen(true); };
    const openInventoryEditModal = (item: InventoryItem) => { setEditingInventoryItem(item); setIsInventoryModalOpen(true); };
    const openUserAddModal = (defaultRole: UserRole) => { setUserModalDefaultRole(defaultRole); setEditingUser(null); setIsUserModalOpen(true); };
    const openUserEditModal = (user: User) => { setEditingUser(user); setIsUserModalOpen(true); };
    const openVehicleAddModal = () => { setEditingVehicle(null); setIsVehicleModalOpen(true); };
    const openVehicleEditModal = (item: Vehicle) => { setEditingVehicle(item); setIsVehicleModalOpen(true); };
    const openServiceAddModal = () => { setEditingService(null); setIsServiceModalOpen(true); };
    const openServiceEditModal = (item: Service) => { setEditingService(item); setIsServiceModalOpen(true); };
    const openWorkOrderAddModal = () => { setEditingWorkOrder(null); setIsWorkOrderModalOpen(true); };
    const openWorkOrderEditModal = (item: WorkOrder) => { setEditingWorkOrder(item); setIsWorkOrderModalOpen(true); };
    const openReviewAddModal = () => { setEditingReview(null); setIsReviewModalOpen(true); };
    const openReviewEditModal = (review: Review) => { setEditingReview(review); setIsReviewModalOpen(true); };
    const openSupplierAddModal = () => { setEditingSupplier(null); setIsSupplierModalOpen(true); };
    const openSupplierEditModal = (item: Supplier) => { setEditingSupplier(item); setIsSupplierModalOpen(true); };
    const openExpenseAddModal = () => { setEditingExpense(null); setIsExpenseModalOpen(true); };
    const openExpenseEditModal = (expense: Expense) => { setEditingExpense(expense); setIsExpenseModalOpen(true); };
    const openCalculationAddModal = () => { setEditingCalculation(null); setIsCalculationModalOpen(true); };
    const openCalculationEditModal = (calc: Calculation) => { setEditingCalculation(calc); setIsCalculationModalOpen(true); };
    const generateOrderTemplateHTML = (order: WorkOrder, companySettings: CompanySettings, client?: User, vehicle?: Vehicle, logoBase64Data?: string) => {
        const clientDiscount = client?.discountCard || 0;
        
        // Расчет стоимости услуг
        const servicesBaseTotal = order.services.reduce((sum, s) => {
            const serviceTotal = (s.price || 0) * (s.quantity || 1) * (s.coefficient || 1);
            const discountAmount = serviceTotal * ((s.discount || 0) / 100);
            return sum + serviceTotal - discountAmount;
        }, 0);
        
        const orderServiceDiscount = order.serviceDiscount || 0;
        const totalServiceDiscount = Math.max(orderServiceDiscount, clientDiscount);
        const servicesSubtotal = servicesBaseTotal * (1 - totalServiceDiscount / 100);
        
        // Расчет стоимости товаров
        const partsBaseTotal = order.parts.reduce((sum, p) => {
            const partTotal = (p.price || 0) * (p.quantity || 1);
            const discountAmount = partTotal * ((p.discount || 0) / 100);
            return sum + partTotal - discountAmount;
        }, 0);
        
        const orderPartsDiscount = order.partsDiscount || 0;
        const totalPartsDiscount = Math.max(orderPartsDiscount, clientDiscount);
        const partsSubtotal = partsBaseTotal * (1 - totalPartsDiscount / 100);
        
        // Расчет общей суммы до скидок и после
        const totalBeforeDiscount = servicesBaseTotal + partsBaseTotal;
        const total = servicesSubtotal + partsSubtotal;
        const totalDiscountAmount = totalBeforeDiscount - total;
        const hasDiscount = totalDiscountAmount > 0.01; // Учитываем погрешность округления
        
        const formatCurrency = (amount: number) => {
            return new Intl.NumberFormat('ru-RU', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(amount) + ' ₽';
        };
        
        const formatDate = (dateString: string) => {
            const date = new Date(dateString);
            return date.toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        };
        
        const getPaymentMethodText = (method?: string) => {
            switch (method) {
                case 'cash': return 'Наличный расчет';
                case 'card': return 'Банковская карта';
                case 'transfer': return 'Безналичный расчет';
                default: return 'Наличный расчет';
            }
        };
        
        const calculateServiceTotal = (service: WorkOrderService) => {
            const baseTotal = service.price * service.quantity * service.coefficient;
            const individualDiscount = baseTotal * (service.discount / 100);
            const afterIndividual = baseTotal - individualDiscount;
            const totalServiceDiscount = Math.max(order.serviceDiscount || 0, clientDiscount);
            const finalTotal = afterIndividual * (1 - totalServiceDiscount / 100);
            return Math.max(finalTotal, 0);
        };
        
        const calculatePartTotal = (part: WorkOrderPart) => {
            const baseTotal = part.price * part.quantity;
            const individualDiscount = baseTotal * (part.discount / 100);
            const afterIndividual = baseTotal - individualDiscount;
            const totalPartsDiscount = Math.max(order.partsDiscount || 0, clientDiscount);
            const finalTotal = afterIndividual * (1 - totalPartsDiscount / 100);
            return Math.max(finalTotal, 0);
        };
        
        // Генерация строк таблицы работ
        const worksRows = order.services.map(service => {
            const serviceTotal = calculateServiceTotal(service);
            const baseTotal = service.price * service.quantity * service.coefficient;
            const discountAmount = baseTotal * (service.discount / 100);
            
            return `
                <tr>
                    <td class="text-center">${service.code || '—'}</td>
                    <td>${service.name}${service.description ? ': ' + service.description : ''}</td>
                    <td class="text-center">${service.quantity}</td>
                    <td class="text-center">${service.coefficient.toFixed(2)}</td>
                    <td class="text-right number">${formatCurrency(service.price)}</td>
                    <td class="text-right number">${service.discount > 0 ? formatCurrency(discountAmount) : '—'}</td>
                    <td class="text-right number" style="font-weight: bold;">${formatCurrency(serviceTotal)}</td>
                </tr>
            `;
        }).join('');
        
        // Генерация строк таблицы запчастей
        const partsRows = order.parts.map(part => {
            const partTotal = calculatePartTotal(part);
            const baseTotal = part.price * part.quantity;
            const discountAmount = baseTotal * (part.discount / 100);
            
            return `
                <tr>
                    <td>${part.name}</td>
                    <td class="text-center">${part.unit || 'шт'}</td>
                    <td class="text-center">${part.quantity}</td>
                    <td class="text-right number">${formatCurrency(part.price)}</td>
                    <td class="text-right number">${part.discount > 0 ? formatCurrency(discountAmount) : '—'}</td>
                    <td class="text-right number" style="font-weight: bold;">${formatCurrency(partTotal)}</td>
                </tr>
            `;
        }).join('');
        
        return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Акт на выполненные работы №${order.orderNumber}</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Times New Roman', Times, serif;
            font-size: 9pt;
            line-height: 1.3;
            color: #000;
            background: #fff;
            padding: 10px;
        }

        .container {
            max-width: 210mm;
            margin: 0 auto;
            background: white;
        }

        .print-btn {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 24px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            z-index: 1000;
        }

        .print-btn:hover {
            background: #0056b3;
        }

        .print-btn:active {
            transform: scale(0.98);
        }

        @media print {
            body {
                padding: 0;
                margin: 0;
            }

            .print-btn {
                display: none;
            }

            .container {
                max-width: 100%;
                margin: 0;
            }

            @page {
                size: A4;
                margin: 10mm 10mm 3mm 10mm;
                marks: none;
            }
            
            /* Скрытие URL и ссылок при печати */
            a[href]:after {
                content: none !important;
            }
            
            /* Скрытие автоматических ссылок и URL браузера внизу страницы */
            body {
                margin-bottom: 0;
                padding-bottom: 0;
            }
            
            html {
                margin-bottom: 0;
                padding-bottom: 0;
            }
            
            /* Скрытие всех ссылок */
            a {
                text-decoration: none;
                color: inherit;
            }

            .page-break {
                page-break-after: always;
            }

            .no-break {
                page-break-inside: avoid;
            }
        }

        .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 2px solid #000;
            padding-bottom: 5px;
            margin-bottom: 8px;
        }

        .header-left {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .logo-container {
            width: 70px;
            height: 70px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .logo-img {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }

        .header-right {
            text-align: right;
            font-size: 8pt;
        }

        .header-right p {
            margin: 1px 0;
        }

        .company-name {
            font-weight: bold;
            font-size: 9pt;
        }

        .title-section {
            text-align: center;
            margin: 10px 0;
            padding: 5px 0;
        }

        .title-section h1 {
            font-size: 12pt;
            font-weight: bold;
            margin-bottom: 4px;
            text-transform: uppercase;
        }

        .title-section .subtitle {
            font-size: 8pt;
            font-weight: bold;
        }

        .order-info {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 4px 0;
            border-bottom: 1px solid #000;
            margin-bottom: 8px;
            font-size: 8pt;
        }

        .payment-info {
            display: flex;
            gap: 15px;
        }

        .client-info {
            border: 1px solid #000;
            padding: 5px;
            margin-bottom: 8px;
        }

        .client-info-row {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            margin-bottom: 3px;
        }

        .client-info-row:last-child {
            margin-bottom: 0;
        }

        .info-label {
            font-weight: bold;
            display: inline;
        }

        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 8px;
            font-size: 8pt;
        }

        table th {
            background-color: #f0f0f0;
            border: 1px solid #000;
            padding: 3px 2px;
            text-align: center;
            font-weight: bold;
        }

        table td {
            border: 1px solid #000;
            padding: 3px 2px;
            text-align: left;
        }

        table td.text-center {
            text-align: center;
        }

        table td.text-right {
            text-align: right;
        }

        .works-table th:nth-child(1) { width: 8%; }
        .works-table th:nth-child(2) { width: 35%; }
        .works-table th:nth-child(3) { width: 8%; }
        .works-table th:nth-child(4) { width: 8%; }
        .works-table th:nth-child(5) { width: 12%; }
        .works-table th:nth-child(6) { width: 12%; }
        .works-table th:nth-child(7) { width: 17%; }

        .parts-table th:nth-child(1) { width: 40%; }
        .parts-table th:nth-child(2) { width: 10%; }
        .parts-table th:nth-child(3) { width: 12%; }
        .parts-table th:nth-child(4) { width: 15%; }
        .parts-table th:nth-child(5) { width: 12%; }
        .parts-table th:nth-child(6) { width: 11%; }

        .totals {
            border: 1px solid #000;
            padding: 5px;
            margin-bottom: 8px;
        }

        .total-row {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
            font-size: 8pt;
        }

        .total-row:last-child {
            font-weight: bold;
            font-size: 9pt;
            border-top: 1px solid #000;
            padding-top: 4px;
            margin-top: 3px;
        }

        .total-label {
            font-weight: bold;
        }

        .total-value {
            font-weight: bold;
            min-width: 150px;
            text-align: right;
        }

        .signatures {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-top: 15px;
            padding-top: 10px;
        }

        .signature-block {
            text-align: center;
        }

        .signature-line {
            border-top: 1px solid #000;
            margin-top: 25px;
            padding-top: 3px;
            font-size: 8pt;
        }

        .section-title {
            font-size: 9pt;
            font-weight: bold;
            margin: 8px 0 4px 0;
            text-align: center;
            background-color: #f0f0f0;
            padding: 3px;
            border: 1px solid #000;
        }

        .number {
            font-variant-numeric: tabular-nums;
        }

        .currency {
            white-space: nowrap;
        }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">🖨️ Печать / PDF</button>

    <div class="container">
        <div class="header">
            <div class="header-left">
                <div class="logo-container">
                    ${logoBase64Data ? `<img src="${logoBase64Data}" alt="АРХАНТ СЕРВИС" class="logo-img" />` : '<div class="logo-img" style="background: #f0f0f0; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #666;">ЛОГОТИП</div>'}
                </div>
            </div>
            <div class="header-right">
                <p class="company-name">${companySettings.fullName || companySettings.name}</p>
                <p>ИНН: ${companySettings.inn || '—'}</p>
                <p>ОГРН: ${companySettings.ogrn || '—'}</p>
                <p>${companySettings.address || '—'}</p>
                <p>${companySettings.phone || '—'}</p>
            </div>
        </div>

        <div class="title-section">
            <h1>Акт на выполненные работы</h1>
            <div class="subtitle">
                К договору заказ-наряда № ${order.orderNumber} от ${formatDate(order.createdAt)}
            </div>
        </div>

        <div class="order-info">
            <div class="payment-info">
                <div>
                    <span style="font-weight: bold;">Способ оплаты:</span> ${getPaymentMethodText(order.paymentMethod)}
                </div>
                ${order.isLegalEntity ? '<div><span style="font-weight: bold;">Юридическое лицо</span></div>' : ''}
            </div>
        </div>

        <div class="client-info">
            <div class="client-info-row">
                <div>
                    <span class="info-label">Потребитель:</span>${order.clientName || client?.name || '—'}
                </div>
                <div>
                    <span class="info-label">VIN-номер:</span>${vehicle?.vin || '—'}
                </div>
            </div>
            <div class="client-info-row">
                <div>
                    <span class="info-label">Адрес:</span>${client?.address || '—'}
                </div>
                <div>
                    <span class="info-label">Марка/Модель:</span>${vehicle ? `${vehicle.brand} ${vehicle.model}${vehicle.year ? ' ' + vehicle.year : ''}` : '—'}
                </div>
            </div>
            <div class="client-info-row">
                <div>
                    <span class="info-label">Гос. номер:</span>${vehicle?.plate || '—'}
                </div>
                <div>
                    <span class="info-label">Пробег:</span>${order.mileage ? order.mileage.toLocaleString('ru-RU') + ' км' : (vehicle?.mileage ? vehicle.mileage.toLocaleString('ru-RU') + ' км' : '—')}
                </div>
            </div>
            ${order.recommendations ? `
            <div class="client-info-row" style="margin-top: 5px;">
                <div style="grid-column: 1 / -1;">
                    <span class="info-label">Рекомендации:</span>${order.recommendations}
                </div>
            </div>
            ` : ''}
        </div>

        ${order.services.length > 0 ? `
        <div class="section-title">Выполненные работы</div>
        <table class="works-table">
            <thead>
                <tr>
                    <th>Код работы</th>
                    <th>Выполненные работы</th>
                    <th>Кол-во</th>
                    <th>Коэф</th>
                    <th>Цена</th>
                    <th>Скидка</th>
                    <th>Сумма</th>
                </tr>
            </thead>
            <tbody>
                ${worksRows}
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="6" style="text-align: right; font-weight: bold; padding-right: 10px;">Итого:</td>
                    <td class="text-right number" style="font-weight: bold;">${formatCurrency(servicesSubtotal)}</td>
                </tr>
            </tfoot>
        </table>
        ` : ''}

        ${order.parts.length > 0 ? `
        <div class="section-title">Запчасти и материалы</div>
        <table class="parts-table">
            <thead>
                <tr>
                    <th>Наименование</th>
                    <th>Ед.</th>
                    <th>Кол-во</th>
                    <th>Цена</th>
                    <th>Скидка</th>
                    <th>Сумма</th>
                </tr>
            </thead>
            <tbody>
                ${partsRows}
            </tbody>
            <tfoot>
                <tr>
                    <td colspan="5" style="text-align: right; font-weight: bold; padding-right: 10px;">Итого:</td>
                    <td class="text-right number" style="font-weight: bold;">${formatCurrency(partsSubtotal)}</td>
                </tr>
            </tfoot>
        </table>
        ` : ''}

        <div class="totals">
            <div class="total-row">
                <span class="total-label">Стоимость работ:</span>
                <span class="total-value number">${formatCurrency(servicesSubtotal)}</span>
            </div>
            <div class="total-row">
                <span class="total-label">Стоимость запчастей и материалов:</span>
                <span class="total-value number">${formatCurrency(partsSubtotal)}</span>
            </div>
            ${hasDiscount ? `
            <div class="total-row">
                <span class="total-label">Общая стоимость:</span>
                <span class="total-value number">${formatCurrency(totalBeforeDiscount)}</span>
            </div>
            <div class="total-row">
                <span class="total-label">Скидка ${((totalDiscountAmount / totalBeforeDiscount) * 100).toFixed(2)}%:</span>
                <span class="total-value number">${formatCurrency(totalDiscountAmount)}</span>
            </div>
            ` : ''}
            <div class="total-row">
                <span class="total-label">Итого:</span>
                <span class="total-value number">${formatCurrency(total)}</span>
            </div>
        </div>

        <div class="total-in-words" style="margin-top: 10px; margin-bottom: 15px; font-size: 8pt;">
            <p style="margin: 0; padding: 0;"><strong>Сумма прописью:</strong> ${numberToWordsRu(total)}</p>
        </div>

        <div class="agreement-text" style="margin-top: 15px; margin-bottom: 15px; font-size: 8pt; line-height: 1.4;">
            <p style="margin: 0 0 8px 0; padding: 0;">Вышеперечисленные услуги выполнены полностью в срок. Потребитель претензий по объему, качеству и срокам оказания услуг не имеет.</p>
            <p style="margin: 0; padding: 0;">Дополнительные условия договора: Исполнитель несет гарантийные обязательства при условии соблюдения потребителем правил эксплуатации и рекомендаций исполнителя по использованию результатов работы(услуги).</p>
        </div>

        <div class="signatures">
            <div class="signature-block">
                <div class="signature-line">
                    Подпись Исполнителя
                </div>
            </div>
            <div class="signature-block">
                <div class="signature-line">
                    Подпись Потребителя
                </div>
            </div>
        </div>
    </div>
</body>
</html>`;
    };

    const openPrintModal = (item: WorkOrder) => {
        const client = users.find(u => u.id === item.clientId);
        const vehicle = vehicles.find(v => v.id === item.vehicleId);
        const html = generateOrderTemplateHTML(item, companySettings, client, vehicle, logoBase64);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const printWindow = window.open(url, '_blank');
        if (printWindow) {
            printWindow.onload = () => {
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            };
        }
    };
    const openInvoiceAddModal = () => { setEditingInvoice(null); setIsInvoiceModalOpen(true); };
    const openInvoiceEditModal = (item: Invoice) => { setEditingInvoice(item); setIsInvoiceModalOpen(true); };
    const generateInvoiceTemplateHTML = (invoice: Invoice, companySettings: CompanySettings, client?: User, logoBase64Data?: string, workOrders?: WorkOrder[]) => {
        const formatCurrency = (amount: number) => {
            return new Intl.NumberFormat('ru-RU', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }).format(amount) + ' ₽';
        };
        
        const formatDate = (dateString: string) => {
            const date = new Date(dateString);
            return date.toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric'
            });
        };
        
        const getPaymentMethodText = (method?: string) => {
            switch (method) {
                case 'cash': return 'Наличный расчет';
                case 'card': return 'Банковская карта';
                case 'transfer': return 'Безналичный расчет';
                default: return '—';
            }
        };
        
        const formattedDate = formatDate(invoice.createdAt);
        const formattedDueDate = formatDate(invoice.dueDate);
        const formattedPaidDate = invoice.paidAt ? formatDate(invoice.paidAt) : '';
        
        // Получаем дату в формате "13 ноября 2025 г."
        const dateObj = new Date(invoice.createdAt);
        const day = dateObj.getDate();
        const monthNames = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
        const month = monthNames[dateObj.getMonth()];
        const year = dateObj.getFullYear();
        const formattedDateFull = `${day} ${month} ${year} г.`;
        
        // Получаем дату оплаты в формате "16.11.2025"
        const dueDateObj = new Date(invoice.dueDate);
        const formattedDueDateShort = `${dueDateObj.getDate().toString().padStart(2, '0')}.${(dueDateObj.getMonth() + 1).toString().padStart(2, '0')}.${dueDateObj.getFullYear()}`;
        
        // Расчет скидки
        const discountAmount = invoice.discount > 0 ? invoice.subtotal * (invoice.discount / 100) : 0;
        const hasDiscount = discountAmount > 0.01;
        
        // Расчет НДС
        const amountAfterDiscount = invoice.subtotal - discountAmount;
        const vatAmount = invoice.vat && invoice.vat > 0 ? amountAfterDiscount * (invoice.vat / 100) : 0;
        const hasVat = vatAmount > 0.01;
        
        // Находим связанный заказ-наряд
        const relatedWorkOrder = invoice.workOrderId && workOrders ? workOrders.find(wo => wo.id === invoice.workOrderId) : null;
        
        // Объединяем услуги и товары в один список
        const allItems: Array<{name: string; unit: string; quantity: number; price: number; total: number}> = [];
        invoice.services.forEach(s => {
            allItems.push({
                name: s.name,
                unit: 'усл',
                quantity: s.quantity,
                price: s.price,
                total: s.total
            });
        });
        invoice.parts.forEach(p => {
            allItems.push({
                name: p.name,
                unit: 'шт',
                quantity: p.quantity,
                price: p.price,
                total: p.total
            });
        });
        
        // Генерация строк таблицы товаров/услуг
        const itemsRows = allItems.map((item, i) => {
            const priceFormatted = item.price.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace(',', '&nbsp;');
            const totalFormatted = item.total.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace(',', '&nbsp;');
            return `
                <tr>
                    <td class="center">${i + 1}</td>
                    <td>${item.name}</td>
                    <td class="center">${item.unit}</td>
                    <td class="center">${item.quantity}</td>
                    <td class="right">${priceFormatted}</td>
                    <td class="right">${totalFormatted}</td>
                </tr>
            `;
        }).join('');
        
        // Форматирование суммы для отображения (с неразрывными пробелами)
        const formatAmount = (amount: number) => {
            return amount.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2}).replace(',', '&nbsp;');
        };
        
        const totalFormatted = formatAmount(invoice.total);
        const subtotalFormatted = formatAmount(invoice.subtotal);
        const discountFormatted = hasDiscount ? formatAmount(discountAmount) : '';
        const vatFormatted = hasVat ? formatAmount(vatAmount) : '';
        const amountWithoutVatFormatted = hasVat ? formatAmount(amountAfterDiscount) : '';
        
        return `<!DOCTYPE html>
<html lang="ru">
<head>
    <meta charset="UTF-8" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Счет на оплату</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            font-size: 14px;
            margin: 20px;
            color: #000;
        }
        .small-note {
            font-size: 11px;
            margin-bottom: 10px;
        }
        table {
            border-collapse: collapse;
            width: 100%;
            margin-top: 10px;
            margin-bottom: 10px;
        }
        th, td {
            border: 1px solid #000;
            padding: 6px 8px;
            vertical-align: top;
        }
        th {
            background-color: #f0f0f0;
            text-align: center;
        }
        .no-border {
            border: none;
        }
        .center {
            text-align: center;
        }
        .right {
            text-align: right;
        }
        .bold {
            font-weight: bold;
        }
        .signature-line {
            margin-top: 40px;
        }
        .signature {
            display: inline-block;
            width: 300px;
            border-bottom: 1px solid #000;
            margin-left: 10px;
            text-align: center;
        }
        .stamp {
            margin-top: 30px;
            width: 150px;
            height: 150px;
            border: 1px solid #000;
            border-radius: 50%;
            text-align: center;
            line-height: 150px;
            font-size: 12px;
            color: #999;
            user-select: none;
        }
        .print-btn {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 12px 24px;
            background: #007bff;
            color: white;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            z-index: 1000;
        }
        .print-btn:hover {
            background: #0056b3;
        }
        @media print {
            .print-btn {
                display: none;
            }
            /* Скрытие автоматических заголовков и футеров браузера */
            @page {
                size: A4;
                margin: 10mm;
                marks: none;
            }
            /* Скрытие всех ссылок и URL */
            a[href]:after {
                content: none !important;
            }
            a {
                text-decoration: none;
                color: inherit;
            }
            /* Скрытие URL внизу страницы */
            body::after,
            html::after {
                content: none !important;
                display: none !important;
            }
            /* Дополнительные правила для скрытия URL */
            * {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            body {
                margin-bottom: 0;
                padding-bottom: 0;
            }
            html {
                margin-bottom: 0;
                padding-bottom: 0;
            }
        }
    </style>
</head>
<body>
    <button class="print-btn" onclick="window.print()">Печать / PDF</button>

    <div class="small-note">
        Уведомление об оплате обязательно, в противном случае не гарантируется наличие товара на складе.<br/>
        Товар отпускается по факту прихода денег на р/с Поставщика, самовывозом при наличии доверенности и паспорта.
    </div>

    <table>
        <tr>
            <td>ИНН</td>
            <td>${companySettings.inn}</td>
            <td>КПП</td>
            <td>${invoice.kpp || '—'}</td>
        </tr>
        <tr>
            <td>Получатель</td>
            <td colspan="3">${companySettings.fullName}</td>
        </tr>
        <tr>
            <td>Сч. №</td>
            <td colspan="3">${invoice.accountNumber || '—'}</td>
        </tr>
        <tr>
            <td>Банк получателя</td>
            <td colspan="3">${invoice.recipientBank || '—'}</td>
        </tr>
        <tr>
            <td>БИК</td>
            <td>${invoice.bik || '—'}</td>
            <td>Сч. №</td>
            <td>${invoice.accountNumber || '—'}</td>
        </tr>
    </table>

    <h2 class="center">Счет № ${invoice.invoiceNumber} от ${formattedDateFull}</h2>

    <p><strong>Поставщик (Исполнитель):</strong><br />
    ${companySettings.fullName}, ИНН ${companySettings.inn}${companySettings.ogrn ? ', ОГРН ' + companySettings.ogrn : ''}, ${companySettings.address}</p>

    <p><strong>Покупатель (Заказчик):</strong><br />
    ${client?.name || invoice.clientName}${(client as any)?.inn ? ', ИНН ' + (client as any).inn : ''}${(client as any)?.kpp ? ', КПП ' + (client as any).kpp : ''}${client?.address ? ', ' + client.address : ''}</p>

    ${relatedWorkOrder ? `<p><strong>Основание:</strong> заказ ${relatedWorkOrder.orderNumber}</p>` : ''}

    <table>
        <thead>
            <tr>
                <th style="width: 30px;">№</th>
                <th>Наименование товара</th>
                <th style="width: 70px;">Ед. изм.</th>
                <th style="width: 70px;">Кол-во</th>
                <th style="width: 120px;">Цена</th>
                <th style="width: 120px;">Сумма</th>
            </tr>
        </thead>
        <tbody>
            ${itemsRows}
        </tbody>
    </table>

    <table>
        <tr>
            <td class="right bold" style="border: none; width: 70%;">Итого:</td>
            <td class="right bold" style="border: none; width: 30%;">${subtotalFormatted}</td>
        </tr>
        ${hasVat ? `
        <tr>
            <td class="right" style="border: none;">Без налога (НДС):</td>
            <td class="right" style="border: none;">${amountWithoutVatFormatted}</td>
        </tr>
        <tr>
            <td class="right" style="border: none;">НДС (${invoice.vat.toFixed(2)}%):</td>
            <td class="right" style="border: none;">${vatFormatted}</td>
        </tr>
        ` : `
        <tr>
            <td class="right" style="border: none;">Без налога (НДС):</td>
            <td class="right" style="border: none;">—</td>
        </tr>
        `}
        ${hasDiscount ? `
        <tr>
            <td class="right" style="border: none;">Скидка (${invoice.discount.toFixed(2)}%):</td>
            <td class="right" style="border: none;">${discountFormatted}</td>
        </tr>
        ` : ''}
        <tr>
            <td class="right bold" style="border: none;">Всего к оплате:</td>
            <td class="right bold" style="border: none;">${totalFormatted}</td>
        </tr>
    </table>

    <p><strong>Всего наименований ${allItems.length}, на сумму ${numberToWordsRu(invoice.total)}</strong></p>

    <p><strong>Оплатить не позднее ${formattedDueDateShort}</strong></p>

    <div class="signature-line" style="display: flex; justify-content: space-between; align-items: center;">
        <span>Руководитель предприятия</span>
        <span class="signature" style="margin-left: auto; margin-right: 0;">${(companySettings.name || companySettings.fullName || '').replace(/СЕРВИС/gi, '').trim()}</span>
        <span style="margin-left: 20px;">(Соколова Е.Н)</span>
    </div>
    <div class="signature-line">
        Главный бухгалтер
        <span class="signature">(не предусмотрен)</span>
    </div>

    <div class="stamp">Печать</div>

</body>
</html>`;
    };

    const openInvoicePrintModal = (item: Invoice) => {
        const client = users.find(u => u.id === item.clientId);
        const html = generateInvoiceTemplateHTML(item, companySettings, client, logoBase64, workOrders);
        const blob = new Blob([html], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const printWindow = window.open(url, '_blank');
        if (printWindow) {
            printWindow.onload = () => {
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            };
        }
    };
    const getNextWorkOrderNumber = (): string => {
        if (workOrders.length === 0) return '1';
        const maxNumber = workOrders.reduce((max, order) => {
            const num = parseInt(order.orderNumber, 10);
            return Number.isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return (maxNumber + 1).toString();
    };

    const getNextInvoiceNumber = (): string => {
        if (invoices.length === 0) return '1';
        const maxNumber = invoices.reduce((max, invoice) => {
            const num = parseInt(invoice.invoiceNumber, 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return (maxNumber + 1).toString();
    };
    const handleSaveInvoice = async (invoice: Invoice) => {
        try {
            // Проверяем, является ли id валидным (не временным)
            const isValidId = invoice.id && invoice.id < 1000000;
            
            // Убираем временные ID из услуг и запчастей перед отправкой на сервер
            const invoiceToSave = {
                ...invoice,
                services: invoice.services.map(s => {
                    const service = { ...s };
                    if (!s.id || s.id > 1000000) {
                        delete (service as any).id;
                    }
                    return service;
                }),
                parts: invoice.parts.map(p => {
                    const part = { ...p };
                    if (!p.id || p.id > 1000000) {
                        delete (part as any).id;
                    }
                    return part;
                })
            };
            
            if (isValidId) {
                // Обновление существующего счета
                const updatedInvoice = await apiService.updateInvoice(invoice.id, invoiceToSave);
                setInvoices(prev => prev.map(i => i.id === updatedInvoice.id ? updatedInvoice : i));
            } else {
                // Создание нового счета
                // ВАЖНО: Не передаем id - сервер сгенерирует его автоматически
                const createData: any = {
                    ...invoiceToSave,
                    invoiceNumber: invoice.invoiceNumber || getNextInvoiceNumber(),
                    createdAt: invoice.createdAt || new Date().toISOString().split('T')[0]
                };
                delete (createData as any).id;
                
                const newInvoice = await apiService.createInvoice(createData);
                setInvoices(prev => [...prev, newInvoice]);
            }
            setIsInvoiceModalOpen(false);
            setEditingInvoice(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении счета:', error);
            alert('Ошибка при сохранении счета: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteInvoice = async (invoiceId: number) => {
        if (window.confirm('Вы уверены, что хотите удалить этот счет?')) {
            try {
                await apiService.deleteInvoice(invoiceId);
                setInvoices(prev => prev.filter(i => i.id !== invoiceId));
            } catch (error: any) {
                logger.error('Ошибка при удалении счета:', error);
                alert('Ошибка при удалении счета: ' + (error.message || 'Неизвестная ошибка'));
            }
        }
    };

    const handleSaveReview = async (review: Review) => {
        try {
            const payload = {
                name: review.name,
                rating: review.rating,
                text: review.text,
                date: review.date || new Date().toISOString().split('T')[0],
                service: review.service || null,
                isPublished: review.isPublished ?? true,
            };

            if (review.id && review.id < 1000000) {
                const updated = await apiService.updateReview(review.id, payload);
                setReviews(prev => prev.map(r => (r.id === updated.id ? updated : r)));
            } else {
                const created = await apiService.createReview(payload);
                setReviews(prev => [created, ...prev]);
            }

            setIsReviewModalOpen(false);
            setEditingReview(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении отзыва:', error);
            alert('Ошибка при сохранении отзыва: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleDeleteReview = async (reviewId: number) => {
        if (!window.confirm('Удалить отзыв?')) {
            return;
        }
        try {
            await apiService.deleteReview(reviewId);
            setReviews(prev => prev.filter(review => review.id !== reviewId));
        } catch (error: any) {
            logger.error('Ошибка при удалении отзыва:', error);
            alert('Ошибка при удалении отзыва: ' + (error.message || 'Неизвестная ошибка'));
        }
    };

    const handleToggleReviewPublished = async (reviewId: number, currentStatus: boolean) => {
        try {
            const updated = await apiService.updateReview(reviewId, { isPublished: !currentStatus });
            setReviews(prev => prev.map(review => (review.id === updated.id ? updated : review)));
        } catch (error: any) {
            logger.error('Ошибка при изменении статуса отзыва:', error);
            alert('Ошибка при изменении статуса отзыва: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    const openCarWashAddModal = () => { setEditingCarWashOrder(null); setIsCarWashModalOpen(true); };
    const openCarWashEditModal = (item: CarWashOrder) => { setEditingCarWashOrder(item); setIsCarWashModalOpen(true); };
    
    // Функции для работы с заказами на мойку
    const getNextCarWashOrderNumber = (): string => {
        if (carWashOrders.length === 0) return '1';
        const maxNumber = carWashOrders.reduce((max, order) => {
            const num = parseInt(order.orderNumber, 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return (maxNumber + 1).toString();
    };
    
    const handleSaveCarWashOrder = async (order: CarWashOrder) => {
        try {
            // Преобразуем статус из формата фронтенда в формат Prisma
            const statusMap: { [key: string]: string } = {
                'Записано': 'SCHEDULED',
                'В работе': 'IN_PROGRESS',
                'Готово': 'READY',
                'Завершено': 'COMPLETED'
            };
            const prismaStatus = statusMap[order.status] || 'SCHEDULED';
            
            // Преобразуем данные для API (БЕЗ ID - сервер сгенерирует)
            const orderData: any = {
                orderNumber: order.orderNumber || getNextCarWashOrderNumber(),
                clientId: order.clientId || null,
                clientName: order.clientName || 'Не указан',
                vehicleId: order.vehicleId || null,
                vehicleInfo: order.vehicleInfo || null,
                serviceType: order.serviceType,
                price: order.price || 0,
                status: prismaStatus,
                employeeId: order.employeeId || null,
                managerId: order.managerId || null,
                scheduledDate: order.scheduledDate || null,
                scheduledTime: order.scheduledTime || null,
                description: order.description || null
            };
            
            // Если id существует и это валидный ID с сервера (не временный)
            if (order.id && order.id < 1000000) {
                // Обновление существующего заказа через API
                const updatedOrder = await apiService.updateCarWashOrder(order.id, orderData);
                
                // Преобразуем статус обратно в формат фронтенда
                const statusMapReverse: { [key: string]: string } = {
                    'SCHEDULED': 'Записано',
                    'IN_PROGRESS': 'В работе',
                    'READY': 'Готово',
                    'COMPLETED': 'Завершено'
                };
                
                const updatedOrderFrontend: CarWashOrder = {
                    ...updatedOrder,
                    status: (statusMapReverse[updatedOrder.status] || 'Записано') as CarWashOrder['status']
                };
                
                // useServerStorage автоматически обновит данные после синхронизации
                setCarWashOrders(prev => prev.map(o => o.id === updatedOrderFrontend.id ? updatedOrderFrontend : o));
            } else {
                // Создание нового заказа через API (БЕЗ ID - сервер сгенерирует)
                const newOrder = await apiService.createCarWashOrder(orderData);
                
                // Преобразуем статус обратно в формат фронтенда
                const statusMapReverse: { [key: string]: string } = {
                    'SCHEDULED': 'Записано',
                    'IN_PROGRESS': 'В работе',
                    'READY': 'Готово',
                    'COMPLETED': 'Завершено'
                };
                
                const newOrderFrontend: CarWashOrder = {
                    ...newOrder,
                    status: (statusMapReverse[newOrder.status] || 'Записано') as CarWashOrder['status']
                };
                
                // useServerStorage автоматически обновит данные после синхронизации
                setCarWashOrders(prev => [...prev, newOrderFrontend]);
            }
            
            setIsCarWashModalOpen(false);
            setEditingCarWashOrder(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении заказа на мойку:', error);
            alert('Ошибка при сохранении заказа на мойку: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteCarWashOrder = async (orderId: number) => {
        if (window.confirm('Вы уверены, что хотите удалить этот заказ на мойку?')) {
            try {
                await apiService.deleteCarWashOrder(orderId);
                // useServerStorage автоматически обновит данные после синхронизации
                setCarWashOrders(prev => prev.filter(o => o.id !== orderId));
            } catch (error: any) {
                logger.error('Ошибка при удалении заказа на мойку:', error);
                alert('Ошибка при удалении заказа на мойку: ' + (error.message || 'Неизвестная ошибка'));
            }
        }
    };
    
    // Функции для работы с мойкой самообслуживания
    const openSelfServiceWashAddModal = () => { 
        setEditingSelfServiceWashOrder(null); 
        setIsSelfServiceWashModalOpen(true); 
    };
    const openSelfServiceWashEditModal = (item: SelfServiceCarWashOrder) => { 
        setEditingSelfServiceWashOrder(item); 
        setIsSelfServiceWashModalOpen(true); 
    };
    
    const getNextSelfServiceWashOrderNumber = (): string => {
        if (selfServiceCarWashOrders.length === 0) return '1';
        const maxNumber = selfServiceCarWashOrders.reduce((max, order) => {
            const num = parseInt(order.orderNumber, 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        return (maxNumber + 1).toString();
    };
    
    const handleSaveSelfServiceWashOrder = async (order: SelfServiceCarWashOrder) => {
        try {
            const isValidId = order.id && order.id < 1000000;
            
            if (isValidId) {
                // Обновление существующего заказа через API
                const updatedOrder = await apiService.updateSelfServiceCarWashOrder(order.id, {
                    orderNumber: order.orderNumber,
                    serviceType: order.serviceType,
                    price: order.price,
                    status: order.status,
                    paymentMethod: order.paymentMethod,
                    description: order.description
                });
                setSelfServiceCarWashOrders(prev => prev.map(o => o.id === updatedOrder.id ? updatedOrder : o));
            } else {
                // Создание нового заказа через API
                const createData: any = {
                    orderNumber: order.orderNumber || getNextSelfServiceWashOrderNumber(),
                    serviceType: order.serviceType,
                    price: order.price,
                    status: order.status || 'Активна',
                    paymentMethod: order.paymentMethod || 'cash',
                    description: order.description
                };
                const newOrder = await apiService.createSelfServiceCarWashOrder(createData);
                setSelfServiceCarWashOrders(prev => [...prev, newOrder]);
            }
            setIsSelfServiceWashModalOpen(false);
            setEditingSelfServiceWashOrder(null);
        } catch (error: any) {
            logger.error('Ошибка при сохранении заказа на мойку самообслуживания:', error);
            alert('Ошибка при сохранении заказа: ' + (error.message || 'Неизвестная ошибка'));
        }
    };
    
    const handleDeleteSelfServiceWashOrder = async (orderId: number) => {
        if (window.confirm('Вы уверены, что хотите удалить этот заказ на мойку самообслуживания?')) {
            try {
                await apiService.deleteSelfServiceCarWashOrder(orderId);
                setSelfServiceCarWashOrders(prev => prev.filter(o => o.id !== orderId));
            } catch (error: any) {
                logger.error('Ошибка при удалении заказа:', error);
                alert('Ошибка при удалении заказа: ' + (error.message || 'Неизвестная ошибка'));
            }
        }
    };

    return (
        <div className="h-screen overflow-hidden bg-slate-100 dark:bg-[#0a0e14] text-slate-700 dark:text-slate-300 flex print:bg-white print:dark:bg-white relative">
            <ConfirmationModal
                isOpen={confirmation.isOpen}
                onConfirm={confirmation.onConfirm}
                onCancel={confirmation.onCancel}
                title={confirmation.title}
                message={confirmation.message}
                confirmText={confirmation.confirmText}
                cancelText={confirmation.cancelText}
                isLoading={confirmation.isLoading}
            />
            <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-[#161b22] shadow-lg transform ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out flex flex-col print:hidden`}>
                <div className="p-4 border-b border-slate-200 dark:border-[#30363d]">
                    <div className="flex items-center justify-between">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">CRM</h2>
                        <button
                            onClick={() => setIsMobileMenuOpen(false)}
                            className="lg:hidden text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                            ✕
                        </button>
                    </div>
                </div>
                <nav className="flex-1 overflow-y-auto p-4">
                    {menuItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.id}
                                onClick={() => {
                                    setActiveView(item.id);
                                    setIsMobileMenuOpen(false);
                                }}
                                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg mb-2 transition-colors ${
                                    activeView === item.id
                                        ? 'bg-cyan-500 text-white'
                                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#21262d]'
                                }`}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{item.name}</span>
                            </button>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-slate-200 dark:border-[#30363d]">
                    <button
                        onClick={onLogout}
                        className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                    >
                        <LogoutIcon className="w-5 h-5" />
                        <span>Выйти</span>
                    </button>
                </div>
            </aside>
            <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto print:hidden relative" style={{ minHeight: 0 }}>
                <RenderView
                    activeView={activeView}
                    setActiveView={setActiveView}
                    menuItems={menuItems}
                    currentUser={user}
                    user={user}
                    workOrders={workOrders}
                    users={users}
                    vehicles={vehicles}
                    inventory={inventory}
                    services={services}
                    suppliers={suppliers}
                    invoices={invoices}
                    carWashOrders={carWashOrders}
                    selfServiceCarWashOrders={selfServiceCarWashOrders}
                    cashRegister={cashRegister}
                    cashTransactions={cashTransactions}
                    setCashTransactions={setCashTransactions}
                    applications={applications}
                    calculations={calculations}
                    notifications={notifications}
                    onNotificationsMarkRead={markNotificationAsRead}
                    onNotificationsMarkAllRead={markAllNotificationsAsRead}
                    onNotificationDelete={deleteNotification}
                    expenses={expenses}
                    reviews={reviews}
                    notes={notes}
                    setNotes={setNotes}
                    onAddWorkOrder={openWorkOrderAddModal}
                    onEditWorkOrder={openWorkOrderEditModal}
                    onDeleteWorkOrder={handleDeleteWorkOrder}
                    onPrintWorkOrder={openPrintModal}
                    onChangeWorkOrderStatus={handleWorkOrderStatusChange}
                    onCreateApplication={handleCreateApplication}
                    onUpdateApplication={handleUpdateApplication}
                    onDeleteApplication={handleDeleteApplication}
                    onAddCalculation={openCalculationAddModal}
                    onEditCalculation={openCalculationEditModal}
                    onDeleteCalculation={handleDeleteCalculation}
                    onTransferCalculationToOrder={handleTransferCalculationToOrder}
                    onAddInventoryItem={openInventoryAddModal}
                    onEditInventoryItem={openInventoryEditModal}
                    onDeleteInventoryItem={handleDeleteInventory}
                    onAddService={openServiceAddModal}
                    onEditService={openServiceEditModal}
                    onDeleteService={handleDeleteService}
                    onAddSupplier={openSupplierAddModal}
                    onEditSupplier={openSupplierEditModal}
                    onDeleteSupplier={handleDeleteSupplier}
                    onAddExpense={openExpenseAddModal}
                    onEditExpense={openExpenseEditModal}
                    onDeleteExpense={handleDeleteExpense}
                    onAddInvoice={openInvoiceAddModal}
                    onEditInvoice={openInvoiceEditModal}
                    onDeleteInvoice={handleDeleteInvoice}
                    onPrintInvoice={openInvoicePrintModal}
                    onAddReview={openReviewAddModal}
                    onEditReview={openReviewEditModal}
                    onDeleteReview={handleDeleteReview}
                    onToggleReviewPublished={handleToggleReviewPublished}
                    onAddCarWashOrder={openCarWashAddModal}
                    onEditCarWashOrder={openCarWashEditModal}
                    onDeleteCarWashOrder={handleDeleteCarWashOrder}
                    onAddSelfServiceCarWashOrder={openSelfServiceWashAddModal}
                    onEditSelfServiceCarWashOrder={openSelfServiceWashEditModal}
                    onDeleteSelfServiceCarWashOrder={handleDeleteSelfServiceWashOrder}
                    onAddClient={() => openUserAddModal('client')}
                    onEditClient={openUserEditModal}
                    onDeleteClient={handleDeleteUser}
                    onSaveUser={handleSaveUser}
                    onAddUser={openUserAddModal}
                    onEditUser={openUserEditModal}
                    onDeleteUser={handleDeleteUser}
                    onAddEmployee={() => openUserAddModal('employee')}
                    onEditEmployee={openUserEditModal}
                    onDeleteEmployee={handleDeleteUser}
                    onAddVehicle={openVehicleAddModal}
                    onEditVehicle={openVehicleEditModal}
                    onDeleteVehicle={handleDeleteVehicle}
                    onCreateAppointment={handleCreateCalendarAppointment}
                    siteSettings={siteSettings}
                    onUpdateSiteSettings={setSiteSettings}
                    companySettings={companySettings}
                    onUpdateCompanySettings={setCompanySettings}
                    shiftStartDate={shiftStartDate}
                    shiftEndDate={shiftEndDate}
                    onShiftStartDateChange={setShiftStartDate}
                    onShiftEndDateChange={setShiftEndDate}
                    isLoading={isDataLoading}
                    hasDataErrors={hasDataErrors}
                />
                <ReviewModal
                    isOpen={isReviewModalOpen}
                    onClose={() => {
                        setIsReviewModalOpen(false);
                        setEditingReview(null);
                    }}
                    onSave={handleSaveReview}
                    item={editingReview}
                />
                <CarWashModal
                    isOpen={isCarWashModalOpen}
                    onClose={() => {
                        setIsCarWashModalOpen(false);
                        setEditingCarWashOrder(null);
                    }}
                    onSave={handleSaveCarWashOrder}
                    item={editingCarWashOrder}
                    clients={users.filter(u => u.role === 'client')}
                    vehicles={vehicles}
                    employees={users.filter(u => u.role === 'employee')}
                    getNextOrderNumber={getNextCarWashOrderNumber}
                />
                <SelfServiceCarWashModal
                    isOpen={isSelfServiceWashModalOpen}
                    onClose={() => {
                        setIsSelfServiceWashModalOpen(false);
                        setEditingSelfServiceWashOrder(null);
                    }}
                    onSave={handleSaveSelfServiceWashOrder}
                    item={editingSelfServiceWashOrder}
                    getNextOrderNumber={getNextSelfServiceWashOrderNumber}
                />
                <ServiceModal
                    isOpen={isServiceModalOpen}
                    onClose={() => {
                        setIsServiceModalOpen(false);
                        setEditingService(null);
                    }}
                    onSave={handleSaveService}
                    item={editingService}
                />
                <SupplierModal
                    isOpen={isSupplierModalOpen}
                    onClose={() => {
                        setIsSupplierModalOpen(false);
                        setEditingSupplier(null);
                    }}
                    onSave={handleSaveSupplier}
                    item={editingSupplier}
                />
                <ExpenseModal
                    isOpen={isExpenseModalOpen}
                    onClose={() => {
                        setIsExpenseModalOpen(false);
                        setEditingExpense(null);
                    }}
                    onSave={handleSaveExpense}
                    item={editingExpense}
                />
                <CalculationModal
                    isOpen={isCalculationModalOpen}
                    onClose={() => {
                        setIsCalculationModalOpen(false);
                        setEditingCalculation(null);
                    }}
                    onSave={handleSaveCalculation}
                    item={editingCalculation}
                    clients={users.filter(u => u.role === 'client')}
                    services={services}
                    inventory={inventory}
                    users={users}
                    workOrders={workOrders}
                    vehicles={vehicles}
                    onTransferToOrder={handleTransferToOrderFromModal}
                />
            </main>
        </div>
    );
};
