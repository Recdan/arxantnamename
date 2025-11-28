"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Тесты для функции подсчета рабочих дней
 */
const vitest_1 = require("vitest");
/**
 * Подсчет рабочих дней (исключая выходные)
 */
function calculateWorkingDays(startDate, endDate) {
    let days = 0;
    const current = new Date(startDate);
    while (current <= endDate) {
        const dayOfWeek = current.getDay();
        // 0 = воскресенье, 6 = суббота
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
            days++;
        }
        current.setDate(current.getDate() + 1);
    }
    return days;
}
(0, vitest_1.describe)('calculateWorkingDays', () => {
    (0, vitest_1.it)('должен корректно считать рабочие дни в неделе', () => {
        // Понедельник 2024-01-01 до пятницы 2024-01-05 (5 дней, все рабочие)
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-05');
        const days = calculateWorkingDays(start, end);
        (0, vitest_1.expect)(days).toBe(5);
    });
    (0, vitest_1.it)('должен исключать выходные дни', () => {
        // Понедельник 2024-01-01 до воскресенья 2024-01-07 (5 рабочих дней)
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-07');
        const days = calculateWorkingDays(start, end);
        (0, vitest_1.expect)(days).toBe(5);
    });
    (0, vitest_1.it)('должен корректно обрабатывать один день', () => {
        const date = new Date('2024-01-01'); // Понедельник
        const days = calculateWorkingDays(date, date);
        (0, vitest_1.expect)(days).toBe(1);
    });
    (0, vitest_1.it)('должен корректно обрабатывать выходной день', () => {
        const saturday = new Date('2024-01-06'); // Суббота
        const days = calculateWorkingDays(saturday, saturday);
        (0, vitest_1.expect)(days).toBe(0);
    });
    (0, vitest_1.it)('должен корректно считать рабочие дни за месяц', () => {
        // Январь 2024: 1-31, исключая выходные
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-31');
        const days = calculateWorkingDays(start, end);
        // В январе 2024 примерно 23 рабочих дня
        (0, vitest_1.expect)(days).toBeGreaterThan(20);
        (0, vitest_1.expect)(days).toBeLessThan(25);
    });
    (0, vitest_1.it)('должен корректно обрабатывать период с несколькими выходными', () => {
        // Понедельник до следующего понедельника (8 дней, 6 рабочих)
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-08');
        const days = calculateWorkingDays(start, end);
        (0, vitest_1.expect)(days).toBe(6);
    });
    (0, vitest_1.it)('должен корректно обрабатывать период только с выходными', () => {
        // Суббота до воскресенья
        const start = new Date('2024-01-06');
        const end = new Date('2024-01-07');
        const days = calculateWorkingDays(start, end);
        (0, vitest_1.expect)(days).toBe(0);
    });
    (0, vitest_1.it)('должен корректно обрабатывать длительный период', () => {
        // Месяц работы
        const start = new Date('2024-01-01');
        const end = new Date('2024-01-31');
        const days = calculateWorkingDays(start, end);
        // В январе 2024 должно быть примерно 23 рабочих дня
        (0, vitest_1.expect)(days).toBe(23);
    });
});
//# sourceMappingURL=workingDays.test.js.map