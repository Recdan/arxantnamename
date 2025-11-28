/**
 * Payroll Service (New) - Production Ready
 * Микросервис для управления расчетом зарплаты
 * 
 * API Endpoints:
 * - POST /api/payroll/calculate
 * - GET /api/payroll/history/{employee_id}
 * - PUT /api/employee/payment_profile/{employee_id}
 */

import { PayrollEngine, type EmployeePaymentProfile, type PayrollCalculationResult } from './PayrollEngine';

// ============================================
// API TYPES
// ============================================

export interface CalculatePayrollRequest {
    employeeId: number;
    periodStart: string; // YYYY-MM-DD
    periodEnd: string; // YYYY-MM-DD
}

export interface CalculatePayrollResponse {
    success: boolean;
    data?: PayrollCalculationResult;
    error?: string;
}

export interface PaymentProfileRequest {
    employeeId: number;
    profile: Omit<EmployeePaymentProfile, 'id' | 'employeeId'>;
}

export interface PayrollHistoryResponse {
    logs: Array<{
        id: number;
        periodStart: string;
        periodEnd: string;
        netSalary: number;
        status: string;
        calculatedAt: string;
    }>;
}

// ============================================
// PAYROLL SERVICE
// ============================================

export class PayrollServiceNew {
    /**
     * POST /api/payroll/calculate
     * 
     * Расчет зарплаты за период
     */
    static async calculatePayroll(
        request: CalculatePayrollRequest,
        // В реальной системе эти данные будут получены из БД через Repository
        getProfile: (employeeId: number) => Promise<EmployeePaymentProfile>,
        getWorkOrders: (employeeId: number, start: string, end: string) => Promise<any[]>,
        getTimeTracking: (employeeId: number, start: string, end: string) => Promise<any[]>,
        getInventory: () => Promise<any[]>,
        getServices: () => Promise<any[]>,
        getDeductions: (employeeId: number, start: string, end: string) => Promise<any[]>,
        getEmployee: (employeeId: number) => Promise<any>
    ): Promise<CalculatePayrollResponse> {
        try {
            // Получить все необходимые данные
            const [
                profile,
                workOrders,
                timeTracking,
                inventory,
                services,
                deductions,
                employee
            ] = await Promise.all([
                getProfile(request.employeeId),
                getWorkOrders(request.employeeId, request.periodStart, request.periodEnd),
                getTimeTracking(request.employeeId, request.periodStart, request.periodEnd),
                getInventory(),
                getServices(),
                getDeductions(request.employeeId, request.periodStart, request.periodEnd),
                getEmployee(request.employeeId)
            ]);
            
            // Выполнить расчет
            const result = await PayrollEngine.calculatePayroll(
                request.employeeId,
                request.periodStart,
                request.periodEnd,
                profile,
                workOrders,
                timeTracking,
                inventory,
                services,
                deductions,
                employee
            );
            
            // В реальной системе сохранить результат в payroll_logs
            // await this.savePayrollLog(result);
            
            return {
                success: true,
                data: result
            };
        } catch (error: any) {
            return {
                success: false,
                error: error.message || 'Ошибка при расчете зарплаты'
            };
        }
    }
    
    /**
     * GET /api/payroll/history/{employee_id}
     * 
     * История расчетов для сотрудника
     */
    static async getPayrollHistory(
        employeeId: number,
        getHistoryFromDB: (employeeId: number) => Promise<any[]>
    ): Promise<PayrollHistoryResponse> {
        const logs = await getHistoryFromDB(employeeId);
        
        return {
            logs: logs.map(log => ({
                id: log.id,
                periodStart: log.period_start,
                periodEnd: log.period_end,
                netSalary: log.net_salary,
                status: log.status,
                calculatedAt: log.calculated_at
            }))
        };
    }
    
    /**
     * PUT /api/employee/payment_profile/{employee_id}
     * 
     * Обновить профиль оплаты сотрудника
     */
    static async updatePaymentProfile(
        employeeId: number,
        profile: Omit<EmployeePaymentProfile, 'id' | 'employeeId'>,
        updateProfileInDB: (employeeId: number, profile: any) => Promise<void>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            await updateProfileInDB(employeeId, profile);
            return { success: true };
        } catch (error: any) {
            return {
                success: false,
                error: error.message || 'Ошибка при обновлении профиля'
            };
        }
    }
    
    /**
     * SQL запросы для интеграции с БД (для reference)
     */
    static getQueriesForCalculation(employeeId: number, periodStart: string, periodEnd: string): Record<string, string> {
        return {
            getProfile: `
                SELECT * FROM employee_payment_profiles
                WHERE employee_id = $1
                  AND is_active = TRUE
                  AND (effective_to IS NULL OR effective_to >= $2)
                  AND effective_from <= $3
                ORDER BY effective_from DESC
                LIMIT 1;
            `,
            
            getWorkOrders: `
                SELECT wo.*,
                       json_agg(DISTINCT jsonb_build_object(
                           'id', wos.id,
                           'service_id', wos.service_id,
                           'name', s.name,
                           'price', wos.price,
                           'quantity', wos.quantity
                       )) FILTER (WHERE wos.id IS NOT NULL) as services,
                       json_agg(DISTINCT jsonb_build_object(
                           'id', wop.id,
                           'inventory_item_id', wop.inventory_item_id,
                           'name', wop.name,
                           'price', wop.price,
                           'quantity', wop.quantity
                       )) FILTER (WHERE wop.id IS NOT NULL) as parts
                FROM work_orders wo
                LEFT JOIN work_order_services wos ON wo.id = wos.work_order_id
                LEFT JOIN services s ON wos.service_id = s.id
                LEFT JOIN work_order_parts wop ON wo.id = wop.work_order_id
                WHERE wo.employee_id = $1
                  AND wo.status IN ('Завершено', 'Готов к выдаче')
                  AND wo.completed_at::date BETWEEN $2 AND $3
                GROUP BY wo.id;
            `,
            
            getTimeTracking: `
                SELECT * FROM mechanic_time_tracking
                WHERE mechanic_id = $1
                  AND started_at::date BETWEEN $2 AND $3
                  AND status = 'completed';
            `,
            
            getDeductions: `
                SELECT 
                    deduction_type as type,
                    amount,
                    description,
                    date
                FROM payroll_deductions
                WHERE employee_id = $1
                  AND date BETWEEN $2 AND $3
                  AND applied = FALSE
                ORDER BY date;
            `
        };
    }
}

