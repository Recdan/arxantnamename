import React from 'react';
import { RibbonIcon, BRPIcon, OilCanIcon, TruckIcon, TagIcon, SelfServiceCarWashIcon } from '../Icons';
import { SiteSettings } from '../../types';

export const About = React.memo(({ settings }: { settings?: SiteSettings }) => {
    const aboutTitle = settings?.aboutTitle || 'О компании';
    const aboutDescription = settings?.aboutDescription || 'Автотехцентр АРХАНТ - ваш надежный партнер в обслуживании техники. Мы специализируемся на ремонте вездеходов, снегоходов и автомобилей всех марок.';
    const aboutItems = settings?.aboutItems || [
        { title: "Официальный дилер Архант и Шерп", description: "Авторизованное обслуживание и ремонт техники АРХАНТ и ШЕРП" },
        { title: "Обслуживание техники BRP", description: "Профессиональный ремонт снегоходов и квадроциклов BRP" },
        { title: "Масла и тех.жидкости в наличии", description: "Широкий ассортимент качественных расходных материалов" },
    ];
    
    const aboutIcons = [
        <RibbonIcon className="w-8 h-8 text-white flex-shrink-0" />,
        <BRPIcon className="w-8 h-8 text-white flex-shrink-0" />,
        <OilCanIcon className="w-8 h-8 text-white flex-shrink-0" />,
        <TruckIcon className="w-8 h-8 text-white flex-shrink-0" />,
        <TagIcon className="w-8 h-8 text-white flex-shrink-0" />,
        <SelfServiceCarWashIcon className="w-8 h-8 text-white flex-shrink-0" />,
    ];
    
    return (
    <section id="about" className="py-20 bg-slate-900 text-white">
        <div className="container mx-auto px-6">
            <h2 className="text-4xl md:text-5xl font-bold text-center mb-6">
                    {aboutTitle.split(' ')[0] || 'О'} <span className="text-cyan-400">{aboutTitle.split(' ').slice(1).join(' ') || 'компании'}</span>
            </h2>
            <p className="max-w-4xl mx-auto text-lg text-slate-300 text-center mb-16">
                    {aboutDescription}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                    {aboutItems.map((item, index) => (
                    <div key={index} className="flex items-start space-x-6">
                        <div className="bg-slate-800 p-3 rounded-full">
                                {aboutIcons[index % aboutIcons.length]}
                        </div>
                        <div>
                            <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                            <p className="text-slate-400">{item.description}</p>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    </section>
);
});

About.displayName = 'About';

