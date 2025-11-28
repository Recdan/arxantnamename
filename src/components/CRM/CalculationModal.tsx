import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Calculation, User, Service, InventoryItem, WorkOrder, Vehicle } from '../../types';
import { Modal } from '../Modal';
import { numberToWordsRu } from '../../utils/numberToWords';
import { apiService } from '../../services/ApiService';
import { logger } from '../../services/Logger';

export const CalculationModal = React.memo(({ isOpen, onClose, onSave, item, clients, services, inventory, users, workOrders, vehicles, onTransferToOrder }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (calc: Calculation) => void;
    item: Calculation | null;
    clients: User[];
    services: Service[];
    inventory: InventoryItem[];
    users: User[];
    workOrders: WorkOrder[];
    vehicles: Vehicle[];
    onTransferToOrder?: (calc: Calculation) => void;
}) => {
    const emptyCalculation: Omit<Calculation, 'id' | 'createdAt' | 'updatedAt' | 'totalPrice'> = {
        name: '',
        clientId: undefined,
        clientName: undefined,
        services: [],
        parts: [],
        serviceDiscount: 0,
        partsDiscount: 0
    };
    
    const [formData, setFormData] = useState<Omit<Calculation, 'id' | 'createdAt' | 'updatedAt' | 'totalPrice'>>(emptyCalculation);
    const [calcServices, setCalcServices] = useState<CalculationService[]>([]);
    const [calcParts, setCalcParts] = useState<CalculationPart[]>([]);
    const [serviceDiscount, setServiceDiscount] = useState(0);
    const [partsDiscount, setPartsDiscount] = useState(0);
    const [serviceSearchTerm, setServiceSearchTerm] = useState('');
    const [isServiceSearchFocused, setIsServiceSearchFocused] = useState(false);
    const [selectedServiceIds, setSelectedServiceIds] = useState<Set<number>>(new Set());
    const [selectedPartIds, setSelectedPartIds] = useState<Set<number>>(new Set());
    const [partSearchTerm, setPartSearchTerm] = useState('');
    const [isPartSearchFocused, setIsPartSearchFocused] = useState(false);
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

    // Получаем скидку клиента
    const clientDiscount = useMemo(() => {
        if (!formData.clientId) return 0;
        const client = users.find(c => c.id === formData.clientId);
        return client?.discountCard || 0;
    }, [formData.clientId, users]);
    
    // Расчет итоговой стоимости
    const totalServicesPrice = useMemo(() => {
        const baseTotal = calcServices.reduce((sum, s) => {
            const serviceTotal = s.price * s.quantity * s.coefficient;
            const discountAmount = serviceTotal * (s.discount / 100);
            return sum + serviceTotal - discountAmount;
        }, 0);
        
        const totalDiscount = Math.max(serviceDiscount, clientDiscount);
        return baseTotal * (1 - totalDiscount / 100);
    }, [calcServices, serviceDiscount, clientDiscount]);
    
    const totalPartsPrice = useMemo(() => {
        const baseTotal = calcParts.reduce((sum, p) => {
            const partTotal = p.price * p.quantity;
            const discountAmount = partTotal * (p.discount / 100);
            return sum + partTotal - discountAmount;
        }, 0);
        
        const totalDiscount = Math.max(partsDiscount, clientDiscount);
        return baseTotal * (1 - totalDiscount / 100);
    }, [calcParts, partsDiscount, clientDiscount]);
    
    const totalPrice = totalServicesPrice + totalPartsPrice;
    
    useEffect(() => {
        if (item) {
            setFormData({
                name: item.name,
                clientId: item.clientId,
                clientName: item.clientName,
                services: [],
                parts: [],
                serviceDiscount: item.serviceDiscount,
                partsDiscount: item.partsDiscount
            });
            setCalcServices(item.services);
            setCalcParts(item.parts);
            setServiceDiscount(item.serviceDiscount);
            setPartsDiscount(item.partsDiscount);
        } else {
            setFormData(emptyCalculation);
            setCalcServices([]);
            setCalcParts([]);
            setServiceDiscount(0);
            setPartsDiscount(0);
        }
        // Сброс поиска при открытии/закрытии модального окна
        setServiceSearchTerm('');
        setPartSearchTerm('');
        setIsServiceSearchFocused(false);
        setIsPartSearchFocused(false);
        setSelectedServiceIds(new Set());
        setSelectedPartIds(new Set());
    }, [item, isOpen]);
    
    const handleBaseChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'clientId') {
            const clientId = value ? Number(value) : undefined;
            const client = clients.find(c => c.id === clientId);
            setFormData(prev => ({
                ...prev,
                clientId: clientId,
                clientName: client?.name
            }));
        } else if (name === 'name') {
            setFormData(prev => ({ ...prev, name: value }));
        }
    }, [clients]);
    
    const handleAddService = (serviceId: number) => {
        const serviceToAdd = services.find(s => s.id === serviceId);
        if (serviceToAdd && !calcServices.some(s => s.serviceId === serviceId)) {
            let price = 0;
            if (serviceToAdd.pricingType === 'fixed') {
                price = serviceToAdd.price || 0;
            } else if (serviceToAdd.pricingType === 'standardHours' && serviceToAdd.standardHours) {
                price = 0;
            }
            
            // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении калькуляции
            const newService: CalculationService = {
                id: 0, // 0 означает новый элемент, сервер сгенерирует ID
                serviceId: serviceToAdd.id,
                name: serviceToAdd.name,
                quantity: 1,
                coefficient: 1,
                price: price,
                discount: 0
            };
            setCalcServices(prev => [...prev, newService]);
        }
    };
    
    const handleAddCustomService = () => {
        // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении калькуляции
        const newService: CalculationService = {
            id: 0, // 0 означает новый элемент, сервер сгенерирует ID
            name: '',
            quantity: 1,
            coefficient: 1,
            price: 0,
            discount: 0
        };
        setCalcServices(prev => [...prev, newService]);
    };
    
    const handleServiceChange = useCallback((id: number, field: keyof CalculationService, value: string | number) => {
        setCalcServices(prev => prev.map(s => s.id === id ? { ...s, [field]: value } : s));
    }, []);
    
    const handleRemoveService = useCallback((id: number) => {
        setCalcServices(prev => prev.filter(s => s.id !== id));
    }, []);
    
    // Массовое добавление выбранных услуг
    const handleAddSelectedServices = useCallback(() => {
        selectedServiceIds.forEach(serviceId => {
            handleAddService(serviceId);
        });
        setSelectedServiceIds(new Set());
        setServiceSearchTerm('');
        setIsServiceSearchFocused(false);
    }, [selectedServiceIds, handleAddService]);
    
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
            .filter(s => !calcServices.some(added => added.serviceId === s.id))
            .map(s => s.id);
        setSelectedServiceIds(new Set(availableServices));
    };
    
    // Снять выбор со всех услуг
    const handleDeselectAllServices = () => {
        setSelectedServiceIds(new Set());
    };
    
    const handleAddPart = (partId: number) => {
        const partToAdd = inventory.find(p => p.id === partId);
        if (partToAdd && !calcParts.some(p => p.partId === partId)) {
            // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении калькуляции
            const newPart: CalculationPart = {
                id: 0, // 0 означает новый элемент, сервер сгенерирует ID
                partId: partToAdd.id,
                name: partToAdd.name,
                quantity: 1,
                price: partToAdd.price,
                discount: 0
            };
            setCalcParts(prev => [...prev, newPart]);
        }
    };
    
    const handleAddCustomPart = () => {
        // ВАЖНО: Не создаем временные ID - они будут созданы на сервере при сохранении калькуляции
        const newPart: CalculationPart = {
            id: 0, // 0 означает новый элемент, сервер сгенерирует ID
            name: '',
            quantity: 1,
            price: 0,
            discount: 0
        };
        setCalcParts(prev => [...prev, newPart]);
    };
    
    const handlePartChange = (id: number, field: keyof CalculationPart, value: string | number) => {
        setCalcParts(prev => prev.map(p => p.id === id ? { ...p, [field]: value } : p));
    };
    
    const handleRemovePart = (id: number) => {
        setCalcParts(prev => prev.filter(p => p.id !== id));
    };
    
    // Массовое добавление выбранных товаров
    const handleAddSelectedParts = () => {
        selectedPartIds.forEach(partId => {
            if (inventory.find(p => p.id === partId)?.quantity > 0) {
                handleAddPart(partId);
            }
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
    const handleSelectAllParts = useCallback(() => {
        const availableParts = inventory
            .filter(p => {
                if (partSearchTerm.trim()) {
                    return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                        (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                }
                return true;
            })
            .filter(p => !calcParts.some(added => added.partId === p.id))
            .filter(p => p.quantity > 0) // Только товары в наличии
            .map(p => p.id);
        setSelectedPartIds(new Set(availableParts));
    }, [inventory, partSearchTerm, calcParts]);
    
    // Снять выбор со всех товаров
    const handleDeselectAllParts = useCallback(() => {
        setSelectedPartIds(new Set());
    }, []);
    
    const handleSubmit = useCallback((e: React.FormEvent, transferToOrder = false) => {
        e.preventDefault();
        
        if (!formData.name.trim()) {
            alert('Введите название калькуляции');
            return;
        }
        
        const now = new Date().toISOString();
        const calculationToSave: Calculation = {
            id: item?.id || Date.now(),
            name: formData.name,
            clientId: formData.clientId,
            clientName: formData.clientName,
            services: calcServices,
            parts: calcParts,
            serviceDiscount: serviceDiscount,
            partsDiscount: partsDiscount,
            totalPrice: totalPrice,
            createdAt: item?.createdAt || now,
            updatedAt: now
        };
        
        onSave(calculationToSave);
        
        if (transferToOrder && onTransferToOrder) {
            onTransferToOrder(calculationToSave);
        } else {
            onClose();
        }
    }, [formData, calcServices, calcParts, serviceDiscount, partsDiscount, totalPrice, item, onSave, onClose, onTransferToOrder]);
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-2 sm:p-3 rounded-md text-sm sm:text-base focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50";
    
    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? `Редактировать калькуляцию: ${item.name}` : 'Новая калькуляция'} size="6xl">
            <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-4 sm:space-y-6">
                {/* Название и клиент */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Название калькуляции *</label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleBaseChange}
                            placeholder="Например: ТО-1 для Toyota Camry"
                            required
                            className={inputClasses}
                        />
                    </div>
                    <div>
                        <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                            Клиент {clientDiscount > 0 && <span className="text-cyan-500 text-xs sm:text-sm">(Скидка: {clientDiscount}%)</span>}
                        </label>
                        <select
                            name="clientId"
                            value={formData.clientId || ''}
                            onChange={handleBaseChange}
                            className={inputClasses}
                        >
                            <option value="">Выберите клиента (необязательно)</option>
                            {clients.map(client => (
                                <option key={client.id} value={client.id}>{client.name}</option>
                            ))}
                        </select>
                    </div>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
                    {/* Услуги */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-3 sm:p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 mb-3 sm:mb-4">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Услуги</h3>
                            <button
                                type="button"
                                onClick={handleAddCustomService}
                                className="text-xs sm:text-sm bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1 px-2 sm:px-3 rounded-md transition-colors"
                            >
                                + Добавить вручную
                            </button>
                        </div>
                        
                        <div className="mb-4">
                            <div className="relative" ref={serviceSearchRef}>
                                <input
                                    type="text"
                                    value={serviceSearchTerm}
                                    onChange={(e) => setServiceSearchTerm(e.target.value)}
                                    placeholder="Поиск услуги..."
                                    className={inputClasses}
                                    onFocus={() => setIsServiceSearchFocused(true)}
                                    onBlur={() => {
                                        setTimeout(() => setIsServiceSearchFocused(false), 200);
                                    }}
                                />
                                {isServiceSearchFocused && (
                                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                        {/* Кнопки управления выбором */}
                                        <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 p-2 flex gap-2 z-20">
                                            <button
                                                type="button"
                                                onClick={handleSelectAllServices}
                                                className="px-3 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                            >
                                                Выбрать все
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDeselectAllServices}
                                                className="px-3 py-1 text-xs bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded transition-colors"
                                            >
                                                Снять выбор
                                            </button>
                                            {selectedServiceIds.size > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleAddSelectedServices}
                                                    className="px-3 py-1 text-xs bg-green-500 hover:bg-green-400 text-white rounded transition-colors ml-auto"
                                                >
                                                    Добавить выбранные ({selectedServiceIds.size})
                                                </button>
                                            )}
                                        </div>
                                        {services
                                            .filter(s => {
                                                if (serviceSearchTerm.trim()) {
                                                    return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                        (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                                }
                                                return true;
                                            })
                                            .filter(s => !calcServices.some(added => added.serviceId === s.id))
                                            .map(s => {
                                                const displayPrice = s.pricingType === 'fixed' 
                                                    ? `${(s.price || 0).toLocaleString('ru-RU')} ₽` 
                                                    : s.pricingType === 'standardHours' 
                                                        ? `${s.standardHours || 0} н/ч` 
                                                        : '0 ₽';
                                                const isSelected = selectedServiceIds.has(s.id);
                                                return (
                                                    <div
                                                        key={s.id}
                                                        className={`flex items-center px-4 py-2 hover:bg-cyan-500/20 dark:hover:bg-cyan-500/20 transition-colors cursor-pointer ${
                                                            isSelected ? 'bg-cyan-500/30 dark:bg-cyan-500/30' : ''
                                                        }`}
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        onClick={() => handleToggleServiceSelection(s.id)}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => handleToggleServiceSelection(s.id)}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="mr-3 w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
                                                        />
                                                        <div className="flex-1">
                                                            <div className="font-medium">{s.name}</div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                {s.code && `Код: ${s.code} • `}{displayPrice}
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleAddService(s.id);
                                                                setServiceSearchTerm('');
                                                                setIsServiceSearchFocused(false);
                                                            }}
                                                            className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                                        >
                                                            Добавить
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        {services.filter(s => {
                                            if (serviceSearchTerm.trim()) {
                                                return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                    (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                            }
                                            return true;
                                        }).filter(s => !calcServices.some(added => added.serviceId === s.id)).length === 0 && (
                                            <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                                Услуги не найдены
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <div className="mb-3 sm:mb-4">
                            {calcServices.length > 0 && (
                                <div className="mb-2 hidden sm:grid grid-cols-12 gap-1 sm:gap-2 text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 px-1 sm:px-2">
                                    <div className="col-span-5">Название услуги</div>
                                    <div className="col-span-1 text-center">Кол-во</div>
                                    <div className="col-span-1 text-center hidden md:block">Коэф</div>
                                    <div className="col-span-2 text-right">Цена (₽)</div>
                                    <div className="col-span-1 text-right hidden lg:block">Скидка (%)</div>
                                    <div className="col-span-1 text-right">Сумма</div>
                                    <div className="col-span-1 text-center">Действие</div>
                                </div>
                            )}
                            <div className="space-y-2 max-h-48 sm:max-h-60 overflow-y-auto">
                                {calcServices.map(s => {
                                    const serviceTotal = s.price * s.quantity * s.coefficient;
                                    const discountAmount = serviceTotal * (s.discount / 100);
                                    const serviceSum = serviceTotal - discountAmount;
                                    return (
                                        <div key={s.id} className="bg-white dark:bg-slate-800 p-2 sm:p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-400 transition-colors">
                                            {/* Десктопная версия */}
                                            <div className="hidden sm:grid grid-cols-12 gap-1 sm:gap-2 items-center">
                                                <div className="col-span-5">
                                                    <input
                                                        type="text"
                                                        value={s.name}
                                                        onChange={(e) => handleServiceChange(s.id, 'name', e.target.value)}
                                                        placeholder="Название услуги"
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        value={s.quantity}
                                                        onChange={(e) => handleServiceChange(s.id, 'quantity', Number(e.target.value) || 1)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-center text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1 hidden md:block">
                                                    <input
                                                        type="number"
                                                        step="0.1"
                                                        min="0.1"
                                                        value={s.coefficient}
                                                        onChange={(e) => handleServiceChange(s.id, 'coefficient', Number(e.target.value) || 0.1)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-center text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-2">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={s.price}
                                                        onChange={(e) => handleServiceChange(s.id, 'price', Number(e.target.value) || 0)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-right text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1 hidden lg:block">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max="100"
                                                        value={s.discount}
                                                        onChange={(e) => handleServiceChange(s.id, 'discount', Number(e.target.value) || 0)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-right text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1 text-right text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                                                    {serviceSum.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                </div>
                                                <div className="col-span-1 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveService(s.id)}
                                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded transition-colors"
                                                        title="Удалить"
                                                    >
                                                        <TrashIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                            {/* Мобильная версия */}
                                            <div className="sm:hidden space-y-2">
                                                <input
                                                    type="text"
                                                    value={s.name}
                                                    onChange={(e) => handleServiceChange(s.id, 'name', e.target.value)}
                                                    placeholder="Название услуги"
                                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                />
                                                <div className="grid grid-cols-3 gap-2">
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Кол-во</label>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            step="1"
                                                            value={s.quantity}
                                                            onChange={(e) => handleServiceChange(s.id, 'quantity', Number(e.target.value) || 1)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-center text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Цена</label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={s.price}
                                                            onChange={(e) => handleServiceChange(s.id, 'price', Number(e.target.value) || 0)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-right text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Скидка %</label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            max="100"
                                                            value={s.discount}
                                                            onChange={(e) => handleServiceChange(s.id, 'discount', Number(e.target.value) || 0)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-right text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                        Сумма: {serviceSum.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveService(s.id)}
                                                        className="text-red-500 hover:text-red-700 p-1 rounded transition-colors"
                                                        title="Удалить"
                                                    >
                                                        <TrashIcon className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        
                        <div className="mb-3 sm:mb-4">
                            <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Общая скидка на услуги (%)
                                {clientDiscount > 0 && (
                                    <span className="ml-2 text-[10px] sm:text-xs text-cyan-500">
                                        (Скидка клиента: {clientDiscount}%)
                                    </span>
                                )}
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={serviceDiscount}
                                onChange={(e) => setServiceDiscount(Number(e.target.value))}
                                className={inputClasses}
                            />
                        </div>
                        
                        <div className="text-right">
                            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Итого по услугам:</div>
                            <div className="text-lg sm:text-xl lg:text-2xl font-bold text-cyan-500 dark:text-cyan-400">
                                {totalServicesPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                            </div>
                        </div>
                    </div>
                    
                    {/* Запчасти */}
                    <div className="bg-slate-50 dark:bg-slate-900/50 p-3 sm:p-4 rounded-lg border border-slate-200 dark:border-slate-700">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0 mb-3 sm:mb-4">
                            <h3 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">Запчасти</h3>
                            <button
                                type="button"
                                onClick={handleAddCustomPart}
                                className="text-xs sm:text-sm bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1 px-2 sm:px-3 rounded-md transition-colors"
                            >
                                + Добавить вручную
                            </button>
                        </div>
                        
                        <div className="mb-4">
                            <div className="relative" ref={partSearchRef}>
                                <input
                                    type="text"
                                    value={partSearchTerm}
                                    onChange={(e) => setPartSearchTerm(e.target.value)}
                                    placeholder="Поиск товара..."
                                    className={inputClasses}
                                    onFocus={() => setIsPartSearchFocused(true)}
                                    onBlur={() => {
                                        setTimeout(() => setIsPartSearchFocused(false), 200);
                                    }}
                                />
                                {isPartSearchFocused && (
                                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                        {/* Кнопки управления выбором */}
                                        <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 p-2 flex gap-2 z-20">
                                            <button
                                                type="button"
                                                onClick={handleSelectAllParts}
                                                className="px-3 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                            >
                                                Выбрать все
                                            </button>
                                            <button
                                                type="button"
                                                onClick={handleDeselectAllParts}
                                                className="px-3 py-1 text-xs bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded transition-colors"
                                            >
                                                Снять выбор
                                            </button>
                                            {selectedPartIds.size > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleAddSelectedParts}
                                                    className="px-3 py-1 text-xs bg-green-500 hover:bg-green-400 text-white rounded transition-colors ml-auto"
                                                >
                                                    Добавить выбранные ({selectedPartIds.size})
                                                </button>
                                            )}
                                        </div>
                                        {inventory
                                            .filter(p => {
                                                if (partSearchTerm.trim()) {
                                                    return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                                                        (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                                                }
                                                return true;
                                            })
                                            .filter(p => !calcParts.some(added => added.partId === p.id))
                                            .map(p => {
                                                const isSelected = selectedPartIds.has(p.id);
                                                return (
                                                    <div
                                                        key={p.id}
                                                        className={`flex items-center px-4 py-2 transition-colors cursor-pointer ${
                                                            p.quantity <= 0 
                                                                ? 'opacity-50 cursor-not-allowed' 
                                                                : isSelected 
                                                                    ? 'bg-cyan-500/30 dark:bg-cyan-500/30 hover:bg-cyan-500/40 dark:hover:bg-cyan-500/40' 
                                                                    : 'hover:bg-cyan-500/20 dark:hover:bg-cyan-500/20'
                                                        }`}
                                                        onMouseDown={(e) => e.preventDefault()}
                                                        onClick={() => {
                                                            if (p.quantity > 0) {
                                                                handleTogglePartSelection(p.id);
                                                            }
                                                        }}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            disabled={p.quantity <= 0}
                                                            onChange={() => {
                                                                if (p.quantity > 0) {
                                                                    handleTogglePartSelection(p.id);
                                                                }
                                                            }}
                                                            onClick={(e) => e.stopPropagation()}
                                                            className="mr-3 w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
                                                        />
                                                        <div className="flex-1">
                                                            <div className="font-medium">{p.name}</div>
                                                            <div className="text-xs text-slate-500 dark:text-slate-400">
                                                                {p.sku && `Артикул: ${p.sku} • `}
                                                                Остаток: {p.quantity} {p.unit} • 
                                                                {p.price.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                                {p.quantity <= 0 && <span className="text-red-500 ml-2">(Нет в наличии)</span>}
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                if (p.quantity > 0) {
                                                                    handleAddPart(p.id);
                                                                    setPartSearchTerm('');
                                                                    setIsPartSearchFocused(false);
                                                                }
                                                            }}
                                                            disabled={p.quantity <= 0}
                                                            className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-400 disabled:cursor-not-allowed text-black rounded transition-colors"
                                                        >
                                                            Добавить
                                                        </button>
                                                    </div>
                                                );
                                            })}
                                        {inventory.filter(p => {
                                            if (partSearchTerm.trim()) {
                                                return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                                                    (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                                            }
                                            return true;
                                        }).filter(p => !calcParts.some(added => added.partId === p.id)).length === 0 && (
                                            <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                                Товары не найдены
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                        
                        <div className="mb-3 sm:mb-4">
                            {calcParts.length > 0 && (
                                <div className="mb-2 hidden sm:grid grid-cols-12 gap-1 sm:gap-2 text-[10px] sm:text-xs font-semibold text-slate-600 dark:text-slate-400 px-1 sm:px-2">
                                    <div className="col-span-5">Название запчасти</div>
                                    <div className="col-span-1 text-center">Кол-во</div>
                                    <div className="col-span-2 text-right">Цена (₽)</div>
                                    <div className="col-span-1 text-right hidden lg:block">Скидка (%)</div>
                                    <div className="col-span-2 text-right">Сумма</div>
                                    <div className="col-span-1 text-center">Действие</div>
                                </div>
                            )}
                            <div className="space-y-2 max-h-48 sm:max-h-60 overflow-y-auto">
                                {calcParts.map(p => {
                                    const partTotal = p.price * p.quantity;
                                    const discountAmount = partTotal * (p.discount / 100);
                                    const partSum = partTotal - discountAmount;
                                    return (
                                        <div key={p.id} className="bg-white dark:bg-slate-800 p-2 sm:p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:border-cyan-400 transition-colors">
                                            {/* Десктопная версия */}
                                            <div className="hidden sm:grid grid-cols-12 gap-1 sm:gap-2 items-center">
                                                <div className="col-span-5">
                                                    <input
                                                        type="text"
                                                        value={p.name}
                                                        onChange={(e) => handlePartChange(p.id, 'name', e.target.value)}
                                                        placeholder="Название запчасти"
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        step="1"
                                                        value={p.quantity}
                                                        onChange={(e) => handlePartChange(p.id, 'quantity', Number(e.target.value) || 1)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-center text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-2">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        value={p.price}
                                                        onChange={(e) => handlePartChange(p.id, 'price', Number(e.target.value) || 0)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-right text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-1 hidden lg:block">
                                                    <input
                                                        type="number"
                                                        step="0.01"
                                                        min="0"
                                                        max="100"
                                                        value={p.discount}
                                                        onChange={(e) => handlePartChange(p.id, 'discount', Number(e.target.value) || 0)}
                                                        className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 sm:p-2 rounded-md text-right text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                    />
                                                </div>
                                                <div className="col-span-2 text-right text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                                                    {partSum.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                </div>
                                                <div className="col-span-1 text-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemovePart(p.id)}
                                                        className="text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded transition-colors"
                                                        title="Удалить"
                                                    >
                                                        <TrashIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                            {/* Мобильная версия */}
                                            <div className="sm:hidden space-y-2">
                                                <input
                                                    type="text"
                                                    value={p.name}
                                                    onChange={(e) => handlePartChange(p.id, 'name', e.target.value)}
                                                    placeholder="Название запчасти"
                                                    className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-2 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                />
                                                <div className="grid grid-cols-3 gap-2">
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Кол-во</label>
                                                        <input
                                                            type="number"
                                                            min="1"
                                                            step="1"
                                                            value={p.quantity}
                                                            onChange={(e) => handlePartChange(p.id, 'quantity', Number(e.target.value) || 1)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-center text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Цена</label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            value={p.price}
                                                            onChange={(e) => handlePartChange(p.id, 'price', Number(e.target.value) || 0)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-right text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[10px] text-slate-500 mb-1">Скидка %</label>
                                                        <input
                                                            type="number"
                                                            step="0.01"
                                                            min="0"
                                                            max="100"
                                                            value={p.discount}
                                                            onChange={(e) => handlePartChange(p.id, 'discount', Number(e.target.value) || 0)}
                                                            className="w-full bg-slate-50 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-white p-1.5 rounded-md text-right text-xs focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                        />
                                                    </div>
                                                </div>
                                                <div className="flex justify-between items-center">
                                                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                                        Сумма: {partSum.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemovePart(p.id)}
                                                        className="text-red-500 hover:text-red-700 p-1 rounded transition-colors"
                                                        title="Удалить"
                                                    >
                                                        <TrashIcon className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                        
                        <div className="mb-3 sm:mb-4">
                            <label className="block text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Общая скидка на запчасти (%)
                                {clientDiscount > 0 && (
                                    <span className="ml-2 text-[10px] sm:text-xs text-cyan-500">
                                        (Скидка клиента: {clientDiscount}%)
                                    </span>
                                )}
                            </label>
                            <input
                                type="number"
                                min="0"
                                max="100"
                                step="0.01"
                                value={partsDiscount}
                                onChange={(e) => setPartsDiscount(Number(e.target.value))}
                                className={inputClasses}
                            />
                        </div>
                        
                        <div className="text-right">
                            <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">Итого по запчастям:</div>
                            <div className="text-lg sm:text-xl lg:text-2xl font-bold text-cyan-500 dark:text-cyan-400">
                                {totalPartsPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                            </div>
                        </div>
                    </div>
                </div>
                
                {/* Итоговая сумма */}
                <div className="p-3 sm:p-4 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 sm:gap-0">
                        <div>
                            <div className="text-white/80 text-xs sm:text-sm mb-1">Общая стоимость</div>
                            <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white">
                                {totalPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                            </div>
                        </div>
                        <div className="text-left sm:text-right text-white/80 text-xs sm:text-sm mt-2 sm:mt-0">
                            <div>Услуги: {totalServicesPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</div>
                            <div>Запчасти: {totalPartsPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</div>
                        </div>
                    </div>
                </div>
                
                <div className="flex flex-col sm:flex-row justify-end gap-2 sm:gap-4 pt-4">
                    <button type="button" onClick={onClose} className="w-full sm:w-auto py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200 text-sm sm:text-base">Отмена</button>
                    {formData.clientId && onTransferToOrder && (
                        <button
                            type="button"
                            onClick={(e) => handleSubmit(e, true)}
                            className="w-full sm:w-auto py-2 px-4 bg-green-500 hover:bg-green-400 text-white font-bold rounded-md transition-colors text-sm sm:text-base"
                        >
                            Сохранить и создать заказ-наряд
                        </button>
                    )}
                    <button type="submit" className="w-full sm:w-auto py-2 px-4 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors text-sm sm:text-base">Сохранить</button>
                </div>
            </form>
        </Modal>
    );
});

const WorkOrderModal = ({ isOpen, onClose, onSave, item, clients, vehicles, services, inventory, employees, workOrders, currentUser }: {
    isOpen: boolean;
    onClose: () => void;
    onSave: (order: WorkOrder, originalOrder?: WorkOrder, andPrint?: boolean) => void;
    item: WorkOrder | null;
    clients: User[];
    vehicles: Vehicle[];
    services: Service[];
    inventory: InventoryItem[];
    employees: User[];
    workOrders: WorkOrder[];
    currentUser?: User | null;
}) => {
    // Функция для генерации следующего номера заказ-наряда
    const getNextOrderNumber = (): string => {
        if (workOrders.length === 0) return '1';
        
        // Находим максимальный номер из существующих заказ-нарядов
        const maxNumber = workOrders.reduce((max, order) => {
            const num = parseInt(order.orderNumber, 10);
            return isNaN(num) ? max : Math.max(max, num);
        }, 0);
        
        return (maxNumber + 1).toString();
    };

    // Мемоизируем пустой заказ, чтобы он не пересоздавался при каждом рендере
    const emptyOrderTemplate = useMemo(() => ({
        orderNumber: '', // Будет установлен в useEffect
        clientId: 0, 
        clientName: '', 
        vehicleId: 0, 
        description: '', 
        recommendations: '', 
        status: 'Новая' as const, 
        createdAt: new Date().toISOString().split('T')[0], 
        scheduledDate: undefined, 
        scheduledTime: undefined, 
        services: [], 
        parts: [], 
        totalPrice: 0, 
        employeeId: undefined,
        managerId: undefined,
        serviceDiscount: 0,
        partsDiscount: 0,
        mileage: undefined,
        paymentMethod: 'cash' as const,
        isLegalEntity: false,
        inn: '',
        ogrn: '',
        kpp: '',
        bik: '',
        okpo: '',
        accountNumber: ''
    }), []);
    
    const [formData, setFormData] = useState<Omit<WorkOrder, 'id'>>(emptyOrderTemplate);
    const [clientVehicles, setClientVehicles] = useState<Vehicle[]>([]);
    const [isLoadingCompanyData, setIsLoadingCompanyData] = useState(false);
    const [serviceSearchTerm, setServiceSearchTerm] = useState('');
    const [partSearchTerm, setPartSearchTerm] = useState('');
    const [clientSearchTerm, setClientSearchTerm] = useState('');
    const [isServiceSearchFocused, setIsServiceSearchFocused] = useState(false);
    const [isPartSearchFocused, setIsPartSearchFocused] = useState(false);
    const [isClientSearchFocused, setIsClientSearchFocused] = useState(false);
    const [selectedServiceIds, setSelectedServiceIds] = useState<Set<number>>(new Set());
    const [selectedPartIds, setSelectedPartIds] = useState<Set<number>>(new Set());
    const serviceSearchRef = React.useRef<HTMLDivElement>(null);
    const partSearchRef = React.useRef<HTMLDivElement>(null);
    const clientSearchRef = React.useRef<HTMLDivElement>(null);
    
    // Закрытие выпадающих списков при клике вне области
    // Используем capture: false и passive: true для предотвращения конфликтов
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Предотвращаем обработку, если событие было остановлено
            if (event.defaultPrevented) {
                return;
            }
            
            // Проверяем только реальные клики пользователя, не программные
            if (event.isTrusted) {
                if (serviceSearchRef.current && !serviceSearchRef.current.contains(event.target as Node)) {
                    setIsServiceSearchFocused(false);
                }
                if (partSearchRef.current && !partSearchRef.current.contains(event.target as Node)) {
                    setIsPartSearchFocused(false);
                }
                if (clientSearchRef.current && !clientSearchRef.current.contains(event.target as Node)) {
                    setIsClientSearchFocused(false);
                }
            }
        };
        
        // Используем capture: false и passive: true для предотвращения конфликтов
        document.addEventListener('mousedown', handleClickOutside, { capture: false, passive: true });
        return () => {
            document.removeEventListener('mousedown', handleClickOutside, { capture: false });
        };
    }, []);

    // Получаем скидку клиента из базы
    const clientDiscount = useMemo(() => {
        if (!formData.clientId) return 0;
        const client = clients.find(c => c.id === formData.clientId);
        return client?.discountCard || 0;
    }, [formData.clientId, clients]);
    
    const totalServicesPrice = useMemo(() => {
        const baseTotal = formData.services.reduce((sum, s) => {
            const serviceTotal = (s.price || 0) * (s.quantity || 1) * (s.coefficient || 1);
            const discountAmount = serviceTotal * ((s.discount || 0) / 100);
            return sum + serviceTotal - discountAmount;
        }, 0);
        
        // Применяем общую скидку на услуги и скидку клиента
        const orderDiscount = formData.serviceDiscount || 0;
        const totalDiscount = Math.max(orderDiscount, clientDiscount); // Используем максимальную скидку
        return baseTotal * (1 - totalDiscount / 100);
    }, [formData.services, formData.serviceDiscount, clientDiscount]);
    
    const totalPartsPrice = useMemo(() => {
        const baseTotal = formData.parts.reduce((sum, p) => {
            const partTotal = (p.price || 0) * (p.quantity || 1);
            const discountAmount = partTotal * ((p.discount || 0) / 100);
            return sum + partTotal - discountAmount;
        }, 0);
        
        // Применяем общую скидку на товары и скидку клиента
        const orderDiscount = formData.partsDiscount || 0;
        const totalDiscount = Math.max(orderDiscount, clientDiscount); // Используем максимальную скидку
        return baseTotal * (1 - totalDiscount / 100);
    }, [formData.parts, formData.partsDiscount, clientDiscount]);
    
    useEffect(() => {
        setFormData(prev => ({...prev, totalPrice: totalServicesPrice + totalPartsPrice}));
    }, [totalServicesPrice, totalPartsPrice]);

    // Мемоизируем номер заказа, чтобы он не пересчитывался при каждом рендере
    const nextOrderNumber = useMemo(() => getNextOrderNumber(), [workOrders.length]);
    
    // Используем ref для отслеживания, была ли форма уже инициализирована
    const isInitializedRef = useRef(false);
    const lastItemIdRef = useRef<number | null>(null);
    
    useEffect(() => {
        // Инициализируем форму только при открытии модального окна
        if (!isOpen) {
            isInitializedRef.current = false;
            lastItemIdRef.current = null;
            return;
        }
        
        // Если модальное окно открыто, но форма уже инициализирована и item не изменился, не сбрасываем
        const currentItemId = item?.id || null;
        if (isInitializedRef.current && lastItemIdRef.current === currentItemId) {
            return;
        }
        
        isInitializedRef.current = true;
        lastItemIdRef.current = currentItemId;
        
        // Сбрасываем поисковые термины
        setClientSearchTerm('');
        setServiceSearchTerm('');
        setPartSearchTerm('');
        setIsClientSearchFocused(false);
        setIsServiceSearchFocused(false);
        setIsPartSearchFocused(false);
        setSelectedServiceIds(new Set());
        setSelectedPartIds(new Set());
        
        if (item) {
          const clientName = clients.find(c => c.id === item.clientId)?.name || '';
          setFormData({ ...item, clientName });
        }
        else {
            // При создании нового заказ-наряда генерируем новый номер
            // Автоматически выбираем менеджера, если текущий пользователь - менеджер или администратор
            let defaultManagerId: number | undefined = undefined;
            if (currentUser && (currentUser.role === 'admin' || currentUser.position === 'Менеджер')) {
                defaultManagerId = currentUser.id;
            }
            
            setFormData({ 
                ...emptyOrderTemplate, 
                orderNumber: nextOrderNumber,
                createdAt: new Date().toISOString().split('T')[0],
                managerId: defaultManagerId
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [item?.id, isOpen]); // Минимальные зависимости - clients и currentUser доступны через замыкание, но не вызывают пересоздание

    useEffect(() => {
        if (formData.clientId) {
            setClientVehicles(vehicles.filter(v => v.ownerId === formData.clientId));
        } else {
            setClientVehicles([]);
        }
    }, [formData.clientId, vehicles]);

    const handleBaseChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        let parsedValue: any = value;
        
        if (['clientId', 'vehicleId', 'employeeId', 'managerId'].includes(name)) {
            parsedValue = parseInt(value) || undefined;
        } else if (name === 'serviceDiscount' || name === 'partsDiscount') {
            parsedValue = value === '' ? 0 : parseFloat(value) || 0;
        } else if (name === 'mileage') {
            parsedValue = value === '' ? undefined : parseInt(value) || undefined;
        } else if (name === 'isLegalEntity') {
            // Обработка чекбокса
            parsedValue = (e.target as HTMLInputElement).checked;
        } else if (['inn', 'ogrn', 'kpp', 'bik', 'okpo', 'accountNumber'].includes(name)) {
            // Обработка текстовых полей для юридического лица
            parsedValue = value;
        } else if (type === 'number') {
            parsedValue = value === '' ? undefined : parseFloat(value);
        }
        
        const newFormData = { ...formData, [name]: parsedValue };

        // Если статус изменился на "Завершено" или "Не оплачен", устанавливаем completedAt
        if (name === 'status' && (parsedValue === 'Завершено' || parsedValue === 'Не оплачен')) {
            if (!newFormData.completedAt) {
                newFormData.completedAt = new Date().toISOString().split('T')[0];
            }
        } else if (name === 'status' && parsedValue !== 'Завершено' && parsedValue !== 'Не оплачен') {
            // Если статус изменился на другой (не завершенный), очищаем completedAt
            newFormData.completedAt = undefined;
        }

        // Если снимаем галочку юридического лица, очищаем поля
        if (name === 'isLegalEntity' && !parsedValue) {
            newFormData.inn = '';
            newFormData.ogrn = '';
            newFormData.kpp = '';
            newFormData.bik = '';
            newFormData.okpo = '';
            newFormData.accountNumber = '';
        }

        if (name === 'clientId') {
            newFormData.vehicleId = 0;
            newFormData.clientName = clients.find(c => c.id === parsedValue)?.name || '';
        }

        setFormData(newFormData);
    };
    
    // Функция для автозаполнения данных компании по ИНН
    const fetchCompanyDataByInn = async (inn: string) => {
        if (!inn || inn.length < 10) {
            alert('Введите корректный ИНН (минимум 10 символов)');
            return;
        }
        
        setIsLoadingCompanyData(true);
        try {
            // Проверяем, есть ли сохраненный API ключ в серверных настройках
            let apiKey = '';
            try {
                const response = await apiService.getUserSetting('dadata_api_key');
                apiKey = response.success && response.data ? response.data.value : '';
            } catch (error) {
                logger.warn('Не удалось загрузить API ключ DaData:', error);
            }
            
            if (!apiKey || apiKey === '') {
                // Если API ключ не настроен, предлагаем ввести его или использовать альтернативный метод
                const useApi = confirm(
                    'Для автозаполнения по ИНН требуется API ключ от da-data.ru.\n\n' +
                    'Нажмите "OK" для ввода API ключа, или "Отмена" для ручного заполнения.\n\n' +
                    'Вы можете получить бесплатный API ключ на сайте dadata.ru'
                );
                
                if (useApi) {
                    const key = prompt('Введите API ключ от da-data.ru:');
                    if (key && key.trim()) {
                        try {
                            await apiService.setUserSetting('dadata_api_key', key.trim());
                            // Повторяем запрос с новым ключом
                            return fetchCompanyDataByInn(inn);
                        } catch (error) {
                            logger.error('Ошибка при сохранении API ключа:', error);
                        }
                    } else {
                        alert('API ключ не введен. Заполните поля вручную.');
                        setIsLoadingCompanyData(false);
                        return;
                    }
                } else {
                    setIsLoadingCompanyData(false);
                    return;
                }
            }
            
            // Используем API da-data.ru для получения данных по ИНН
            const response = await fetch(`https://suggestions.dadata.ru/suggestions/api/4_1/rs/findById/party`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'Authorization': `Token ${apiKey}`
                },
                body: JSON.stringify({ query: inn })
            });
            
            if (!response.ok) {
                if (response.status === 403) {
                    // Неверный API ключ
                    try {
                        await apiService.deleteUserSetting('dadata_api_key');
                    } catch (error) {
                        logger.warn('Ошибка при удалении API ключа:', error);
                    }
                    alert('Неверный API ключ. Пожалуйста, введите корректный ключ.');
                    setIsLoadingCompanyData(false);
                    return;
                }
                throw new Error('Ошибка при получении данных');
            }
            
            const data = await response.json();
            
            if (data.suggestions && data.suggestions.length > 0) {
                const company = data.suggestions[0].data;
                setFormData(prev => ({
                    ...prev,
                    inn: company.inn || prev.inn || '',
                    ogrn: company.ogrn || prev.ogrn || '',
                    kpp: company.kpp || prev.kpp || '',
                    bik: company.bank?.bik || prev.bik || '',
                    okpo: company.okpo || prev.okpo || '',
                    accountNumber: company.bank?.account || prev.accountNumber || ''
                }));
            } else {
                alert('Компания с таким ИНН не найдена');
            }
        } catch (error) {
            logger.error('Ошибка при получении данных компании:', error);
            // Если API недоступен, показываем сообщение
            alert('Не удалось получить данные по ИНН. Проверьте подключение к интернету или заполните поля вручную.');
        } finally {
            setIsLoadingCompanyData(false);
        }
    };
    
    const handleAddService = (serviceId: number) => {
        const serviceToAdd = services.find(s => s.id === serviceId);
        // Проверяем, не добавлена ли уже эта услуга в текущий заказ-наряд
        // Сравниваем по serviceId (если есть) или по id (для обратной совместимости)
        if (serviceToAdd && !formData.services.some(s => (s.serviceId === serviceId) || (s.id === serviceId && !s.serviceId))) {
            let price = 0;
            if (serviceToAdd.pricingType === 'fixed') {
                price = serviceToAdd.price || 0;
            } else if (serviceToAdd.pricingType === 'standardHours' && serviceToAdd.standardHours) {
                // Для норма-часа цена будет рассчитываться при расчете зарплаты, но можем установить примерную цену
                // Находим исполнителя и его ставку за норма-час
                const employee = employees.find(e => e.id === formData.employeeId);
                if (employee) {
                    const settings = null; // TODO: Интегрировать с новым PayrollService
                    if (settings?.standardHourRate) {
                        price = serviceToAdd.standardHours * settings.standardHourRate;
                    }
                }
                // Если нет ставки, оставляем 0 - цена будет введена вручную
            }
            
            const newService: WorkOrderService = {
                id: serviceToAdd.id, // Временно используем ID услуги, сервер заменит на ID записи
                serviceId: serviceToAdd.id, // Сохраняем ID услуги из справочника
                name: serviceToAdd.name,
                code: serviceToAdd.code,
                description: '',
                quantity: 1,
                coefficient: 1,
                price: price,
                pricingType: serviceToAdd.pricingType,
                standardHours: serviceToAdd.standardHours,
                discount: 0
            };
            setFormData(prev => ({ ...prev, services: [...prev.services, newService]}));
        }
    };
    
    const handleAddCustomService = () => {
        // ВАЖНО: Не создаем временный ID - он будет создан на сервере при сохранении заказ-наряда
        const newService: WorkOrderService = {
            id: 0, // 0 означает новый элемент, сервер сгенерирует ID
            serviceId: undefined, // Кастомная услуга, нет ID из справочника
            name: '',
            code: '',
            description: '',
            quantity: 1,
            coefficient: 1,
            price: 0,
            pricingType: 'fixed',
            discount: 0
        };
        setFormData(prev => ({ ...prev, services: [...prev.services, newService]}));
    };
    
    const handleServiceChange = (serviceId: number, field: keyof WorkOrderService, value: string | number) => {
        setFormData(prev => ({
            ...prev,
            services: prev.services.map(s => s.id === serviceId ? { ...s, [field]: value } : s)
        }));
    };
    
    const handleRemoveService = (serviceId: number) => {
        setFormData(prev => ({ ...prev, services: prev.services.filter(s => s.id !== serviceId)}));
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
            // Проверяем, не добавлена ли уже эта услуга в текущий заказ-наряд
            // Сравниваем по serviceId (если есть) или по id (для обратной совместимости)
            .filter(s => !formData.services.some(added => (added.serviceId === s.id) || (added.id === s.id && !added.serviceId)))
            .map(s => s.id);
        setSelectedServiceIds(new Set(availableServices));
    };
    
    // Снять выбор со всех услуг
    const handleDeselectAllServices = () => {
        setSelectedServiceIds(new Set());
    };
    
    const handleAddPart = (partId: number) => {
        const partToAdd = inventory.find(p => p.id === partId);
        // Проверяем, не добавлен ли уже этот товар в текущий заказ-наряд
        // Сравниваем по inventoryItemId (если есть) или по id (для обратной совместимости)
        if (partToAdd && !formData.parts.some(p => (p.inventoryItemId === partId) || (p.id === partId && !p.inventoryItemId))) {
            const newPart: WorkOrderPart = {
                id: partToAdd.id, // Временно используем ID товара, сервер заменит на ID записи
                inventoryItemId: partToAdd.id, // Сохраняем ID товара из справочника
                name: partToAdd.name,
                unit: partToAdd.unit,
                quantity: 1,
                price: partToAdd.price, // Цена продажи с наценкой (НЕ себестоимость!)
                costPrice: partToAdd.costPrice || undefined, // Сохраняем себестоимость для расчета прибыли менеджера
                discount: 0
            };
            setFormData(prev => ({ ...prev, parts: [...prev.parts, newPart]}));
        }
    };
    
    // Массовое добавление выбранных товаров
    const handleAddSelectedParts = () => {
        selectedPartIds.forEach(partId => {
            if (inventory.find(p => p.id === partId)?.quantity > 0) {
                handleAddPart(partId);
            }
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
            // Проверяем, не добавлен ли уже этот товар в текущий заказ-наряд
            // Сравниваем по inventoryItemId (если есть) или по id (для обратной совместимости)
            .filter(p => !formData.parts.some(added => (added.inventoryItemId === p.id) || (added.id === p.id && !added.inventoryItemId)))
            .filter(p => p.quantity > 0) // Только товары в наличии
            .map(p => p.id);
        setSelectedPartIds(new Set(availableParts));
    };
    
    // Снять выбор со всех товаров
    const handleDeselectAllParts = () => {
        setSelectedPartIds(new Set());
    };

    const handlePartChange = (partId: number, field: keyof WorkOrderPart, value: string | number) => {
        setFormData(prev => ({
            ...prev,
            parts: prev.parts.map(p => p.id === partId ? { ...p, [field]: value } : p)
        }));
    }
    
    const handleRemovePart = (partId: number) => {
        setFormData(prev => ({ ...prev, parts: prev.parts.filter(p => p.id !== partId)}));
    };

    const handleSubmit = (e: React.FormEvent, andPrint = false) => {
        e.preventDefault();
        if (!formData.clientId || !formData.vehicleId) {
            alert('Пожалуйста, выберите клиента и автомобиль.');
            return;
        }
        // Для новых заказ-нарядов НЕ передаем id - сервер сгенерирует его автоматически
        const orderToSave: WorkOrder = { ...formData, id: item?.id || 0 };
        if (!item?.id) {
            delete (orderToSave as any).id;
        }
        onSave(orderToSave, item || undefined, andPrint);
        onClose();
    };
    
    const inputClasses = "w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50";

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={item ? `Редактировать заказ-наряд №${item.orderNumber}` : 'Новый заказ-наряд'} size="4xl">
            <form onSubmit={(e) => handleSubmit(e, false)} className="space-y-6">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Номер заказ-наряда</label>
                        <input 
                            type="text" 
                            name="orderNumber" 
                            value={formData.orderNumber} 
                            onChange={handleBaseChange} 
                            placeholder="Номер заказ-наряда" 
                            required 
                            readOnly={!item}
                            className={`${inputClasses} ${!item ? 'bg-slate-200 dark:bg-slate-700 cursor-not-allowed' : ''}`}
                            title={!item ? 'Номер генерируется автоматически' : ''}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата создания</label>
                    <input type="date" name="createdAt" value={formData.createdAt} onChange={handleBaseChange} required className={inputClasses} />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Дата планируемого обслуживания</label>
                        <input type="date" name="scheduledDate" value={formData.scheduledDate || ''} onChange={handleBaseChange} className={inputClasses} />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Время планируемого обслуживания</label>
                        <input type="time" name="scheduledTime" value={formData.scheduledTime || ''} onChange={handleBaseChange} className={inputClasses} />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="relative" ref={clientSearchRef}>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Клиент *</label>
                        {formData.clientId ? (
                            <div className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={formData.clientName || clients.find(c => c.id === formData.clientId)?.name || ''}
                                    readOnly
                                    className={`${inputClasses} flex-1`}
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        setFormData(prev => ({ ...prev, clientId: 0, clientName: '', vehicleId: 0 }));
                                        setClientSearchTerm('');
                                    }}
                                    className="px-3 py-2 bg-red-500 hover:bg-red-400 text-white rounded-md transition-colors"
                                    title="Очистить выбор клиента"
                                >
                                    <XIcon className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <>
                                <input
                                    type="text"
                                    value={clientSearchTerm}
                                    onChange={(e) => setClientSearchTerm(e.target.value)}
                                    placeholder="Поиск клиента..."
                                    className={inputClasses}
                                    onFocus={() => setIsClientSearchFocused(true)}
                                    onBlur={() => {
                                        // Не закрываем сразу, чтобы можно было кликнуть на элемент списка
                                        setTimeout(() => setIsClientSearchFocused(false), 200);
                                    }}
                                />
                                {isClientSearchFocused && (
                                    <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                        {clients
                                            .filter(c => {
                                                if (clientSearchTerm.trim()) {
                                                    return c.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                                                        (c.email && c.email.toLowerCase().includes(clientSearchTerm.toLowerCase())) ||
                                                        (c.phone && c.phone.includes(clientSearchTerm));
                                                }
                                                return true; // Показываем все, если поиск пустой
                                            })
                                            .map(c => (
                                                <button
                                                    key={c.id}
                                                    type="button"
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => {
                                                        setFormData(prev => ({
                                                            ...prev,
                                                            clientId: c.id,
                                                            clientName: c.name,
                                                            vehicleId: 0
                                                        }));
                                                        setClientSearchTerm('');
                                                        setIsClientSearchFocused(false);
                                                    }}
                                                    className="w-full text-left px-4 py-2 hover:bg-cyan-500 hover:text-black dark:hover:bg-cyan-500 dark:hover:text-black transition-colors"
                                                >
                                                    <div className="font-medium">{c.name}</div>
                                                    {(c.email || c.phone) && (
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                                            {c.phone && `Тел: ${c.phone}`}
                                                            {c.phone && c.email && ' • '}
                                                            {c.email && `Email: ${c.email}`}
                                                        </div>
                                                    )}
                                                </button>
                                            ))}
                                        {clients.filter(c => {
                                            if (clientSearchTerm.trim()) {
                                                return c.name.toLowerCase().includes(clientSearchTerm.toLowerCase()) ||
                                                    (c.email && c.email.toLowerCase().includes(clientSearchTerm.toLowerCase())) ||
                                                    (c.phone && c.phone.includes(clientSearchTerm));
                                            }
                                            return true;
                                        }).length === 0 && (
                                            <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                                Клиенты не найдены
                                            </div>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Автомобиль *</label>
                        <select name="vehicleId" value={formData.vehicleId} onChange={handleBaseChange} required disabled={!formData.clientId} className={inputClasses}>
                            <option value={0}>Выберите автомобиль</option>
                            {clientVehicles.map(v => <option key={v.id} value={v.id}>{`${v.brand} ${v.model} (${v.plate || v.vin})`}</option>)}
                        </select>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Пробег автомобиля (км)</label>
                        <input
                            type="number"
                            name="mileage"
                            value={formData.mileage || ''}
                            onChange={handleBaseChange}
                            min="0"
                            step="1"
                            placeholder="Введите пробег"
                            className={inputClasses}
                        />
                    </div>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <select name="status" value={formData.status} onChange={handleBaseChange} required className={inputClasses}>
                        {(['Новая', 'В работе', 'Ожидает запчастей', 'Готов к выдаче', 'Завершено'] as const).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                     <select name="employeeId" value={formData.employeeId || ''} onChange={handleBaseChange} className={inputClasses}>
                        <option value="">Назначить исполнителя</option>
                        {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <select name="managerId" value={formData.managerId || ''} onChange={handleBaseChange} className={inputClasses}>
                        <option value="">Назначить менеджера</option>
                        {employees.filter(e => e.position === 'Менеджер').map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                    </select>
                    <div className="text-sm text-slate-500 dark:text-slate-400 flex items-center">
                        <span>Менеджер получает бонус от продажи запчастей в этом заказ-наряде</span>
                    </div>
                </div>
                
                {/* Способ оплаты и юридическое лицо */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Способ оплаты</label>
                        <select 
                            name="paymentMethod" 
                            value={formData.paymentMethod || 'cash'} 
                            onChange={handleBaseChange} 
                            className={inputClasses}
                            required
                        >
                            <option value="cash">Наличный расчет</option>
                            <option value="card">Банковская карта</option>
                            <option value="transfer">Безналичный расчет</option>
                        </select>
                    </div>
                    <div className="flex items-center">
                        <label className="flex items-center cursor-pointer">
                            <input
                                type="checkbox"
                                name="isLegalEntity"
                                checked={formData.isLegalEntity || false}
                                onChange={handleBaseChange}
                                className="w-5 h-5 text-cyan-500 border-slate-300 rounded focus:ring-cyan-500 focus:ring-2 dark:bg-slate-700 dark:border-slate-600"
                            />
                            <span className="ml-2 text-sm font-medium text-slate-700 dark:text-slate-300">Юридическое лицо</span>
                        </label>
                    </div>
                </div>
                
                {/* Поля для юридического лица */}
                {formData.isLegalEntity && (
                    <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                        <h4 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">Реквизиты юридического лица</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                    ИНН *
                                    <button
                                        type="button"
                                        onClick={() => fetchCompanyDataByInn(formData.inn || '')}
                                        disabled={isLoadingCompanyData || !formData.inn || formData.inn.length < 10}
                                        className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-400 disabled:cursor-not-allowed text-white rounded transition-colors"
                                    >
                                        {isLoadingCompanyData ? 'Загрузка...' : 'Заполнить по ИНН'}
                                    </button>
                                </label>
                                <input
                                    type="text"
                                    name="inn"
                                    value={formData.inn || ''}
                                    onChange={handleBaseChange}
                                    placeholder="ИНН"
                                    maxLength={12}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">ОГРН</label>
                                <input
                                    type="text"
                                    name="ogrn"
                                    value={formData.ogrn || ''}
                                    onChange={handleBaseChange}
                                    placeholder="ОГРН"
                                    maxLength={15}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">КПП</label>
                                <input
                                    type="text"
                                    name="kpp"
                                    value={formData.kpp || ''}
                                    onChange={handleBaseChange}
                                    placeholder="КПП"
                                    maxLength={9}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">БИК</label>
                                <input
                                    type="text"
                                    name="bik"
                                    value={formData.bik || ''}
                                    onChange={handleBaseChange}
                                    placeholder="БИК"
                                    maxLength={9}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">ОКПО</label>
                                <input
                                    type="text"
                                    name="okpo"
                                    value={formData.okpo || ''}
                                    onChange={handleBaseChange}
                                    placeholder="ОКПО"
                                    maxLength={10}
                                    className={inputClasses}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Расчетный счет</label>
                                <input
                                    type="text"
                                    name="accountNumber"
                                    value={formData.accountNumber || ''}
                                    onChange={handleBaseChange}
                                    placeholder="Расчетный счет клиента"
                                    maxLength={20}
                                    className={inputClasses}
                                />
                            </div>
                        </div>
                    </div>
                )}
                
                 <textarea name="description" value={formData.description} onChange={handleBaseChange} placeholder="Описание работ" rows={3} className={inputClasses}></textarea>
                 <textarea name="recommendations" value={formData.recommendations} onChange={handleBaseChange} placeholder="Особые данные и рекомендации" rows={3} className={inputClasses}></textarea>
                 
                {/* Скидки */}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <h4 className="text-lg font-semibold mb-4 text-slate-800 dark:text-slate-200">Скидки</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Скидка на услуги (%)
                                {clientDiscount > 0 && (
                                    <span className="ml-2 text-xs text-cyan-500">
                                        (Скидка клиента: {clientDiscount}%)
                                    </span>
                                )}
                            </label>
                            <input
                                type="number"
                                name="serviceDiscount"
                                min="0"
                                max="100"
                                step="0.01"
                                value={formData.serviceDiscount || 0}
                                onChange={handleBaseChange}
                                className={inputClasses}
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                Скидка на товары (%)
                                {clientDiscount > 0 && (
                                    <span className="ml-2 text-xs text-cyan-500">
                                        (Скидка клиента: {clientDiscount}%)
                                    </span>
                                )}
                            </label>
                            <input
                                type="number"
                                name="partsDiscount"
                                min="0"
                                max="100"
                                step="0.01"
                                value={formData.partsDiscount || 0}
                                onChange={handleBaseChange}
                                className={inputClasses}
                                placeholder="0"
                            />
                        </div>
                    </div>
                    {clientDiscount > 0 && (
                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                            Используется максимальная скидка: {Math.max(formData.serviceDiscount || 0, clientDiscount)}% для услуг, {Math.max(formData.partsDiscount || 0, clientDiscount)}% для товаров
                        </p>
                    )}
                </div>
                 
                {/* Services Section */}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Услуги</h4>
                        <button 
                            type="button"
                            onClick={handleAddCustomService}
                            className="text-sm bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-1 px-3 rounded-md transition-colors"
                        >
                            + Добавить услугу вручную
                        </button>
                    </div>
                    <div className="flex gap-2 mb-2">
                        <div className="flex-grow relative" ref={serviceSearchRef}>
                            <input
                                type="text"
                                value={serviceSearchTerm}
                                onChange={(e) => setServiceSearchTerm(e.target.value)}
                                placeholder="Поиск услуги..."
                                className={inputClasses}
                                onFocus={() => setIsServiceSearchFocused(true)}
                                onBlur={() => {
                                    // Не закрываем сразу, чтобы можно было кликнуть на элемент списка
                                    setTimeout(() => setIsServiceSearchFocused(false), 200);
                                }}
                            />
                            {isServiceSearchFocused && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                    {/* Кнопки управления выбором */}
                                    <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 p-2 flex gap-2 z-20">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllServices}
                                            className="px-3 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                        >
                                            Выбрать все
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDeselectAllServices}
                                            className="px-3 py-1 text-xs bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded transition-colors"
                                        >
                                            Снять выбор
                                        </button>
                                        {selectedServiceIds.size > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleAddSelectedServices}
                                                className="px-3 py-1 text-xs bg-green-500 hover:bg-green-400 text-white rounded transition-colors ml-auto"
                                            >
                                                Добавить выбранные ({selectedServiceIds.size})
                                            </button>
                                        )}
                                    </div>
                                    {services
                                        .filter(s => {
                                            if (serviceSearchTerm.trim()) {
                                                return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                    (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                            }
                                            return true; // Показываем все, если поиск пустой
                                        })
                                        // Проверяем, не добавлена ли уже эта услуга в текущий заказ-наряд
                                        // Сравниваем по serviceId (если есть) или по id (для обратной совместимости)
                                        .filter(s => !formData.services.some(added => (added.serviceId === s.id) || (added.id === s.id && !added.serviceId)))
                                        .map(s => {
                                            const displayPrice = s.pricingType === 'fixed' 
                                                ? `${(s.price || 0).toLocaleString('ru-RU')} ₽` 
                                                : s.pricingType === 'standardHours' 
                                                    ? `${s.standardHours || 0} н/ч` 
                                                    : '0 ₽';
                                            const isSelected = selectedServiceIds.has(s.id);
                                            return (
                                                <div
                                                    key={s.id}
                                                    className={`flex items-center px-4 py-2 hover:bg-cyan-500/20 dark:hover:bg-cyan-500/20 transition-colors cursor-pointer ${
                                                        isSelected ? 'bg-cyan-500/30 dark:bg-cyan-500/30' : ''
                                                    }`}
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => handleToggleServiceSelection(s.id)}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => handleToggleServiceSelection(s.id)}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="mr-3 w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="font-medium">{s.name}</div>
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                                            {s.code && `Код: ${s.code} • `}{displayPrice}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleAddService(s.id);
                                                            setServiceSearchTerm('');
                                                            setIsServiceSearchFocused(false);
                                                        }}
                                                        className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                                    >
                                                        Добавить
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    {services.filter(s => {
                                        if (serviceSearchTerm.trim()) {
                                            return s.name.toLowerCase().includes(serviceSearchTerm.toLowerCase()) ||
                                                (s.code && s.code.toLowerCase().includes(serviceSearchTerm.toLowerCase()));
                                        }
                                        return true;
                                    }).filter(s => !formData.services.some(added => added.id === s.id)).length === 0 && (
                                        <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                            Услуги не найдены
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="space-y-2">
                        {formData.services.map(s => {
                            const isCustomService = !services.find(svc => svc.id === s.id);
                            return (
                                <div key={s.id} className="bg-slate-100 dark:bg-slate-800/50 p-3 rounded-md gap-3">
                                    <div className="grid grid-cols-12 gap-2 items-center">
                                        <div className="col-span-12 md:col-span-4">
                                            {isCustomService ? (
                                                <input
                                                    type="text"
                                                    value={s.name || ''}
                                                    placeholder="Название услуги"
                                                    onChange={(e) => handleServiceChange(s.id, 'name', e.target.value)}
                                                    className="w-full bg-white dark:bg-slate-700 p-2 rounded-md"
                                                    required
                                                />
                                            ) : (
                                                <span className="font-medium">{s.name}</span>
                                            )}
                            </div>
                                        <div className="col-span-4 md:col-span-2">
                                            <label className="text-xs text-slate-500 dark:text-slate-400">Кол-во</label>
                                            <input
                                                type="number"
                                                min="0.1"
                                                step="0.1"
                                                value={s.quantity}
                                                onChange={(e) => handleServiceChange(s.id, 'quantity', Number(e.target.value))}
                                                className="w-full bg-white dark:bg-slate-700 p-2 rounded-md text-center"
                                            />
                                        </div>
                                        <div className="col-span-4 md:col-span-2">
                                            <label className="text-xs text-slate-500 dark:text-slate-400">Коэф.</label>
                                            <input
                                                type="number"
                                                min="0.1"
                                                step="0.1"
                                                value={s.coefficient}
                                                onChange={(e) => handleServiceChange(s.id, 'coefficient', Number(e.target.value))}
                                                className="w-full bg-white dark:bg-slate-700 p-2 rounded-md text-center"
                                            />
                                        </div>
                                        <div className="col-span-4 md:col-span-2">
                                            <label className="text-xs text-slate-500 dark:text-slate-400">Цена (₽)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                value={s.price || ''}
                                                placeholder="0.00"
                                                onChange={(e) => handleServiceChange(s.id, 'price', Number(e.target.value) || 0)}
                                                className="w-full bg-white dark:bg-slate-700 p-2 rounded-md text-right"
                                                required
                                            />
                                        </div>
                                        <div className="col-span-4 md:col-span-1">
                                            <label className="text-xs text-slate-500 dark:text-slate-400">Скидка (%)</label>
                                            <input
                                                type="number"
                                                min="0"
                                                max="100"
                                                step="0.01"
                                                value={s.discount || ''}
                                                onChange={(e) => handleServiceChange(s.id, 'discount', Number(e.target.value) || 0)}
                                                className="w-full bg-white dark:bg-slate-700 p-2 rounded-md text-right"
                                            />
                                        </div>
                                        <div className="col-span-12 md:col-span-1 flex justify-end">
                                            <button 
                                                type="button" 
                                                onClick={() => handleRemoveService(s.id)}
                                                className="text-red-500 hover:text-red-600 p-2"
                                                title="Удалить"
                                            >
                                                <TrashIcon className="w-5 h-5"/>
                                            </button>
                                        </div>
                                    </div>
                                    {s.pricingType === 'standardHours' && s.standardHours && (
                                        <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                            Норма-час: {s.standardHours} ч.
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Parts Section */}
                <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
                    <h4 className="text-lg font-semibold mb-2 text-slate-800 dark:text-slate-200">Запчасти</h4>
                     <div className="flex gap-2 mb-2">
                        <div className="flex-grow relative" ref={partSearchRef}>
                            <input
                                type="text"
                                value={partSearchTerm}
                                onChange={(e) => setPartSearchTerm(e.target.value)}
                                placeholder="Поиск товара..."
                                className={inputClasses}
                                onFocus={() => setIsPartSearchFocused(true)}
                                onBlur={() => {
                                    // Не закрываем сразу, чтобы можно было кликнуть на элемент списка
                                    setTimeout(() => setIsPartSearchFocused(false), 200);
                                }}
                            />
                            {isPartSearchFocused && (
                                <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md shadow-lg max-h-60 overflow-y-auto">
                                    {/* Кнопки управления выбором */}
                                    <div className="sticky top-0 bg-white dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700 p-2 flex gap-2 z-20">
                                        <button
                                            type="button"
                                            onClick={handleSelectAllParts}
                                            className="px-3 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 text-black rounded transition-colors"
                                        >
                                            Выбрать все
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleDeselectAllParts}
                                            className="px-3 py-1 text-xs bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded transition-colors"
                                        >
                                            Снять выбор
                                        </button>
                                        {selectedPartIds.size > 0 && (
                                            <button
                                                type="button"
                                                onClick={handleAddSelectedParts}
                                                className="px-3 py-1 text-xs bg-green-500 hover:bg-green-400 text-white rounded transition-colors ml-auto"
                                            >
                                                Добавить выбранные ({selectedPartIds.size})
                                            </button>
                                        )}
                                    </div>
                                    {inventory
                                        .filter(p => {
                                            if (partSearchTerm.trim()) {
                                                return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                                                    (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                                            }
                                            return true; // Показываем все, если поиск пустой
                                        })
                                        // Проверяем, не добавлен ли уже этот товар в текущий заказ-наряд
            // Сравниваем по inventoryItemId (если есть) или по id (для обратной совместимости)
            .filter(p => !formData.parts.some(added => (added.inventoryItemId === p.id) || (added.id === p.id && !added.inventoryItemId)))
                                        .map(p => {
                                            const isSelected = selectedPartIds.has(p.id);
                                            return (
                                                <div
                                                    key={p.id}
                                                    className={`flex items-center px-4 py-2 transition-colors cursor-pointer ${
                                                        p.quantity <= 0 
                                                            ? 'opacity-50 cursor-not-allowed' 
                                                            : isSelected 
                                                                ? 'bg-cyan-500/30 dark:bg-cyan-500/30 hover:bg-cyan-500/40 dark:hover:bg-cyan-500/40' 
                                                                : 'hover:bg-cyan-500/20 dark:hover:bg-cyan-500/20'
                                                    }`}
                                                    onMouseDown={(e) => e.preventDefault()}
                                                    onClick={() => {
                                                        if (p.quantity > 0) {
                                                            handleTogglePartSelection(p.id);
                                                        }
                                                    }}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        disabled={p.quantity <= 0}
                                                        onChange={() => {
                                                            if (p.quantity > 0) {
                                                                handleTogglePartSelection(p.id);
                                                            }
                                                        }}
                                                        onClick={(e) => e.stopPropagation()}
                                                        className="mr-3 w-4 h-4 text-cyan-500 rounded focus:ring-cyan-500"
                                                    />
                                                    <div className="flex-1">
                                                        <div className="font-medium">{p.name}</div>
                                                        <div className="text-xs text-slate-500 dark:text-slate-400">
                                                            {p.sku && `Артикул: ${p.sku} • `}
                                                            Остаток: {p.quantity} {p.unit} • 
                                                            {p.price.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽
                                                            {p.quantity <= 0 && <span className="text-red-500 ml-2">(Нет в наличии)</span>}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (p.quantity > 0) {
                                                                handleAddPart(p.id);
                                                                setPartSearchTerm('');
                                                                setIsPartSearchFocused(false);
                                                            }
                                                        }}
                                                        disabled={p.quantity <= 0}
                                                        className="ml-2 px-2 py-1 text-xs bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-400 disabled:cursor-not-allowed text-black rounded transition-colors"
                                                    >
                                                        Добавить
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    {inventory.filter(p => {
                                        if (partSearchTerm.trim()) {
                                            return p.name.toLowerCase().includes(partSearchTerm.toLowerCase()) ||
                                                (p.sku && p.sku.toLowerCase().includes(partSearchTerm.toLowerCase()));
                                        }
                                        return true;
                                    }).filter(p => !formData.parts.some(added => added.id === p.id)).length === 0 && (
                                        <div className="px-4 py-2 text-slate-500 dark:text-slate-400 text-sm">
                                            Товары не найдены
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="space-y-2">
                        {formData.parts.map(p => (
                            <div key={p.id} className="flex justify-between items-center bg-slate-100 dark:bg-slate-800/50 p-2 rounded-md gap-2">
                                <span className="flex-1">{p.name}</span>
                                <input type="number" min="1" value={p.quantity} onChange={(e) => handlePartChange(p.id, 'quantity', Number(e.target.value))} className="w-20 bg-white dark:bg-slate-700 p-1 rounded-md text-center"/>
                                <span className="text-sm text-slate-500">x</span>
                                <input type="number" step="0.01" value={p.price} onChange={(e) => handlePartChange(p.id, 'price', Number(e.target.value))} className="w-24 bg-white dark:bg-slate-700 p-1 rounded-md text-right"/>
                                <span className="text-sm text-slate-500">₽</span>
                                <button type="button" onClick={() => handleRemovePart(p.id)}><TrashIcon className="w-4 h-4 text-red-500"/></button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex justify-between items-center border-t border-slate-200 dark:border-slate-700 pt-4 mt-6">
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-white">Итого: {formData.totalPrice.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})} ₽</h3>
                    <div className="flex justify-end gap-4">
                        <button type="button" onClick={onClose} className="py-2 px-4 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-md transition-colors text-slate-800 dark:text-slate-200">Отмена</button>
                        <button type="button" onClick={(e) => handleSubmit(e, true)} className="flex items-center gap-2 py-2 px-6 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-200 font-bold rounded-md transition-colors">
                           <PrintIcon className="w-5 h-5" />
                           Сохранить и Печать
                        </button>
                        <button type="submit" className="py-2 px-6 bg-cyan-500 hover:bg-cyan-400 text-black font-bold rounded-md transition-colors">Сохранить</button>
                    </div>
                </div>
            </form>
        </Modal>
    )
}

const PrintableWorkOrder = ({ order, client, vehicle, companySettings, onPrint }: { order: WorkOrder, client?: User, vehicle?: Vehicle, companySettings: CompanySettings, onPrint: () => void }) => {
    // Получаем скидку клиента
    const clientDiscount = client?.discountCard || 0;
    
    // Расчет стоимости услуг с учетом индивидуальных скидок
    const servicesBaseTotal = order.services.reduce((sum, s) => {
        const serviceTotal = (s.price || 0) * (s.quantity || 1) * (s.coefficient || 1);
        const discountAmount = serviceTotal * ((s.discount || 0) / 100);
        return sum + serviceTotal - discountAmount;
    }, 0);
    
    // Применяем общую скидку на услуги и скидку клиента
    const orderServiceDiscount = order.serviceDiscount || 0;
    const totalServiceDiscount = Math.max(orderServiceDiscount, clientDiscount);
    const servicesSubtotal = servicesBaseTotal * (1 - totalServiceDiscount / 100);
    
    // Расчет стоимости товаров с учетом индивидуальных скидок
    const partsBaseTotal = order.parts.reduce((sum, p) => {
        const partTotal = (p.price || 0) * (p.quantity || 1);
        const discountAmount = partTotal * ((p.discount || 0) / 100);
        return sum + partTotal - discountAmount;
    }, 0);
    
    // Применяем общую скидку на товары и скидку клиента
    const orderPartsDiscount = order.partsDiscount || 0;
    const totalPartsDiscount = Math.max(orderPartsDiscount, clientDiscount);
    const partsSubtotal = partsBaseTotal * (1 - totalPartsDiscount / 100);
    
    const total = servicesSubtotal + partsSubtotal;

    const formattedDate = new Date(order.createdAt).toLocaleDateString('ru-RU');
    
    // Функция для получения текста способа оплаты
    const getPaymentMethodText = (method?: string) => {
        switch (method) {
            case 'cash':
                return 'Наличный расчет';
            case 'card':
                return 'Банковская карта';
            case 'transfer':
                return 'Безналичный расчет';
            default:
                return 'Наличный расчет';
        }
    };

    return (
        <div className="bg-white text-black p-4 font-sans text-xs" style={{ fontSize: '10px' }}>
            <div className="w-full max-w-full">
                <header className="flex justify-between items-start pb-2 border-b-2 border-black">
                    <div className="flex items-center">
                        <ArhantLogoIcon className="w-24 h-24 mr-4" />
                        <div className="font-bold text-lg">СЕРВИС</div>
                    </div>
                    <div className="text-right">
                        <p className="font-bold text-sm">{companySettings.fullName}</p>
                        <p>{companySettings.inn}, {companySettings.ogrn}</p>
                        <p>{companySettings.address}</p>
                        <p>{companySettings.phone}</p>
                    </div>
                </header>
                <div className="flex justify-between items-center py-2">
                    <div className="flex flex-col items-center">
                        <div className="flex">
                            {[..."||| |||| || |||||||"].map((char, i) => <div key={i} className={`h-8 ${char === '|' ? `w-px bg-black ${Math.random() > 0.5 ? 'mx-px' : ''}` : 'w-1'}`}></div>)}
                        </div>
                        <p className="tracking-widest">2001*0621</p>
                    </div>
                    <div className="text-center">
                        <h1 className="text-2xl font-bold">Акт на выполненные работы</h1>
                        <p className="font-bold">К договору заказ-наряда № {order.orderNumber} от {formattedDate}</p>
                    </div>
                    <div className="w-24"></div>
                </div>
                
                {/* Способ оплаты и юридическое лицо */}
                <div className="flex justify-between items-center py-2 text-xs border-b border-black">
                    <div>
                        <span className="font-bold">Способ оплаты: </span>
                        <span>{getPaymentMethodText(order.paymentMethod)}</span>
                    </div>
                    {order.isLegalEntity && (
                        <div>
                            <span className="font-bold">Юридическое лицо</span>
                        </div>
                    )}
                </div>
                
                <section className="border-t border-b border-black py-2 text-xs">
                    <div className="grid grid-cols-2 gap-x-4">
                        <div>
                            <span className="font-bold">Потребитель:</span> {client?.name}
                        </div>
                         <div>
                            <span className="font-bold">VIN-номер:</span> {vehicle?.vin}
                        </div>
                        <div>
                            <span className="font-bold">Адрес:</span> {client?.address}
                        </div>
                        <div>
                            <span className="font-bold">Двигатель №:</span> {vehicle?.engineNo}
                        </div>
                        <div>
                             <span className="font-bold">Автомобиль:</span> {vehicle?.brand} {vehicle?.model}
                        </div>
                        <div>
                            <span className="font-bold">Кузов №:</span> {vehicle?.bodyNo}
                        </div>
                         <div>
                             <span className="font-bold">Год выпуска:</span> {vehicle?.year}
                        </div>
                         <div>
                            <span className="font-bold">Тип:</span> {vehicle?.vehicleType}
                        </div>
                        <div>
                            <span className="font-bold">Пробег:</span> {order.mileage || vehicle?.mileage || '—'}
                        </div>
                         <div>
                            <span className="font-bold">Цвет:</span> {vehicle?.color}
                        </div>
                         <div>
                            <span className="font-bold">Гос. номер:</span> {vehicle?.plate}
                        </div>
                    </div>
                    {order.recommendations && (
                        <div className="mt-2">
                            <span className="font-bold">Рекомендации: </span> {order.recommendations}
                        </div>
                    )}
                </section>

                {/* Services Table */}
                {order.services.length > 0 && (
                    <section className="mt-2">
                        <h2 className="font-bold text-center py-1 bg-gray-200">Выполненные работы</h2>
                        <table className="w-full border-collapse border border-black">
                            <thead>
                                <tr className="bg-gray-200">
                                    {["Код работы", "Выполненные работы", "Крат", "Коэф", "Цена н/ч", "Время", "Стоимость", "Скидка", "Сумма"].map(h => 
                                        <th key={h} className="border border-black p-1 font-bold">{h}</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {order.services.map((s, i) => (
                                    <tr key={i}>
                                        <td className="border border-black p-1 text-center">{s.code}</td>
                                        <td className="border border-black p-1">{s.name}{s.description && `: ${s.description}`}</td>
                                        <td className="border border-black p-1 text-center">{s.quantity}</td>
                                        <td className="border border-black p-1 text-center">{s.coefficient.toFixed(2)}</td>
                                        <td className="border border-black p-1"></td>
                                        <td className="border border-black p-1"></td>
                                        <td className="border border-black p-1 text-right">{s.price.toFixed(2)}</td>
                                        <td className="border border-black p-1 text-right">{s.discount > 0 ? s.discount.toFixed(2) : ""}</td>
                                        <td className="border border-black p-1 text-right">{((s.price * s.quantity * s.coefficient) - s.discount).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={7} className="border border-black p-1 text-right font-bold">Итого:</td>
                                    <td className="border border-black p-1 text-right">0,00</td>
                                    <td className="border border-black p-1 text-right font-bold">{servicesSubtotal.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </section>
                )}

                 {/* Parts Table */}
                 {order.parts.length > 0 && (
                    <section className="mt-2">
                        <h2 className="font-bold text-center py-1 bg-gray-200">Запасные части и расходные материалы</h2>
                        <table className="w-full border-collapse border border-black">
                            <thead>
                                <tr className="bg-gray-200">
                                    {["Номер", "Наименование", "Ед. изм.", "Кол-во", "Цена", "Скидка", "Сумма"].map(h => 
                                        <th key={h} className="border border-black p-1 font-bold">{h}</th>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {order.parts.map((p, i) => (
                                    <tr key={i}>
                                        <td className="border border-black p-1 text-center">{i + 1}</td>
                                        <td className="border border-black p-1">{p.name}</td>
                                        <td className="border border-black p-1 text-center">{p.unit}</td>
                                        <td className="border border-black p-1 text-center">{p.quantity}</td>
                                        <td className="border border-black p-1 text-right">{p.price.toFixed(2)}</td>
                                        <td className="border border-black p-1 text-right">{p.discount > 0 ? p.discount.toFixed(2) : ""}</td>
                                        <td className="border border-black p-1 text-right">{((p.price * p.quantity) - p.discount).toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                            <tfoot>
                                <tr>
                                    <td colSpan={3} className="border border-black p-1 text-right font-bold">Итого:</td>
                                    <td className="border border-black p-1 text-center font-bold">{order.parts.reduce((sum, p) => sum + p.quantity, 0)}</td>
                                    <td className="border border-black p-1"></td>
                                    <td className="border border-black p-1 text-right">0,00</td>
                                    <td className="border border-black p-1 text-right font-bold">{partsSubtotal.toFixed(2)}</td>
                                </tr>
                            </tfoot>
                        </table>
                    </section>
                 )}

                <section className="mt-4 text-sm print-no-break">
                    <p className="text-right"><span className="font-bold">Стоимость работ :</span> {servicesSubtotal.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                    <p className="text-right"><span className="font-bold">Стоимость запчастей и материалов :</span> {partsSubtotal.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                    <p className="text-right font-bold text-base"><span className="font-bold">Общая стоимость :</span> {total.toLocaleString('ru-RU', {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
                    <p className="mt-2"><span className="font-bold">Сумма прописью:</span> {numberToWordsRu(total)}</p>
                </section>
                
                 <div className="print-only:hidden flex justify-end gap-4 mt-8">
                    <button onClick={onPrint} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-2 px-4 rounded-md">
                       <PrintIcon className="w-5 h-5" /> Распечатать
                    </button>
                </div>
            </div>
        </div>
    );
};

CalculationModal.displayName = 'CalculationModal';
