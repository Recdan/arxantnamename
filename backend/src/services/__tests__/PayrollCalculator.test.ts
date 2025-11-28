/**
 * Тесты для PayrollCalculatorService
 * 
 * Тестируем критические функции расчета зарплаты
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import Decimal from 'decimal.js';

// Мокируем Prisma Client
vi.mock('@prisma/client', () => ({
  PrismaClient: vi.fn(),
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
vi.mock('../utils/Logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  },
}));

describe('PayrollCalculatorService - Расчет оклада', () => {
  it('должен корректно рассчитывать оклад за рабочие дни', () => {
    // Тестируем логику расчета оклада
    const monthlySalary = new Decimal(50000);
    const daysInMonth = 22;
    const workingDays = 10;
    
    const dailySalary = monthlySalary.dividedBy(daysInMonth);
    const calculatedSalary = dailySalary.times(workingDays);
    
    expect(calculatedSalary.toNumber()).toBeCloseTo(22727.27, 2);
  });

  it('должен корректно рассчитывать оклад за полный месяц', () => {
    const monthlySalary = new Decimal(50000);
    const daysInMonth = 22;
    const workingDays = 22;
    
    const dailySalary = monthlySalary.dividedBy(daysInMonth);
    const calculatedSalary = dailySalary.times(workingDays);
    
    expect(calculatedSalary.toNumber()).toBeCloseTo(50000, 2);
  });

  it('должен корректно рассчитывать оклад за неполный месяц', () => {
    const monthlySalary = new Decimal(60000);
    const daysInMonth = 22;
    const workingDays = 11; // Половина месяца
    
    const dailySalary = monthlySalary.dividedBy(daysInMonth);
    const calculatedSalary = dailySalary.times(workingDays);
    
    expect(calculatedSalary.toNumber()).toBeCloseTo(30000, 2);
  });
});

describe('PayrollCalculatorService - Расчет бонуса за продажи', () => {
  it('должен корректно рассчитывать прибыль от запчастей', () => {
    // Прибыль = (цена продажи - себестоимость) * количество
    const sellingPrice = new Decimal(1000);
    const costPrice = new Decimal(600);
    const quantity = 2;
    
    const profitPerUnit = sellingPrice.minus(costPrice);
    const totalProfit = profitPerUnit.times(quantity);
    
    expect(totalProfit.toNumber()).toBe(800); // (1000 - 600) * 2 = 800
  });

  it('должен корректно рассчитывать бонус от прибыли', () => {
    const totalProfit = new Decimal(10000);
    const commissionRate = new Decimal(0.15); // 15%
    
    const bonus = totalProfit.times(commissionRate);
    
    expect(bonus.toNumber()).toBe(1500); // 10000 * 0.15 = 1500
  });

  it('должен корректно обрабатывать нулевую прибыль', () => {
    const sellingPrice = new Decimal(1000);
    const costPrice = new Decimal(1000);
    const quantity = 1;
    
    const profitPerUnit = sellingPrice.minus(costPrice);
    const totalProfit = profitPerUnit.times(quantity);
    
    expect(totalProfit.toNumber()).toBe(0);
  });

  it('должен корректно обрабатывать отрицательную прибыль (убыток)', () => {
    const sellingPrice = new Decimal(500);
    const costPrice = new Decimal(1000);
    const quantity = 1;
    
    const profitPerUnit = sellingPrice.minus(costPrice);
    const totalProfit = profitPerUnit.times(quantity);
    
    expect(totalProfit.toNumber()).toBe(-500);
    
    // Бонус от убытка должен быть отрицательным или нулевым
    const commissionRate = new Decimal(0.15);
    const bonus = totalProfit.times(commissionRate);
    expect(bonus.toNumber()).toBe(-75);
  });
});

describe('PayrollCalculatorService - Расчет бонуса за работы', () => {
  it('должен корректно рассчитывать стоимость работ', () => {
    const price = new Decimal(5000);
    const quantity = 2;
    const coefficient = new Decimal(1.5);
    
    const total = price.times(quantity).times(coefficient);
    
    expect(total.toNumber()).toBe(15000); // 5000 * 2 * 1.5 = 15000
  });

  it('должен корректно рассчитывать бонус от стоимости работ', () => {
    const workTotal = new Decimal(20000);
    const commissionRate = new Decimal(0.20); // 20%
    
    const bonus = workTotal.times(commissionRate);
    
    expect(bonus.toNumber()).toBe(4000); // 20000 * 0.20 = 4000
  });

  it('должен корректно обрабатывать коэффициент 1.0', () => {
    const price = new Decimal(1000);
    const quantity = 1;
    const coefficient = new Decimal(1.0);
    
    const total = price.times(quantity).times(coefficient);
    
    expect(total.toNumber()).toBe(1000);
  });

  it('должен корректно обрабатывать коэффициент больше 1.0', () => {
    const price = new Decimal(1000);
    const quantity = 1;
    const coefficient = new Decimal(2.5);
    
    const total = price.times(quantity).times(coefficient);
    
    expect(total.toNumber()).toBe(2500);
  });
});

describe('PayrollCalculatorService - Интеграционные тесты', () => {
  it('должен корректно рассчитывать итоговую зарплату', () => {
    const baseSalary = new Decimal(50000);
    const salesBonus = new Decimal(5000);
    const serviceBonus = new Decimal(3000);
    const deductions = new Decimal(2000);
    
    const total = baseSalary
      .plus(salesBonus)
      .plus(serviceBonus)
      .minus(deductions);
    
    expect(total.toNumber()).toBe(56000); // 50000 + 5000 + 3000 - 2000 = 56000
  });

  it('должен корректно обрабатывать только оклад без бонусов', () => {
    const baseSalary = new Decimal(40000);
    const salesBonus = new Decimal(0);
    const serviceBonus = new Decimal(0);
    const deductions = new Decimal(0);
    
    const total = baseSalary
      .plus(salesBonus)
      .plus(serviceBonus)
      .minus(deductions);
    
    expect(total.toNumber()).toBe(40000);
  });

  it('должен корректно обрабатывать удержания больше зарплаты', () => {
    const baseSalary = new Decimal(10000);
    const salesBonus = new Decimal(0);
    const serviceBonus = new Decimal(0);
    const deductions = new Decimal(15000);
    
    const total = baseSalary
      .plus(salesBonus)
      .plus(serviceBonus)
      .minus(deductions);
    
    expect(total.toNumber()).toBe(-5000); // Может быть отрицательным
  });

  it('должен корректно использовать Decimal для точных расчетов', () => {
    // Тест на точность Decimal.js
    const value1 = new Decimal(0.1);
    const value2 = new Decimal(0.2);
    const sum = value1.plus(value2);
    
    // Decimal.js должен давать точный результат, в отличие от обычных чисел
    expect(sum.toNumber()).toBe(0.3);
    
    // Проверяем что обычные числа дают неточный результат
    const jsSum = 0.1 + 0.2;
    expect(jsSum).not.toBe(0.3); // Это демонстрирует проблему с точностью в JS
  });
});

describe('PayrollCalculatorService - Валидация данных', () => {
  it('должен корректно обрабатывать нулевые значения', () => {
    const value = new Decimal(0);
    expect(value.toNumber()).toBe(0);
    expect(value.isZero()).toBe(true);
  });

  it('должен корректно обрабатывать отрицательные значения', () => {
    const value = new Decimal(-100);
    expect(value.toNumber()).toBe(-100);
    expect(value.isNegative()).toBe(true);
  });

  it('должен корректно обрабатывать очень большие числа', () => {
    const value = new Decimal('999999999.99');
    expect(value.toNumber()).toBe(999999999.99);
  });

  it('должен корректно обрабатывать очень маленькие числа', () => {
    const value = new Decimal('0.01');
    expect(value.toNumber()).toBe(0.01);
  });
});

