import React, { useState, useEffect } from 'react';
import { WorkOrder } from '../../types';
import { carData } from '../../utils/carData';
import { validateName, validatePhone, validateText } from '../../utils/validation';

interface BookingFormProps {
    onNewBooking: (booking: Omit<WorkOrder, 'id' | 'status' | 'createdAt' | 'clientId' | 'price' | 'services' | 'parts' | 'totalPrice' | 'orderNumber'> & {clientName: string; phone: string; brand?: string; model?: string}) => void;
}

export const BookingForm = React.memo(({ onNewBooking }: BookingFormProps) => {
    const [brand, setBrand] = useState('');
    const [model, setModel] = useState('');
    const [models, setModels] = useState<string[]>([]);
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [description, setDescription] = useState('');
    const [isSubmitted, setIsSubmitted] = useState(false);

    useEffect(() => {
        if (brand) {
            setModels(carData[brand] || []);
            setModel('');
        } else {
            setModels([]);
            setModel('');
        }
    }, [brand]);

    // Cleanup для таймаута при размонтировании компонента
    useEffect(() => {
        if (!isSubmitted) return;
        
        const timeoutId = setTimeout(() => {
            setBrand('');
            setModel('');
            setName('');
            setPhone('');
            setDescription('');
            setIsSubmitted(false);
        }, 3000);
        
        return () => {
            clearTimeout(timeoutId);
        };
    }, [isSubmitted]);

    const [errors, setErrors] = useState<{name?: string; phone?: string; description?: string; brand?: string; model?: string}>({});

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const newErrors: {name?: string; phone?: string; description?: string; brand?: string; model?: string} = {};

        // Валидация имени
        const nameValidation = validateName(name);
        if (!nameValidation.isValid) {
            newErrors.name = nameValidation.error;
        }

        // Валидация телефона
        const phoneValidation = validatePhone(phone);
        if (!phoneValidation.isValid) {
            newErrors.phone = phoneValidation.error;
        }

        // Валидация описания
        const descriptionValidation = validateText(description, 'Описание', 10, 500);
        if (!descriptionValidation.isValid) {
            newErrors.description = descriptionValidation.error;
        }

        // Валидация марки
        if (!brand) {
            newErrors.brand = 'Выберите марку автомобиля';
        }

        // Валидация модели
        if (!model) {
            newErrors.model = 'Выберите модель автомобиля';
        }

        setErrors(newErrors);

        // Если есть ошибки, не отправляем форму
        if (Object.keys(newErrors).length > 0) {
            return;
        }

        // Отправляем заявку с данными о марке и модели
        onNewBooking({ clientName: name, phone, vehicleId: -1, description, brand, model });
        setIsSubmitted(true);
        setErrors({});
    };

    if (isSubmitted) {
        return (
            <section id="booking" className="py-20 bg-black">
                <div className="container mx-auto px-6 text-center">
                    <h2 className="text-4xl font-bold text-white mb-4">Спасибо за вашу заявку!</h2>
                    <p className="text-xl text-cyan-400">Мы свяжемся с вами в ближайшее время для подтверждения записи.</p>
                </div>
            </section>
        );
    }
    
    return (
        <section id="booking" className="py-20 bg-black">
            <div className="container mx-auto px-6">
                <h2 className="text-4xl font-bold text-center text-white mb-12">Онлайн <span className="text-cyan-400">запись</span></h2>
                <form onSubmit={handleSubmit} className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <input 
                            type="text" 
                            value={name} 
                            onChange={e => {
                                setName(e.target.value);
                                if (errors.name) setErrors(prev => ({ ...prev, name: undefined }));
                            }} 
                            placeholder="Ваше имя" 
                            className={`bg-slate-800 border ${errors.name ? 'border-red-500' : 'border-slate-700'} text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition w-full`}
                        />
                        {errors.name && <p className="text-red-400 text-sm mt-1">{errors.name}</p>}
                    </div>
                    <div>
                        <input 
                            type="tel" 
                            value={phone} 
                            onChange={e => {
                                setPhone(e.target.value);
                                if (errors.phone) setErrors(prev => ({ ...prev, phone: undefined }));
                            }} 
                            placeholder="Номер телефона" 
                            className={`bg-slate-800 border ${errors.phone ? 'border-red-500' : 'border-slate-700'} text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition w-full`}
                        />
                        {errors.phone && <p className="text-red-400 text-sm mt-1">{errors.phone}</p>}
                    </div>
                    <div>
                        <select 
                            value={brand} 
                            onChange={e => {
                                setBrand(e.target.value);
                                if (errors.brand) setErrors(prev => ({ ...prev, brand: undefined }));
                            }} 
                            className={`bg-slate-800 border ${errors.brand ? 'border-red-500' : 'border-slate-700'} text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition w-full`}
                        >
                            <option value="">Выберите марку</option>
                            {Object.keys(carData).sort().map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                        {errors.brand && <p className="text-red-400 text-sm mt-1">{errors.brand}</p>}
                    </div>
                    <div>
                        <select 
                            value={model} 
                            onChange={e => {
                                setModel(e.target.value);
                                if (errors.model) setErrors(prev => ({ ...prev, model: undefined }));
                            }} 
                            disabled={!brand} 
                            className={`bg-slate-800 border ${errors.model ? 'border-red-500' : 'border-slate-700'} text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition disabled:opacity-50 w-full`}
                        >
                            <option value="">Выберите модель</option>
                            {models.sort().map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        {errors.model && <p className="text-red-400 text-sm mt-1">{errors.model}</p>}
                    </div>
                    <div className="md:col-span-2">
                        <textarea 
                            value={description} 
                            onChange={e => {
                                setDescription(e.target.value);
                                if (errors.description) setErrors(prev => ({ ...prev, description: undefined }));
                            }} 
                            placeholder="Кратко опишите причину обращения (минимум 10 символов)" 
                            rows={4} 
                            className={`bg-slate-800 border ${errors.description ? 'border-red-500' : 'border-slate-700'} text-white p-3 rounded-md focus:outline-none focus:ring-2 focus:ring-cyan-500 transition w-full`}
                        />
                        {errors.description && <p className="text-red-400 text-sm mt-1">{errors.description}</p>}
                    </div>
                    <div className="md:col-span-2 text-center">
                        <button type="submit" className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold py-3 px-12 rounded-full text-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-cyan-500/40">
                            Отправить заявку
                        </button>
                    </div>
                </form>
            </div>
        </section>
    );
});

BookingForm.displayName = 'BookingForm';

