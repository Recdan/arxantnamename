/**
 * useServerSettings
 * Хук для работы с пользовательскими настройками на сервере (замена localStorage)
 */

import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/ApiService';
import { logger } from '../services/Logger';

export function useServerSettings<T>(key: string, defaultValue: T): [T, (value: T) => void, boolean, boolean] {
    const [value, setValue] = useState<T>(defaultValue);
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // Загрузка настройки с сервера
    const loadSetting = useCallback(async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            
            const response = await apiService.getUserSetting(key);
            if (response.success && response.data) {
                setValue(response.data.value);
            } else {
                setValue(defaultValue);
            }
        } catch (error: any) {
            logger.warn(`Не удалось загрузить настройку ${key}:`, error);
            setValue(defaultValue);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    }, [key, defaultValue]);

    // Сохранение настройки на сервер
    const saveSetting = useCallback(async (newValue: T) => {
        try {
            setValue(newValue);
            await apiService.setUserSetting(key, newValue);
        } catch (error: any) {
            logger.error(`Ошибка при сохранении настройки ${key}:`, error);
            // В случае ошибки возвращаем предыдущее значение
            setValue(value);
        }
    }, [key, value]);

    // Загружаем настройку при монтировании
    useEffect(() => {
        loadSetting();
    }, [loadSetting]);

    return [value, saveSetting, isLoading, isError];
}

/**
 * useServerSettingsBatch
 * Хук для массовой работы с настройками пользователя
 */
export function useServerSettingsBatch(): [
    Record<string, any>,
    (settings: Record<string, any>) => Promise<void>,
    (key: string, value: any) => Promise<void>,
    boolean,
    boolean
] {
    const [settings, setSettings] = useState<Record<string, any>>({});
    const [isLoading, setIsLoading] = useState(true);
    const [isError, setIsError] = useState(false);

    // Загрузка всех настроек с сервера
    const loadAllSettings = useCallback(async () => {
        try {
            setIsLoading(true);
            setIsError(false);
            
            const response = await apiService.getUserSettings();
            if (response.success && response.data) {
                setSettings(response.data);
            }
        } catch (error: any) {
            logger.warn('Не удалось загрузить настройки пользователя:', error);
            setIsError(true);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Массовое сохранение настроек
    const saveAllSettings = useCallback(async (newSettings: Record<string, any>) => {
        try {
            setSettings(prev => ({ ...prev, ...newSettings }));
            await apiService.setBatchUserSettings(newSettings);
        } catch (error: any) {
            logger.error('Ошибка при массовом сохранении настроек:', error);
            // Перезагружаем настройки с сервера в случае ошибки
            await loadAllSettings();
        }
    }, [loadAllSettings]);

    // Сохранение одной настройки
    const saveSetting = useCallback(async (key: string, value: any) => {
        try {
            setSettings(prev => ({ ...prev, [key]: value }));
            await apiService.setUserSetting(key, value);
        } catch (error: any) {
            logger.error(`Ошибка при сохранении настройки ${key}:`, error);
            // Перезагружаем настройки с сервера в случае ошибки
            await loadAllSettings();
        }
    }, [loadAllSettings]);

    // Загружаем настройки при монтировании
    useEffect(() => {
        loadAllSettings();
    }, [loadAllSettings]);

    return [settings, saveAllSettings, saveSetting, isLoading, isError];
}
