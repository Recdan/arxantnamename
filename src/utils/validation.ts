/**
 * Утилиты валидации входных данных для фронтенда
 */

export interface ValidationResult {
    isValid: boolean;
    error?: string;
}

/**
 * Валидация email адреса
 */
export function validateEmail(email: string): ValidationResult {
    if (!email || email.trim().length === 0) {
        return { isValid: false, error: 'Email обязателен для заполнения' };
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        return { isValid: false, error: 'Введите корректный email адрес' };
    }

    if (email.length > 255) {
        return { isValid: false, error: 'Email не может быть длиннее 255 символов' };
    }

    return { isValid: true };
}

/**
 * Валидация пароля (соответствует серверной валидации)
 */
export function validatePassword(password: string, minLength: number = 8, maxLength: number = 128): ValidationResult {
    if (!password || password.length === 0) {
        return { isValid: false, error: 'Пароль обязателен для заполнения' };
    }

    if (password.length < minLength) {
        return { isValid: false, error: `Пароль должен быть не менее ${minLength} символов` };
    }

    if (password.length > maxLength) {
        return { isValid: false, error: `Пароль не может быть длиннее ${maxLength} символов` };
    }

    // Проверка на наличие заглавных букв (соответствует серверной валидации)
    if (!/[A-ZА-ЯЁ]/.test(password)) {
        return { isValid: false, error: 'Пароль должен содержать хотя бы одну заглавную букву' };
    }

    // Проверка на наличие строчных букв (соответствует серверной валидации)
    if (!/[a-zа-яё]/.test(password)) {
        return { isValid: false, error: 'Пароль должен содержать хотя бы одну строчную букву' };
    }

    // Проверка на наличие цифр (соответствует серверной валидации)
    if (!/[0-9]/.test(password)) {
        return { isValid: false, error: 'Пароль должен содержать хотя бы одну цифру' };
    }

    return { isValid: true };
}

/**
 * Валидация телефона (российский формат)
 */
export function validatePhone(phone: string): ValidationResult {
    if (!phone || phone.trim().length === 0) {
        return { isValid: false, error: 'Телефон обязателен для заполнения' };
    }

    // Удаляем все нецифровые символы для проверки
    const digitsOnly = phone.replace(/\D/g, '');

    // Проверяем российский формат: 10 или 11 цифр (с 8 или без)
    if (digitsOnly.length < 10 || digitsOnly.length > 11) {
        return { isValid: false, error: 'Введите корректный номер телефона (10-11 цифр)' };
    }

    // Проверяем, что номер начинается с правильных цифр
    if (digitsOnly.length === 11 && !digitsOnly.startsWith('7') && !digitsOnly.startsWith('8')) {
        return { isValid: false, error: 'Номер должен начинаться с 7 или 8' };
    }

    if (digitsOnly.length === 10 && !digitsOnly.startsWith('9')) {
        return { isValid: false, error: 'Номер должен начинаться с 9' };
    }

    return { isValid: true };
}

/**
 * Валидация имени (ФИО)
 */
export function validateName(name: string, minLength: number = 2, maxLength: number = 100): ValidationResult {
    if (!name || name.trim().length === 0) {
        return { isValid: false, error: 'Имя обязательно для заполнения' };
    }

    const trimmedName = name.trim();

    if (trimmedName.length < minLength) {
        return { isValid: false, error: `Имя должно быть не менее ${minLength} символов` };
    }

    if (trimmedName.length > maxLength) {
        return { isValid: false, error: `Имя не может быть длиннее ${maxLength} символов` };
    }

    // Проверка на наличие только букв, пробелов и дефисов
    const nameRegex = /^[a-zA-Zа-яА-ЯёЁ\s\-']+$/;
    if (!nameRegex.test(trimmedName)) {
        return { isValid: false, error: 'Имя может содержать только буквы, пробелы и дефисы' };
    }

    return { isValid: true };
}

/**
 * Валидация текстового поля
 */
export function validateText(text: string, fieldName: string = 'Поле', minLength: number = 1, maxLength: number = 1000): ValidationResult {
    if (!text || text.trim().length === 0) {
        return { isValid: false, error: `${fieldName} обязательно для заполнения` };
    }

    const trimmedText = text.trim();

    if (trimmedText.length < minLength) {
        return { isValid: false, error: `${fieldName} должно быть не менее ${minLength} символов` };
    }

    if (trimmedText.length > maxLength) {
        return { isValid: false, error: `${fieldName} не может быть длиннее ${maxLength} символов` };
    }

    return { isValid: true };
}

/**
 * Валидация числового значения
 */
export function validateNumber(value: string | number, fieldName: string = 'Значение', min?: number, max?: number): ValidationResult {
    const num = typeof value === 'string' ? parseFloat(value) : value;

    if (isNaN(num)) {
        return { isValid: false, error: `${fieldName} должно быть числом` };
    }

    if (min !== undefined && num < min) {
        return { isValid: false, error: `${fieldName} должно быть не менее ${min}` };
    }

    if (max !== undefined && num > max) {
        return { isValid: false, error: `${fieldName} должно быть не более ${max}` };
    }

    return { isValid: true };
}

/**
 * Валидация процента (0-100)
 */
export function validatePercent(value: string | number, fieldName: string = 'Процент'): ValidationResult {
    return validateNumber(value, fieldName, 0, 100);
}

/**
 * Валидация даты
 */
export function validateDate(date: string | Date, fieldName: string = 'Дата'): ValidationResult {
    let dateObj: Date;

    if (typeof date === 'string') {
        dateObj = new Date(date);
    } else {
        dateObj = date;
    }

    if (isNaN(dateObj.getTime())) {
        return { isValid: false, error: `${fieldName} имеет неверный формат` };
    }

    // Проверка, что дата не в будущем (для некоторых случаев)
    const now = new Date();
    if (dateObj > now) {
        // Это предупреждение, но не ошибка - разрешаем будущие даты
    }

    return { isValid: true };
}

/**
 * Валидация диапазона дат
 */
export function validateDateRange(startDate: string | Date, endDate: string | Date): ValidationResult {
    const startValidation = validateDate(startDate, 'Дата начала');
    if (!startValidation.isValid) {
        return startValidation;
    }

    const endValidation = validateDate(endDate, 'Дата окончания');
    if (!endValidation.isValid) {
        return endValidation;
    }

    const start = typeof startDate === 'string' ? new Date(startDate) : startDate;
    const end = typeof endDate === 'string' ? new Date(endDate) : endDate;

    if (start >= end) {
        return { isValid: false, error: 'Дата начала должна быть раньше даты окончания' };
    }

    // Проверка на разумный диапазон (не более 1 года)
    const maxDays = 365;
    const diffTime = end.getTime() - start.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays > maxDays) {
        return { isValid: false, error: `Период не может превышать ${maxDays} дней` };
    }

    return { isValid: true };
}

/**
 * Валидация VIN номера
 */
export function validateVIN(vin: string): ValidationResult {
    if (!vin || vin.trim().length === 0) {
        return { isValid: true }; // VIN необязателен
    }

    const trimmedVin = vin.trim().toUpperCase();

    // VIN должен быть 17 символов
    if (trimmedVin.length !== 17) {
        return { isValid: false, error: 'VIN номер должен содержать 17 символов' };
    }

    // VIN может содержать только буквы и цифры (кроме I, O, Q)
    const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/;
    if (!vinRegex.test(trimmedVin)) {
        return { isValid: false, error: 'VIN номер содержит недопустимые символы (I, O, Q не допускаются)' };
    }

    return { isValid: true };
}

/**
 * Валидация госномера
 */
export function validatePlate(plate: string): ValidationResult {
    if (!plate || plate.trim().length === 0) {
        return { isValid: true }; // Госномер необязателен
    }

    const trimmedPlate = plate.trim().toUpperCase();

    // Российский формат: А123БВ77 или подобный
    const plateRegex = /^[АВЕКМНОРСТУХ]\d{3}[АВЕКМНОРСТУХ]{2}\d{2,3}$/;
    if (!plateRegex.test(trimmedPlate)) {
        return { isValid: false, error: 'Введите корректный госномер (например: А123БВ77)' };
    }

    return { isValid: true };
}

/**
 * Валидация года выпуска автомобиля
 */
export function validateYear(year: number | string): ValidationResult {
    const numYear = typeof year === 'string' ? parseInt(year, 10) : year;

    if (isNaN(numYear)) {
        return { isValid: false, error: 'Год должен быть числом' };
    }

    const currentYear = new Date().getFullYear();
    const minYear = 1900;

    if (numYear < minYear || numYear > currentYear + 1) {
        return { isValid: false, error: `Год должен быть между ${minYear} и ${currentYear + 1}` };
    }

    return { isValid: true };
}

/**
 * Валидация URL
 */
export function validateURL(url: string, fieldName: string = 'URL'): ValidationResult {
    if (!url || url.trim().length === 0) {
        return { isValid: true }; // URL необязателен
    }

    try {
        new URL(url);
        return { isValid: true };
    } catch {
        return { isValid: false, error: `${fieldName} имеет неверный формат` };
    }
}

/**
 * Комплексная валидация формы
 */
export function validateForm<T extends Record<string, any>>(
    data: T,
    rules: Record<keyof T, (value: any) => ValidationResult>
): { isValid: boolean; errors: Partial<Record<keyof T, string>> } {
    const errors: Partial<Record<keyof T, string>> = {};

    for (const [field, validator] of Object.entries(rules)) {
        const result = validator(data[field]);
        if (!result.isValid && result.error) {
            errors[field as keyof T] = result.error;
        }
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors
    };
}

