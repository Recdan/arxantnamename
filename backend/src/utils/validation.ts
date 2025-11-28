/**
 * Валидация входных данных на бэкенде
 */

export class ValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'ValidationError';
    }
}

export function validateDateRange(startDate: Date, endDate: Date): void {
    if (!(startDate instanceof Date) || isNaN(startDate.getTime())) {
        throw new ValidationError('Неверная дата начала');
    }

    if (!(endDate instanceof Date) || isNaN(endDate.getTime())) {
        throw new ValidationError('Неверная дата окончания');
    }

    if (startDate >= endDate) {
        throw new ValidationError('Дата начала должна быть раньше даты окончания');
    }

    // Проверка на разумный диапазон (не более 1 года)
    const maxDays = 365;
    const diffTime = endDate.getTime() - startDate.getTime();
    const diffDays = diffTime / (1000 * 60 * 60 * 24);

    if (diffDays > maxDays) {
        throw new ValidationError(`Период не может превышать ${maxDays} дней`);
    }
}

export function validateDecimal(value: any, min: number = 0, max?: number): void {
    const num = typeof value === 'string' ? parseFloat(value) : value;
    
    if (isNaN(num)) {
        throw new ValidationError('Неверное числовое значение');
    }

    if (num < min) {
        throw new ValidationError(`Значение должно быть не менее ${min}`);
    }

    if (max !== undefined && num > max) {
        throw new ValidationError(`Значение должно быть не более ${max}`);
    }
}

/**
 * Валидация email адреса
 */
export function validateEmail(email: string): void {
    if (!email || typeof email !== 'string' || email.trim().length === 0) {
        throw new ValidationError('Email обязателен для заполнения');
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
        throw new ValidationError('Введите корректный email адрес');
    }

    if (email.length > 255) {
        throw new ValidationError('Email не может быть длиннее 255 символов');
    }
}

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
export function validatePassword(
    password: string,
    options: PasswordStrengthOptions = {}
): void {
    const {
        minLength = 8,
        maxLength = 128,
        requireUppercase = true,
        requireLowercase = true,
        requireNumbers = true,
        requireSpecialChars = false
    } = options;

    if (!password || typeof password !== 'string' || password.length === 0) {
        throw new ValidationError('Пароль обязателен для заполнения');
    }

    // Проверка минимальной длины
    if (password.length < minLength) {
        throw new ValidationError(`Пароль должен быть не менее ${minLength} символов`);
    }

    // Проверка максимальной длины
    if (password.length > maxLength) {
        throw new ValidationError(`Пароль не может быть длиннее ${maxLength} символов`);
    }

    // Проверка наличия заглавных букв
    if (requireUppercase && !/[A-ZА-ЯЁ]/.test(password)) {
        throw new ValidationError('Пароль должен содержать хотя бы одну заглавную букву');
    }

    // Проверка наличия строчных букв
    if (requireLowercase && !/[a-zа-яё]/.test(password)) {
        throw new ValidationError('Пароль должен содержать хотя бы одну строчную букву');
    }

    // Проверка наличия цифр
    if (requireNumbers && !/[0-9]/.test(password)) {
        throw new ValidationError('Пароль должен содержать хотя бы одну цифру');
    }

    // Проверка наличия специальных символов
    if (requireSpecialChars && !/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
        throw new ValidationError('Пароль должен содержать хотя бы один специальный символ (!@#$%^&*()_+-=[]{};\':"|,.<>/? и т.д.)');
    }

    // Проверка на распространенные слабые пароли
    const commonPasswords = [
        'password', '12345678', 'qwerty', 'abc123', 'password123',
        'admin', 'letmein', 'welcome', 'monkey', '1234567890',
        'пароль', '123456', 'qwerty123', 'password1', 'admin123'
    ];
    
    if (commonPasswords.includes(password.toLowerCase())) {
        throw new ValidationError('Пароль слишком простой. Используйте более сложный пароль');
    }

    // Проверка на повторяющиеся символы (более 3 подряд)
    if (/(.)\1{3,}/.test(password)) {
        throw new ValidationError('Пароль не должен содержать более 3 одинаковых символов подряд');
    }

    // Проверка на последовательности (123, abc, qwe и т.д.)
    const sequences = [
        '0123456789', '9876543210', 'abcdefghijklmnopqrstuvwxyz',
        'zyxwvutsrqponmlkjihgfedcba', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'
    ];
    
    const passwordLower = password.toLowerCase();
    for (const seq of sequences) {
        for (let i = 0; i <= seq.length - 4; i++) {
            const subSeq = seq.substring(i, i + 4);
            if (passwordLower.includes(subSeq)) {
                throw new ValidationError('Пароль не должен содержать последовательности символов (например: 1234, abcd, qwert)');
            }
        }
    }
}

/**
 * Проверка силы пароля (возвращает оценку от 0 до 4)
 * 0 - очень слабый
 * 1 - слабый
 * 2 - средний
 * 3 - сильный
 * 4 - очень сильный
 */
export function getPasswordStrength(password: string): number {
    if (!password || password.length === 0) {
        return 0;
    }

    let strength = 0;

    // Длина пароля
    if (password.length >= 8) strength += 1;
    if (password.length >= 12) strength += 1;
    if (password.length >= 16) strength += 1;

    // Разнообразие символов
    if (/[a-z]/.test(password)) strength += 0.5;
    if (/[A-Z]/.test(password)) strength += 0.5;
    if (/[0-9]/.test(password)) strength += 0.5;
    if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) strength += 0.5;

    // Ограничиваем максимальную оценку до 4
    return Math.min(Math.floor(strength), 4);
}

/**
 * Валидация телефона (российский формат)
 */
export function validatePhone(phone: string): void {
    if (!phone || typeof phone !== 'string' || phone.trim().length === 0) {
        throw new ValidationError('Телефон обязателен для заполнения');
    }

    // Удаляем все нецифровые символы для проверки
    const digitsOnly = phone.replace(/\D/g, '');

    // Проверяем российский формат: 10 или 11 цифр (с 8 или без)
    if (digitsOnly.length < 10 || digitsOnly.length > 11) {
        throw new ValidationError('Введите корректный номер телефона (10-11 цифр)');
    }

    // Проверяем, что номер начинается с правильных цифр
    if (digitsOnly.length === 11 && !digitsOnly.startsWith('7') && !digitsOnly.startsWith('8')) {
        throw new ValidationError('Номер должен начинаться с 7 или 8');
    }

    if (digitsOnly.length === 10 && !digitsOnly.startsWith('9')) {
        throw new ValidationError('Номер должен начинаться с 9');
    }
}

/**
 * Валидация имени (ФИО)
 */
export function validateName(name: string, minLength: number = 2, maxLength: number = 100): void {
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
        throw new ValidationError('Имя обязательно для заполнения');
    }

    const trimmedName = name.trim();

    if (trimmedName.length < minLength) {
        throw new ValidationError(`Имя должно быть не менее ${minLength} символов`);
    }

    if (trimmedName.length > maxLength) {
        throw new ValidationError(`Имя не может быть длиннее ${maxLength} символов`);
    }

    // Проверка на наличие только букв, пробелов и дефисов
    const nameRegex = /^[a-zA-Zа-яА-ЯёЁ\s\-']+$/;
    if (!nameRegex.test(trimmedName)) {
        throw new ValidationError('Имя может содержать только буквы, пробелы и дефисы');
    }
}

/**
 * Валидация текстового поля
 */
export function validateText(text: string, fieldName: string = 'Поле', minLength: number = 1, maxLength: number = 1000): void {
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
        throw new ValidationError(`${fieldName} обязательно для заполнения`);
    }

    const trimmedText = text.trim();

    if (trimmedText.length < minLength) {
        throw new ValidationError(`${fieldName} должно быть не менее ${minLength} символов`);
    }

    if (trimmedText.length > maxLength) {
        throw new ValidationError(`${fieldName} не может быть длиннее ${maxLength} символов`);
    }
}

/**
 * Валидация VIN номера
 */
export function validateVIN(vin: string | null | undefined): void {
    if (!vin) {
        return; // VIN необязателен
    }

    if (typeof vin !== 'string') {
        throw new ValidationError('VIN должен быть строкой');
    }

    const trimmedVin = vin.trim().toUpperCase();

    // VIN должен быть 17 символов
    if (trimmedVin.length !== 17) {
        throw new ValidationError('VIN номер должен содержать 17 символов');
    }

    // VIN может содержать только буквы и цифры (кроме I, O, Q)
    const vinRegex = /^[A-HJ-NPR-Z0-9]{17}$/;
    if (!vinRegex.test(trimmedVin)) {
        throw new ValidationError('VIN номер содержит недопустимые символы (I, O, Q не допускаются)');
    }
}

/**
 * Валидация госномера
 */
export function validatePlate(plate: string | null | undefined): void {
    if (!plate) {
        return; // Госномер необязателен
    }

    if (typeof plate !== 'string') {
        throw new ValidationError('Госномер должен быть строкой');
    }

    const trimmedPlate = plate.trim().toUpperCase();

    // Российский формат: А123БВ77 или подобный
    const plateRegex = /^[АВЕКМНОРСТУХ]\d{3}[АВЕКМНОРСТУХ]{2}\d{2,3}$/;
    if (!plateRegex.test(trimmedPlate)) {
        throw new ValidationError('Введите корректный госномер (например: А123БВ77)');
    }
}

/**
 * Валидация года выпуска автомобиля
 */
export function validateYear(year: number | null | undefined): void {
    if (year === null || year === undefined) {
        return; // Год необязателен
    }

    if (typeof year !== 'number' || isNaN(year)) {
        throw new ValidationError('Год должен быть числом');
    }

    const currentYear = new Date().getFullYear();
    const minYear = 1900;

    if (year < minYear || year > currentYear + 1) {
        throw new ValidationError(`Год должен быть между ${minYear} и ${currentYear + 1}`);
    }
}

/**
 * Валидация процента (0-100)
 */
export function validatePercent(value: number | null | undefined, fieldName: string = 'Процент'): void {
    if (value === null || value === undefined) {
        return; // Процент может быть необязательным
    }

    validateDecimal(value, 0, 100);
}
