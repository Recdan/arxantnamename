import React, { useState } from 'react';
import { User, WorkOrder, Vehicle } from '../../types';
import { LogoutIcon } from '../Icons';
import { ClientWorkOrderDetail } from './ClientWorkOrderDetail';
import { logger } from '../../services/Logger';

export const ClientDashboard = React.memo(({ user, workOrders, vehicles, users, onLogout }: { user: User; workOrders: WorkOrder[]; vehicles: Vehicle[]; users: User[]; onLogout: () => void; }) => {
    const userWorkOrders = workOrders.filter(b => b.clientId === user.id);
    const [selectedOrder, setSelectedOrder] = useState<WorkOrder | null>(null);
    
    const getStatusClass = (status: WorkOrder['status']) => {
        switch (status) {
            case 'Новая': return 'bg-blue-500/20 text-blue-300';
            case 'В работе': return 'bg-cyan-500/20 text-cyan-300';
            case 'Ожидает запчастей': return 'bg-amber-500/20 text-amber-300';
            case 'Готов к выдаче': return 'bg-yellow-500/20 text-yellow-300';
            case 'Завершено': return 'bg-green-500/20 text-green-300';
            case 'Не оплачен': return 'bg-orange-500/20 text-orange-300';
            default: return 'bg-slate-700 text-slate-300';
        }
    };

    const getVehicle = (vehicleId: number) => {
        return vehicles.find(v => v.id === vehicleId) || null;
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('ru-RU', { year: 'numeric', month: 'short', day: 'numeric' });
    };

    const formatPrice = (price: number) => {
        return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 }).format(price);
    };

    return (
        <div className="min-h-screen bg-black text-white p-8">
            <div className="container mx-auto">
                <header className="flex justify-between items-center mb-10">
                    <div>
                        <h1 className="text-3xl font-bold">Личный кабинет</h1>
                        <p className="text-slate-400">Добро пожаловать, {user.name}!</p>
                    </div>
                    <button type="button" onClick={onLogout} className="flex items-center space-x-2 text-slate-400 hover:text-cyan-400 transition">
                        <LogoutIcon className="h-6 w-6" />
                        <span>Выйти</span>
                    </button>
                </header>
                <main>
                    <h2 className="text-2xl font-semibold mb-6">Ваши <span className="text-cyan-400">заказы</span></h2>
                    <div className="space-y-4">
                        {userWorkOrders.length > 0 ? userWorkOrders
                            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                            .map(order => {
                                const vehicle = getVehicle(order.vehicleId);
                                const servicesCount = order.services.length;
                                const partsCount = order.parts.length;
                                
                                return (
                                    <div 
                                        key={order.id} 
                                        onClick={() => setSelectedOrder(order)}
                                        className="bg-slate-900/70 border border-slate-700 rounded-lg p-6 hover:border-cyan-500/50 cursor-pointer transition-all duration-200 hover:shadow-lg hover:shadow-cyan-500/10"
                                    >
                                        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                                <div className="md:col-span-2">
                                                <div className="flex items-center gap-3 mb-2">
                                                    <span className="font-bold text-lg text-cyan-400">№{order.orderNumber}</span>
                                                    <span className={`text-xs font-semibold py-1 px-3 rounded-full whitespace-nowrap ${getStatusClass(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                </div>
                                                {vehicle && (
                                                    <p className="text-slate-300 text-sm mb-1">
                                                        {vehicle.brand} {vehicle.model} {vehicle.year}
                                                        {vehicle.plate && ` • ${vehicle.plate}`}
                                                    </p>
                                                )}
                                                <p className="text-slate-400 text-sm">{order.description || 'Без описания'}</p>
                                </div>
                                            <div className="text-sm">
                                                <div className="text-slate-500 mb-1">Дата</div>
                                                <div className="text-slate-300 font-medium">{formatDate(order.createdAt)}</div>
                            </div>
                                            <div className="text-sm">
                                                <div className="text-slate-500 mb-1">Работы/Запчасти</div>
                                                <div className="text-slate-300 font-medium">
                                                    {servicesCount} работ{servicesCount > 0 && partsCount > 0 ? ', ' : ''}
                                                    {partsCount > 0 && `${partsCount} запчастей`}
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <div className="text-slate-500 text-sm mb-1">Стоимость</div>
                                                <div className="text-cyan-400 font-bold text-lg">{formatPrice(order.totalPrice || 0)}</div>
                                            </div>
                                        </div>
                                        {vehicle && vehicle.mileage !== undefined && vehicle.mileage > 0 && (
                                            <div className="mt-3 pt-3 border-t border-slate-700 text-xs text-slate-500">
                                                Пробег: {vehicle.mileage.toLocaleString('ru-RU')} км
                                            </div>
                                        )}
                                    </div>
                                );
                            }) : (
                            <p className="text-slate-500 text-center py-10">У вас пока нет записей на сервис.</p>
                        )}
                    </div>
                </main>
            </div>
            <ClientWorkOrderDetail 
                order={selectedOrder} 
                vehicle={selectedOrder ? getVehicle(selectedOrder.vehicleId) : null} 
                onClose={() => setSelectedOrder(null)}
                users={users}
            />
        </div>
    );
});

ClientDashboard.displayName = 'ClientDashboard';

// --- КОМПОНЕНТЫ АДМИН-ПАНЕЛИ ---
const BarChart = ({ data, title, formatValue = (v: number) => v.toLocaleString('ru-RU') }: { data: { label: string, value: number }[], title: string, formatValue?: (value: number) => string }) => {
    const chartHeight = 300;
    const yAxisWidth = 60;
    const xAxisHeight = 40;
    const chartWidth = data.length * 60; // Dynamic width
    const maxValue = Math.max(...data.map(d => d.value), 0);

    return (
        <div className="bg-white dark:bg-[#161b22] border border-slate-200 dark:border-[#30363d] p-6 rounded-lg">
            <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-4">{title}</h3>
            <div className="overflow-x-auto">
                <svg viewBox={`0 -10 ${chartWidth + yAxisWidth} ${chartHeight + xAxisHeight}`} className="min-w-[400px]">
                    {/* Y-axis labels */}
                    {[...Array(5)].map((_, i) => {
                        const value = (maxValue / 4) * (4 - i);
                        const y = (chartHeight / 4) * i;
                        return (
                            <g key={i}>
                                <text x={yAxisWidth - 10} y={y} textAnchor="end" dominantBaseline="middle" className="text-xs fill-slate-500 dark:fill-slate-400">
                                    {formatValue(value)}
                                </text>
                                <line x1={yAxisWidth} y1={y} x2={chartWidth + yAxisWidth} y2={y} className="stroke-slate-200 dark:stroke-slate-700/50" strokeDasharray="2,3" />
                            </g>
                        );
                    })}
                    
                    {data.map((item, index) => {
                        const barHeight = item.value > 0 ? (item.value / maxValue) * chartHeight : 0;
                        const x = yAxisWidth + index * 60;
                        const y = chartHeight - barHeight;
                        
                        return (
                            <g key={item.label} className="group">
                                <rect
                                    x={x + 10}
                                    y={y}
                                    width={40}
                                    height={barHeight}
                                    className="fill-cyan-500 group-hover:fill-cyan-400 transition-colors"
                                    rx="2"
                                />
                                <text
                                    x={x + 30}
                                    y={chartHeight + 20}
                                    textAnchor="middle"
                                    className="text-xs fill-slate-500 dark:fill-slate-400 font-medium"
                                >
                                    {item.label}
                                </text>
                                <text
                                    x={x + 30}
                                    y={y - 8}
                                    textAnchor="middle"
                                    className="text-sm font-bold fill-slate-700 dark:fill-slate-200 opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    {formatValue(item.value)}
                                </text>
                            </g>
                        );
                    })}
                </svg>
            </div>
        </div>
    );
};


// --- Модальные окна CRUD ---
const InventoryModal = ({ isOpen, onClose, onSave, item }: { isOpen: boolean; onClose: () => void; onSave: (item: InventoryItem) => void; item: InventoryItem | null; }) => {
  const [formData, setFormData] = useState<Omit<InventoryItem, 'id'>>({ 
    name: '', 
    sku: '', 
    quantity: 0, 
    price: 0, 
    costPrice: 0, // Всегда требуется для расчета прибыли
    isExistingStock: false, // false = новый товар (себестоимость считается расходом), true = старый товар (себестоимость не считается расходом)
    markupType: 'percent',
    markupValue: 0,
    minQuantity: 10, 
    unit: 'шт.' 
  });

  useEffect(() => {
    if (item) {
      setFormData({ 
        name: item.name, 
        sku: item.sku, 
        quantity: item.quantity, 
        price: item.price, 
        costPrice: item.costPrice || 0, // Всегда требуется для расчета прибыли
        isExistingStock: item.isExistingStock || false, // Старый товар или новый
        markupType: item.markupType || 'percent',
        markupValue: item.markupValue || 0,
        minQuantity: item.minQuantity, 
        unit: item.unit 
      });
    } else {
      setFormData({ 
        name: '', 
        sku: '', 
        quantity: 0, 
        price: 0, 
        costPrice: 0, // Всегда требуется для расчета прибыли
        isExistingStock: false, // По умолчанию новый товар
        markupType: 'percent',
        markupValue: 0,
        minQuantity: 10, 
        unit: 'шт.' 
      });
    }
  }, [item, isOpen]);

  // Автоматический расчет цены продажи на основе себестоимости и наценки
  // Если себестоимость не указана, цена продажи может быть указана вручную
  useEffect(() => {
    if (formData.costPrice && formData.markupValue && formData.markupType) {
      let calculatedPrice = formData.costPrice;
      
      if (formData.markupType === 'percent') {
        // Процентная наценка: себестоимость * (1 + процент/100)
        // Пример: 1000 * (1 + 40/100) = 1000 * 1.4 = 1400
        calculatedPrice = formData.costPrice * (1 + formData.markupValue / 100);
      } else {
        // Фиксированная наценка: себестоимость + наценка
        calculatedPrice = formData.costPrice + formData.markupValue;
      }
      
      setFormData(prev => ({ ...prev, price: Math.round(calculatedPrice * 100) / 100 }));
    }
    // Если нет себестоимости или наценки, цена продажи остается как есть (может быть указана вручную)
  }, [formData.costPrice, formData.markupValue, formData.markupType]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else if (type === 'number') {
      setFormData(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Для новых элементов НЕ передаем id - сервер сгенерирует его автоматически
    const dataToSave = { ...formData };
    if (!item?.id) {
      delete (dataToSave as any).id;
    }
    onSave(dataToSave);
    onClose();
  };
  
  const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать товар' : 'Добавить товар'}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Наименование" required className={inputClasses} />
        <input type="text" name="sku" value={formData.sku} onChange={handleChange} placeholder="Артикул (SKU)" required className={inputClasses} />
        
        {/* Себестоимость и наценка */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Ценообразование</h3>
          <div className="space-y-3">
            {/* Чекбокс для указания типа товара */}
            <div className="flex items-center">
              <input
                type="checkbox"
                name="isExistingStock"
                checked={formData.isExistingStock || false}
                onChange={handleChange}
                className="w-5 h-5 text-cyan-500 border-slate-300 rounded focus:ring-cyan-500 focus:ring-2 dark:bg-slate-700 dark:border-slate-600"
              />
              <label className="ml-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                Старый товар (себестоимость не считается расходом)
              </label>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 bg-blue-50 dark:bg-blue-950/20 p-2 rounded">
              {formData.isExistingStock 
                ? 'Для старых товаров себестоимость указывается только для расчета прибыли, но не считается расходом предприятия.'
                : 'Для новых товаров себестоимость считается расходом при пополнении склада.'}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Себестоимость (цена закупа, ₽) *
              </label>
              <input 
                type="number" 
                step="0.01" 
                name="costPrice" 
                value={formData.costPrice || ''} 
                onChange={handleChange} 
                placeholder="0.00" 
                required
                className={inputClasses}
              />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Всегда требуется для расчета прибыли предприятия
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Тип наценки</label>
                <select name="markupType" value={formData.markupType || 'percent'} onChange={handleChange} className={inputClasses}>
                  <option value="percent">Процент (%)</option>
                  <option value="fixed">Фиксированная сумма (₽)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {formData.markupType === 'percent' ? 'Наценка (%)' : 'Наценка (₽)'}
                </label>
                <input 
                  type="number" 
                  step="0.01" 
                  name="markupValue" 
                  value={formData.markupValue || ''} 
                  onChange={handleChange} 
                  placeholder="0" 
                  className={inputClasses}
                />
              </div>
            </div>
            
            <div className="bg-cyan-50 dark:bg-cyan-950/20 p-3 rounded border border-cyan-200 dark:border-cyan-900">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Цена продажи:</span>
                <span className="text-lg font-bold text-cyan-600 dark:text-cyan-400">
                  {formData.price.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                </span>
              </div>
              {formData.costPrice && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Прибыль: {(formData.price - formData.costPrice).toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                  {formData.isExistingStock && (
                    <span className="ml-2 text-blue-600 dark:text-blue-400">
                      (себестоимость не считается расходом)
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <input type="number" name="quantity" value={formData.quantity} onChange={handleChange} placeholder="Количество" required className={inputClasses} />
            <input 
              type="number" 
              step="0.01" 
              name="price" 
              value={formData.price} 
              onChange={handleChange} 
              placeholder="Цена продажи" 
              required 
              className={`${inputClasses} ${formData.costPrice ? 'bg-slate-200 dark:bg-slate-700 cursor-not-allowed' : ''}`} 
              readOnly={!!formData.costPrice} 
              title={formData.costPrice ? "Рассчитывается автоматически на основе себестоимости и наценки" : "Укажите цену продажи вручную (для старых запасов)"} 
            />
            <input type="number" name="minQuantity" value={formData.minQuantity} onChange={handleChange} placeholder="Мин. остаток" required className={inputClasses} />
            <select name="unit" value={formData.unit} onChange={handleChange} className={inputClasses}>
                <option value="шт.">шт.</option>
                <option value="л.">л.</option>
                <option value="кг.">кг.</option>
            </select>
        </div>
        <div className="flex justify-end gap-4 pt-4">
          <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
          <button type="submit" className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
        </div>
      </form>
    </Modal>
  );
};

const UserModal = ({ isOpen, onClose, onSave, user, roles, defaultRole }: { isOpen: boolean; onClose: () => void; onSave: (user: User) => void; user: User | null, roles: UserRole[], defaultRole?: UserRole }) => {
    const emptyForm = { name: '', email: '', role: defaultRole || 'client', password: '', position: 'Мастер' as const, address: '', phone: '', discountCard: undefined };
    const [formData, setFormData] = useState<Omit<User, 'id'>>(emptyForm);

    useEffect(() => {
        if (user) {
            setFormData({ name: user.name, email: user.email, role: user.role, password: '', position: user.position || 'Мастер', address: user.address || '', phone: user.phone || '', discountCard: user.discountCard });
        } else {
            setFormData(emptyForm);
        }
    }, [user, isOpen, defaultRole]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        // Для discountCard используем parseFloat, так как это может быть дробное число
        if (name === 'discountCard') {
            setFormData(prev => ({ ...prev, [name]: value === '' ? undefined : parseFloat(value) || 0 }));
        } else {
        setFormData(prev => ({ ...prev, [name]: type === 'number' ? parseInt(value) || 0 : value }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Для новых пользователей НЕ передаем id - сервер сгенерирует
        if (user?.id) {
            onSave({ ...formData, id: user.id });
        } else {
            // Создание нового пользователя - убираем id если он временный (большой)
            const userData = { ...formData };
            if (userData.id && userData.id > 1000000) {
                delete userData.id;
            }
            onSave(userData);
        }
        onClose();
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={user ? 'Редактировать пользователя' : 'Добавить пользователя'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Имя / Название компании" required className={inputClasses} />
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email" required className={inputClasses} />
                <input type="password" name="password" value={formData.password || ''} onChange={handleChange} placeholder={user ? "Новый пароль (оставьте пустым чтобы не менять)" : "Пароль"} required={!user} className={inputClasses} />
                 <input type="text" name="address" value={formData.address} onChange={handleChange} placeholder="Адрес" className={inputClasses} />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Телефон" className={inputClasses} />
                <select name="role" value={formData.role} onChange={handleChange} className={inputClasses}>
                    {roles.map(role => <option key={role} value={role}>{role}</option>)}
                </select>

                {formData.role === 'employee' && (
                        <select name="position" value={formData.position} onChange={handleChange} className={inputClasses}>
                             { (['Начальник', 'Мастер', 'Мойщик', 'Автоэлектрик', 'Менеджер'] as const).map(p => <option key={p} value={p}>{p}</option>) }
                        </select>
                )}

                {formData.role === 'client' && (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Дисконтная карта (скидка %)
                        </label>
                        <input
                            type="number"
                            name="discountCard"
                            min="0"
                            max="100"
                            step="0.01"
                            value={formData.discountCard || ''}
                            onChange={handleChange}
                            placeholder="0"
                            className={inputClasses}
                        />
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Постоянная скидка клиента, которая будет применяться ко всем услугам и товарам в заказ-нарядах
                        </p>
                        </div>
                )}

                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const VehicleModal = ({ isOpen, onClose, onSave, item, clients, carData, setCarData }: { 
    isOpen: boolean; 
    onClose: () => void; 
    onSave: (item: Vehicle) => void; 
    item: Vehicle | null; 
    clients: User[];
    carData: { [key: string]: string[] };
    setCarData: (data: { [key: string]: string[] } | ((prev: { [key: string]: string[] }) => { [key: string]: string[] })) => void;
}) => {
    const emptyForm: Omit<Vehicle, 'id'> = { ownerId: 0, brand: '', model: '', year: new Date().getFullYear(), vin: '', plate: '', mileage: 0, engineNo: '', bodyNo: '', color: '', vehicleType: '' };
    const [formData, setFormData] = useState<Omit<Vehicle, 'id'>>(emptyForm);
    const [models, setModels] = useState<string[]>([]);
    const [isCustomBrand, setIsCustomBrand] = useState(false);
    const [isCustomModel, setIsCustomModel] = useState(false);
    const [customBrand, setCustomBrand] = useState('');
    const [customModel, setCustomModel] = useState('');

    useEffect(() => {
        if (item) {
            setFormData({ ...item });
            // Проверяем, есть ли марка в списке
            if (item.brand && !carData[item.brand]) {
                setIsCustomBrand(true);
                setCustomBrand(item.brand);
            } else {
                setIsCustomBrand(false);
            }
            // Проверяем, есть ли модель в списке
            if (item.model && item.brand && (!carData[item.brand] || !carData[item.brand].includes(item.model))) {
                setIsCustomModel(true);
                setCustomModel(item.model);
            } else {
                setIsCustomModel(false);
            }
        } else {
            setFormData(emptyForm);
            setIsCustomBrand(false);
            setIsCustomModel(false);
            setCustomBrand('');
            setCustomModel('');
        }
    }, [item, isOpen, carData]);

    useEffect(() => {
        if (formData.brand && carData[formData.brand]) {
            setModels(carData[formData.brand]);
        } else {
            setModels([]);
        }
    }, [formData.brand, carData]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        
        // Поля, которые должны быть числами
        const numericFields = ['ownerId', 'year', 'mileage'];
        let processedValue: string | number = value;
        
        if (type === 'number' || numericFields.includes(name)) {
            processedValue = parseInt(value) || 0;
        }
        
        const newFormData = { ...formData, [name]: processedValue };
        if (name === 'brand') {
            newFormData.model = '';
            setIsCustomModel(false);
            setCustomModel('');
        }
        setFormData(newFormData);
    };

    const handleBrandSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === '__custom__') {
            setIsCustomBrand(true);
            setCustomBrand('');
            setFormData({ ...formData, brand: '', model: '' });
        } else {
            setIsCustomBrand(false);
            handleChange(e);
        }
    };

    const handleCustomBrandChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setCustomBrand(value);
        setFormData({ ...formData, brand: value, model: '' });
        setIsCustomModel(false);
        setCustomModel('');
    };

    const handleModelSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const value = e.target.value;
        if (value === '__custom__') {
            setIsCustomModel(true);
            setCustomModel('');
            setFormData({ ...formData, model: '' });
        } else {
            setIsCustomModel(false);
            handleChange(e);
        }
    };

    const handleCustomModelChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setCustomModel(value);
        setFormData({ ...formData, model: value });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Проверка и преобразование ownerId в число
        const ownerIdNum = typeof formData.ownerId === 'string' ? parseInt(formData.ownerId) : formData.ownerId;
        
        if(!ownerIdNum || ownerIdNum === 0) {
            alert('Пожалуйста, выберите владельца');
            return;
        }

        // Определяем финальные значения марки и модели
        const finalBrand = isCustomBrand ? customBrand.trim() : formData.brand;
        const finalModel = isCustomModel ? customModel.trim() : formData.model;

        if (!finalBrand) {
            alert('Пожалуйста, укажите марку');
            return;
        }

        if (!finalModel) {
            alert('Пожалуйста, укажите модель');
            return;
        }

        // Сохраняем новую марку в carData, если её там нет
        if (isCustomBrand && finalBrand && !carData[finalBrand]) {
            setCarData(prev => ({
                ...prev,
                [finalBrand]: []
            }));
        }

        // Сохраняем новую модель в carData, если её там нет
        if (finalBrand && finalModel) {
            setCarData(prev => {
                const updated = { ...prev };
                if (!updated[finalBrand]) {
                    updated[finalBrand] = [];
                }
                if (!updated[finalBrand].includes(finalModel)) {
                    updated[finalBrand] = [...updated[finalBrand], finalModel].sort();
                }
                return updated;
            });
        }
        
        // Убеждаемся, что все числовые поля правильно преобразованы
        // Для новых автомобилей НЕ передаем id - сервер сгенерирует
        const vehicleData: Vehicle = {
            ...formData,
            id: item?.id || 0, // 0 будет означать новый автомобиль
            ownerId: ownerIdNum,
            brand: finalBrand,
            model: finalModel,
            year: typeof formData.year === 'string' ? parseInt(formData.year) || new Date().getFullYear() : formData.year,
            mileage: typeof formData.mileage === 'string' ? parseInt(formData.mileage) || 0 : (formData.mileage || 0)
        };
        
        // Если это новый автомобиль (id = 0 или временный), убираем id
        if (!item?.id || vehicleData.id === 0 || vehicleData.id > 1000000) {
            delete (vehicleData as any).id;
        }
        
        onSave(vehicleData);
        onClose();
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать автомобиль' : 'Добавить автомобиль'} size="2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                 <select name="ownerId" value={formData.ownerId} onChange={handleChange} required className={inputClasses}>
                    <option value={0}>Выберите владельца</option>
                    {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        {!isCustomBrand ? (
                            <select name="brand" value={formData.brand} onChange={handleBrandSelectChange} required className={inputClasses}>
                        <option value="">Выберите марку</option>
                        {Object.keys(carData).sort().map(b => <option key={b} value={b}>{b}</option>)}
                                <option value="__custom__">+ Ввести вручную</option>
                    </select>
                        ) : (
                            <div className="space-y-2">
                                <input 
                                    type="text" 
                                    value={customBrand} 
                                    onChange={handleCustomBrandChange} 
                                    placeholder="Введите марку" 
                                    required 
                                    className={inputClasses}
                                />
                                <button 
                                    type="button"
                                    onClick={() => {
                                        setIsCustomBrand(false);
                                        setCustomBrand('');
                                        setFormData({ ...formData, brand: '', model: '' });
                                    }}
                                    className="text-xs text-cyan-500 hover:text-cyan-400"
                                >
                                    Выбрать из списка
                                </button>
                            </div>
                        )}
                    </div>
                    <div>
                        {!isCustomModel ? (
                            <select 
                                name="model" 
                                value={formData.model} 
                                onChange={handleModelSelectChange} 
                                required 
                                disabled={!formData.brand} 
                                className={inputClasses}
                            >
                        <option value="">Выберите модель</option>
                        {models.sort().map(m => <option key={m} value={m}>{m}</option>)}
                                {formData.brand && <option value="__custom__">+ Ввести вручную</option>}
                    </select>
                        ) : (
                            <div className="space-y-2">
                                <input 
                                    type="text" 
                                    value={customModel} 
                                    onChange={handleCustomModelChange} 
                                    placeholder="Введите модель" 
                                    required 
                                    className={inputClasses}
                                />
                                <button 
                                    type="button"
                                    onClick={() => {
                                        setIsCustomModel(false);
                                        setCustomModel('');
                                        setFormData({ ...formData, model: '' });
                                    }}
                                    className="text-xs text-cyan-500 hover:text-cyan-400"
                                >
                                    Выбрать из списка
                                </button>
                            </div>
                        )}
                    </div>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <input type="number" name="year" value={formData.year} onChange={handleChange} placeholder="Год" required className={inputClasses} />
                    <input type="number" name="mileage" value={formData.mileage} onChange={handleChange} placeholder="Пробег" className={inputClasses} />
                    <input type="text" name="plate" value={formData.plate} onChange={handleChange} placeholder="Гос. номер" className={inputClasses} />
                     <input type="text" name="color" value={formData.color} onChange={handleChange} placeholder="Цвет" className={inputClasses} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <input type="text" name="vin" value={formData.vin} onChange={handleChange} placeholder="VIN" className={inputClasses} />
                    <input type="text" name="bodyNo" value={formData.bodyNo} onChange={handleChange} placeholder="Кузов №" className={inputClasses} />
                </div>
                 <div className="grid grid-cols-2 gap-4">
                    <input type="text" name="engineNo" value={formData.engineNo} onChange={handleChange} placeholder="Двигатель №" className={inputClasses} />
                    <input type="text" name="vehicleType" value={formData.vehicleType} onChange={handleChange} placeholder="Тип" className={inputClasses} />
                </div>
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const ReviewModal = ({ isOpen, onClose, onSave, item }: { isOpen: boolean; onClose: () => void; onSave: (item: Review) => void; item: Review | null; }) => {
    const [formData, setFormData] = useState<Omit<Review, 'id'>>({ 
        name: '', 
        rating: 5,
        text: '', 
        date: new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }),
        service: '',
        isPublished: true
    });

    useEffect(() => {
        if (item) {
            setFormData({ 
                name: item.name, 
                rating: item.rating,
                text: item.text, 
                date: item.date,
                service: item.service || '',
                isPublished: item.isPublished
            });
        } else {
            const today = new Date();
            const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
            const formattedDate = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
            setFormData({ 
                name: '', 
                rating: 5,
                text: '', 
                date: formattedDate,
                service: '',
                isPublished: true
            });
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        if (name === 'rating') {
            const rating = parseInt(value, 10);
            if (rating >= 1 && rating <= 5) {
                setFormData(prev => ({ ...prev, [name]: rating }));
            }
        } else if (name === 'isPublished') {
            setFormData(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (!formData.name || !formData.text || !formData.date) {
            alert('Заполните все обязательные поля');
            return;
        }
        
        const dataToSave: Review = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (dataToSave as any).id;
        }
        onSave(dataToSave);
    };

    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";
    const textareaClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 min-h-[100px]";

    const StarIcon = ({ filled, onClick }: { filled: boolean; onClick?: () => void }) => (
        <svg 
            className={`w-6 h-6 cursor-pointer transition-colors ${filled ? 'text-yellow-400' : 'text-slate-400'}`} 
            fill="currentColor" 
            viewBox="0 0 20 20"
            onClick={onClick}
        >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
    );

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать отзыв' : 'Добавить отзыв'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Имя клиента *
                    </label>
                    <input 
                        type="text" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleChange} 
                        placeholder="Имя клиента" 
                        required 
                        className={inputClasses} 
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Рейтинг *
                    </label>
                    <div className="flex gap-2 items-center">
                        {[1, 2, 3, 4, 5].map(star => (
                            <StarIcon 
                                key={star}
                                filled={star <= formData.rating}
                                onClick={() => setFormData(prev => ({ ...prev, rating: star }))}
                            />
                        ))}
                        <span className="ml-2 text-slate-600 dark:text-slate-400 text-sm">
                            {formData.rating} из 5
                        </span>
                    </div>
                    <input 
                        type="range" 
                        name="rating" 
                        min="1" 
                        max="5" 
                        value={formData.rating} 
                        onChange={handleChange} 
                        className="w-full mt-2"
                    />
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Текст отзыва *
                    </label>
                    <textarea 
                        name="text" 
                        value={formData.text} 
                        onChange={handleChange} 
                        placeholder="Текст отзыва" 
                        required 
                        className={textareaClasses}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Дата *
                        </label>
                        <input 
                            type="text" 
                            name="date" 
                            value={formData.date} 
                            onChange={handleChange} 
                            placeholder="9 ноября 2024" 
                            required 
                            className={inputClasses} 
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Услуга
                        </label>
                        <input 
                            type="text" 
                            name="service" 
                            value={formData.service} 
                            onChange={handleChange} 
                            placeholder="Диагностика" 
                            className={inputClasses} 
                        />
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <input 
                        type="checkbox" 
                        name="isPublished" 
                        checked={formData.isPublished} 
                        onChange={handleChange}
                        className="w-4 h-4 text-cyan-500 border-slate-300 rounded focus:ring-cyan-500"
                    />
                    <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                        Опубликовать на сайте
                    </label>
                </div>

                <div className="flex gap-3 pt-4">
                    <button 
                        type="submit" 
                        className="flex-1 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        {item ? 'Сохранить' : 'Добавить'}
                    </button>
                    <button 
                        type="button" 
                        onClick={onClose}
                        className="flex-1 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-300 font-bold py-2 px-4 rounded-md transition-colors"
                    >
                        Отмена
                    </button>
                </div>
            </form>
        </Modal>
    );
};

const ServiceModal = ({ isOpen, onClose, onSave, item }: { isOpen: boolean; onClose: () => void; onSave: (item: Service) => void; item: Service | null; }) => {
    const [formData, setFormData] = useState<Omit<Service, 'id'>>({ 
        name: '', 
        pricingType: 'fixed',
        price: 0, 
        standardHours: undefined,
        category: '', 
        code: '' 
    });

    useEffect(() => {
        if (item) {
            setFormData({ 
                name: item.name, 
                pricingType: item.pricingType || 'fixed',
                price: item.price, 
                standardHours: item.standardHours,
                category: item.category, 
                code: item.code || '' 
            });
        } else {
            setFormData({ 
                name: '', 
                pricingType: 'fixed',
                price: 0, 
                standardHours: undefined,
                category: 'Общие работы', 
                code: '' 
            });
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value, type } = e.target;
        if (name === 'pricingType') {
            setFormData(prev => ({ 
                ...prev, 
                [name]: value as 'fixed' | 'standardHours',
                // Сбрасываем значения при смене типа
                price: value === 'fixed' ? prev.price || 0 : undefined,
                standardHours: value === 'standardHours' ? prev.standardHours || undefined : undefined
            }));
        } else if (name === 'standardHours') {
            // Для норма-часа разрешаем ввод "0." и дробных значений
            if (value === '' || value === '.') {
                setFormData(prev => ({ ...prev, [name]: undefined }));
            } else {
                const numValue = parseFloat(value);
                if (!isNaN(numValue) && numValue >= 0) {
                    setFormData(prev => ({ ...prev, [name]: numValue }));
                } else if (value.startsWith('0.') || value === '0') {
                    // Разрешаем ввод "0." и "0" для ввода значений типа 0.1
                    setFormData(prev => ({ ...prev, [name]: value === '0' ? 0 : undefined }));
                }
            }
        } else {
            setFormData(prev => ({ 
                ...prev, 
                [name]: type === 'number' ? (value === '' ? undefined : parseFloat(value) || 0) : value 
            }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        // Валидация в зависимости от типа ценообразования
        if (formData.pricingType === 'fixed' && (!formData.price || formData.price <= 0)) {
            alert('Укажите фиксированную цену');
            return;
        }
        
        if (formData.pricingType === 'standardHours' && (!formData.standardHours || formData.standardHours < 0.1)) {
            alert('Укажите норма-час (минимум 0.1 часа)');
            return;
        }
        
        // Для новых элементов НЕ передаем id - сервер сгенерирует его автоматически
        const dataToSave: Service = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (dataToSave as any).id;
        }
        onSave(dataToSave);
        onClose();
    };
  
  const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать услугу' : 'Добавить услугу'}>
            <form onSubmit={handleSubmit} className="space-y-4">
                <input 
                    type="text" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleChange} 
                    placeholder="Наименование услуги" 
                    required 
                    className={inputClasses} 
                />
                <div className="grid grid-cols-2 gap-4">
                    <input 
                        type="text" 
                        name="category" 
                        value={formData.category} 
                        onChange={handleChange} 
                        placeholder="Категория" 
                        required 
                        className={inputClasses} 
                    />
                    <input 
                        type="text" 
                        name="code" 
                        value={formData.code} 
                        onChange={handleChange} 
                        placeholder="Код работы" 
                        className={inputClasses} 
                    />
                </div>
                
                {/* Выбор типа ценообразования */}
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Тип ценообразования
                    </label>
                    <select
                        name="pricingType"
                        value={formData.pricingType}
                        onChange={handleChange}
                        className={inputClasses}
                        required
                    >
                        <option value="fixed">Фиксированная стоимость</option>
                        <option value="standardHours">Норма-час</option>
                    </select>
                </div>

                {/* Поля в зависимости от типа */}
                {formData.pricingType === 'fixed' ? (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Фиксированная цена (₽)
                        </label>
                        <input 
                            type="number" 
                            step="0.01" 
                            name="price" 
                            value={formData.price || ''} 
                            onChange={handleChange} 
                            placeholder="Цена услуги" 
                            required 
                            className={inputClasses} 
                        />
                    </div>
                ) : (
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                            Норма-час (часов)
                        </label>
                        <input 
                            type="text" 
                            inputMode="decimal"
                            pattern="[0-9]*\.?[0-9]*"
                            name="standardHours" 
                            value={formData.standardHours !== undefined ? formData.standardHours.toString() : ''} 
                            onChange={handleChange} 
                            placeholder="Количество норма-часов (мин. 0.1)" 
                            required 
                            className={inputClasses} 
                        />
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Цена услуги будет рассчитываться на основе норма-часа и ставки сотрудника. Минимальное значение: 0.1 часа
                        </p>
                    </div>
                )}
                
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const CarWashModal = ({ isOpen, onClose, onSave, item, clients, vehicles, employees, getNextOrderNumber }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (order: CarWashOrder) => void;
    item: CarWashOrder | null;
    clients: User[];
    vehicles: Vehicle[];
    employees: User[];
    getNextOrderNumber: () => string;
}) => {
    const emptyOrder: Omit<CarWashOrder, 'id'> = {
        orderNumber: getNextOrderNumber(),
        clientId: undefined,
        clientName: '',
        vehicleId: undefined,
        serviceType: 'Комплекс',
        price: 0,
        status: 'Записано',
        employeeId: undefined,
        managerId: undefined,
        createdAt: new Date().toISOString().split('T')[0],
        scheduledDate: undefined,
        scheduledTime: undefined,
        description: ''
    };
    
    const [formData, setFormData] = useState<Omit<CarWashOrder, 'id'>>(emptyOrder);
    const [clientVehicles, setClientVehicles] = useState<Vehicle[]>([]);
    
    const washServiceTypes = ['Комплекс', 'Стандарт', 'Экспресс', 'Детейлинг', 'Химчистка', 'Полировка'];
    const defaultPrices: { [key: string]: number } = {
        'Комплекс': 10000,
        'Стандарт': 5000,
        'Экспресс': 2000,
        'Детейлинг': 15000,
        'Химчистка': 8000,
        'Полировка': 12000
    };
    
    useEffect(() => {
        if (item) {
            const clientName = clients.find(c => c.id === item.clientId)?.name || '';
            setFormData({ ...item, clientName });
        } else {
            setFormData({ 
                ...emptyOrder, 
                orderNumber: getNextOrderNumber(),
                createdAt: new Date().toISOString().split('T')[0]
            });
        }
    }, [item, isOpen, getNextOrderNumber]);
    
    useEffect(() => {
        if (formData.clientId) {
            setClientVehicles(vehicles.filter(v => v.ownerId === formData.clientId));
        } else {
            setClientVehicles([]);
        }
    }, [formData.clientId, vehicles]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        let parsedValue: any = value;
        
        if (['clientId', 'vehicleId', 'employeeId', 'managerId', 'price'].includes(name)) {
            if (value === '' || value === '0') {
                parsedValue = undefined;
            } else {
                parsedValue = parseInt(value);
                if (isNaN(parsedValue)) parsedValue = undefined;
            }
        }
        
        const newFormData = { ...formData, [name]: parsedValue };
        
        if (name === 'clientId') {
            if (!parsedValue) {
                newFormData.vehicleId = undefined;
                newFormData.clientName = '';
            } else {
                newFormData.vehicleId = undefined;
                newFormData.clientName = clients.find(c => c.id === parsedValue)?.name || '';
            }
        }
        
        if (name === 'serviceType') {
            newFormData.price = defaultPrices[value] || 0;
        }
        
        if (name === 'vehicleId' && parsedValue) {
            const vehicle = vehicles.find(v => v.id === parsedValue);
            newFormData.vehicleInfo = vehicle ? `${vehicle.brand} ${vehicle.model} (${vehicle.plate || vehicle.vin})` : undefined;
        } else if (name === 'vehicleId' && !parsedValue) {
            newFormData.vehicleInfo = undefined;
        }
        
        setFormData(newFormData);
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Проверяем только обязательные поля
        if (!formData.orderNumber || !formData.serviceType || formData.price <= 0) {
            alert('Пожалуйста, заполните все обязательные поля: номер заказа, тип мойки и цена.');
            return;
        }
        // Готовим данные для сохранения
        // ВАЖНО: Не генерируем ID на фронтенде - сервер сгенерирует
        const orderToSave: CarWashOrder = {
            ...formData,
            id: item?.id || 0, // 0 означает новый заказ, сервер создаст ID
            clientId: formData.clientId || undefined,
            vehicleId: formData.vehicleId || undefined,
            employeeId: formData.employeeId || undefined,
            managerId: formData.managerId || undefined,
            clientName: formData.clientName || 'Не указан',
            price: formData.price || 0
        };
        onSave(orderToSave);
        onClose();
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50";
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? `Редактировать заказ на мойку №${item.orderNumber}` : 'Новый заказ на мойку'} size="2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Номер заказа</label>
                        <input 
                            type="text" 
                            name="orderNumber" 
                            value={formData.orderNumber} 
                            onChange={handleChange} 
                            placeholder="Номер заказа" 
                            required 
                            readOnly={!!item}
                            className={`${inputClasses} ${item ? 'bg-slate-200 dark:bg-slate-700 cursor-not-allowed' : ''}`}
                            title={item ? 'Номер генерируется автоматически' : ''}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата создания</label>
                        <input type="date" name="createdAt" value={formData.createdAt} onChange={handleChange} required className={inputClasses} />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата записи</label>
                        <input type="date" name="scheduledDate" value={formData.scheduledDate || ''} onChange={handleChange} className={inputClasses} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Время записи</label>
                        <input type="time" name="scheduledTime" value={formData.scheduledTime || ''} onChange={handleChange} className={inputClasses} />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <select name="clientId" value={formData.clientId || ''} onChange={handleChange} className={inputClasses}>
                        <option value="">Выберите клиента (необязательно)</option>
                        {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <select name="vehicleId" value={formData.vehicleId || ''} onChange={handleChange} disabled={!formData.clientId} className={inputClasses}>
                        <option value="">{formData.clientId ? 'Выберите автомобиль (необязательно)' : 'Сначала выберите клиента'}</option>
                        {clientVehicles.map(v => <option key={v.id} value={v.id}>{`${v.brand} ${v.model} (${v.plate || v.vin})`}</option>)}
                    </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Тип мойки</label>
                        <select name="serviceType" value={formData.serviceType} onChange={handleChange} required className={inputClasses}>
                            {washServiceTypes.map(type => <option key={type} value={type}>{type}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Цена (₽)</label>
                        <input 
                            type="number" 
                            step="0.01" 
                            name="price" 
                            value={formData.price || ''} 
                            onChange={handleChange} 
                            placeholder="Цена" 
                            required 
                            className={inputClasses} 
                        />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <select name="status" value={formData.status} onChange={handleChange} required className={inputClasses}>
                        {(['Записано', 'В работе', 'Готово', 'Завершено'] as const).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select name="employeeId" value={formData.employeeId || ''} onChange={handleChange} className={inputClasses}>
                        <option value="">Назначить исполнителя</option>
                        {employees.map(e => <option key={e.id} value={e.id}>{e.name} {e.position ? `(${e.position})` : ''}</option>)}
                    </select>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <select name="managerId" value={formData.managerId || ''} onChange={handleChange} className={inputClasses}>
                        <option value="">Назначить менеджера (получает 10% от мойки)</option>
                        {employees.filter(e => e.position === 'Менеджер').map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                    <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center">
                        <span>Менеджер получает 10% от каждой оформленной мойки</span>
                    </div>
                </div>
                
                <textarea 
                    name="description" 
                    value={formData.description || ''} 
                    onChange={handleChange} 
                    placeholder="Дополнительная информация" 
                    rows={3} 
                    className={inputClasses}
                />
                
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-6 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const SelfServiceCarWashModal = ({ isOpen, onClose, onSave, item, getNextOrderNumber }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (order: SelfServiceCarWashOrder) => void;
    item: SelfServiceCarWashOrder | null;
    getNextOrderNumber: () => string;
}) => {
    const emptyOrder: Omit<SelfServiceCarWashOrder, 'id'> = {
        orderNumber: getNextOrderNumber(),
        serviceType: 'Самообслуживание',
        price: 0,
        status: 'Активна',
        paymentMethod: 'cash',
        createdAt: new Date().toISOString().split('T')[0],
        description: ''
    };
    
    const [formData, setFormData] = useState<Omit<SelfServiceCarWashOrder, 'id'>>(emptyOrder);
    
    const serviceTypes = ['Самообслуживание', 'Пылесос', 'Компрессор', 'Пылесос + Компрессор'];
    const defaultPrices: { [key: string]: number } = {
        'Самообслуживание': 200,
        'Пылесос': 100,
        'Компрессор': 50,
        'Пылесос + Компрессор': 150
    };
    
    useEffect(() => {
        if (item) {
            setFormData({ ...item });
        } else {
            setFormData({ 
                ...emptyOrder, 
                orderNumber: getNextOrderNumber(),
                createdAt: new Date().toISOString().split('T')[0]
            });
        }
    }, [item, isOpen, getNextOrderNumber]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        let parsedValue: any = value;
        
        if (name === 'price') {
            if (value === '' || value === '0') {
                parsedValue = 0;
            } else {
                parsedValue = parseFloat(value);
                if (isNaN(parsedValue)) parsedValue = 0;
            }
        }
        
        const newFormData = { ...formData, [name]: parsedValue };
        
        if (name === 'serviceType') {
            newFormData.price = defaultPrices[value] || 0;
        }
        
        setFormData(newFormData);
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Для новых элементов НЕ передаем id - сервер сгенерирует его автоматически
        // Для новых элементов НЕ передаем id - сервер сгенерирует его автоматически
        const orderToSave: SelfServiceCarWashOrder = {
            id: item?.id || 0,
            orderNumber: formData.orderNumber,
            serviceType: formData.serviceType,
            price: formData.price || 0,
            status: formData.status,
            paymentMethod: formData.paymentMethod,
            createdAt: formData.createdAt,
            completedAt: formData.status === 'Завершена' ? new Date().toISOString().split('T')[0] : undefined,
            description: formData.description
        };
        if (!item?.id) {
            delete (orderToSave as any).id;
        }
        onSave(orderToSave);
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? `Редактировать мойку самообслуживания: ${item.orderNumber}` : 'Новая мойка самообслуживания'} size="2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Тип услуги</label>
                        <select
                            name="serviceType"
                            value={formData.serviceType}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            {serviceTypes.map(type => (
                                <option key={type} value={type}>{type}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Цена (₽)</label>
                        <input
                            type="number"
                            name="price"
                            value={formData.price}
                            onChange={handleChange}
                            min="0"
                            step="0.01"
                            className={inputClasses}
                        />
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Статус</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="Активна">Активна</option>
                            <option value="Завершена">Завершена</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Способ оплаты</label>
                        <select
                            name="paymentMethod"
                            value={formData.paymentMethod}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="cash">Наличные</option>
                            <option value="card">Банковская карта</option>
                            <option value="transfer">Безналичный расчет</option>
                        </select>
                    </div>
                </div>
                
                <textarea 
                    name="description" 
                    value={formData.description || ''} 
                    onChange={handleChange} 
                    placeholder="Дополнительная информация" 
                    rows={3} 
                    className={inputClasses}
                />
                
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-6 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const SupplierModal = ({ isOpen, onClose, onSave, item }: { isOpen: boolean; onClose: () => void; onSave: (item: Supplier) => void; item: Supplier | null; }) => {
    const emptyForm: Omit<Supplier, 'id'> = { 
        companyName: '', 
        contactPerson: '', 
        phone: '', 
        email: '',
        apiEndpointUrl: '',
        apiKey: '',
        apiSecret: '',
        autoSyncEnabled: false
    };
    const [formData, setFormData] = useState<Omit<Supplier, 'id'>>(emptyForm);
    const [showApiSettings, setShowApiSettings] = useState(false);

    useEffect(() => {
        if (item) {
            setFormData({ 
                companyName: item.companyName, 
                contactPerson: item.contactPerson, 
                phone: item.phone, 
                email: item.email,
                apiEndpointUrl: item.apiEndpointUrl || '',
                apiKey: item.apiKey || '',
                apiSecret: item.apiSecret || '',
                autoSyncEnabled: item.autoSyncEnabled || false,
                lastSyncAt: item.lastSyncAt
            });
            setShowApiSettings(!!item.apiEndpointUrl);
        } else {
            setFormData(emptyForm);
            setShowApiSettings(false);
        }
    }, [item, isOpen]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type } = e.target;
        const checked = (e.target as HTMLInputElement).checked;
        setFormData(prev => ({ 
            ...prev, 
            [name]: type === 'checkbox' ? checked : value 
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        // Для новых элементов НЕ передаем id - сервер сгенерирует его автоматически
        const dataToSave: Supplier = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (dataToSave as any).id;
        }
        onSave(dataToSave);
        onClose();
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? 'Редактировать поставщика' : 'Добавить поставщика'} size="2xl">
            <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Основная информация</h3>
                <input type="text" name="companyName" value={formData.companyName} onChange={handleChange} placeholder="Название компании" required className={inputClasses} />
                <input type="text" name="contactPerson" value={formData.contactPerson} onChange={handleChange} placeholder="Контактное лицо" required className={inputClasses} />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="Телефон" required className={inputClasses} />
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="Email" required className={inputClasses} />
                
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Интеграция с API</h3>
                        <button
                            type="button"
                            onClick={() => setShowApiSettings(!showApiSettings)}
                            className="text-sm text-cyan-500 hover:text-cyan-400"
                        >
                            {showApiSettings ? 'Скрыть' : 'Показать'} настройки API
                        </button>
                    </div>
                    
                    {showApiSettings && (
                        <div className="space-y-4 bg-slate-50 dark:bg-slate-800/50 p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">URL API поставщика</label>
                                <input 
                                    type="url" 
                                    name="apiEndpointUrl" 
                                    value={formData.apiEndpointUrl || ''} 
                                    onChange={handleChange} 
                                    placeholder="https://api.supplier.com/v1" 
                                    className={inputClasses}
                                />
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">URL для получения товаров от поставщика</p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Key</label>
                                    <input 
                                        type="text" 
                                        name="apiKey" 
                                        value={formData.apiKey || ''} 
                                        onChange={handleChange} 
                                        placeholder="API ключ" 
                                        className={inputClasses}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Secret</label>
                                    <input 
                                        type="password" 
                                        name="apiSecret" 
                                        value={formData.apiSecret || ''} 
                                        onChange={handleChange} 
                                        placeholder="API секрет" 
                                        className={inputClasses}
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    name="autoSyncEnabled" 
                                    checked={formData.autoSyncEnabled || false} 
                                    onChange={handleChange}
                                    className="w-4 h-4"
                                />
                                <label className="text-sm text-slate-700 dark:text-slate-300">Автоматическая синхронизация товаров</label>
                            </div>
                            {item?.lastSyncAt && (
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                    Последняя синхронизация: {new Date(item.lastSyncAt).toLocaleString('ru-RU')}
                                </p>
                            )}
                        </div>
                    )}
                </div>
                
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};

const InvoiceModal = ({ isOpen, onClose, onSave, item, clients, services, inventory, workOrders, getNextInvoiceNumber, companySettings }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (invoice: Invoice) => void;
    item: Invoice | null;
    clients: User[];
    services: Service[];
    inventory: InventoryItem[];
    workOrders: WorkOrder[];
    getNextInvoiceNumber: () => string;
    companySettings: CompanySettings;
}) => {
    const emptyInvoice: Omit<Invoice, 'id'> = {
        invoiceNumber: getNextInvoiceNumber(),
        clientId: 0,
        clientName: '',
        services: [],
        parts: [],
        subtotal: 0,
        discount: 0,
        total: 0,
        status: 'Выставлен',
        createdAt: new Date().toISOString().split('T')[0],
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // +7 дней
        notes: '',
        accountNumber: '',
        bik: '',
        kpp: '',
        recipientBank: '',
        vat: 0
    };
    
    const [formData, setFormData] = useState<Omit<Invoice, 'id'>>(emptyInvoice);
    const [invoiceServices, setInvoiceServices] = useState<Invoice['services']>([]);
    const [invoiceParts, setInvoiceParts] = useState<Invoice['parts']>([]);
    const [isLoadingBankData, setIsLoadingBankData] = useState(false);
    const [serviceSearchTerm, setServiceSearchTerm] = useState('');
    const [partSearchTerm, setPartSearchTerm] = useState('');
    const [isServiceSearchFocused, setIsServiceSearchFocused] = useState(false);
    const [isPartSearchFocused, setIsPartSearchFocused] = useState(false);
    const [selectedServiceIds, setSelectedServiceIds] = useState<Set<number>>(new Set());
    const [selectedPartIds, setSelectedPartIds] = useState<Set<number>>(new Set());
    const serviceSearchRef = React.useRef<HTMLDivElement>(null);
    const partSearchRef = React.useRef<HTMLDivElement>(null);
    
    // Закрытие выпадающего списка при клике вне области
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (event.isTrusted && serviceSearchRef.current && !serviceSearchRef.current.contains(event.target as Node)) {
                setIsServiceSearchFocused(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside, { capture: false, passive: true });
        return () => {
            document.removeEventListener('mousedown', handleClickOutside, { capture: false });
        };
    }, []);
    
    useEffect(() => {
        if (item) {
            setFormData({ ...item });
            setInvoiceServices(item.services);
            setInvoiceParts(item.parts);
        } else {
            const nextNumber = getNextInvoiceNumber();
            setFormData({ 
                ...emptyInvoice, 
                invoiceNumber: nextNumber,
                createdAt: new Date().toISOString().split('T')[0],
                dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
                // Автозаполнение БИК из настроек компании при создании нового счета
                bik: companySettings.bik || ''
            });
            setInvoiceServices([]);
            setInvoiceParts([]);
        }
        // Сброс поиска при открытии/закрытии модального окна
        setServiceSearchTerm('');
        setIsServiceSearchFocused(false);
    }, [item, isOpen, getNextInvoiceNumber, companySettings]);
    
    const clientDiscount = useMemo(() => {
        if (!formData.clientId) return 0;
        const client = clients.find(c => c.id === formData.clientId);
        return client?.discountCard || 0;
    }, [formData.clientId, clients]);
    
    const subtotal = useMemo(() => {
        const servicesTotal = invoiceServices.reduce((sum, s) => sum + s.total, 0);
        const partsTotal = invoiceParts.reduce((sum, p) => sum + p.total, 0);
        return servicesTotal + partsTotal;
    }, [invoiceServices, invoiceParts]);
    
    const total = useMemo(() => {
        const discountAmount = subtotal * (formData.discount / 100);
        const amountAfterDiscount = subtotal - discountAmount;
        const vatAmount = amountAfterDiscount * ((formData.vat || 0) / 100);
        return amountAfterDiscount + vatAmount;
    }, [subtotal, formData.discount, formData.vat]);
    
    useEffect(() => {
        setFormData(prev => ({ ...prev, subtotal, total }));
    }, [subtotal, total]);
    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'clientId') {
            const client = clients.find(c => c.id === parseInt(value, 10));
            setFormData(prev => ({ ...prev, clientId: parseInt(value, 10), clientName: client?.name || '' }));
        } else if (name === 'workOrderId') {
            const orderId = value ? parseInt(value, 10) : undefined;
            const order = orderId ? workOrders.find(o => o.id === orderId) : null;
            if (order) {
                setFormData(prev => ({ 
                    ...prev, 
                    workOrderId: orderId, 
                    clientId: order.clientId, 
                    clientName: order.clientName,
                    // Автоматически заполняем расчетный счет из заказ-наряда, если он есть
                    accountNumber: order.accountNumber || prev.accountNumber || '',
                    bik: order.bik || prev.bik || '',
                    kpp: order.kpp || prev.kpp || ''
                }));
                // Заполняем услуги и товары из заказ-наряда
                // ВАЖНО: Не генерируем временные ID - они будут созданы на сервере при сохранении счета
                const servicesFromOrder = order.services.map(s => ({
                    id: s.id || 0, // 0 означает новый элемент
                    name: s.name,
                    quantity: s.quantity || 1,
                    price: s.price || 0,
                    total: (s.price || 0) * (s.quantity || 1) * (s.coefficient || 1)
                }));
                const partsFromOrder = order.parts.map(p => ({
                    id: p.id || 0, // 0 означает новый элемент
                    name: p.name,
                    quantity: p.quantity || 1,
                    price: p.price || 0,
                    total: (p.price || 0) * (p.quantity || 1)
                }));
                setInvoiceServices(servicesFromOrder);
                setInvoiceParts(partsFromOrder);
            } else {
                setFormData(prev => ({ ...prev, workOrderId: undefined }));
            }
        } else if (name === 'discount') {
            setFormData(prev => ({ ...prev, discount: parseFloat(value) || 0 }));
        } else if (name === 'vat') {
            setFormData(prev => ({ ...prev, vat: parseFloat(value) || 0 }));
        } else {
            setFormData(prev => ({ ...prev, [name]: value }));
        }
    };
    
    // Функция для автозаполнения данных банка по БИК
    const fetchBankDataByBik = async (bik: string) => {
        if (!bik || bik.length < 9) {
            alert('Введите корректный БИК (9 символов)');
            return;
        }
        
        setIsLoadingBankData(true);
        try {
            // Проверяем, есть ли сохраненный API ключ в серверных настройках
            let apiKey = '';
            try {
                const response = await apiService.getUserSetting('dadata_api_key');
                apiKey = response.success && response.data ? response.data.value : '';
            } catch (error) {
                logger.warn('Не удалось загрузить API ключ DaData', 'ClientDashboard.fetchBankDataByBik', error);
            }
            
            if (!apiKey || apiKey === '') {
                // Если API ключ не настроен, предлагаем ввести его
                const useApi = confirm(
                    'Для автозаполнения по БИК требуется API ключ от da-data.ru.\n\n' +
                    'Нажмите "OK" для ввода API ключа, или "Отмена" для ручного заполнения.\n\n' +
                    'Вы можете получить бесплатный API ключ на сайте dadata.ru'
                );
                
                if (useApi) {
                    const key = prompt('Введите API ключ от da-data.ru:');
                    if (key && key.trim()) {
                        try {
                            await apiService.setUserSetting('dadata_api_key', key.trim());
                            // Повторяем запрос с новым ключом
                            return fetchBankDataByBik(bik);
                        } catch (error) {
                            logger.error('Ошибка при сохранении API ключа', 'ClientDashboard.fetchBankDataByBik', error);
                        }
                    } else {
                        alert('API ключ не введен. Заполните поля вручную.');
                        setIsLoadingBankData(false);
                        return;
                    }
                } else {
                    setIsLoadingBankData(false);
                    return;
                }
            }
            
            // Используем API da-data.ru для получения данных банка по БИК
            const response = await fetch(`https://suggestions.dadata.ru/suggestions/api/4_1/rs/findById/bank`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Token ${apiKey}`
                },
                body: JSON.stringify({ query: bik })
            });
            
            if (!response.ok) {
                if (response.status === 403) {
                    // Неверный API ключ
                    try {
                        await apiService.deleteUserSetting('dadata_api_key');
                    } catch (error) {
                        logger.warn('Ошибка при удалении API ключа', 'ClientDashboard.fetchBankDataByBik', error);
                    }
                    alert('Неверный API ключ. Пожалуйста, введите корректный ключ.');
                    setIsLoadingBankData(false);
                    return;
                }
                throw new Error('Ошибка при получении данных');
            }
            
            const data = await response.json();
            
            if (data.suggestions && data.suggestions.length > 0) {
                const bank = data.suggestions[0].data;
                setFormData(prev => ({
                    ...prev,
                    bik: bank.bik || prev.bik || '',
                    recipientBank: bank.name || prev.recipientBank || ''
                }));
            } else {
                alert('Банк с таким БИК не найден');
            }
        } catch (error) {
            logger.error('Ошибка при получении данных банка', 'ClientDashboard.fetchBankDataByBik', error);
            // Если API недоступен, показываем сообщение
            alert('Не удалось получить данные по БИК. Проверьте подключение к интернету или заполните поля вручную.');
        } finally {
            setIsLoadingBankData(false);
        }
    };
    
    const handleAddService = (serviceId: number) => {
        const service = services.find(s => s.id === serviceId);
        if (service) {
            let price = 0;
            if (service.pricingType === 'fixed') {
                price = service.price || 0;
            }
            // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении счета
            const newService: Invoice['services'][0] = {
                id: 0, // 0 означает новый элемент, сервер сгенерирует ID
                name: service.name,
                quantity: 1,
                price: price,
                total: price
            };
            setInvoiceServices(prev => [...prev, newService]);
        }
    };
    
    const handleAddCustomService = () => {
        // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении счета
        const newService: Invoice['services'][0] = {
            id: 0, // 0 означает новый элемент, сервер сгенерирует ID
            name: '',
            quantity: 1,
            price: 0,
            total: 0
        };
        setInvoiceServices(prev => [...prev, newService]);
    };
    
    const handleServiceChange = (id: number, field: keyof Invoice['services'][0], value: string | number) => {
        setInvoiceServices(prev => prev.map(s => {
            if (s.id === id) {
                const updated = { ...s, [field]: value };
                updated.total = updated.quantity * updated.price;
                return updated;
            }
            return s;
        }));
    };
    
    const handleRemoveService = (id: number) => {
        setInvoiceServices(prev => prev.filter(s => s.id !== id));
    };
    
    const handleAddPart = (partId: number) => {
        const part = inventory.find(p => p.id === partId);
        if (part) {
            // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении счета
            const newPart: Invoice['parts'][0] = {
                id: 0, // 0 означает новый элемент, сервер сгенерирует ID
                name: part.name,
                quantity: 1,
                price: part.price || part.costPrice || 0,
                total: part.price || part.costPrice || 0
            };
            setInvoiceParts(prev => [...prev, newPart]);
        }
    };
    
    const handleAddCustomPart = () => {
        // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении счета
        const newPart: Invoice['parts'][0] = {
            id: 0, // 0 означает новый элемент, сервер сгенерирует ID
            name: '',
            quantity: 1,
            price: 0,
            total: 0
        };
        setInvoiceParts(prev => [...prev, newPart]);
    };
    
    const handlePartChange = (id: number, field: keyof Invoice['parts'][0], value: string | number) => {
        setInvoiceParts(prev => prev.map(p => {
            if (p.id === id) {
                const updated = { ...p, [field]: value };
                updated.total = updated.quantity * updated.price;
                return updated;
            }
            return p;
        }));
    };
    
    const handleRemovePart = (id: number) => {
        setInvoiceParts(prev => prev.filter(p => p.id !== id));
    };
    
    // Массовое добавление выбранных услуг
    const handleAddSelectedServices = () => {
        selectedServiceIds.forEach(serviceId => {
            handleAddService(serviceId);
        });
        setSelectedServiceIds(new Set());
        setServiceSearchTerm('');
        setIsServiceSearchFocused(false);
    };
    
    // Переключение выбора услуги
    const handleToggleServiceSelection = (serviceId: number) => {
        setSelectedServiceIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(serviceId)) {
                newSet.delete(serviceId);
            } else {
                newSet.add(serviceId);
            }
            return newSet;
        });
    };
    
    // Выбрать все услуги в списке
    const handleSelectAllServices = () => {
        const availableServices = services
            .filter(s => {
                if (serviceSearchTerm.trim()) {
                    return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                        (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                }
                return true;
            })
            .filter(s => !invoiceServices.some(added => added.name.toLowerCase() === s.name.toLowerCase()))
            .map(s => s.id);
        setSelectedServiceIds(new Set(availableServices));
    };
    
    // Снять выбор со всех услуг
    const handleDeselectAllServices = () => {
        setSelectedServiceIds(new Set());
    };
    
    // Массовое добавление выбранных товаров
    const handleAddSelectedParts = () => {
        selectedPartIds.forEach(partId => {
            handleAddPart(partId);
        });
        setSelectedPartIds(new Set());
        setPartSearchTerm('');
        setIsPartSearchFocused(false);
    };
    
    // Переключение выбора товара
    const handleTogglePartSelection = (partId: number) => {
        setSelectedPartIds(prev => {
            const newSet = new Set(prev);
            if (newSet.has(partId)) {
                newSet.delete(partId);
            } else {
                newSet.add(partId);
            }
            return newSet;
        });
    };
    
    // Выбрать все товары в списке
    const handleSelectAllParts = () => {
        const availableParts = inventory
            .filter(p => {
                if (partSearchTerm.trim()) {
                    return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                        (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                }
                return true;
            })
            .filter(p => !invoiceParts.some(added => added.name.toLowerCase() === p.name.toLowerCase()))
            .map(p => p.id);
        setSelectedPartIds(new Set(availableParts));
    };
    
    // Снять выбор со всех товаров
    const handleDeselectAllParts = () => {
        setSelectedPartIds(new Set());
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.clientId) {
            alert('Выберите клиента');
            return;
        }
        const invoiceToSave: Invoice = {
            id: item?.id || Date.now(),
            invoiceNumber: formData.invoiceNumber,
            clientId: formData.clientId,
            clientName: formData.clientName,
            workOrderId: formData.workOrderId,
            services: invoiceServices,
            parts: invoiceParts,
            subtotal: subtotal,
            discount: formData.discount,
            total: total,
            status: formData.status,
            createdAt: formData.createdAt,
            dueDate: formData.dueDate,
            paidAt: formData.status === 'Оплачен' ? (formData.paidAt || new Date().toISOString().split('T')[0]) : undefined,
            paymentMethod: formData.paymentMethod,
            notes: formData.notes,
            accountNumber: formData.accountNumber,
            bik: formData.bik,
            kpp: formData.kpp,
            recipientBank: formData.recipientBank,
            vat: formData.vat || 0
        };
        onSave(invoiceToSave);
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500";
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? `Редактировать счет: ${item.invoiceNumber}` : 'Новый счет'} size="6xl">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Клиент *</label>
                        <select
                            name="clientId"
                            value={formData.clientId}
                            onChange={handleChange}
                            className={inputClasses}
                            required
                        >
                            <option value="0">Выберите клиента</option>
                            {clients.filter(c => c.role === 'client').map(client => (
                                <option key={client.id} value={client.id}>{client.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Заказ-наряд</label>
                        <select
                            name="workOrderId"
                            value={formData.workOrderId || ''}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="">Не привязан</option>
                            {workOrders.filter(o => o.clientId === formData.clientId || !formData.clientId).map(order => (
                                <option key={order.id} value={order.id}>#{order.orderNumber} - {order.clientName}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Статус</label>
                        <select
                            name="status"
                            value={formData.status}
                            onChange={handleChange}
                            className={inputClasses}
                        >
                            <option value="Выставлен">Выставлен</option>
                            <option value="Оплачен">Оплачен</option>
                            <option value="Просрочен">Просрочен</option>
                            <option value="Отменен">Отменен</option>
                        </select>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата выставления</label>
                        <input
                            type="date"
                            name="createdAt"
                            value={formData.createdAt}
                            onChange={handleChange}
                            className={inputClasses}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Срок оплаты</label>
                        <input
                            type="date"
                            name="dueDate"
                            value={formData.dueDate}
                            onChange={handleChange}
                            className={inputClasses}
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Скидка (%)</label>
                        <input
                            type="number"
                            name="discount"
                            value={formData.discount}
                            onChange={handleChange}
                            min="0"
                            max="100"
                            step="0.1"
                            className={inputClasses}
                        />
                        {clientDiscount > 0 && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Скидка клиента: {clientDiscount}%</p>
                        )}
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">НДС (%)</label>
                        <input
                            type="number"
                            name="vat"
                            value={formData.vat || 0}
                            onChange={handleChange}
                            min="0"
                            max="100"
                            step="0.1"
                            className={inputClasses}
                            placeholder="0"
                        />
                    </div>
                </div>
                
                {formData.status === 'Оплачен' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата оплаты</label>
                            <input
                                type="date"
                                name="paidAt"
                                value={formData.paidAt || new Date().toISOString().split('T')[0]}
                                onChange={handleChange}
                                className={inputClasses}
                            />
                        </div>
                        <div>
                            <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Способ оплаты</label>
                            <select
                                name="paymentMethod"
                                value={formData.paymentMethod || 'cash'}
                                onChange={handleChange}
                                className={inputClasses}
                            >
                                <option value="cash">Наличные</option>
                                <option value="card">Банковская карта</option>
                                <option value="transfer">Безналичный расчет</option>
                            </select>
                        </div>
                    </div>
                )}
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Расчетный счет</label>
                        <input
                            type="text"
                            name="accountNumber"
                            value={formData.accountNumber || ''}
                            onChange={handleChange}
                            className={inputClasses}
                            placeholder="Номер расчетного счета"
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            БИК
                            {companySettings.bik && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormData(prev => ({ ...prev, bik: companySettings.bik || '' }));
                                    }}
                                    className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-white rounded transition-colors"
                                    title="Заполнить из настроек компании"
                                >
                                    Из настроек
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => fetchBankDataByBik(formData.bik || '')}
                                disabled={isLoadingBankData || !formData.bik || formData.bik.length < 9}
                                className="ml-2 px-2 py-1 text-xs bg-green-500 hover:bg-green-400 disabled:bg-slate-400 disabled:cursor-not-allowed text-white rounded transition-colors"
                                title="Заполнить данные банка по БИК"
                            >
                                {isLoadingBankData ? 'Загрузка...' : 'Заполнить по БИК'}
                            </button>
                        </label>
                        <input
                            type="text"
                            name="bik"
                            value={formData.bik || ''}
                            onChange={handleChange}
                            className={inputClasses}
                            placeholder="БИК банка"
                            maxLength={9}
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">КПП</label>
                        <input
                            type="text"
                            name="kpp"
                            value={formData.kpp || ''}
                            onChange={handleChange}
                            className={inputClasses}
                            placeholder="КПП"
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Банк получателя</label>
                        <input
                            type="text"
                            name="recipientBank"
                            value={formData.recipientBank || ''}
                            onChange={handleChange}
                            className={inputClasses}
                            placeholder="Название банка получателя"
                        />
                    </div>
                </div>
                
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Услуги</label>
                    <div className="mb-2">
                        <div className="relative mb-2" ref={serviceSearchRef}>
                            <input
                                type="text"
                                value={serviceSearchTerm}
                                onChange={(e) => setServiceSearchTerm(e.target.value)}
                                placeholder="Поиск услуги..."
                                className={`${inputClasses} mb-2`}
                                onFocus={() => setIsServiceSearchFocused(true)}
                                onBlur={() => {
                                    setTimeout(() => setIsServiceSearchFocused(false), 200);
                                }}
                            />
                            {isServiceSearchFocused && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                    {services
                                        .filter(s => {
                                            if (serviceSearchTerm.trim()) {
                                                return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                    (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                            }
                                            return true;
                                        })
                                        .filter(s => !invoiceServices.some(added => added.name.toLowerCase() === s.name.toLowerCase()))
                                        .map(s => {
                                            const displayPrice = s.pricingType === 'fixed' 
                                                ? `${(s.price || 0).toLocaleString('ru-RU')} ₽` 
                                                : s.pricingType === 'standardHours' 
                                                    ? `${s.standardHours || 0} н/ч` 
                                                    : '0 ₽';
                                            return (
                                                <button
                                                    key={s.id}
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => {
                                                        handleAddService(s.id);
                                                        setServiceSearchTerm('');
                                                        setIsServiceSearchFocused(false);
                                                    }}
                                                    className="w-full text-left px-4 py-2 hover:bg-cyan-500 hover:text-black dark:hover:bg-cyan-500 dark:hover:text-black transition-colors"
                                                >
                                                    <div className="font-medium">{s.name}</div>
                                                    <div className="text-xs text-slate-500 dark:text-slate-400">
                                                        {s.code && `Код: ${s.code} • `}{displayPrice}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    {services.filter(s => {
                                        if (serviceSearchTerm.trim()) {
                                            return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                        }
                                        return true;
                                    }).filter(s => !invoiceServices.some(added => added.id === s.id)).length === 0 && (
                                        <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                            Услуги не найдены
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={handleAddCustomService}
                            className="w-full sm:w-auto py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200 text-sm"
                        >
                            + Добавить услугу вручную
                        </button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {invoiceServices.map(service => (
                            <div key={service.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-slate-50 dark:bg-slate-900 rounded">
                                <input
                                    type="text"
                                    value={service.name}
                                    onChange={(e) => handleServiceChange(service.id, 'name', e.target.value)}
                                    placeholder="Название"
                                    className="col-span-4 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <input
                                    type="number"
                                    value={service.quantity}
                                    onChange={(e) => handleServiceChange(service.id, 'quantity', parseFloat(e.target.value) || 1)}
                                    min="0.1"
                                    step="0.1"
                                    placeholder="Кол-во"
                                    className="col-span-2 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <input
                                    type="number"
                                    value={service.price}
                                    onChange={(e) => handleServiceChange(service.id, 'price', parseFloat(e.target.value) || 0)}
                                    min="0"
                                    step="0.01"
                                    placeholder="Цена"
                                    className="col-span-2 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <div className="col-span-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold text-right">
                                    {service.total.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveService(service.id)}
                                    className="col-span-2 text-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors text-xs sm:text-sm"
                                >
                                    Удалить
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
                
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Товары</label>
                    <div className="mb-2">
                        <select
                            onChange={(e) => {
                                if (e.target.value) {
                                    handleAddPart(parseInt(e.target.value, 10));
                                    e.target.value = '';
                                }
                            }}
                            className={`${inputClasses} mb-2`}
                        >
                            <option value="">Добавить товар из базы</option>
                            {inventory.map(item => (
                                <option key={item.id} value={item.id}>{item.name} ({item.sku})</option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={handleAddCustomPart}
                            className="w-full sm:w-auto py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200 text-sm"
                        >
                            + Добавить товар вручную
                        </button>
                    </div>
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                        {invoiceParts.map(part => (
                            <div key={part.id} className="grid grid-cols-12 gap-2 items-center p-2 bg-slate-50 dark:bg-slate-900 rounded">
                                <input
                                    type="text"
                                    value={part.name}
                                    onChange={(e) => handlePartChange(part.id, 'name', e.target.value)}
                                    placeholder="Название"
                                    className="col-span-4 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <input
                                    type="number"
                                    value={part.quantity}
                                    onChange={(e) => handlePartChange(part.id, 'quantity', parseFloat(e.target.value) || 1)}
                                    min="1"
                                    step="1"
                                    placeholder="Кол-во"
                                    className="col-span-2 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <input
                                    type="number"
                                    value={part.price}
                                    onChange={(e) => handlePartChange(part.id, 'price', parseFloat(e.target.value) || 0)}
                                    min="0"
                                    step="0.01"
                                    placeholder="Цена"
                                    className="col-span-2 text-xs sm:text-sm p-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                                />
                                <div className="col-span-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300 font-semibold text-right">
                                    {part.total.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemovePart(part.id)}
                                    className="col-span-2 text-red-500 hover:text-red-600 dark:hover:text-red-400 transition-colors text-xs sm:text-sm"
                                >
                                    Удалить
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
                
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <div className="flex justify-between items-center mb-2">
                        <span className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-300">Подытог:</span>
                        <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">{subtotal.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</span>
                    </div>
                    {formData.discount > 0 && (
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-sm sm:text-base text-slate-600 dark:text-slate-400">Скидка ({formData.discount}%):</span>
                            <span className="text-sm sm:text-base text-red-600 dark:text-red-400">-{(subtotal * formData.discount / 100).toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</span>
                        </div>
                    )}
                    {formData.vat && formData.vat > 0 && (() => {
                        const discountAmount = subtotal * (formData.discount / 100);
                        const amountAfterDiscount = subtotal - discountAmount;
                        const vatAmount = amountAfterDiscount * (formData.vat / 100);
                        return (
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-sm sm:text-base text-slate-600 dark:text-slate-400">НДС ({formData.vat}%):</span>
                                <span className="text-sm sm:text-base text-slate-600 dark:text-slate-400">+{vatAmount.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</span>
                            </div>
                        );
                    })()}
                    <div className="flex justify-between items-center">
                        <span className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">Итого:</span>
                        <span className="text-lg sm:text-xl font-bold text-cyan-600 dark:text-cyan-400">{total.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</span>
                    </div>
                </div>
                
                <div>
                    <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Примечания</label>
                    <textarea
                        name="notes"
                        value={formData.notes || ''}
                        onChange={handleChange}
                        rows={3}
                        className={inputClasses}
                        placeholder="Дополнительная информация"
                    />
                </div>
                
                <div className="flex justify-end gap-4 pt-4">
                    <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                    <button type="submit" className="py-2 px-6 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
};
