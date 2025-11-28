import React from 'react';
import { MapPinIcon } from '../Icons';
import { SocialLinks } from './SocialLinks';
import { SiteSettings } from '../../types';

export const Contact = React.memo(({ settings }: { settings?: SiteSettings }) => {
    const address = settings?.contactAddress || 'г. Югорск, ул. Торговая 27/1';
    const phone = settings?.contactPhone || '+7 (922) 324-55-55';
    const phoneFormatted = phone.replace(/\D/g, '');
    const phoneLink = `tel:+${phoneFormatted}`;
    
    return (
    <section id="contact" className="py-16 bg-slate-900 text-white">
        <div className="container mx-auto px-6">
            <div className="flex flex-col md:flex-row justify-around items-center text-center md:text-left gap-12">
                <div className="flex items-start">
                    <MapPinIcon className="h-5 w-5 mr-2" />
                    <div>
                        <h3 className="text-lg font-bold">Адрес</h3>
                            <p className="text-lg text-slate-400">{address}</p>
                    </div>
                </div>
                <div>
                    <h3 className="text-lg font-bold">Телефон</h3>
                        <a href={phoneLink} className="text-lg text-slate-400 hover:text-cyan-400 transition-colors">{phone}</a>
                </div>
                <div>
                    <SocialLinks className="justify-center md:justify-start" settings={settings} />
                </div>
            </div>
        </div>
    </section>
);
});

Contact.displayName = 'Contact';

