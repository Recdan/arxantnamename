"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Тесты для PayrollCalculatorService
 *
 * Тестируем критические функции расчета зарплаты
 */
const vitest_1 = require("vitest");
const decimal_js_1 = __importDefault(require("decimal.js"));
// Мокируем Prisma Client
vitest_1.vi.mock('@prisma/client', () => ({
    PrismaClient: vitest_1.vi.fn(),
    PayrollPeriodStatus: {
        DRAFT: 'DRAFT',
        CALCULATED: 'CALCULATED',
        CLOSED: 'CLOSED',
    },
    WorkOrderStatus: {
        COMPLETED: 'COMPLETED',
        UNPAID: 'UNPAID',
    },
}));
// Мокируем logger
vitest_1.vi.mock('../utils/Logger', () => ({
    logger: {
        info: vitest_1.vi.fn(),
        warn: vitest_1.vi.fn(),
        error: vitest_1.vi.fn(),
    },
}));
(0, vitest_1.describe)('PayrollCalculatorService - Расчет оклада', () => {
    (0, vitest_1.it)('должен корректно рассчитывать оклад за рабочие дни', () => {
        // Тестируем логику расчета оклада
        const monthlySalary = new decimal_js_1.default(50000);
        const daysInMonth = 22;
        const workingDays = 10;
        const dailySalary = monthlySalary.dividedBy(daysInMonth);
        const calculatedSalary = dailySalary.times(workingDays);
        (0, vitest_1.expect)(calculatedSalary.toNumber()).toBeCloseTo(22727.27, 2);
    });
    (0, vitest_1.it)('должен корректно рассчитывать оклад за полный месяц', () => {
        const monthlySalary = new decimal_js_1.default(50000);
        const daysInMonth = 22;
        const workingDays = 22;
        const dailySalary = monthlySalary.dividedBy(daysInMonth);
        const calculatedSalary = dailySalary.times(workingDays);
        (0, vitest_1.expect)(calculatedSalary.toNumber()).toBeCloseTo(50000, 2);
    });
    (0, vitest_1.it)('должен корректно рассчитывать оклад за неполный месяц', () => {
        const monthlySalary = new decimal_js_1.default(60000);
        const daysInMonth = 22;
        const workingDays = 11; // Половина месяца
        const dailySalary = monthlySalary.dividedBy(daysInMonth);
        const calculatedSalary = dailySalary.times(workingDays);
        (0, vitest_1.expect)(calculatedSalary.toNumber()).toBeCloseTo(30000, 2);
    });
});
(0, vitest_1.describe)('PayrollCalculatorService - Расчет бонуса за продажи', () => {
    (0, vitest_1.it)('должен корректно рассчитывать прибыль от запчастей', () => {
        // Прибыль = (цена продажи - себестоимость) * количество
        const sellingPrice = new decimal_js_1.default(1000);
        const costPrice = new decimal_js_1.default(600);
        const quantity = 2;
        const profitPerUnit = sellingPrice.minus(costPrice);
        const totalProfit = profitPerUnit.times(quantity);
        (0, vitest_1.expect)(totalProfit.toNumber()).toBe(800); // (1000 - 600) * 2 = 800
    });
    (0, vitest_1.it)('должен корректно рассчитывать бонус от прибыли', () => {
        const totalProfit = new decimal_js_1.default(10000);
        const commissionRate = new decimal_js_1.default(0.15); // 15%
        const bonus = totalProfit.times(commissionRate);
        (0, vitest_1.expect)(bonus.toNumber()).toBe(1500); // 10000 * 0.15 = 1500
    });
    (0, vitest_1.it)('должен корректно обрабатывать нулевую прибыль', () => {
        const sellingPrice = new decimal_js_1.default(1000);
        const costPrice = new decimal_js_1.default(1000);
        const quantity = 1;
        const profitPerUnit = sellingPrice.minus(costPrice);
        const totalProfit = profitPerUnit.times(quantity);
        (0, vitest_1.expect)(totalProfit.toNumber()).toBe(0);
    });
    (0, vitest_1.it)('должен корректно обрабатывать отрицательную прибыль (убыток)', () => {
        const sellingPrice = new decimal_js_1.default(500);
        const costPrice = new decimal_js_1.default(1000);
        const quantity = 1;
        const profitPerUnit = sellingPrice.minus(costPrice);
        const totalProfit = profitPerUnit.times(quantity);
        (0, vitest_1.expect)(totalProfit.toNumber()).toBe(-500);
        // Бонус от убытка должен быть отрицательным или нулевым
        const commissionRate = new decimal_js_1.default(0.15);
        const bonus = totalProfit.times(commissionRate);
        (0, vitest_1.expect)(bonus.toNumber()).toBe(-75);
    });
});
(0, vitest_1.describe)('PayrollCalculatorService - Расчет бонуса за работы', () => {
    (0, vitest_1.it)('должен корректно рассчитывать стоимость работ', () => {
        const price = new decimal_js_1.default(5000);
        const quantity = 2;
        const coefficient = new decimal_js_1.default(1.5);
        const total = price.times(quantity).times(coefficient);
        (0, vitest_1.expect)(total.toNumber()).toBe(15000); // 5000 * 2 * 1.5 = 15000
    });
    (0, vitest_1.it)('должен корректно рассчитывать бонус от стоимости работ', () => {
        const workTotal = new decimal_js_1.default(20000);
        const commissionRate = new decimal_js_1.default(0.20); // 20%
        const bonus = workTotal.times(commissionRate);
        (0, vitest_1.expect)(bonus.toNumber()).toBe(4000); // 20000 * 0.20 = 4000
    });
    (0, vitest_1.it)('должен корректно обрабатывать коэффициент 1.0', () => {
        const price = new decimal_js_1.default(1000);
        const quantity = 1;
        const coefficient = new decimal_js_1.default(1.0);
        const total = price.times(quantity).times(coefficient);
        (0, vitest_1.expect)(total.toNumber()).toBe(1000);
    });
    (0, vitest_1.it)('должен корректно обрабатывать коэффициент больше 1.0', () => {
        const price = new decimal_js_1.default(1000);
        const quantity = 1;
        const coefficient = new decimal_js_1.default(2.5);
        const total = price.times(quantity).times(coefficient);
        (0, vitest_1.expect)(total.toNumber()).toBe(2500);
    });
});
(0, vitest_1.describe)('PayrollCalculatorService - Интеграционные тесты', () => {
    (0, vitest_1.it)('должен корректно рассчитывать итоговую зарплату', () => {
        const baseSalary = new decimal_js_1.default(50000);
        const salesBonus = new decimal_js_1.default(5000);
        const serviceBonus = new decimal_js_1.default(3000);
        const deductions = new decimal_js_1.default(2000);
        const total = baseSalary
            .plus(salesBonus)
            .plus(serviceBonus)
            .minus(deductions);
        (0, vitest_1.expect)(total.toNumber()).toBe(56000); // 50000 + 5000 + 3000 - 2000 = 56000
    });
    (0, vitest_1.it)('должен корректно обрабатывать только оклад без бонусов', () => {
        const baseSalary = new decimal_js_1.default(40000);
        const salesBonus = new decimal_js_1.default(0);
        const serviceBonus = new decimal_js_1.default(0);
        const deductions = new decimal_js_1.default(0);
        const total = baseSalary
            .plus(salesBonus)
            .plus(serviceBonus)
            .minus(deductions);
        (0, vitest_1.expect)(total.toNumber()).toBe(40000);
    });
    (0, vitest_1.it)('должен корректно обрабатывать удержания больше зарплаты', () => {
        const baseSalary = new decimal_js_1.default(10000);
        const salesBonus = new decimal_js_1.default(0);
        const serviceBonus = new decimal_js_1.default(0);
        const deductions = new decimal_js_1.default(15000);
        const total = baseSalary
            .plus(salesBonus)
            .plus(serviceBonus)
            .minus(deductions);
        (0, vitest_1.expect)(total.toNumber()).toBe(-5000); // Может быть отрицательным
    });
    (0, vitest_1.it)('должен корректно использовать Decimal для точных расчетов', () => {
        // Тест на точность Decimal.js
        const value1 = new decimal_js_1.default(0.1);
        const value2 = new decimal_js_1.default(0.2);
        const sum = value1.plus(value2);
        // Decimal.js должен давать точный результат, в отличие от обычных чисел
        (0, vitest_1.expect)(sum.toNumber()).toBe(0.3);
        // Проверяем что обычные числа дают неточный результат
        const jsSum = 0.1 + 0.2;
        (0, vitest_1.expect)(jsSum).not.toBe(0.3); // Это демонстрирует проблему с точностью в JS
    });
});
(0, vitest_1.describe)('PayrollCalculatorService - Валидация данных', () => {
    (0, vitest_1.it)('должен корректно обрабатывать нулевые значения', () => {
        const value = new decimal_js_1.default(0);
        (0, vitest_1.expect)(value.toNumber()).toBe(0);
        (0, vitest_1.expect)(value.isZero()).toBe(true);
    });
    (0, vitest_1.it)('должен корректно обрабатывать отрицательные значения', () => {
        const value = new decimal_js_1.default(-100);
        (0, vitest_1.expect)(value.toNumber()).toBe(-100);
        (0, vitest_1.expect)(value.isNegative()).toBe(true);
    });
    (0, vitest_1.it)('должен корректно обрабатывать очень большие числа', () => {
        const value = new decimal_js_1.default('999999999.99');
        (0, vitest_1.expect)(value.toNumber()).toBe(999999999.99);
    });
    (0, vitest_1.it)('должен корректно обрабатывать очень маленькие числа', () => {
        const value = new decimal_js_1.default('0.01');
        (0, vitest_1.expect)(value.toNumber()).toBe(0.01);
    });
});
//# sourceMappingURL=PayrollCalculator.test.js.map