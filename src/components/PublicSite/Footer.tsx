import React from 'react';

export const Footer = React.memo(() => (
    <footer className="bg-black py-12 text-slate-400">
        <div className="container mx-auto px-6">
            <div className="text-center">
                <p>&copy; {new Date().getFullYear()} АРХАНТ СЕРВИС. Все права защищены.</p>
            </div>
        </div>
    </footer>
));

Footer.displayName = 'Footer';

