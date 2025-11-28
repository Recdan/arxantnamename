/**
 * usePayroll - Хук для работы с модулем зарплаты
 * Обеспечивает асинхронную работу с серверным API
 */

import { useState, useEffect, useCallback } from 'react';
import { PayrollService, type EmployeePayrollSettings, type PayrollPeriod, type PayrollEntry, type PayrollBonus, type PayrollDeduction } from '../services/PayrollService';
import { logger } from '../services/Logger';

export const usePayroll = () => {
    // Состояния для данных
    const [employeeSettings, setEmployeeSettings] = useState<EmployeePayrollSettings[]>([]);
    const [periods, setPeriods] = useState<PayrollPeriod[]>([]);
    const [entries, setEntries] = useState<PayrollEntry[]>([]);
    const [bonuses, setBonuses] = useState<PayrollBonus[]>([]);
    const [deductions, setDeductions] = useState<PayrollDeduction[]>([]);

    // Состояния для загрузки
    const [settingsLoading, setSettingsLoading] = useState(false);
    const [periodsLoading, setPeriodsLoading] = useState(false);
    const [entriesLoading, setEntriesLoading] = useState(false);
    const [bonusesLoading, setBonusesLoading] = useState(false);
    const [deductionsLoading, setDeductionsLoading] = useState(false);

    // Состояния для ошибок
    const [settingsError, setSettingsError] = useState<string | null>(null);
    const [periodsError, setPeriodsError] = useState<string | null>(null);
    const [entriesError, setEntriesError] = useState<string | null>(null);
    const [bonusesError, setBonusesError] = useState<string | null>(null);
    const [deductionsError, setDeductionsError] = useState<string | null>(null);

    // ============================================
    // МЕТОДЫ ЗАГРУЗКИ ДАННЫХ
    // ============================================

    const loadEmployeeSettings = useCallback(async () => {
        setSettingsLoading(true);
        setSettingsError(null);
        try {
            const data = await PayrollService.getAllEmployeeSettings();
            setEmployeeSettings(data);
        } catch (error) {
            setSettingsError('Ошибка загрузки настроек сотрудников');
            logger.error('Ошибка загрузки настроек сотрудников:', error);
        } finally {
            setSettingsLoading(false);
        }
    }, []);

    const loadPeriods = useCallback(async () => {
        setPeriodsLoading(true);
        setPeriodsError(null);
        try {
            const data = await PayrollService.getAllPeriods();
            setPeriods(data);
        } catch (error) {
            setPeriodsError('Ошибка загрузки периодов');
            logger.error('Ошибка загрузки периодов:', error);
        } finally {
            setPeriodsLoading(false);
        }
    }, []);

    const loadEntries = useCallback(async (periodId?: number) => {
        setEntriesLoading(true);
        setEntriesError(null);
        try {
            const data = await PayrollService.getAllEntries(periodId);
            setEntries(data);
        } catch (error) {
            setEntriesError('Ошибка загрузки записей');
            logger.error('Ошибка загрузки записей:', error);
        } finally {
            setEntriesLoading(false);
        }
    }, []);

    const loadBonuses = useCallback(async () => {
        setBonusesLoading(true);
        setBonusesError(null);
        try {
            const data = await PayrollService.getAllBonuses();
            setBonuses(data);
        } catch (error) {
            setBonusesError('Ошибка загрузки бонусов');
            logger.error('Ошибка загрузки бонусов:', error);
        } finally {
            setBonusesLoading(false);
        }
    }, []);

    const loadDeductions = useCallback(async () => {
        setDeductionsLoading(true);
        setDeductionsError(null);
        try {
            const data = await PayrollService.getAllDeductions();
            setDeductions(data);
        } catch (error) {
            setDeductionsError('Ошибка загрузки удержаний');
            logger.error('Ошибка загрузки удержаний:', error);
        } finally {
            setDeductionsLoading(false);
        }
    }, []);

    // ============================================
    // МЕТОДЫ РАБОТЫ С НАСТРОЙКАМИ СОТРУДНИКОВ
    // ============================================

    const saveEmployeeSettings = useCallback(async (settings: Omit<EmployeePayrollSettings, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const result = await PayrollService.saveEmployeeSettings(settings);
            if (result) {
                await loadEmployeeSettings(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка сохранения настроек:', error);
            return null;
        }
    }, [loadEmployeeSettings]);

    const getEmployeeSettings = useCallback((employeeId: number): EmployeePayrollSettings | null => {
        return employeeSettings.find(s => s.employeeId === employeeId) || null;
    }, [employeeSettings]);

    // ============================================
    // МЕТОДЫ РАБОТЫ С ПЕРИОДАМИ
    // ============================================

    const savePeriod = useCallback(async (period: Omit<PayrollPeriod, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const result = await PayrollService.savePeriod(period);
            if (result) {
                await loadPeriods(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка сохранения периода:', error);
            return null;
        }
    }, [loadPeriods]);

    const getPeriod = useCallback((periodId: number): PayrollPeriod | null => {
        return periods.find(p => p.id === periodId) || null;
    }, [periods]);

    // ============================================
    // МЕТОДЫ РАБОТЫ С ЗАПИСЯМИ
    // ============================================

    const saveEntry = useCallback(async (entry: Omit<PayrollEntry, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const result = await PayrollService.saveEntry(entry);
            if (result) {
                await loadEntries(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка сохранения записи:', error);
            return null;
        }
    }, [loadEntries]);

    const updateEntry = useCallback(async (entryId: number, updates: Partial<PayrollEntry>) => {
        try {
            const result = await PayrollService.updateEntry(entryId, updates);
            if (result) {
                await loadEntries(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка обновления записи:', error);
            return null;
        }
    }, [loadEntries]);

    const deleteEntry = useCallback(async (entryId: number) => {
        try {
            const result = await PayrollService.deleteEntry(entryId);
            if (result) {
                await loadEntries(); // Перезагружаем данные
            }
            return result;
        } catch (error) {
            logger.error('Ошибка удаления записи:', error);
            return false;
        }
    }, [loadEntries]);

    const getEntriesByPeriod = useCallback((periodId: number): PayrollEntry[] => {
        return entries.filter(e => e.payrollPeriodId === periodId);
    }, [entries]);

    // ============================================
    // МЕТОДЫ РАБОТЫ С БОНУСАМИ
    // ============================================

    const saveBonus = useCallback(async (bonus: Omit<PayrollBonus, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const result = await PayrollService.saveBonus(bonus);
            if (result) {
                await loadBonuses(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка сохранения бонуса:', error);
            return null;
        }
    }, [loadBonuses]);

    const updateBonus = useCallback(async (bonusId: number, updates: Partial<PayrollBonus>) => {
        try {
            const result = await PayrollService.updateBonus(bonusId, updates);
            if (result) {
                await loadBonuses(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка обновления бонуса:', error);
            return null;
        }
    }, [loadBonuses]);

    const deleteBonus = useCallback(async (bonusId: number) => {
        try {
            const result = await PayrollService.deleteBonus(bonusId);
            if (result) {
                await loadBonuses(); // Перезагружаем данные
            }
            return result;
        } catch (error) {
            logger.error('Ошибка удаления бонуса:', error);
            return false;
        }
    }, [loadBonuses]);

    const getBonusesByPeriod = useCallback(async (employeeId: number, startDate: string, endDate: string) => {
        try {
            return await PayrollService.getBonusesByPeriod(employeeId, startDate, endDate);
        } catch (error) {
            logger.error('Ошибка получения бонусов за период:', error);
            return [];
        }
    }, []);

    // ============================================
    // МЕТОДЫ РАБОТЫ С УДЕРЖАНИЯМИ
    // ============================================

    const saveDeduction = useCallback(async (deduction: Omit<PayrollDeduction, 'id' | 'createdAt' | 'updatedAt'>) => {
        try {
            const result = await PayrollService.saveDeduction(deduction);
            if (result) {
                await loadDeductions(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка сохранения удержания:', error);
            return null;
        }
    }, [loadDeductions]);

    const updateDeduction = useCallback(async (deductionId: number, updates: Partial<PayrollDeduction>) => {
        try {
            const result = await PayrollService.updateDeduction(deductionId, updates);
            if (result) {
                await loadDeductions(); // Перезагружаем данные
                return result;
            }
            return null;
        } catch (error) {
            logger.error('Ошибка обновления удержания:', error);
            return null;
        }
    }, [loadDeductions]);

    const deleteDeduction = useCallback(async (deductionId: number) => {
        try {
            const result = await PayrollService.deleteDeduction(deductionId);
            if (result) {
                await loadDeductions(); // Перезагружаем данные
            }
            return result;
        } catch (error) {
            logger.error('Ошибка удаления удержания:', error);
            return false;
        }
    }, [loadDeductions]);

    const getDeductionsByPeriod = useCallback(async (employeeId: number, startDate: string, endDate: string) => {
        try {
            return await PayrollService.getDeductionsByPeriod(employeeId, startDate, endDate);
        } catch (error) {
            logger.error('Ошибка получения удержаний за период:', error);
            return [];
        }
    }, []);

    // ============================================
    // РАСЧЕТ ЗАРПЛАТЫ
    // ============================================

    const calculateForEmployee = useCallback(async (
        employeeId: number,
        periodStart: string,
        periodEnd: string,
        workOrders: any[],
        services: any[],
        inventory: any[]
    ) => {
        try {
            return await PayrollService.calculateForEmployee(employeeId, periodStart, periodEnd, workOrders, services, inventory);
        } catch (error) {
            logger.error('Ошибка расчета зарплаты:', error);
            return null;
        }
    }, []);

    // ============================================
    // ИНИЦИАЛИЗАЦИЯ
    // ============================================

    useEffect(() => {
        // Загружаем все данные при инициализации
        loadEmployeeSettings();
        loadPeriods();
        loadEntries();
        loadBonuses();
        loadDeductions();
    }, [loadEmployeeSettings, loadPeriods, loadEntries, loadBonuses, loadDeductions]);

    // ============================================
    // ВОЗВРАЩАЕМЫЕ ЗНАЧЕНИЯ
    // ============================================

    return {
        // Данные
        employeeSettings,
        periods,
        entries,
        bonuses,
        deductions,

        // Состояния загрузки
        settingsLoading,
        periodsLoading,
        entriesLoading,
        bonusesLoading,
        deductionsLoading,

        // Ошибки
        settingsError,
        periodsError,
        entriesError,
        bonusesError,
        deductionsError,

        // Методы перезагрузки
        loadEmployeeSettings,
        loadPeriods,
        loadEntries,
        loadBonuses,
        loadDeductions,

        // Методы работы с данными
        saveEmployeeSettings,
        getEmployeeSettings,
        savePeriod,
        getPeriod,
        saveEntry,
        updateEntry,
        deleteEntry,
        getEntriesByPeriod,
        saveBonus,
        updateBonus,
        deleteBonus,
        getBonusesByPeriod,
        saveDeduction,
        updateDeduction,
        deleteDeduction,
        getDeductionsByPeriod,
        calculateForEmployee
    };
};
