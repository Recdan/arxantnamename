/**
 * Валидация входных данных на бэкенде
 */
export declare class ValidationError extends Error {
    constructor(message: string);
}
export declare function validateDateRange(startDate: Date, endDate: Date): void;
export declare function validateDecimal(value: any, min?: number, max?: number): void;
/**
 * Валидация email адреса
 */
export declare function validateEmail(email: string): void;
/**
 * Интерфейс для настроек сложности пароля
 */
export interface PasswordStrengthOptions {
    minLength?: number;
    maxLength?: number;
    requireUppercase?: boolean;
    requireLowercase?: boolean;
    requireNumbers?: boolean;
    requireSpecialChars?: boolean;
}
/**
 * Валидация пароля с проверкой сложности
 */
export declare function validatePassword(password: string, options?: PasswordStrengthOptions): void;
/**
 * Проверка силы пароля (возвращает оценку от 0 до 4)
 * 0 - очень слабый
 * 1 - слабый
 * 2 - средний
 * 3 - сильный
 * 4 - очень сильный
 */
export declare function getPasswordStrength(password: string): number;
/**
 * Валидация телефона (российский формат)
 */
export declare function validatePhone(phone: string): void;
/**
 * Валидация имени (ФИО)
 */
export declare function validateName(name: string, minLength?: number, maxLength?: number): void;
/**
 * Валидация текстового поля
 */
export declare function validateText(text: string, fieldName?: string, minLength?: number, maxLength?: number): void;
/**
 * Валидация VIN номера
 */
export declare function validateVIN(vin: string | null | undefined): void;
/**
 * Валидация госномера
 */
export declare function validatePlate(plate: string | null | undefined): void;
/**
 * Валидация года выпуска автомобиля
 */
export declare function validateYear(year: number | null | undefined): void;
/**
 * Валидация процента (0-100)
 */
export declare function validatePercent(value: number | null | undefined, fieldName?: string): void;
//# sourceMappingURL=validation.d.ts.map