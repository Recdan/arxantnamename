/**
 * Тесты для функции преобразования чисел в слова
 */
import { describe, it, expect } from 'vitest';
import { numberToWordsRu } from '../numberToWords';

describe('numberToWordsRu', () => {
  it('должен корректно преобразовывать ноль', () => {
    const result = numberToWordsRu(0);
    expect(result).toContain('Ноль рублей');
    expect(result).toContain('00 копеек');
  });

  it('должен корректно преобразовывать единицы', () => {
    expect(numberToWordsRu(1)).toContain('Один рубль');
    expect(numberToWordsRu(2)).toContain('Два рубля');
    expect(numberToWordsRu(3)).toContain('Три рубля');
    expect(numberToWordsRu(4)).toContain('Четыре рубля');
    expect(numberToWordsRu(5)).toContain('Пять рублей');
  });

  it('должен корректно преобразовывать десятки', () => {
    expect(numberToWordsRu(10)).toContain('Десять рублей');
    expect(numberToWordsRu(20)).toContain('Двадцать рублей');
    expect(numberToWordsRu(30)).toContain('Тридцать рублей');
    expect(numberToWordsRu(50)).toContain('Пятьдесят рублей');
  });

  it('должен корректно преобразовывать числа от 11 до 19', () => {
    expect(numberToWordsRu(11)).toContain('Одиннадцать рублей');
    expect(numberToWordsRu(15)).toContain('Пятнадцать рублей');
    expect(numberToWordsRu(19)).toContain('Девятнадцать рублей');
  });

  it('должен корректно преобразовывать сотни', () => {
    expect(numberToWordsRu(100)).toContain('Сто рублей');
    expect(numberToWordsRu(200)).toContain('Двести рублей');
    expect(numberToWordsRu(500)).toContain('Пятьсот рублей');
  });

  it('должен корректно преобразовывать тысячи', () => {
    expect(numberToWordsRu(1000)).toContain('Одна тысяча');
    expect(numberToWordsRu(2000)).toContain('Две тысячи');
    expect(numberToWordsRu(5000)).toContain('Пять тысяч');
  });

  it('должен корректно преобразовывать сложные числа', () => {
    expect(numberToWordsRu(1234)).toContain('Одна тысяча');
    expect(numberToWordsRu(5678)).toContain('Пять тысяч');
    expect(numberToWordsRu(9999)).toContain('Девять тысяч');
  });

  it('должен корректно обрабатывать копейки', () => {
    const result1 = numberToWordsRu(1.50);
    expect(result1).toContain('50 копеек');
    
    const result2 = numberToWordsRu(100.99);
    expect(result2).toContain('99 копеек');
    
    const result3 = numberToWordsRu(0.01);
    expect(result3).toContain('01 копеек');
  });

  it('должен корректно обрабатывать большие числа', () => {
    expect(numberToWordsRu(10000)).toContain('Десять тысяч');
    expect(numberToWordsRu(100000)).toContain('Сто тысяч');
    expect(numberToWordsRu(1000000)).toContain('Один миллион');
  });

  it('должен корректно обрабатывать дробные числа', () => {
    const result = numberToWordsRu(123.45);
    expect(result).toContain('45 копеек');
    expect(result).toContain('Сто двадцать три');
  });

  it('должен начинать с заглавной буквы', () => {
    const result = numberToWordsRu(123);
    expect(result[0]).toBe(result[0].toUpperCase());
  });
});

