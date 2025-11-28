import React from 'react';
import { TelegramIcon, WhatsappIcon, VkIcon, InstagramIcon } from '../Icons';

interface SiteSettings {
    socialTelegram?: string;
    socialWhatsApp?: string;
    socialVK?: string;
    socialInstagram?: string;
}

export const SocialLinks = React.memo(({ className, iconClassName, settings }: { className?: string, iconClassName?: string, settings?: SiteSettings }) => {
    const telegram = settings?.socialTelegram || 'https://t.me/arxant_service';
    const whatsapp = settings?.socialWhatsApp || 'https://wa.me/79223245555';
    const vk = settings?.socialVK || 'https://vk.com/id470530620';
    const instagram = settings?.socialInstagram || 'https://instagram.com/arxant_service';
    
    return (
    <div className={`flex justify-center items-center space-x-6 ${className || ''}`}>
            {telegram && <a href={telegram} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-cyan-400 transition-colors duration-300" aria-label="Telegram"><TelegramIcon className={iconClassName} /></a>}
            {whatsapp && <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-cyan-400 transition-colors duration-300" aria-label="WhatsApp"><WhatsappIcon className={iconClassName} /></a>}
            {vk && <a href={vk} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-cyan-400 transition-colors duration-300" aria-label="VK"><VkIcon className={iconClassName} /></a>}
            {instagram && <a href={instagram} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-cyan-400 transition-colors duration-300" aria-label="Instagram"><InstagramIcon className={iconClassName} /></a>}
    </div>
    );
});

SocialLinks.displayName = 'SocialLinks';

