/**
 * Debt Reminder Scheduler
 * Планировщик для автоматической отправки напоминаний о задолженности
 */
export declare class DebtReminderScheduler {
    private static task;
    /**
     * Запустить планировщик напоминаний
     * По умолчанию проверка каждый день в 9:00
     */
    static start(cronExpression?: string): void;
    /**
     * Остановить планировщик
     */
    static stop(): void;
    /**
     * Перезапустить планировщик с новым расписанием
     */
    static restart(cronExpression?: string): void;
}
//# sourceMappingURL=DebtReminderScheduler.d.ts.map