/**
 * Debt Reminder Service
 * Сервис для автоматических напоминаний о задолженности
 */
export interface DebtInfo {
    workOrderId: number;
    orderNumber: string;
    clientId: number;
    clientName: string;
    clientPhone?: string;
    clientEmail?: string;
    totalPrice: number;
    paidAmount: number;
    remainingAmount: number;
    daysSinceCompletion: number;
    completedAt: Date | null;
    lastReminderSentAt: Date | null;
}
export declare class DebtReminderService {
    /**
     * Получить все задолженности
     */
    static getDebts(): Promise<DebtInfo[]>;
    /**
     * Отправить напоминание о задолженности
     */
    static sendDebtReminder(debt: DebtInfo): Promise<void>;
    /**
     * Отправить напоминания для всех задолженностей
     */
    static sendRemindersForAllDebts(): Promise<void>;
    /**
     * Получить статистику по задолженностям
     */
    static getDebtStatistics(): Promise<{
        totalDebts: number;
        totalAmount: number;
        averageDebt: number;
        oldestDebtDays: number;
        debtsByDays: {
            days: number;
            count: number;
            amount: number;
        }[];
    }>;
}
//# sourceMappingURL=DebtReminderService.d.ts.map