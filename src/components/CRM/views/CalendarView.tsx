import React, { useMemo, useState } from 'react';
import { type CalendarAppointmentPayload, type User, type Vehicle, type WorkOrder } from '../../../types';

type CalendarViewProps = {
    workOrders: WorkOrder[];
    users: User[];
    vehicles: Vehicle[];
    onEditOrder: (order: WorkOrder) => void;
    onCreateAppointment: (payload: CalendarAppointmentPayload) => Promise<void>;
};

type AppointmentFormState = {
    date: string;
    time: string;
    clientId: number;
    clientName: string;
    clientPhone: string;
    vehicleId: number;
    description: string;
    employeeId?: number;
};

const getDefaultFormState = (): AppointmentFormState => ({
    date: new Date().toISOString().split('T')[0],
    time: '09:00',
    clientId: 0,
    clientName: '',
    clientPhone: '',
    vehicleId: 0,
    description: '',
    employeeId: undefined,
});

const getVehicleInfo = (vehicleId: number, vehicles: Vehicle[]) => {
    const vehicle = vehicles.find(v => v.id === vehicleId);
    if (!vehicle) return 'Без автомобиля';
    return `${vehicle.brand} ${vehicle.model}${vehicle.plate ? ` (${vehicle.plate})` : ''}`;
};

const STATUS_COLORS: Record<WorkOrder['status'], string> = {
    'Новая': 'bg-blue-500',
    'В работе': 'bg-cyan-500',
    'Ожидает запчастей': 'bg-amber-500',
    'Готов к выдаче': 'bg-yellow-500',
    'Завершено': 'bg-green-500',
    'Не оплачен': 'bg-orange-500',
};

const getStatusClass = (status: WorkOrder['status']) => {
    switch (status) {
        case 'Новая':
            return 'bg-blue-500/20 text-blue-600 dark:text-blue-300 border-blue-500/30';
        case 'В работе':
            return 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border-cyan-500/30';
        case 'Ожидает запчастей':
            return 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-500/30';
        case 'Готов к выдаче':
            return 'bg-yellow-500/20 text-yellow-600 dark:text-yellow-300 border-yellow-500/30';
        case 'Завершено':
            return 'bg-green-500/20 text-green-600 dark:text-green-300 border-green-500/30';
        case 'Не оплачен':
            return 'bg-orange-500/20 text-orange-600 dark:text-orange-300 border-orange-500/30';
        default:
            return 'bg-slate-500/20 text-slate-600 dark:text-slate-300 border-slate-500/30';
    }
};

export const CalendarView: React.FC<CalendarViewProps> = ({
    workOrders,
    users,
    vehicles,
    onEditOrder,
    onCreateAppointment,
}) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    const [selectedDate, setSelectedDate] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [appointmentForm, setAppointmentForm] = useState<AppointmentFormState>(getDefaultFormState);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const employees = useMemo(() => users.filter(user => user.role === 'employee'), [users]);
    const clients = useMemo(() => users.filter(user => user.role === 'client'), [users]);

    const bookingsByDate = useMemo(() => {
        return workOrders.reduce((acc, booking) => {
            const dates = [booking.createdAt.split('T')[0]];
            if (booking.scheduledDate) {
                dates.push(booking.scheduledDate);
            }
            dates.forEach(date => {
                if (!acc[date]) acc[date] = [];
                acc[date].push(booking);
            });
            return acc;
        }, {} as Record<string, WorkOrder[]>);
    }, [workOrders]);

    const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
    const startDay = startOfMonth.getDay() === 0 ? 6 : startOfMonth.getDay() - 1;
    const daysInMonth = endOfMonth.getDate();

    const days = useMemo(
        () =>
            Array.from({ length: startDay + daysInMonth }, (_, index) =>
                index < startDay
                    ? null
                    : new Date(currentDate.getFullYear(), currentDate.getMonth(), index - startDay + 1),
            ),
        [currentDate, startDay, daysInMonth],
    );

    const today = new Date().toISOString().split('T')[0];
    const selectedDateOrders = selectedDate ? bookingsByDate[selectedDate] || [] : [];

    const changeMonth = (offset: number) => {
        setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + offset, 1));
        setSelectedDate(null);
    };

    const handleDayClick = (date: string) => {
        setSelectedDate(date);
    };

    const openAppointmentModal = (date?: string) => {
        setAppointmentForm(prev => ({
            ...prev,
            date: date || prev.date || new Date().toISOString().split('T')[0],
        }));
        if (date) {
            setSelectedDate(date);
        }
        setIsModalOpen(true);
    };

    const closeAppointmentModal = () => {
        setAppointmentForm(getDefaultFormState());
        setIsModalOpen(false);
    };

    const handleCreateAppointmentLocal = async () => {
        if (!appointmentForm.date || !appointmentForm.time) {
            alert('Пожалуйста, укажите дату и время');
            return;
        }

        setIsSubmitting(true);
        try {
            await onCreateAppointment({
                date: appointmentForm.date,
                time: appointmentForm.time,
                clientId: appointmentForm.clientId || undefined,
                clientName: appointmentForm.clientName?.trim() || undefined,
                clientPhone: appointmentForm.clientPhone?.trim() || undefined,
                vehicleId: appointmentForm.vehicleId || undefined,
                description: appointmentForm.description?.trim() || undefined,
                employeeId: appointmentForm.employeeId,
            });
            closeAppointmentModal();
            alert('Запись создана!');
        } catch (error: any) {
            alert('Ошибка при создании записи: ' + (error?.message || 'Неизвестная ошибка'));
        } finally {
            setIsSubmitting(false);
        }
    };

    const selectedDateLabel = selectedDate
        ? new Date(`${selectedDate}T00:00:00`).toLocaleDateString('ru-RU', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
          })
        : 'Выберите дату';

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-4xl font-black text-slate-900 dark:text-white">Календарь работ</h2>
                    <p className="text-slate-500 dark:text-slate-400">Планирование и отслеживание заказов</p>
                </div>
                <button
                    type="button"
                    onClick={() => openAppointmentModal(selectedDate || new Date().toISOString().split('T')[0])}
                    className="flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 font-semibold text-black transition hover:bg-cyan-400"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    Добавить запись
                </button>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                        <div className="mb-6 flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => changeMonth(-1)}
                                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                                </svg>
                            </button>
                            <h3 className="text-xl font-bold text-slate-900 capitalize dark:text-white">
                                {currentDate.toLocaleString('ru-RU', { month: 'long', year: 'numeric' })}
                            </h3>
                            <button
                                type="button"
                                onClick={() => changeMonth(1)}
                                className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                </svg>
                            </button>
                        </div>
                        <div className="mb-4 grid grid-cols-7 gap-1">
                            {['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(day => (
                                <div key={day} className="py-2 text-center text-sm font-semibold text-slate-600 dark:text-slate-400">
                                    {day}
                                </div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {days.map((day, index) => {
                                if (!day) {
                                    return <div key={`empty-${index}`} className="aspect-square" />;
                                }
                                const dateStr = day.toISOString().split('T')[0];
                                const isToday = dateStr === today;
                                const isSelected = dateStr === selectedDate;
                                const dayOrders = bookingsByDate[dateStr] || [];
                                const isPast = day < new Date(new Date().setHours(0, 0, 0, 0));
                                return (
                                    <div
                                        key={dateStr}
                                        onClick={() => handleDayClick(dateStr)}
                                        onDoubleClick={() => openAppointmentModal(dateStr)}
                                        className={`group relative aspect-square cursor-pointer rounded-xl border-2 p-2 transition ${
                                            isSelected
                                                ? 'border-cyan-500 bg-cyan-50 shadow-lg dark:bg-cyan-950/30'
                                                : isToday
                                                ? 'border-cyan-400 bg-cyan-50/50 dark:bg-cyan-950/20'
                                                : 'border-slate-200 hover:border-cyan-300 hover:bg-slate-50 dark:border-slate-700 dark:hover:border-cyan-700 dark:hover:bg-slate-800'
                                        } ${isPast ? 'opacity-60' : ''}`}
                                        title="Дважды кликните, чтобы добавить запись"
                                    >
                                        <div
                                            className={`mb-1 text-sm font-semibold ${
                                                isToday
                                                    ? 'text-cyan-600 dark:text-cyan-400'
                                                    : isSelected
                                                    ? 'text-cyan-700 dark:text-cyan-300'
                                                    : 'text-slate-700 dark:text-slate-300'
                                            }`}
                                        >
                                            {day.getDate()}
                                        </div>
                                        <div className="flex flex-col gap-0.5">
                                            {dayOrders.slice(0, 3).map(order => (
                                                <div
                                                    key={order.id}
                                                    className={`h-1.5 w-full rounded-full ${STATUS_COLORS[order.status] || 'bg-slate-400'}`}
                                                    onClick={event => {
                                                        event.stopPropagation();
                                                        onEditOrder(order);
                                                    }}
                                                    title={`${getVehicleInfo(order.vehicleId, vehicles)} — ${order.status}`}
                                                />
                                            ))}
                                            {dayOrders.length > 3 && (
                                                <div className="text-xs text-slate-500 dark:text-slate-400">
                                                    +{dayOrders.length - 3}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
                <div className="lg:col-span-1">
                    <div className="sticky top-6 rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50 p-6 shadow-lg dark:border-slate-800 dark:from-slate-900 dark:to-slate-950">
                        <h3 className="text-lg font-bold text-slate-900 dark:text-white">{selectedDateLabel}</h3>
                        <div className="mt-4 max-h-[600px] space-y-3 overflow-y-auto">
                            {selectedDate ? (
                                selectedDateOrders.length > 0 ? (
                                    selectedDateOrders.map(order => (
                                        <div
                                            key={order.id}
                                            onClick={() => onEditOrder(order)}
                                            className="cursor-pointer rounded-xl border border-slate-200 bg-white p-4 transition hover:border-cyan-500 hover:shadow-md dark:border-slate-700 dark:bg-slate-800 dark:hover:border-cyan-500"
                                        >
                                            <div className="mb-2 flex items-start justify-between">
                                                <span className={`rounded-lg px-2 py-1 text-xs font-bold ${getStatusClass(order.status)}`}>
                                                    {order.status}
                                                </span>
                                                {order.scheduledTime && (
                                                    <span className="text-xs text-slate-500 dark:text-slate-400">{order.scheduledTime}</span>
                                                )}
                                            </div>
                                            <p className="text-sm font-semibold text-slate-900 dark:text-white">
                                                {getVehicleInfo(order.vehicleId, vehicles)}
                                            </p>
                                            <p className="text-xs text-slate-600 dark:text-slate-400">{order.clientName}</p>
                                            <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{order.description}</p>
                                            <p className="mt-2 text-sm font-bold text-slate-700 dark:text-slate-300">
                                                {order.totalPrice.toLocaleString('ru-RU')} ₽
                                            </p>
                                        </div>
                                    ))
                                ) : (
                                    <div className="py-8 text-center text-slate-500 dark:text-slate-400">Нет заказов на эту дату</div>
                                )
                            ) : (
                                <div className="py-8 text-center text-slate-500 dark:text-slate-400">
                                    Кликните на дату для просмотра заказов
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#161b22]">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Добавить запись</h3>
                            <button
                                type="button"
                                onClick={closeAppointmentModal}
                                className="text-slate-500 transition hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                title="Закрыть"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Дата *</label>
                                    <input
                                        type="date"
                                        value={appointmentForm.date}
                                        onChange={event => setAppointmentForm(prev => ({ ...prev, date: event.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Время *</label>
                                    <input
                                        type="time"
                                        value={appointmentForm.time}
                                        onChange={event => setAppointmentForm(prev => ({ ...prev, time: event.target.value }))}
                                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Клиент</label>
                                <select
                                    value={appointmentForm.clientId}
                                    onChange={event => {
                                        const clientId = Number(event.target.value);
                                        const client = clients.find(c => c.id === clientId);
                                        setAppointmentForm(prev => ({
                                            ...prev,
                                            clientId,
                                            clientName: client?.name || '',
                                            clientPhone: client?.phone || '',
                                        }));
                                    }}
                                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    <option value={0}>Выберите клиента или введите нового</option>
                                    {clients.map(client => (
                                        <option key={client.id} value={client.id}>
                                            {client.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            {appointmentForm.clientId === 0 && (
                                <>
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                                            Имя нового клиента
                                        </label>
                                        <input
                                            type="text"
                                            value={appointmentForm.clientName}
                                            onChange={event => setAppointmentForm(prev => ({ ...prev, clientName: event.target.value }))}
                                            placeholder="Введите имя клиента"
                                            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                    <div>
                                        <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">
                                            Телефон клиента
                                        </label>
                                        <input
                                            type="tel"
                                            value={appointmentForm.clientPhone}
                                            onChange={event => setAppointmentForm(prev => ({ ...prev, clientPhone: event.target.value }))}
                                            placeholder="+7 (___) ___-__-__"
                                            className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                        />
                                    </div>
                                </>
                            )}
                            {appointmentForm.clientId > 0 && (
                                <div>
                                    <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Автомобиль</label>
                                    <select
                                        value={appointmentForm.vehicleId}
                                        onChange={event =>
                                            setAppointmentForm(prev => ({ ...prev, vehicleId: Number(event.target.value) }))
                                        }
                                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                    >
                                        <option value={0}>Выберите автомобиль</option>
                                        {vehicles
                                            .filter(vehicle => vehicle.ownerId === appointmentForm.clientId)
                                            .map(vehicle => (
                                                <option key={vehicle.id} value={vehicle.id}>
                                                    {vehicle.brand} {vehicle.model} ({vehicle.plate || vehicle.vin})
                                                </option>
                                            ))}
                                    </select>
                                </div>
                            )}
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Исполнитель</label>
                                <select
                                    value={appointmentForm.employeeId || ''}
                                    onChange={event =>
                                        setAppointmentForm(prev => ({
                                            ...prev,
                                            employeeId: event.target.value ? Number(event.target.value) : undefined,
                                        }))
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                >
                                    <option value="">Не назначен</option>
                                    {employees.map(employee => (
                                        <option key={employee.id} value={employee.id}>
                                            {employee.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="mb-2 block text-sm font-semibold text-slate-700 dark:text-slate-300">Описание</label>
                                <textarea
                                    rows={3}
                                    value={appointmentForm.description}
                                    onChange={event => setAppointmentForm(prev => ({ ...prev, description: event.target.value }))}
                                    placeholder="Описание работ или услуги"
                                    className="w-full rounded-lg border border-slate-300 bg-white p-3 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                                />
                            </div>
                            <div className="flex gap-3 pt-4">
                                <button
                                    type="button"
                                    onClick={handleCreateAppointmentLocal}
                                    disabled={isSubmitting}
                                    className="flex-1 rounded-lg bg-cyan-500 py-3 font-bold text-black transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {isSubmitting ? 'Создание...' : 'Создать запись'}
                                </button>
                                <button
                                    type="button"
                                    onClick={closeAppointmentModal}
                                    className="flex-1 rounded-lg bg-slate-200 py-3 font-bold text-slate-900 transition hover:bg-slate-300 dark:bg-slate-700 dark:text-white dark:hover:bg-slate-600"
                                >
                                    Отмена
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

