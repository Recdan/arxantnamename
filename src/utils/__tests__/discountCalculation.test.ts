/**
 * Тесты для расчета скидок в заказ-нарядах
 */
import { describe, it, expect } from 'vitest';

/**
 * Расчет стоимости услуги с учетом скидок
 */
function calculateServiceTotal(
  price: number,
  quantity: number,
  coefficient: number,
  individualDiscount: number,
  orderServiceDiscount: number,
  clientDiscount: number
): number {
  const baseTotal = price * quantity * coefficient;
  const individualDiscountAmount = baseTotal * (individualDiscount / 100);
  const afterIndividual = baseTotal - individualDiscountAmount;
  
  // Применяем общую скидку на услуги и скидку клиента (берем максимальную)
  const totalServiceDiscount = Math.max(orderServiceDiscount, clientDiscount);
  const finalTotal = afterIndividual * (1 - totalServiceDiscount / 100);
  
  return Math.max(finalTotal, 0);
}

/**
 * Расчет стоимости запчасти с учетом скидок
 */
function calculatePartTotal(
  price: number,
  quantity: number,
  individualDiscount: number,
  orderPartsDiscount: number,
  clientDiscount: number
): number {
  const baseTotal = price * quantity;
  const individualDiscountAmount = baseTotal * (individualDiscount / 100);
  const afterIndividual = baseTotal - individualDiscountAmount;
  
  // Применяем общую скидку на запчасти и скидку клиента (берем максимальную)
  const totalPartsDiscount = Math.max(orderPartsDiscount, clientDiscount);
  const finalTotal = afterIndividual * (1 - totalPartsDiscount / 100);
  
  return Math.max(finalTotal, 0);
}

describe('Расчет скидок для услуг', () => {
  it('должен корректно рассчитывать без скидок', () => {
    const result = calculateServiceTotal(1000, 1, 1, 0, 0, 0);
    expect(result).toBe(1000);
  });

  it('должен корректно применять индивидуальную скидку', () => {
    const result = calculateServiceTotal(1000, 1, 1, 10, 0, 0);
    expect(result).toBe(900); // 1000 - 10% = 900
  });

  it('должен корректно применять общую скидку на услуги', () => {
    const result = calculateServiceTotal(1000, 1, 1, 0, 15, 0);
    expect(result).toBe(850); // 1000 - 15% = 850
  });

  it('должен корректно применять скидку клиента', () => {
    const result = calculateServiceTotal(1000, 1, 1, 0, 0, 20);
    expect(result).toBe(800); // 1000 - 20% = 800
  });

  it('должен брать максимальную скидку между общей и клиентской', () => {
    const result1 = calculateServiceTotal(1000, 1, 1, 0, 10, 20);
    expect(result1).toBe(800); // Берется 20% (максимум)
    
    const result2 = calculateServiceTotal(1000, 1, 1, 0, 25, 15);
    expect(result2).toBe(750); // Берется 25% (максимум)
  });

  it('должен корректно применять все скидки последовательно', () => {
    // Индивидуальная 10%, затем общая 15% (максимум с клиентской 20%)
    const result = calculateServiceTotal(1000, 1, 1, 10, 15, 20);
    // 1000 - 10% = 900, затем 900 - 20% = 720
    expect(result).toBe(720);
  });

  it('должен учитывать количество и коэффициент', () => {
    const result = calculateServiceTotal(1000, 2, 1.5, 0, 0, 0);
    expect(result).toBe(3000); // 1000 * 2 * 1.5 = 3000
  });

  it('должен возвращать 0 для отрицательных результатов', () => {
    const result = calculateServiceTotal(100, 1, 1, 0, 150, 0);
    expect(result).toBe(0); // Не может быть отрицательным
  });
});

describe('Расчет скидок для запчастей', () => {
  it('должен корректно рассчитывать без скидок', () => {
    const result = calculatePartTotal(500, 2, 0, 0, 0);
    expect(result).toBe(1000); // 500 * 2 = 1000
  });

  it('должен корректно применять индивидуальную скидку', () => {
    const result = calculatePartTotal(500, 2, 5, 0, 0);
    expect(result).toBe(950); // 1000 - 5% = 950
  });

  it('должен корректно применять общую скидку на запчасти', () => {
    const result = calculatePartTotal(500, 2, 0, 10, 0);
    expect(result).toBe(900); // 1000 - 10% = 900
  });

  it('должен корректно применять скидку клиента', () => {
    const result = calculatePartTotal(500, 2, 0, 0, 15);
    expect(result).toBe(850); // 1000 - 15% = 850
  });

  it('должен брать максимальную скидку между общей и клиентской', () => {
    const result1 = calculatePartTotal(500, 2, 0, 5, 12);
    expect(result1).toBe(880); // Берется 12% (максимум)
    
    const result2 = calculatePartTotal(500, 2, 0, 18, 10);
    expect(result2).toBe(820); // Берется 18% (максимум)
  });

  it('должен корректно применять все скидки последовательно', () => {
    // Индивидуальная 5%, затем общая 10% (максимум с клиентской 15%)
    const result = calculatePartTotal(500, 2, 5, 10, 15);
    // 1000 - 5% = 950, затем 950 - 15% = 807.5
    expect(result).toBeCloseTo(807.5, 2);
  });

  it('должен учитывать количество', () => {
    const result = calculatePartTotal(500, 3, 0, 0, 0);
    expect(result).toBe(1500); // 500 * 3 = 1500
  });

  it('должен возвращать 0 для отрицательных результатов', () => {
    const result = calculatePartTotal(100, 1, 0, 0, 200);
    expect(result).toBe(0); // Не может быть отрицательным
  });
});

describe('Интеграционные тесты расчета скидок', () => {
  it('должен корректно рассчитывать итоговую сумму заказ-наряда', () => {
    // Услуги
    const service1 = calculateServiceTotal(1000, 1, 1, 5, 10, 15);
    const service2 = calculateServiceTotal(2000, 2, 1, 0, 10, 15);
    
    // Запчасти
    const part1 = calculatePartTotal(500, 3, 0, 5, 15);
    const part2 = calculatePartTotal(800, 1, 10, 5, 15);
    
    const total = service1 + service2 + part1 + part2;
    
    // Проверяем что итоговая сумма положительная и разумная
    expect(total).toBeGreaterThan(0);
    expect(total).toBeLessThan(10000); // Разумный предел
  });

  it('должен корректно обрабатывать нулевые скидки', () => {
    const service = calculateServiceTotal(1000, 1, 1, 0, 0, 0);
    const part = calculatePartTotal(500, 1, 0, 0, 0);
    
    expect(service).toBe(1000);
    expect(part).toBe(500);
  });

  it('должен корректно обрабатывать максимальные скидки', () => {
    const service = calculateServiceTotal(1000, 1, 1, 50, 30, 40);
    const part = calculatePartTotal(500, 1, 30, 20, 25);
    
    // После всех скидок сумма должна быть значительно меньше
    expect(service).toBeLessThan(500);
    expect(part).toBeLessThan(300);
  });
});

