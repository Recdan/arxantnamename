// ============================================
// ТИПЫ ДАННЫХ ДЛЯ МОДУЛЯ РАСЧЕТА ЗАРПЛАТЫ
// ============================================

/**
 * Тип расчета зарплаты сотрудника
 */
export type PayrollCalculationType = 
    | 'fixed_salary'           // Фиксированный оклад
    | 'hourly_rate'            // Почасовая ставка
    | 'percentage_labor'       // Процент от работ
    | 'percentage_parts'        // Процент от запчастей
    | 'bonus'                  // Бонусы
    | 'deduction';              // Удержания

/**
 * Правило расчета зарплаты для сотрудника
 * Позволяет комбинировать разные типы расчетов
 */
export interface EmployeeRateRule {
    id: number;
    employeeId: number;
    calculationType: PayrollCalculationType;
    
    // Для fixed_salary
    fixedSalaryAmount?: number;
    
    // Для hourly_rate
    hourlyRate?: number;
    
    // Для percentage_labor (может быть разный % для разных категорий работ)
    laborPercentage?: number;
    laborServiceCategories?: string[]; // Если пусто, то применяется ко всем работам
    
    // Для percentage_parts
    partsPercentage?: number;
    
    // Приоритет применения правила (если несколько правил)
    priority: number;
    
    // Активно ли правило
    isActive: boolean;
    
    // Дата начала действия
    effectiveFrom: string; // YYYY-MM-DD
    
    // Дата окончания действия (опционально)
    effectiveTo?: string; // YYYY-MM-DD
}

/**
 * Учет рабочего времени (для почасовой оплаты)
 */
export interface WorkLog {
    id: number;
    employeeId: number;
    date: string; // YYYY-MM-DD
    startTime: string; // HH:MM
    endTime: string; // HH:MM
    breakDuration?: number; // в минутах
    totalHours: number; // автоматически рассчитывается
    notes?: string;
    
    // Связь с заказ-нарядом (если есть)
    workOrderId?: number;
}

/**
 * Бонусы и удержания
 */
export interface PayrollAdjustment {
    id: number;
    employeeId: number;
    adjustmentType: 'bonus' | 'deduction';
    amount: number;
    description: string;
    date: string; // YYYY-MM-DD
    periodStart: string; // Период, к которому относится
    periodEnd: string;
    
    // Кто добавил (администратор)
    addedBy: number; // userId
    createdAt: string;
}

/**
 * Расчетная ведомость (результат расчета зарплаты)
 */
export interface PayrollCalculation {
    id: number;
    employeeId: number;
    periodStart: string; // YYYY-MM-DD
    periodEnd: string; // YYYY-MM-DD
    
    // Компоненты зарплаты
    fixedSalary: number;
    hourlyEarnings: number; // Заработок по часам
    laborPercentageEarnings: number; // Заработок с процента от работ
    partsPercentageEarnings: number; // Заработок с процента от запчастей
    
    // Бонусы и удержания
    bonuses: number;
    deductions: number;
    
    // Итого
    grossSalary: number; // До удержаний
    netSalary: number; // После всех расчетов
    
    // Детализация по работам
    completedOrdersCount: number;
    totalLaborAmount: number; // Общая сумма выполненных работ
    totalPartsAmount: number; // Общая сумма проданных запчастей
    totalHoursWorked: number;
    
    // Статус расчета
    status: 'draft' | 'calculated' | 'approved' | 'paid';
    
    // Метаданные
    calculatedAt: string;
    calculatedBy: number; // userId
    approvedAt?: string;
    approvedBy?: number;
    paidAt?: string;
}

/**
 * Детализация расчета (для отображения в UI)
 */
export interface PayrollCalculationDetail {
    calculationId: number;
    
    // Детализация по типам
    details: {
        fixedSalary?: {
            amount: number;
            ruleId: number;
        };
        hourlyEarnings?: {
            hours: number;
            rate: number;
            amount: number;
            workLogs: WorkLog[];
        };
        laborEarnings?: {
            totalLaborAmount: number;
            percentage: number;
            amount: number;
            orders: Array<{
                orderId: number;
                orderNumber: string;
                laborAmount: number;
                percentage: number;
                earnings: number;
            }>;
        };
        partsEarnings?: {
            totalPartsAmount: number;
            percentage: number;
            amount: number;
            orders: Array<{
                orderId: number;
                orderNumber: string;
                partsAmount: number;
                percentage: number;
                earnings: number;
            }>;
        };
        adjustments: Array<{
            adjustmentId: number;
            type: 'bonus' | 'deduction';
            amount: number;
            description: string;
        }>;
    };
}


