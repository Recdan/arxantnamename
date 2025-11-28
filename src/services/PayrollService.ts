/**
 * PayrollService - Полноценный серверный модуль зарплаты
 * Полная замена localStorage на серверное API
 */

import { apiService } from './ApiService';
import { logger } from './Logger';

// ============================================
// ТИПЫ ДАННЫХ
// ============================================

export interface EmployeePayrollSettings {
    id: number;
    employeeId: number;
    position: string;
    baseSalary: number;
    salesCommissionRate: number;
    serviceCommissionRate: number;
    standardHourRate?: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface PayrollPeriod {
    id: number;
    startDate: string;
    endDate: string;
    status: 'DRAFT' | 'CALCULATED' | 'PAID' | 'CLOSED';
    totalCalculated: number;
    totalPaid: number;
    createdAt: string;
    updatedAt: string;
    entries?: PayrollEntry[];
}

export interface PayrollEntry {
    id: number;
    payrollPeriodId: number;
    employeeId: number;
    baseSalaryPart: number;
    salesBonus: number;
    serviceBonus: number;
    deductions: number;
    totalAmount: number;
    isPaid: boolean;
    paymentDate?: string;
    notes?: string;
    createdAt: string;
    updatedAt: string;
    employee?: {
        id: number;
        name: string;
        email: string;
        position?: string;
    };
}

export interface PayrollBonus {
    id: number;
    employeeId: number;
    amount: number;
    reason: string;
    date: string;
    createdAt: string;
    updatedAt: string;
}

export interface PayrollDeduction {
    id: number;
    employeeId: number;
    amount: number;
    reason: string;
    date: string;
    createdAt: string;
    updatedAt: string;
}

export interface PayrollCalculationResult {
    employeeId: number;
    baseSalary: number;
    salesBonus: number;
    serviceBonus: number;
    totalAmount: number;
    workOrders: Array<{
        id: number;
        orderNumber: string;
        totalPrice: number;
        serviceBonus: number;
        partsBonus: number;
    }>;
}

// ============================================
// PAYROLL SERVICE
// ============================================

export class PayrollService {
    
    // ============================================
    // НАСТРОЙКИ СОТРУДНИКОВ
    // ============================================

    static async getAllEmployeeSettings(): Promise<EmployeePayrollSettings[]> {
        try {
            const response = await apiService.getPayrollEmployeeSettings();
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения настроек сотрудников:', error);
            return [];
        }
    }

    static async getEmployeeSettings(employeeId: number): Promise<EmployeePayrollSettings | null> {
        try {
            const response = await apiService.getPayrollEmployeeSettingsByEmployee(employeeId);
            return response || null;
        } catch (error) {
            logger.error('Ошибка получения настроек сотрудника:', error);
            return null;
        }
    }

    static async saveEmployeeSettings(settings: Omit<EmployeePayrollSettings, 'id' | 'createdAt' | 'updatedAt'>): Promise<EmployeePayrollSettings | null> {
        try {
            const response = await apiService.savePayrollEmployeeSettings(settings);
            return response || null;
        } catch (error) {
            logger.error('Ошибка сохранения настроек сотрудника:', error);
            return null;
        }
    }

    static async updateEmployeeSettings(id: number, settings: Partial<EmployeePayrollSettings>): Promise<EmployeePayrollSettings | null> {
        try {
            const response = await apiService.request<EmployeePayrollSettings>(`/payroll-server/employee-settings/${id}`, {
                method: 'PUT',
                body: JSON.stringify(settings)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка обновления настроек сотрудника:', error);
            return null;
        }
    }

    // ============================================
    // РАСЧЕТНЫЕ ПЕРИОДЫ
    // ============================================

    static async getAllPeriods(): Promise<PayrollPeriod[]> {
        try {
            const response = await apiService.request<PayrollPeriod[]>('/payroll-server/periods');
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения периодов:', error);
            return [];
        }
    }

    static async getPeriod(periodId: number): Promise<PayrollPeriod | null> {
        try {
            const response = await apiService.request<PayrollPeriod>(`/payroll-server/periods/${periodId}`);
            return response || null;
        } catch (error) {
            logger.error('Ошибка получения периода:', error);
            return null;
        }
    }

    static async savePeriod(period: Omit<PayrollPeriod, 'id' | 'createdAt' | 'updatedAt'>): Promise<PayrollPeriod | null> {
        try {
            const response = await apiService.request<PayrollPeriod>('/payroll-server/periods', {
                method: 'POST',
                body: JSON.stringify(period)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка сохранения периода:', error);
            return null;
        }
    }

    // ============================================
    // РАСЧЕТНЫЕ ЛИСТЫ
    // ============================================

    static async getAllEntries(periodId?: number): Promise<PayrollEntry[]> {
        try {
            const url = periodId ? `/payroll-server/entries?periodId=${periodId}` : '/payroll-server/entries';
            const response = await apiService.request<PayrollEntry[]>(url);
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения записей:', error);
            return [];
        }
    }

    static async getEntriesByPeriod(periodId: number): Promise<PayrollEntry[]> {
        return this.getAllEntries(periodId);
    }

    static async saveEntry(entry: Omit<PayrollEntry, 'id' | 'createdAt' | 'updatedAt'>): Promise<PayrollEntry | null> {
        try {
            const response = await apiService.request<PayrollEntry>('/payroll-server/entries', {
                method: 'POST',
                body: JSON.stringify(entry)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка сохранения записи:', error);
            return null;
        }
    }

    static async updateEntry(entryId: number, updates: Partial<PayrollEntry>): Promise<PayrollEntry | null> {
        try {
            const response = await apiService.request<PayrollEntry>(`/payroll-server/entries/${entryId}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка обновления записи:', error);
            return null;
        }
    }

    static async deleteEntry(entryId: number): Promise<boolean> {
        try {
            await apiService.request(`/payroll-server/entries/${entryId}`, {
                method: 'DELETE'
            });
            return true;
        } catch (error) {
            logger.error('Ошибка удаления записи:', error);
            return false;
        }
    }

    // ============================================
    // БОНУСЫ
    // ============================================

    static async getAllBonuses(): Promise<PayrollBonus[]> {
        try {
            const response = await apiService.request<PayrollBonus[]>('/payroll-server/bonuses');
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения бонусов:', error);
            return [];
        }
    }

    static async saveBonus(bonus: Omit<PayrollBonus, 'id' | 'createdAt' | 'updatedAt'>): Promise<PayrollBonus | null> {
        try {
            const response = await apiService.request<PayrollBonus>('/payroll-server/bonuses', {
                method: 'POST',
                body: JSON.stringify(bonus)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка сохранения бонуса:', error);
            return null;
        }
    }

    static async updateBonus(bonusId: number, updates: Partial<PayrollBonus>): Promise<PayrollBonus | null> {
        try {
            const response = await apiService.request<PayrollBonus>(`/payroll-server/bonuses/${bonusId}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка обновления бонуса:', error);
            return null;
        }
    }

    static async deleteBonus(bonusId: number): Promise<boolean> {
        try {
            await apiService.request(`/payroll-server/bonuses/${bonusId}`, {
                method: 'DELETE'
            });
            return true;
        } catch (error) {
            logger.error('Ошибка удаления бонуса:', error);
            return false;
        }
    }

    static async getBonusesByPeriod(employeeId: number, startDate: string, endDate: string): Promise<PayrollBonus[]> {
        try {
            const response = await apiService.request<PayrollBonus[]>(`/payroll-server/bonuses/period?employeeId=${employeeId}&startDate=${startDate}&endDate=${endDate}`);
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения бонусов за период:', error);
            return [];
        }
    }

    // ============================================
    // УДЕРЖАНИЯ
    // ============================================

    static async getAllDeductions(): Promise<PayrollDeduction[]> {
        try {
            const response = await apiService.request<PayrollDeduction[]>('/payroll-server/deductions');
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения удержаний:', error);
            return [];
        }
    }

    static async saveDeduction(deduction: Omit<PayrollDeduction, 'id' | 'createdAt' | 'updatedAt'>): Promise<PayrollDeduction | null> {
        try {
            const response = await apiService.request<PayrollDeduction>('/payroll-server/deductions', {
                method: 'POST',
                body: JSON.stringify(deduction)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка сохранения удержания:', error);
            return null;
        }
    }

    static async updateDeduction(deductionId: number, updates: Partial<PayrollDeduction>): Promise<PayrollDeduction | null> {
        try {
            const response = await apiService.request<PayrollDeduction>(`/payroll-server/deductions/${deductionId}`, {
                method: 'PUT',
                body: JSON.stringify(updates)
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка обновления удержания:', error);
            return null;
        }
    }

    static async deleteDeduction(deductionId: number): Promise<boolean> {
        try {
            await apiService.request(`/payroll-server/deductions/${deductionId}`, {
                method: 'DELETE'
            });
            return true;
        } catch (error) {
            logger.error('Ошибка удаления удержания:', error);
            return false;
        }
    }

    static async getDeductionsByPeriod(employeeId: number, startDate: string, endDate: string): Promise<PayrollDeduction[]> {
        try {
            const response = await apiService.request<PayrollDeduction[]>(`/payroll-server/deductions/period?employeeId=${employeeId}&startDate=${startDate}&endDate=${endDate}`);
            return response || [];
        } catch (error) {
            logger.error('Ошибка получения удержаний за период:', error);
            return [];
        }
    }

    // ============================================
    // РАСЧЕТ ЗАРПЛАТЫ
    // ============================================

    static async calculateForEmployee(
        employeeId: number,
        periodStart: string,
        periodEnd: string,
        workOrders: any[],
        services: any[],
        inventory: any[]
    ): Promise<PayrollCalculationResult | null> {
        try {
            const response = await apiService.request<PayrollCalculationResult>('/payroll-server/calculate', {
                method: 'POST',
                body: JSON.stringify({
                    employeeId,
                    periodStart,
                    periodEnd,
                    workOrders,
                    services,
                    inventory
                })
            });
            return response || null;
        } catch (error) {
            logger.error('Ошибка расчета зарплаты:', error);
            return null;
        }
    }
}
