# 🏗️ Архитектура Модуля Payroll

## Обзор

Модуль Payroll реализован как **production-ready** бэкенд на Node.js с использованием лучших практик разработки.

## Технологический Стек

- **Runtime:** Node.js
- **Framework:** Express.js
- **ORM:** Prisma
- **База данных:** PostgreSQL
- **Типизация:** TypeScript
- **Финансовые расчеты:** Decimal.js
- **Аутентификация:** JWT

## Архитектурные Принципы

### 1. Разделение ответственности (Separation of Concerns)

```
src/
├── controllers/    # Обработка HTTP запросов
├── services/       # Бизнес-логика
├── middleware/     # Перехватчики запросов
├── routes/         # Определение маршрутов
└── utils/          # Вспомогательные функции
```

### 2. SOLID Принципы

- **Single Responsibility:** Каждый класс/функция имеет одну ответственность
- **Open/Closed:** Легко расширять без изменения существующего кода
- **Dependency Inversion:** Зависимости через интерфейсы (Prisma Client)

### 3. Идемпотентность

- Повторный расчет за тот же период не создает дубликаты
- Проверка пересечения периодов
- Автоматическое исключение уже учтенных заказ-нарядов

## Поток Данных

```
HTTP Request
    ↓
Middleware (Auth, Validation)
    ↓
Controller (обработка запроса)
    ↓
Service (бизнес-логика)
    ↓
Prisma ORM
    ↓
PostgreSQL Database
```

## Модели Данных

### EmployeeSettings
- OneToOne с User
- Хранит настройки зарплаты для сотрудника
- Изолирует логику расчета от основной модели User

### PayrollPeriod
- Представляет расчетный период
- Содержит статус и финансовые итоги
- Связь One-to-Many с PayrollEntry

### PayrollEntry
- Расчетный лист конкретного сотрудника
- Содержит все компоненты зарплаты
- Связь Many-to-Many с WorkOrder через промежуточную таблицу

### PayrollEntryPayrollWorkOrder
- Промежуточная таблица для связи
- Позволяет отследить, какие заказ-наряды учтены в расчете
- Обеспечивает идемпотентность

## Безопасность

### Аутентификация
- JWT токены в заголовке `Authorization: Bearer <token>`
- Проверка валидности токена
- Проверка активности пользователя

### Авторизация
- Роли: ADMIN, EMPLOYEE, CLIENT
- Финансовые операции требуют ADMIN или ACCOUNTANT
- Сотрудники видят только свои расчетные листы

### Валидация
- Проверка формата дат
- Проверка диапазонов значений
- Защита от SQL injection (Prisma)

## Обработка Ошибок

```typescript
try {
    // Операция
} catch (error) {
    if (error instanceof ValidationError) {
        // 400 Bad Request
    } else if (error.message.includes('не найден')) {
        // 404 Not Found
    } else {
        // 500 Internal Server Error
    }
}
```

## Финансовые Расчеты

### Использование Decimal.js

Все финансовые операции используют `Decimal` вместо `number`:
- Точность до 2 знаков после запятой
- Избежание ошибок округления
- Корректная работа с большими суммами

```typescript
const profit = new Decimal(sellingPrice)
    .minus(new Decimal(costPrice))
    .times(quantity);
```

## Производительность

### Индексы в БД
- `employeeId` в PayrollEntry
- `payrollPeriodId` в PayrollEntry
- `startDate, endDate` в PayrollPeriod
- `status` в PayrollPeriod

### Оптимизация запросов
- Использование `include` для eager loading
- Фильтрация на уровне БД
- Минимизация количества запросов

## Расширяемость

Модуль легко расширяется:
- Добавление новых типов бонусов
- Интеграция с системами учета времени
- Поддержка различных схем оплаты
- Экспорт в Excel/PDF

## Тестирование

Рекомендуется добавить:
- Unit тесты для PayrollCalculatorService
- Integration тесты для API
- E2E тесты для критических сценариев

