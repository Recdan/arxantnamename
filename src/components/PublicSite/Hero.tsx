import React from 'react';
import { MapPinIcon } from '../Icons';
import { SocialLinks } from './SocialLinks';
import { SiteSettings } from '../../types';

export const Hero = React.memo(({ settings }: { settings?: SiteSettings }) => {
    const heroTitle = settings?.heroTitle || 'ВАШ НАДЕЖНЫЙ ПАРТНЕР';
    const heroSubtitle = settings?.heroSubtitle || 'Профессиональный автокомплекс в Югорске. Ремонт автомобилей, снегоходов, техники BRP и вездеходов АРХАНТ/ШЕРП.';
    
    return (
        <section id="home" className="relative h-screen bg-gradient-to-br from-slate-950 via-black to-slate-900 text-white flex items-center justify-center overflow-hidden">
            {/* Animated background elements */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-pulse"></div>
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl animate-pulse delay-1000"></div>
            </div>
            
            {/* Grid pattern */}
            <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] bg-[size:4rem_4rem] opacity-20"></div>
            
            {/* Gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent"></div>
            
            <div className="text-center z-10 p-6 max-w-6xl mx-auto">
                <h1 className="text-5xl md:text-6xl lg:text-8xl font-black mb-6 tracking-tight leading-none">
                    <span className="block text-white">
                        ВАШ
                </span>
                    <span className="block bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-cyan-500 to-cyan-600 mt-2">
                        НАДЕЖНЫЙ
                    </span>
                    <span className="block text-white mt-2">
                        ПАРТНЕР
                </span>
            </h1>
                
                <div className="flex flex-wrap justify-center gap-3 mb-8 text-lg md:text-xl font-semibold">
                    <span className="px-4 py-2 bg-gradient-to-r from-cyan-500/20 to-transparent border-l-2 border-cyan-400 rounded-lg backdrop-blur-sm">Технологии</span>
                    <span className="px-4 py-2 bg-gradient-to-r from-cyan-500/20 to-transparent border-l-2 border-cyan-400 rounded-lg backdrop-blur-sm">Точность</span>
                    <span className="px-4 py-2 bg-gradient-to-r from-cyan-500/20 to-transparent border-l-2 border-cyan-400 rounded-lg backdrop-blur-sm">Результат</span>
                </div>
                
                <p className="max-w-3xl mx-auto text-lg md:text-xl text-slate-300 mb-10 font-light leading-relaxed">
                    {heroSubtitle}
                </p>
                
                <div className="flex flex-col sm:flex-row justify-center items-center gap-4 mb-16">
                 <a href="#booking"
                       className="group relative bg-gradient-to-r from-cyan-500 to-cyan-400 text-black font-bold py-4 px-10 rounded-xl text-lg transition-all duration-300 transform hover:scale-105 shadow-2xl shadow-cyan-500/50 hover:shadow-cyan-500/70 overflow-hidden">
                        <span className="relative z-10 flex items-center gap-2">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                    ЗАПИСАТЬСЯ НА СЕРВИС
                        </span>
                        <div className="absolute inset-0 bg-gradient-to-r from-cyan-400 to-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                </a>
                 <a href="https://yandex.ru/maps/11177/ugorsk/?ll=63.342645%2C61.324403&mode=routes&rtext=~61.324402%2C63.342644&rtt=auto&ruri=~ymapsbm1%3A%2F%2Fgeo%3Fdata%3DIgoN3l59QhUwTHVC&z=17"
                   target="_blank"
                   rel="noopener noreferrer"
                       className="group border-2 border-cyan-500/50 text-cyan-400 hover:border-cyan-400 hover:bg-cyan-500/10 font-bold py-4 px-10 rounded-xl text-lg transition-all duration-300 transform hover:scale-105 backdrop-blur-sm">
                        <span className="flex items-center gap-2">
                            <MapPinIcon />
                    КАК ДОЕХАТЬ
                        </span>
                </a>
            </div>
                
                <div className="mt-12">
                    <SocialLinks className="mt-8" iconClassName="h-10 w-10" settings={settings} />
            </div>
        </div>
            
            {/* Scroll indicator */}
            <div className="absolute bottom-8 left-[calc(50%-20px)] animate-bounce">
                <svg className="w-10 h-10 md:w-12 md:h-12 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
        </div>
    </section>
);
});

Hero.displayName = 'Hero';

