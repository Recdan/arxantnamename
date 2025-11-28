import React from 'react';
import { MaintenanceIcon, SherpArhantIcon, TireIcon, DiagnosticsIcon, CarWashIcon, SelfServiceCarWashIcon } from '../Icons';
import { SiteSettings } from '../../types';

const serviceIcons = [
    <MaintenanceIcon className="h-10 w-10 mb-4 text-cyan-400" />,
    <SherpArhantIcon className="h-10 w-10 mb-4 text-cyan-400" />,
    <TireIcon className="h-10 w-10 mb-4 text-cyan-400" />,
    <DiagnosticsIcon className="h-10 w-10 mb-4 text-cyan-400" />,
    <CarWashIcon className="h-10 w-10 mb-4 text-cyan-400" />,
    <SelfServiceCarWashIcon className="h-10 w-10 mb-4 text-cyan-400"/>,
];

const ServiceCard = React.memo(({ title, description, icon }: { title: string, description: string, icon: React.ReactNode }) => (
    <div className="group relative bg-gradient-to-br from-slate-900/90 to-slate-950/90 backdrop-blur-xl border border-cyan-500/20 rounded-2xl p-8 text-center hover:border-cyan-400/50 hover:shadow-2xl hover:shadow-cyan-500/30 transition-all duration-500 transform hover:-translate-y-3 overflow-hidden h-full flex flex-col">
        {/* Hover gradient effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/0 to-cyan-500/0 group-hover:from-cyan-500/10 group-hover:to-cyan-400/5 transition-all duration-500"></div>
        
        {/* Corner accent */}
        <div className="absolute top-0 right-0 w-20 h-20 bg-cyan-500/10 rounded-bl-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
        
        <div className="relative z-10 flex flex-col h-full">
            <div className="mb-6 transform group-hover:scale-110 transition-transform duration-300 flex-shrink-0">
        {icon}
            </div>
            <div className="min-h-[4rem] flex justify-center items-center mb-4 flex-shrink-0">
                <h3 className="text-2xl font-black text-white group-hover:text-cyan-300 transition-colors">
                {title.split('\n').map((line, index) => (
                    <span key={index} className="block">{line}</span>
                ))}
            </h3>
        </div>
            <p className="text-slate-400 group-hover:text-slate-300 transition-colors leading-relaxed flex-grow">{description}</p>
        </div>
    </div>
));

ServiceCard.displayName = 'ServiceCard';

export const Services = React.memo(({ settings }: { settings?: SiteSettings }) => {
    const servicesList = settings?.services || [
        { id: 1, title: 'Техническое\nобслуживание', description: 'Регламентное ТО, замена масла, фильтров и технических жидкостей для всех марок авто.' },
        { id: 2, title: 'Ремонт вездеходов\nАРХАНТ и ШЕРП', description: 'Специализированный ремонт и обслуживание вездеходной техники ШЕРП и АРХАНТ.' },
        { id: 3, title: 'Шиномонтаж', description: 'Сезонная смена шин, балансировка, ремонт проколов и боковых порезов.' },
        { id: 4, title: 'Комплексная\nдиагностика', description: 'Полная проверка всех систем автомобиля на высокоточном оборудовании.' },
        { id: 5, title: 'Автомойка\nи Детейлинг', description: 'Профессиональная мойка, химчистка салона, полировка и защитные покрытия.' },
        { id: 6, title: 'МОЙ\nСАМ', description: 'Современные посты самообслуживания с качественной химией и удобной оплатой.' },
    ];
    
    const servicesTitle = settings?.servicesTitle || 'Премиальные услуги';
    const servicesSubtitle = settings?.servicesSubtitle || 'Полный спектр услуг для вашего автомобиля с использованием современного оборудования';
    
    return (
        <section id="services" className="relative py-32 bg-gradient-to-b from-black via-slate-950 to-black text-white overflow-hidden">
            {/* Background decoration */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-10"></div>
            
            <div className="container mx-auto px-6 relative z-10">
                <div className="text-center mb-20">
                    <span className="inline-block px-4 py-2 bg-cyan-500/20 border border-cyan-500/30 rounded-full text-cyan-400 text-sm font-medium mb-6">
                        Услуги
                    </span>
                    <h2 className="text-5xl md:text-6xl font-black mb-6">
                        <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                            {servicesTitle.split(' ')[0] || 'Премиальные'}
                        </span>
                        <span className="block text-cyan-400">{servicesTitle.split(' ').slice(1).join(' ') || 'услуги'}</span>
                    </h2>
                    <p className="max-w-2xl mx-auto text-slate-400 text-lg">
                        {servicesSubtitle}
                    </p>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {servicesList.map((service, index) => {
                        const icon = serviceIcons[index % serviceIcons.length];
                        return (
                            <div key={service.id || `service-${index}`} className="h-full">
                                <ServiceCard 
                                    title={service.title} 
                                    description={service.description} 
                                    icon={icon} 
                                />
                            </div>
                        );
                    })}
            </div>
        </div>
    </section>
);
});

Services.displayName = 'Services';

