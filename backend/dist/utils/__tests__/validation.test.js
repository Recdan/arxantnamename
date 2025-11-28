"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
/**
 * Тесты для функций валидации
 */
const vitest_1 = require("vitest");
const validation_1 = require("../validation");
(0, vitest_1.describe)('validateDateRange', () => {
    (0, vitest_1.it)('должен принимать корректный диапазон дат', () => {
        const startDate = new Date('2024-01-01');
        const endDate = new Date('2024-01-31');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, endDate)).not.toThrow();
    });
    (0, vitest_1.it)('должен выбрасывать ошибку если дата начала невалидна', () => {
        const invalidDate = new Date('invalid');
        const endDate = new Date('2024-01-31');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(invalidDate, endDate)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(invalidDate, endDate)).toThrow('Неверная дата начала');
    });
    (0, vitest_1.it)('должен выбрасывать ошибку если дата окончания невалидна', () => {
        const startDate = new Date('2024-01-01');
        const invalidDate = new Date('invalid');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, invalidDate)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, invalidDate)).toThrow('Неверная дата окончания');
    });
    (0, vitest_1.it)('должен выбрасывать ошибку если дата начала >= даты окончания', () => {
        const date = new Date('2024-01-15');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(date, date)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(date, date)).toThrow('Дата начала должна быть раньше даты окончания');
        const laterDate = new Date('2024-01-20');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(laterDate, date)).toThrow(validation_1.ValidationError);
    });
    (0, vitest_1.it)('должен выбрасывать ошибку если период превышает 365 дней', () => {
        const startDate = new Date('2024-01-01');
        const endDate = new Date('2025-02-01'); // Более года
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, endDate)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, endDate)).toThrow('Период не может превышать 365 дней');
    });
    (0, vitest_1.it)('должен принимать период ровно 365 дней', () => {
        const startDate = new Date('2024-01-01');
        const endDate = new Date('2024-12-31');
        (0, vitest_1.expect)(() => (0, validation_1.validateDateRange)(startDate, endDate)).not.toThrow();
    });
});
(0, vitest_1.describe)('validateDecimal', () => {
    (0, vitest_1.it)('должен принимать корректное числовое значение', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(10)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(0)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(100.5)).not.toThrow();
    });
    (0, vitest_1.it)('должен принимать строковое числовое значение', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)('10')).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)('100.5')).not.toThrow();
    });
    (0, vitest_1.it)('должен выбрасывать ошибку для невалидного значения', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)('abc')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)('abc')).toThrow('Неверное числовое значение');
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(NaN)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(undefined)).toThrow(validation_1.ValidationError);
    });
    (0, vitest_1.it)('должен проверять минимальное значение', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(10, 5)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(5, 5)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(3, 5)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(3, 5)).toThrow('Значение должно быть не менее 5');
    });
    (0, vitest_1.it)('должен проверять максимальное значение', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(10, 0, 20)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(20, 0, 20)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(25, 0, 20)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(25, 0, 20)).toThrow('Значение должно быть не более 20');
    });
    (0, vitest_1.it)('должен проверять диапазон значений', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(15, 10, 20)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(10, 10, 20)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(20, 10, 20)).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(5, 10, 20)).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validateDecimal)(25, 10, 20)).toThrow(validation_1.ValidationError);
    });
});
(0, vitest_1.describe)('validatePassword', () => {
    (0, vitest_1.it)('должен принимать корректный пароль', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123')).not.toThrow();
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('MySecurePass1')).not.toThrow();
    });
    (0, vitest_1.it)('должен выбрасывать ошибку для пустого пароля', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('')).toThrow('Пароль обязателен для заполнения');
    });
    (0, vitest_1.it)('должен проверять минимальную длину', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Pass1')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Pass1')).toThrow('Пароль должен быть не менее 8 символов');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1')).not.toThrow();
    });
    (0, vitest_1.it)('должен проверять наличие заглавных букв', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('password123')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('password123')).toThrow('Пароль должен содержать хотя бы одну заглавную букву');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123')).not.toThrow();
    });
    (0, vitest_1.it)('должен проверять наличие строчных букв', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('PASSWORD123')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('PASSWORD123')).toThrow('Пароль должен содержать хотя бы одну строчную букву');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123')).not.toThrow();
    });
    (0, vitest_1.it)('должен проверять наличие цифр', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password')).toThrow('Пароль должен содержать хотя бы одну цифру');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1')).not.toThrow();
    });
    (0, vitest_1.it)('должен проверять на распространенные слабые пароли', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('password')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('password')).toThrow('Пароль слишком простой');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('12345678')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('qwerty')).toThrow(validation_1.ValidationError);
    });
    (0, vitest_1.it)('должен проверять на повторяющиеся символы', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1111')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1111')).toThrow('более 3 одинаковых символов подряд');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password111')).not.toThrow(); // 3 символа допустимы
    });
    (0, vitest_1.it)('должен проверять на последовательности', () => {
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1234')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password1234')).toThrow('последовательности символов');
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Passwordabcd')).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Passwordqwert')).toThrow(validation_1.ValidationError);
    });
    (0, vitest_1.it)('должен работать с кастомными настройками', () => {
        // Пароль без специальных символов (требование отключено)
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123', { requireSpecialChars: false })).not.toThrow();
        // Пароль с требованием специальных символов
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123', { requireSpecialChars: true })).toThrow(validation_1.ValidationError);
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Password123!', { requireSpecialChars: true })).not.toThrow();
        // Минимальная длина 6 символов
        (0, vitest_1.expect)(() => (0, validation_1.validatePassword)('Pass1', { minLength: 6 })).not.toThrow();
    });
});
(0, vitest_1.describe)('getPasswordStrength', () => {
    (0, vitest_1.it)('должен возвращать 0 для пустого пароля', () => {
        (0, vitest_1.expect)((0, validation_1.getPasswordStrength)('')).toBe(0);
    });
    (0, vitest_1.it)('должен возвращать низкую оценку для слабых паролей', () => {
        (0, vitest_1.expect)((0, validation_1.getPasswordStrength)('pass')).toBeLessThanOrEqual(1);
        (0, vitest_1.expect)((0, validation_1.getPasswordStrength)('password')).toBeLessThanOrEqual(2);
    });
    (0, vitest_1.it)('должен возвращать высокую оценку для сильных паролей', () => {
        (0, vitest_1.expect)((0, validation_1.getPasswordStrength)('Password123!')).toBeGreaterThanOrEqual(2);
        (0, vitest_1.expect)((0, validation_1.getPasswordStrength)('MyVerySecurePassword123!@#')).toBeGreaterThanOrEqual(3);
    });
    (0, vitest_1.it)('должен учитывать длину пароля', () => {
        const short = (0, validation_1.getPasswordStrength)('Pass1');
        const medium = (0, validation_1.getPasswordStrength)('Password123');
        const long = (0, validation_1.getPasswordStrength)('MyVerySecurePassword123');
        (0, vitest_1.expect)(long).toBeGreaterThanOrEqual(medium);
        (0, vitest_1.expect)(medium).toBeGreaterThanOrEqual(short);
    });
    (0, vitest_1.it)('должен учитывать разнообразие символов', () => {
        const onlyLower = (0, validation_1.getPasswordStrength)('password123');
        const mixed = (0, validation_1.getPasswordStrength)('Password123');
        const withSpecial = (0, validation_1.getPasswordStrength)('Password123!');
        (0, vitest_1.expect)(withSpecial).toBeGreaterThanOrEqual(mixed);
        (0, vitest_1.expect)(mixed).toBeGreaterThanOrEqual(onlyLower);
    });
});
//# sourceMappingURL=validation.test.js.map