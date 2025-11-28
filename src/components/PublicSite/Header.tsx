import React from 'react';

const ArxantLogo = React.memo(({ className = "h-12 w-auto" }: { className?: string }) => (
    <img 
        src="https://static.tildacdn.com/tild3634-6365-4864-b632-336161623763/LOGO_ARHANT_.png" 
        alt="АРХАНТ СЕРВИС" 
        className={className}
        style={{ 
            maxWidth: '100px', 
            width: '100px', 
            minWidth: '100px', 
            height: 'auto', 
            display: 'block',
            filter: 'brightness(0) saturate(100%) invert(85%) sepia(90%) saturate(4000%) hue-rotate(160deg) brightness(1.1)'
        }}
    />
));

ArxantLogo.displayName = 'ArxantLogo';

export const Header = React.memo(({ onCrmClick }: { onCrmClick: () => void }) => (
    <header className="fixed top-0 left-0 right-0 bg-slate-950/80 backdrop-blur-xl border-b border-cyan-500/20 z-50 shadow-2xl shadow-black/20">
        <div className="container mx-auto px-6 py-5 flex justify-between items-center">
            <a href="/" className="flex items-end gap-3 sm:gap-4 text-xl sm:text-2xl font-black text-white tracking-tight group" aria-label="АРХАНТ СЕРВИС - главная страница">
                <ArxantLogo className="h-12 w-auto sm:h-14 sm:w-auto flex-shrink-0 mb-1 sm:mb-1.5" />
                <div className="flex flex-col justify-end">
                    <span className="bg-clip-text text-transparent bg-gradient-to-r from-white to-cyan-100 group-hover:from-cyan-400 group-hover:to-white transition-all duration-300 leading-tight text-sm sm:text-base mb-0.5">
                        АРХАНТ
                    </span>
                    <span className="text-cyan-400 text-xs sm:text-base group-hover:text-cyan-300 transition-colors duration-300 leading-tight">СЕРВИС</span>
                </div>
            </a>
            <nav className="hidden md:flex space-x-10">
                <a href="#services" className="text-slate-300 hover:text-cyan-400 transition-all duration-300 font-medium text-sm uppercase tracking-wider relative group">
                    Услуги
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-cyan-400 group-hover:w-full transition-all duration-300"></span>
                </a>
                <a href="#about" className="text-slate-300 hover:text-cyan-400 transition-all duration-300 font-medium text-sm uppercase tracking-wider relative group">
                    О нас
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-cyan-400 group-hover:w-full transition-all duration-300"></span>
                </a>
                <a href="#reviews" className="text-slate-300 hover:text-cyan-400 transition-all duration-300 font-medium text-sm uppercase tracking-wider relative group">
                    Отзывы
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-cyan-400 group-hover:w-full transition-all duration-300"></span>
                </a>
                <a href="#contact" className="text-slate-300 hover:text-cyan-400 transition-all duration-300 font-medium text-sm uppercase tracking-wider relative group">
                    Контакты
                    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-cyan-400 group-hover:w-full transition-all duration-300"></span>
                </a>
            </nav>
            <button
                type="button"
                onClick={onCrmClick}
                className="group relative bg-gradient-to-r from-cyan-500 to-cyan-400 hover:from-cyan-400 hover:to-cyan-300 text-black font-bold py-2.5 px-8 rounded-lg transition-all duration-300 transform hover:scale-105 shadow-lg shadow-cyan-500/40 hover:shadow-cyan-500/60 overflow-hidden"
            >
                <span className="relative z-10 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                Личный кабинет
                </span>
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </button>
        </div>
    </header>
));

Header.displayName = 'Header';

