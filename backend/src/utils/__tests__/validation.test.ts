/**
 * Тесты для функций валидации
 */
import { describe, it, expect } from 'vitest';
import { validateDateRange, validateDecimal, validatePassword, getPasswordStrength, ValidationError } from '../validation';

describe('validateDateRange', () => {
  it('должен принимать корректный диапазон дат', () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    
    expect(() => validateDateRange(startDate, endDate)).not.toThrow();
  });

  it('должен выбрасывать ошибку если дата начала невалидна', () => {
    const invalidDate = new Date('invalid');
    const endDate = new Date('2024-01-31');
    
    expect(() => validateDateRange(invalidDate, endDate)).toThrow(ValidationError);
    expect(() => validateDateRange(invalidDate, endDate)).toThrow('Неверная дата начала');
  });

  it('должен выбрасывать ошибку если дата окончания невалидна', () => {
    const startDate = new Date('2024-01-01');
    const invalidDate = new Date('invalid');
    
    expect(() => validateDateRange(startDate, invalidDate)).toThrow(ValidationError);
    expect(() => validateDateRange(startDate, invalidDate)).toThrow('Неверная дата окончания');
  });

  it('должен выбрасывать ошибку если дата начала >= даты окончания', () => {
    const date = new Date('2024-01-15');
    
    expect(() => validateDateRange(date, date)).toThrow(ValidationError);
    expect(() => validateDateRange(date, date)).toThrow('Дата начала должна быть раньше даты окончания');
    
    const laterDate = new Date('2024-01-20');
    expect(() => validateDateRange(laterDate, date)).toThrow(ValidationError);
  });

  it('должен выбрасывать ошибку если период превышает 365 дней', () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2025-02-01'); // Более года
    
    expect(() => validateDateRange(startDate, endDate)).toThrow(ValidationError);
    expect(() => validateDateRange(startDate, endDate)).toThrow('Период не может превышать 365 дней');
  });

  it('должен принимать период ровно 365 дней', () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-12-31');
    
    expect(() => validateDateRange(startDate, endDate)).not.toThrow();
  });
});

describe('validateDecimal', () => {
  it('должен принимать корректное числовое значение', () => {
    expect(() => validateDecimal(10)).not.toThrow();
    expect(() => validateDecimal(0)).not.toThrow();
    expect(() => validateDecimal(100.5)).not.toThrow();
  });

  it('должен принимать строковое числовое значение', () => {
    expect(() => validateDecimal('10')).not.toThrow();
    expect(() => validateDecimal('100.5')).not.toThrow();
  });

  it('должен выбрасывать ошибку для невалидного значения', () => {
    expect(() => validateDecimal('abc')).toThrow(ValidationError);
    expect(() => validateDecimal('abc')).toThrow('Неверное числовое значение');
    expect(() => validateDecimal(NaN)).toThrow(ValidationError);
    expect(() => validateDecimal(undefined)).toThrow(ValidationError);
  });

  it('должен проверять минимальное значение', () => {
    expect(() => validateDecimal(10, 5)).not.toThrow();
    expect(() => validateDecimal(5, 5)).not.toThrow();
    expect(() => validateDecimal(3, 5)).toThrow(ValidationError);
    expect(() => validateDecimal(3, 5)).toThrow('Значение должно быть не менее 5');
  });

  it('должен проверять максимальное значение', () => {
    expect(() => validateDecimal(10, 0, 20)).not.toThrow();
    expect(() => validateDecimal(20, 0, 20)).not.toThrow();
    expect(() => validateDecimal(25, 0, 20)).toThrow(ValidationError);
    expect(() => validateDecimal(25, 0, 20)).toThrow('Значение должно быть не более 20');
  });

  it('должен проверять диапазон значений', () => {
    expect(() => validateDecimal(15, 10, 20)).not.toThrow();
    expect(() => validateDecimal(10, 10, 20)).not.toThrow();
    expect(() => validateDecimal(20, 10, 20)).not.toThrow();
    expect(() => validateDecimal(5, 10, 20)).toThrow(ValidationError);
    expect(() => validateDecimal(25, 10, 20)).toThrow(ValidationError);
  });
});

describe('validatePassword', () => {
  it('должен принимать корректный пароль', () => {
    expect(() => validatePassword('Password123')).not.toThrow();
    expect(() => validatePassword('MySecurePass1')).not.toThrow();
  });

  it('должен выбрасывать ошибку для пустого пароля', () => {
    expect(() => validatePassword('')).toThrow(ValidationError);
    expect(() => validatePassword('')).toThrow('Пароль обязателен для заполнения');
  });

  it('должен проверять минимальную длину', () => {
    expect(() => validatePassword('Pass1')).toThrow(ValidationError);
    expect(() => validatePassword('Pass1')).toThrow('Пароль должен быть не менее 8 символов');
    expect(() => validatePassword('Password1')).not.toThrow();
  });

  it('должен проверять наличие заглавных букв', () => {
    expect(() => validatePassword('password123')).toThrow(ValidationError);
    expect(() => validatePassword('password123')).toThrow('Пароль должен содержать хотя бы одну заглавную букву');
    expect(() => validatePassword('Password123')).not.toThrow();
  });

  it('должен проверять наличие строчных букв', () => {
    expect(() => validatePassword('PASSWORD123')).toThrow(ValidationError);
    expect(() => validatePassword('PASSWORD123')).toThrow('Пароль должен содержать хотя бы одну строчную букву');
    expect(() => validatePassword('Password123')).not.toThrow();
  });

  it('должен проверять наличие цифр', () => {
    expect(() => validatePassword('Password')).toThrow(ValidationError);
    expect(() => validatePassword('Password')).toThrow('Пароль должен содержать хотя бы одну цифру');
    expect(() => validatePassword('Password1')).not.toThrow();
  });

  it('должен проверять на распространенные слабые пароли', () => {
    expect(() => validatePassword('password')).toThrow(ValidationError);
    expect(() => validatePassword('password')).toThrow('Пароль слишком простой');
    expect(() => validatePassword('12345678')).toThrow(ValidationError);
    expect(() => validatePassword('qwerty')).toThrow(ValidationError);
  });

  it('должен проверять на повторяющиеся символы', () => {
    expect(() => validatePassword('Password1111')).toThrow(ValidationError);
    expect(() => validatePassword('Password1111')).toThrow('более 3 одинаковых символов подряд');
    expect(() => validatePassword('Password111')).not.toThrow(); // 3 символа допустимы
  });

  it('должен проверять на последовательности', () => {
    expect(() => validatePassword('Password1234')).toThrow(ValidationError);
    expect(() => validatePassword('Password1234')).toThrow('последовательности символов');
    expect(() => validatePassword('Passwordabcd')).toThrow(ValidationError);
    expect(() => validatePassword('Passwordqwert')).toThrow(ValidationError);
  });

  it('должен работать с кастомными настройками', () => {
    // Пароль без специальных символов (требование отключено)
    expect(() => validatePassword('Password123', { requireSpecialChars: false })).not.toThrow();
    
    // Пароль с требованием специальных символов
    expect(() => validatePassword('Password123', { requireSpecialChars: true })).toThrow(ValidationError);
    expect(() => validatePassword('Password123!', { requireSpecialChars: true })).not.toThrow();
    
    // Минимальная длина 6 символов
    expect(() => validatePassword('Pass1', { minLength: 6 })).not.toThrow();
  });
});

describe('getPasswordStrength', () => {
  it('должен возвращать 0 для пустого пароля', () => {
    expect(getPasswordStrength('')).toBe(0);
  });

  it('должен возвращать низкую оценку для слабых паролей', () => {
    expect(getPasswordStrength('pass')).toBeLessThanOrEqual(1);
    expect(getPasswordStrength('password')).toBeLessThanOrEqual(2);
  });

  it('должен возвращать высокую оценку для сильных паролей', () => {
    expect(getPasswordStrength('Password123!')).toBeGreaterThanOrEqual(2);
    expect(getPasswordStrength('MyVerySecurePassword123!@#')).toBeGreaterThanOrEqual(3);
  });

  it('должен учитывать длину пароля', () => {
    const short = getPasswordStrength('Pass1');
    const medium = getPasswordStrength('Password123');
    const long = getPasswordStrength('MyVerySecurePassword123');
    
    expect(long).toBeGreaterThanOrEqual(medium);
    expect(medium).toBeGreaterThanOrEqual(short);
  });

  it('должен учитывать разнообразие символов', () => {
    const onlyLower = getPasswordStrength('password123');
    const mixed = getPasswordStrength('Password123');
    const withSpecial = getPasswordStrength('Password123!');
    
    expect(withSpecial).toBeGreaterThanOrEqual(mixed);
    expect(mixed).toBeGreaterThanOrEqual(onlyLower);
  });
});

