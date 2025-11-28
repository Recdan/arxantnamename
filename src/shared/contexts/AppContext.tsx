/**
 * Главный контекст приложения
 * Управляет глобальным состоянием
 */

import React, { createContext, useContext, ReactNode } from 'react';
import { User, WorkOrder, Vehicle, Service, InventoryItem, SiteSettings, Theme } from '../types';

interface AppContextType {
    // Пользователь
    currentUser: User | null;
    
    // Данные
    workOrders: WorkOrder[];
    vehicles: Vehicle[];
    services: Service[];
    inventory: InventoryItem[];
    users: User[];
    
    // Настройки
    siteSettings: SiteSettings;
    theme: Theme;
    
    // Функции обновления
    setWorkOrders: (orders: WorkOrder[]) => void;
    setVehicles: (vehicles: Vehicle[]) => void;
    setServices: (services: Service[]) => void;
    setInventory: (inventory: InventoryItem[]) => void;
    setUsers: (users: User[]) => void;
    setTheme: (theme: Theme) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (!context) {
        throw new Error('useAppContext must be used within AppProvider');
    }
    return context;
};

interface AppProviderProps {
    children: ReactNode;
    value: AppContextType;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children, value }) => {
    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

