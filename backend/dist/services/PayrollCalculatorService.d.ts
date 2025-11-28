/**
 * PayrollCalculatorService
 * Сервис для расчета заработной платы сотрудников
 *
 * Основные принципы:
 * - Использует Decimal для всех финансовых расчетов
 * - Идемпотентность: повторный расчет не создает дубликаты
 * - Учитывает только неучтенные продажи и работы
 */
import Decimal from 'decimal.js';
import { PayrollPeriod, PayrollEntry, EmployeeSettings, User } from '@prisma/client';
export interface CalculatePayrollRequest {
    startDate: Date;
    endDate: Date;
}
export interface CalculatePayrollResponse {
    payrollPeriod: PayrollPeriod;
    entries: PayrollEntry[];
    totalCalculated: Decimal;
}
export interface EmployeePayrollCalculation {
    employeeId: number;
    employeeName: string;
    baseSalary: Decimal;
    salesBonus: Decimal;
    serviceBonus: Decimal;
    deductions: Decimal;
    totalAmount: Decimal;
    relatedWorkOrders: number[];
}
export declare class PayrollCalculatorService {
    /**
     * Рассчитать зарплату для всех сотрудников за период
     */
    static calculatePayrollForPeriod(request: CalculatePayrollRequest): Promise<CalculatePayrollResponse>;
    /**
     * Рассчитать зарплату для одного сотрудника
     */
    static calculateForEmployee(employee: User & {
        employeeSettings: EmployeeSettings | null;
    }, startDate: Date, endDate: Date, payrollPeriodId: number): Promise<{
        entry: PayrollEntry;
        totalAmount: Decimal;
        relatedWorkOrders: number[];
    } | null>;
    /**
     * Расчет оклада за период
     */
    private static calculateBaseSalary;
    /**
     * Расчет бонуса за продажи товаров (от ПРИБЫЛИ)
     */
    private static calculateSalesBonus;
    /**
     * Расчет бонуса за выполненные работы
     */
    private static calculateServiceBonus;
    /**
     * Подсчет рабочих дней (исключая выходные)
     */
    private static calculateWorkingDays;
    /**
     * Отметить расчетный лист как оплаченный
     */
    static markEntryAsPaid(payrollEntryId: number, paymentDate: Date): Promise<PayrollEntry>;
}
//# sourceMappingURL=PayrollCalculatorService.d.ts.map