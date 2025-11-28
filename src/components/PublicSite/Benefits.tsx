import React from 'react';
import { CreditCardIcon, ParkingIcon, ShieldCheckIcon, WifiIcon } from '../Icons';

export const Benefits = React.memo(() => {
    const benefits = [
        {
            icon: <CreditCardIcon className="w-12 h-12" />,
            title: "Оплата картой",
            description: "Принимаем все карты"
        },
        {
            icon: <ParkingIcon className="w-12 h-12" />,
            title: "Бесплатная парковка",
            description: "Удобная парковка"
        },
        {
            icon: <ShieldCheckIcon className="w-12 h-12" />,
            title: "Гарантия",
            description: "На все виды работ"
        },
        {
            icon: <WifiIcon className="w-12 h-12" />,
            title: "Бесплатный WiFi",
            description: "Для наших клиентов"
        }
    ];

    return (
        <section className="relative py-16 bg-gradient-to-b from-slate-950 via-black to-slate-900 border-y border-cyan-500/20">
            <div className="container mx-auto px-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
                    {benefits.map((benefit, index) => (
                        <div 
                            key={index}
                            className="group flex flex-col items-center text-center p-6 rounded-2xl bg-gradient-to-br from-slate-900/50 to-slate-950/50 backdrop-blur-sm border border-cyan-500/20 hover:border-cyan-400/50 hover:shadow-2xl hover:shadow-cyan-500/20 transition-all duration-300 transform hover:-translate-y-2"
                        >
                            <div className="mb-4 text-cyan-400 group-hover:text-cyan-300 transition-colors transform group-hover:scale-110 duration-300">
                                {benefit.icon}
                            </div>
                            <h3 className="text-lg font-bold text-white mb-2 group-hover:text-cyan-300 transition-colors">
                                {benefit.title}
                            </h3>
                            <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
                                {benefit.description}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
});

Benefits.displayName = 'Benefits';

