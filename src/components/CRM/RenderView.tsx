import React, { useMemo } from 'react';
import {
    User,
    UserRole,
    Theme,
    WorkOrder,
    Vehicle,
    Service,
    InventoryItem,
    Supplier,
    CashRegister,
    CashTransaction,
    Application,
    Review,
    Note,
    Expense,
    Notification,
    Invoice,
    CarWashOrder,
    SelfServiceCarWashOrder,
    CalendarAppointmentPayload,
    SiteSettings,
    CompanySettings,
    Calculation,
} from '../../types';
import {
    ChartPieIcon,
    BookingsIcon,
    ClientsIcon,
    InventoryIcon,
    TruckIcon,
    CreditCardIcon,
} from '../Icons';
import { CashRegisterView } from './views/CashRegisterView';
import { NotesView } from './views/NotesView';
import { WorkOrdersView } from './views/WorkOrdersView';
import { ApplicationsView } from './views/ApplicationsView';
import { InventoryView } from './views/InventoryView';
import { InvoicesView } from './views/InvoicesView';
import { ReviewsView } from './views/ReviewsView';
import { CarWashView } from './views/CarWashView';
import { SelfServiceCarWashView } from './views/SelfServiceCarWashView';
import { ShiftView } from './views/ShiftView';
import { ClientsView } from './views/ClientsView';
import { VehiclesView } from './views/VehiclesView';
import { EmployeesView } from './views/EmployeesView';
import { CalendarView } from './views/CalendarView';
import { VisitorsView } from './views/VisitorsView';
import { PayrollView } from './views/PayrollView';
import { SiteSettingsView } from './views/SiteSettingsView';
import { CompanySettingsView } from './views/CompanySettingsView';
import { ReportsView } from './views/ReportsView';
import { AnalyticsView } from './views/AnalyticsView';
import { NotificationsView } from './views/NotificationsView';
import { FinanceView } from './views/FinanceView';
import { CalculationsView } from './views/CalculationsView';
import { DebtsView } from './views/DebtsView';
import { ActivityLogView } from './views/ActivityLogView';
import { SuppliersView } from './views/SuppliersView';
import { ServicesView } from './views/ServicesView';
import { ExpensesView } from './views/ExpensesView';
import { UsersView } from './views/UsersView';

type RenderViewProps = {
    activeView: string;
    setActiveView: (view: string) => void;
    menuItems: Array<{ id: string; name: string; icon: React.ComponentType<{ className?: string }> }>;
    currentUser: User;
    user: User;
    workOrders: WorkOrder[];
    users: User[];
    vehicles: Vehicle[];
    inventory: InventoryItem[];
    services: Service[];
    suppliers: Supplier[];
    invoices: Invoice[];
    carWashOrders: CarWashOrder[];
    selfServiceCarWashOrders: SelfServiceCarWashOrder[];
    cashRegister: CashRegister;
    cashTransactions: CashTransaction[];
    setCashTransactions: React.Dispatch<React.SetStateAction<CashTransaction[]>>;
    applications: Application[];
    notifications: Notification[];
    onNotificationsMarkRead: (id: number) => Promise<void>;
    onNotificationsMarkAllRead: () => Promise<void>;
    onNotificationDelete: (id: number) => Promise<void>;
    expenses: Expense[];
    reviews: Review[];
    notes: Note[];
    setNotes: React.Dispatch<React.SetStateAction<Note[]>>;
    calculations: Calculation[];
    onAddWorkOrder: () => void;
    onEditWorkOrder: (order: WorkOrder) => void;
    onDeleteWorkOrder: (orderId: number) => void;
    onPrintWorkOrder: (order: WorkOrder) => void;
    onChangeWorkOrderStatus: (orderId: number, status: WorkOrder['status']) => void;
    onCreateApplication: (payload: {
        clientName: string;
        phone: string;
        description?: string;
        brand?: string;
        model?: string;
        notes?: string;
    }) => Promise<void> | void;
    onUpdateApplication: (id: number, updates: Partial<Application>) => Promise<void> | void;
    onDeleteApplication: (id: number) => Promise<void> | void;
    onAddInventoryItem: () => void;
    onEditInventoryItem: (item: InventoryItem) => void;
    onDeleteInventoryItem: (itemId: number) => void;
    onAddService: () => void;
    onEditService: (service: Service) => void;
    onDeleteService: (serviceId: number) => void;
    onAddSupplier: () => void;
    onEditSupplier: (supplier: Supplier) => void;
    onDeleteSupplier: (supplierId: number) => void;
    onAddExpense: () => void;
    onEditExpense: (expense: Expense) => void;
    onDeleteExpense: (expenseId: number) => void;
    onAddInvoice: () => void;
    onEditInvoice: (invoice: Invoice) => void;
    onDeleteInvoice: (invoiceId: number) => void;
    onPrintInvoice: (invoice: Invoice) => void;
    onAddReview: () => void;
    onEditReview: (review: Review) => void;
    onDeleteReview: (reviewId: number) => void;
    onToggleReviewPublished: (reviewId: number, currentStatus: boolean) => void;
    onAddCarWashOrder: () => void;
    onEditCarWashOrder: (order: CarWashOrder) => void;
    onDeleteCarWashOrder: (orderId: number) => void;
    onAddSelfServiceCarWashOrder: () => void;
    onEditSelfServiceCarWashOrder: (order: SelfServiceCarWashOrder) => void;
    onDeleteSelfServiceCarWashOrder: (orderId: number) => void;
    onAddClient: () => void;
    onEditClient: (client: User) => void;
    onDeleteClient: (clientId: number) => void;
    onSaveUser: (user: User) => Promise<void> | void;
    onAddUser: (role: UserRole) => void;
    onEditUser: (user: User) => void;
    onDeleteUser: (userId: number) => void;
    onAddEmployee: () => void;
    onEditEmployee: (employee: User) => void;
    onDeleteEmployee: (employeeId: number) => void;
    onAddVehicle: () => void;
    onEditVehicle: (vehicle: Vehicle) => void;
    onDeleteVehicle: (vehicleId: number) => void;
    onCreateAppointment: (payload: CalendarAppointmentPayload) => Promise<void>;
    onAddCalculation: () => void;
    onEditCalculation: (calc: Calculation) => void;
    onDeleteCalculation: (calcId: number) => void;
    onTransferCalculationToOrder: (calc: Calculation) => void;
    siteSettings: SiteSettings;
    onUpdateSiteSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
    companySettings: CompanySettings;
    onUpdateCompanySettings: React.Dispatch<React.SetStateAction<CompanySettings>>;
    shiftStartDate: string;
    shiftEndDate: string;
    onShiftStartDateChange: (value: string) => void;
    onShiftEndDateChange: (value: string) => void;
    isLoading: boolean;
    hasDataErrors: boolean;
};

const formatCurrency = (value: number) =>
    new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(value || 0);

const StatusBadge = ({ status }: { status: WorkOrder['status'] }) => {
    const colors: Record<WorkOrder['status'], string> = {
        'Новая': 'bg-blue-100 text-blue-700',
        'В работе': 'bg-cyan-100 text-cyan-700',
        'Ожидает запчастей': 'bg-amber-100 text-amber-700',
        'Готов к выдаче': 'bg-emerald-100 text-emerald-700',
        'Завершено': 'bg-slate-100 text-slate-700',
        'Не оплачен': 'bg-orange-100 text-orange-700',
                };
                return (
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${colors[status] || 'bg-slate-100 text-slate-600'}`}>
            {status}
                                                            </span>
    );
};

const StatCard = ({
    title,
    value,
    description,
    icon: Icon,
    accent,
}: {
    title: string;
    value: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
}) => (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
            <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</p>
            <Icon className={`h-5 w-5 ${accent}`} />
                        </div>
        <div className="text-3xl font-bold text-slate-900 dark:text-white">{value}</div>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
                    </div>
                );

const DashboardView: React.FC<RenderViewProps> = ({
    workOrders,
    users,
    inventory,
    applications,
    cashRegister,
    cashTransactions,
    menuItems,
    setActiveView,
}) => {
    const stats = useMemo(() => {
        const totalRevenue = workOrders.reduce((sum, order) => sum + (order.totalPrice || 0), 0);
        const activeOrders = workOrders.filter(order => order.status !== 'Завершено').length;
        const clientCount = users.filter(user => user.role === 'client').length;
        const lowStock = inventory.filter(item => item.quantity <= item.minQuantity).length;
        return { totalRevenue, activeOrders, clientCount, lowStock };
    }, [workOrders, users, inventory]);

    const recentOrders = useMemo(
        () =>
            [...workOrders]
                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                .slice(0, 6),
        [workOrders]
    );

    const lowStockItems = useMemo(() => inventory.filter(item => item.quantity <= item.minQuantity).slice(0, 6), [inventory]);
    const recentCashOps = useMemo(() => (cashTransactions || []).slice(0, 5), [cashTransactions]);
    const quickLinks = menuItems.slice(0, 6);

                return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                <StatCard
                    title="Выручка"
                    value={formatCurrency(stats.totalRevenue)}
                    description="С начала периода"
                    icon={ChartPieIcon}
                    accent="text-emerald-500"
                />
                <StatCard
                    title="Активные заказы"
                    value={stats.activeOrders.toString()}
                    description="В работе и ожидании"
                    icon={BookingsIcon}
                    accent="text-cyan-500"
                />
                <StatCard
                    title="Клиенты"
                    value={stats.clientCount.toString()}
                    description="Уникальные записи"
                    icon={ClientsIcon}
                    accent="text-blue-500"
                />
                <StatCard
                    title="Дефицит склада"
                    value={stats.lowStock.toString()}
                    description="Требует пополнения"
                    icon={InventoryIcon}
                    accent="text-amber-500"
                />
                        </div>
                        
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Последние заказы</h2>
                            <button
                            type="button"
                            className="text-sm font-semibold text-cyan-600 hover:text-cyan-500"
                            onClick={() => setActiveView('work_orders')}
                        >
                            Все заказы →
                            </button>
                        </div>
                    {recentOrders.length === 0 ? (
                        <div className="text-center text-slate-500 dark:text-slate-400 py-8">Заказы отсутствуют</div>
                    ) : (
                        <div className="space-y-3">
                            {recentOrders.map(order => (
                                            <div
                                                key={order.id}
                                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50"
                                            >
                                                    <div>
                                        <div className="font-semibold text-slate-900 dark:text-white">
                                            №{order.orderNumber} • {order.clientName}
                                                    </div>
                                        <div className="text-sm text-slate-500 dark:text-slate-400">
                                            {order.description || 'Без описания'}
                                                </div>
                                                            </div>
                                    <div className="flex items-center gap-4">
                                        <StatusBadge status={order.status} />
                                        <div className="text-right">
                                            <div className="font-bold text-slate-900 dark:text-white">
                                                {formatCurrency(order.totalPrice || 0)}
                                                    </div>
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                {new Date(order.createdAt).toLocaleDateString('ru-RU')}
                                                </div>
                                        </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Быстрые действия</h2>
                    <div className="grid grid-cols-2 gap-3">
                        {quickLinks.map(link => (
                            <button 
                                key={link.id}
                                type="button"
                                onClick={() => setActiveView(link.id)}
                                className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-left hover:border-cyan-500 transition-colors"
                            >
                                <link.icon className="h-5 w-5 text-cyan-500" />
                                <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">{link.name}</span>
                            </button>
                                                        ))}
                        </div>
                    <div className="mt-6">
                        <h3 className="text-sm font-semibold text-slate-500 dark:text-slate-400 mb-2">Последние операции</h3>
                        <div className="space-y-2">
                            {recentCashOps.length === 0 ? (
                                <div className="text-xs text-slate-500 dark:text-slate-400">Нет операций</div>
                            ) : (
                                recentCashOps.map(op => (
                                    <div key={op.id} className="flex items-center justify-between text-sm">
                                        <span className="text-slate-600 dark:text-slate-300">{op.description}</span>
                                        <span className={op.type === 'income' ? 'text-emerald-500 font-semibold' : 'text-red-500 font-semibold'}>
                                            {op.type === 'income' ? '+' : '-'}
                                            {formatCurrency(op.amount)}
                                                        </span>
                                                </div>
                                ))
                                            )}
                                        </div>
                        <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                            Баланс кассы: <span className="font-semibold text-slate-900 dark:text-white">{formatCurrency(cashRegister.balance || 0)}</span>
                    </div>
                            </div>
                        </div>
                        </div>
                        
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Дефицит склада</h2>
                                                            <button
                            type="button"
                            className="text-sm font-semibold text-cyan-600 hover:text-cyan-500"
                            onClick={() => setActiveView('inventory')}
                            >
                            Все позиции →
                                                            </button>
                                                        </div>
                    {lowStockItems.length === 0 ? (
                        <div className="text-slate-500 dark:text-slate-400 text-center py-6">Склад в порядке</div>
                    ) : (
                        <div className="space-y-3">
                            {lowStockItems.map(item => (
                                <div key={item.id} className="flex items-center justify-between rounded-2xl border border-amber-100 dark:border-amber-900/40 bg-amber-50/60 dark:bg-amber-900/10 px-4 py-3">
                    <div>
                                        <div className="font-semibold text-slate-900 dark:text-white">{item.name}</div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">Мин. остаток: {item.minQuantity}</div>
                            </div>
                                    <div className="text-right">
                                        <div className="text-lg font-bold text-amber-600 dark:text-amber-300">{item.quantity}</div>
                                        <div className="text-xs text-slate-500 dark:text-slate-400">единиц</div>
                        </div>
                        </div>
                                                        ))}
                                                    </div>
                    )}
                        </div>

                <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">Новые обращения</h2>
                    {applications.length === 0 ? (
                        <div className="text-slate-500 dark:text-slate-400 text-center py-6">Нет активных заявок</div>
                    ) : (
                        <div className="space-y-3">
                            {applications.slice(0, 5).map(app => (
                                <div key={app.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50">
                                    <div className="flex items-center justify-between mb-1">
                                        <div className="font-semibold text-slate-900 dark:text-white">{app.clientName}</div>
                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                            {new Date(app.createdAt).toLocaleDateString('ru-RU')}
                                                    </span>
                    </div>
                                    <div className="text-sm text-slate-500 dark:text-slate-400">{app.description}</div>
                            </div>
                            ))}
                        </div>
                                        )}
                                                        </div>
                        </div>
                    </div>
                );
};

const PlaceholderView = ({ activeView, setActiveView }: { activeView: string; setActiveView: (view: string) => void }) => (
    <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center bg-white dark:bg-slate-900 shadow">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Раздел в разработке</h2>
        <p className="text-slate-500 dark:text-slate-400 mb-4">
            Экран «{activeView}» ещё не подключён. Сообщите, какие функции важны в первую очередь.
        </p>
                            <button 
            type="button"
            className="px-4 py-2 rounded-full bg-cyan-500 hover:bg-cyan-400 text-black font-semibold"
            onClick={() => setActiveView('dashboard')}
                            >
            Вернуться на главную
                            </button>
                        </div>
                );

const LoadingState = () => (
    <div className="flex items-center justify-center py-16">
        <div className="animate-spin h-8 w-8 border-4 border-cyan-500 border-t-transparent rounded-full" />
                                                        </div>
                                        );

const ErrorState = () => (
    <div className="rounded-3xl border border-red-200 bg-red-50 text-red-600 p-6">
        Не удалось загрузить данные. Проверьте подключение к серверу или попробуйте обновить страницу.
                    </div>
                );

export const RenderView: React.FC<RenderViewProps> = props => {
    const { activeView, isLoading, hasDataErrors } = props;

    if (isLoading) {
        return <LoadingState />;
    }

    if (hasDataErrors) {
        return <ErrorState />;
    }

    switch (activeView) {
        case 'dashboard':
            return <DashboardView {...props} />;
        case 'work_orders':
                return (
                <WorkOrdersView
                    workOrders={props.workOrders}
                    users={props.users}
                    vehicles={props.vehicles}
                    onAdd={props.onAddWorkOrder}
                    onEdit={props.onEditWorkOrder}
                    onDelete={props.onDeleteWorkOrder}
                    onPrint={props.onPrintWorkOrder}
                    onStatusChange={props.onChangeWorkOrderStatus}
                />
            );
        case 'inventory':
            return (
                <InventoryView
                    inventory={props.inventory}
                    onAdd={props.onAddInventoryItem}
                    onEdit={props.onEditInventoryItem}
                    onDelete={props.onDeleteInventoryItem}
                />
            );
        case 'services':
            return (
                <ServicesView
                    services={props.services}
                    onAddService={props.onAddService}
                    onEditService={props.onEditService}
                    onDeleteService={props.onDeleteService}
                />
            );
        case 'cash_register':
                return (
                <CashRegisterView
                    user={props.user}
                    cashRegister={props.cashRegister}
                    setCashTransactions={props.setCashTransactions}
                />
            );
        case 'notes':
            return <NotesView notes={props.notes} setNotes={props.setNotes} />;
        case 'applications':
                return (
                <ApplicationsView
                    applications={props.applications}
                    onCreate={props.onCreateApplication}
                    onUpdate={props.onUpdateApplication}
                    onDelete={props.onDeleteApplication}
                />
            );
        case 'calculation':
            return (
                <CalculationsView
                    calculations={props.calculations}
                    users={props.users}
                    onAdd={props.onAddCalculation}
                    onEdit={props.onEditCalculation}
                    onDelete={props.onDeleteCalculation}
                    onTransferToOrder={props.onTransferCalculationToOrder}
                />
            );
        case 'invoices':
                return (
                <InvoicesView
                    invoices={props.invoices}
                    onAdd={props.onAddInvoice}
                    onEdit={props.onEditInvoice}
                    onDelete={props.onDeleteInvoice}
                    onPrint={props.onPrintInvoice}
                />
            );
        case 'reviews':
                                return (
                <ReviewsView
                    reviews={props.reviews}
                    onAdd={props.onAddReview}
                    onEdit={props.onEditReview}
                    onDelete={props.onDeleteReview}
                    onTogglePublished={props.onToggleReviewPublished}
                />
            );
        case 'car_wash':
            return (
                <CarWashView
                    orders={props.carWashOrders}
                    users={props.users}
                    vehicles={props.vehicles}
                    onAdd={props.onAddCarWashOrder}
                    onEdit={props.onEditCarWashOrder}
                    onDelete={props.onDeleteCarWashOrder}
                />
            );
        case 'self_service_wash':
            return (
                <SelfServiceCarWashView
                    orders={props.selfServiceCarWashOrders}
                    onAdd={props.onAddSelfServiceCarWashOrder}
                    onEdit={props.onEditSelfServiceCarWashOrder}
                    onDelete={props.onDeleteSelfServiceCarWashOrder}
                />
            );
        case 'shift':
            return (
                <ShiftView
                    workOrders={props.workOrders}
                    carWashOrders={props.carWashOrders}
                    users={props.users}
                    vehicles={props.vehicles}
                    shiftStartDate={props.shiftStartDate}
                    shiftEndDate={props.shiftEndDate}
                    onShiftStartDateChange={props.onShiftStartDateChange}
                    onShiftEndDateChange={props.onShiftEndDateChange}
                />
            );
        case 'suppliers':
            return (
                <SuppliersView
                    suppliers={props.suppliers}
                    onAddSupplier={props.onAddSupplier}
                    onEditSupplier={props.onEditSupplier}
                    onDeleteSupplier={props.onDeleteSupplier}
                />
            );
        case 'clients':
            return (
                <ClientsView
                    users={props.users}
                    onAddClient={props.onAddClient}
                    onEditClient={props.onEditClient}
                    onDeleteClient={props.onDeleteClient}
                    onSaveClient={props.onSaveUser}
                />
            );
        case 'users':
            return (
                <UsersView
                    users={props.users}
                    onAddUser={props.onAddUser}
                    onEditUser={props.onEditUser}
                    onDeleteUser={props.onDeleteUser}
                />
            );
        case 'vehicles':
            return (
                <VehiclesView
                    vehicles={props.vehicles}
                    users={props.users}
                    workOrders={props.workOrders}
                    onAddVehicle={props.onAddVehicle}
                    onEditVehicle={props.onEditVehicle}
                    onDeleteVehicle={props.onDeleteVehicle}
                    onEditWorkOrder={props.onEditWorkOrder}
                />
            );
        case 'employees':
            return (
                <EmployeesView
                    users={props.users}
                    onAddEmployee={props.onAddEmployee}
                    onEditEmployee={props.onEditEmployee}
                    onDeleteEmployee={props.onDeleteEmployee}
                />
            );
        case 'calendar':
            return (
                <CalendarView
                    workOrders={props.workOrders}
                    users={props.users}
                    vehicles={props.vehicles}
                    onEditOrder={props.onEditWorkOrder}
                    onCreateAppointment={props.onCreateAppointment}
                />
            );
        case 'visitors':
            return <VisitorsView currentUser={props.currentUser} users={props.users} />;
        case 'payroll':
            return (
                <PayrollView
                    users={props.users}
                    workOrders={props.workOrders}
                    services={props.services}
                    inventory={props.inventory}
                />
            );
        case 'site_settings':
            return (
                <SiteSettingsView
                    siteSettings={props.siteSettings}
                    onChange={props.onUpdateSiteSettings}
                />
            );
        case 'analytics':
            return <AnalyticsView workOrders={props.workOrders} users={props.users} />;
        case 'notifications':
            return (
                <NotificationsView
                    notifications={props.notifications}
                    workOrders={props.workOrders}
                    inventory={props.inventory}
                    onEditWorkOrder={props.onEditWorkOrder}
                    onEditInventoryItem={props.onEditInventoryItem}
                    onSetActiveView={props.setActiveView}
                    onMarkAsRead={props.onNotificationsMarkRead}
                    onMarkAllAsRead={props.onNotificationsMarkAllRead}
                    onDelete={props.onNotificationDelete}
                />
            );
        case 'finance':
            return (
                <FinanceView
                    workOrders={props.workOrders}
                    carWashOrders={props.carWashOrders}
                    users={props.users}
                    inventory={props.inventory}
                    expenses={props.expenses}
                />
            );
        case 'expenses':
            return (
                <ExpensesView
                    expenses={props.expenses}
                    onAddExpense={props.onAddExpense}
                    onEditExpense={props.onEditExpense}
                    onDeleteExpense={props.onDeleteExpense}
                />
            );
        case 'reports':
            return (
                <ReportsView
                    workOrders={props.workOrders}
                    carWashOrders={props.carWashOrders}
                    users={props.users}
                    vehicles={props.vehicles}
                    inventory={props.inventory}
                />
            );
        case 'settings':
            return (
                <CompanySettingsView
                    companySettings={props.companySettings}
                    onChange={props.onUpdateCompanySettings}
                />
            );
        case 'debts':
            return <DebtsView />;
        case 'activity_logs':
            return <ActivityLogView />;
             default:
            return <PlaceholderView activeView={activeView} setActiveView={props.setActiveView} />;
        }
};
