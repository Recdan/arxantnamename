/**
 * Тесты для функции подсчета рабочих дней
 */
import { describe, it, expect } from 'vitest';

/**
 * Подсчет рабочих дней (исключая выходные)
 */
function calculateWorkingDays(startDate: Date, endDate: Date): number {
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

describe('calculateWorkingDays', () => {
  it('должен корректно считать рабочие дни в неделе', () => {
    // Понедельник 2024-01-01 до пятницы 2024-01-05 (5 дней, все рабочие)
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-05');
    
    const days = calculateWorkingDays(start, end);
    expect(days).toBe(5);
  });

  it('должен исключать выходные дни', () => {
    // Понедельник 2024-01-01 до воскресенья 2024-01-07 (5 рабочих дней)
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-07');
    
    const days = calculateWorkingDays(start, end);
    expect(days).toBe(5);
  });

  it('должен корректно обрабатывать один день', () => {
    const date = new Date('2024-01-01'); // Понедельник
    const days = calculateWorkingDays(date, date);
    expect(days).toBe(1);
  });

  it('должен корректно обрабатывать выходной день', () => {
    const saturday = new Date('2024-01-06'); // Суббота
    const days = calculateWorkingDays(saturday, saturday);
    expect(days).toBe(0);
  });

  it('должен корректно считать рабочие дни за месяц', () => {
    // Январь 2024: 1-31, исключая выходные
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-31');
    
    const days = calculateWorkingDays(start, end);
    // В январе 2024 примерно 23 рабочих дня
    expect(days).toBeGreaterThan(20);
    expect(days).toBeLessThan(25);
  });

  it('должен корректно обрабатывать период с несколькими выходными', () => {
    // Понедельник до следующего понедельника (8 дней, 6 рабочих)
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-08');
    
    const days = calculateWorkingDays(start, end);
    expect(days).toBe(6);
  });

  it('должен корректно обрабатывать период только с выходными', () => {
    // Суббота до воскресенья
    const start = new Date('2024-01-06');
    const end = new Date('2024-01-07');
    
    const days = calculateWorkingDays(start, end);
    expect(days).toBe(0);
  });

  it('должен корректно обрабатывать длительный период', () => {
    // Месяц работы
    const start = new Date('2024-01-01');
    const end = new Date('2024-01-31');
    
    const days = calculateWorkingDays(start, end);
    // В январе 2024 должно быть примерно 23 рабочих дня
    expect(days).toBe(23);
  });
});

