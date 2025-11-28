# 📋 Модуль расчета зарплаты сотрудников

## 🎯 Обзор

Полнофункциональный модуль расчета зарплаты для автосервиса с поддержкой множественных схем мотивации:
- Фиксированный оклад
- Почасовая оплата
- Процент от выполненных работ
- Процент от проданных запчастей
- Бонусы и удержания

## 📁 Структура файлов

```
проект/
├── src/
│   ├── types/
│   │   └── payroll.ts                    # TypeScript типы и интерфейсы
│   └── services/
│       └── PayrollService.ts             # Основной сервис расчета
├── database/
│   ├── models/
│   │   └── payroll_models.sql           # SQL схема таблиц
│   └── migrations/
│       └── 001_create_payroll_tables.sql # Миграция для создания таблиц
└── App.tsx                               # Интеграция в UI (раздел 'payroll')
```

## 🗄️ База данных

### Таблицы

1. **employee_rate_rules** - Правила расчета зарплаты для сотрудников
2. **work_logs** - Учет рабочего времени
3. **payroll_adjustments** - Бонусы и удержания
4. **payroll_calculations** - Расчетные ведомости
5. **payroll_calculation_details** - Детализация расчетов

### Миграция

Для применения миграции выполните:

```sql
-- PostgreSQL
\i database/migrations/001_create_payroll_tables.sql

-- MySQL
source database/migrations/001_create_payroll_tables.sql;
```

## 💻 Использование API

### PayrollService

Основной класс для работы с расчетом зарплаты:

```typescript
import { PayrollService } from './src/services/PayrollService';

// 1. Создать правило расчета (фиксированный оклад)
const rule: EmployeeRateRule = {
    id: 0,
    employeeId: 2,
    calculationType: 'fixed_salary',
    fixedSalaryAmount: 50000,
    priority: 1,
    isActive: true,
    effectiveFrom: '2025-01-01'
};
PayrollService.saveRule(rule);

// 2. Добавить правило процент от работ
const laborRule: EmployeeRateRule = {
    id: 0,
    employeeId: 2,
    calculationType: 'percentage_labor',
    laborPercentage: 15,
    priority: 2,
    isActive: true,
    effectiveFrom: '2025-01-01'
};
PayrollService.saveRule(laborRule);

// 3. Добавить учет рабочего времени
const workLog: Omit<WorkLog, 'totalHours'> = {
    id: 0,
    employeeId: 2,
    date: '2025-01-15',
    startTime: '09:00',
    endTime: '18:00',
    breakDuration: 60, // 1 час обеда
    notes: 'Обычный рабочий день'
};
PayrollService.saveWorkLog(workLog);

// 4. Добавить бонус
PayrollService.saveAdjustment({
    employeeId: 2,
    adjustmentType: 'bonus',
    amount: 5000,
    description: 'Премия за качественную работу',
    date: '2025-01-15',
    periodStart: '2025-01-01',
    periodEnd: '2025-01-31',
    addedBy: 1 // ID администратора
});

// 5. Рассчитать зарплату за период
const calculation = PayrollService.calculateSalary(
    2,                    // employeeId
    '2025-01-01',        // periodStart
    '2025-01-31',        // periodEnd
    workOrders,          // массив заказ-нарядов
    1                    // calculatedBy (ID пользователя)
);

console.log(`Зарплата: ${calculation.netSalary} ₽`);
console.log('Детали:', calculation.detail);
```

## 🔧 Типы расчетов

### 1. Фиксированный оклад
```typescript
{
    calculationType: 'fixed_salary',
    fixedSalaryAmount: 50000
}
```

### 2. Почасовая оплата
```typescript
{
    calculationType: 'hourly_rate',
    hourlyRate: 500  // рублей за час
}
```

### 3. Процент от работ
```typescript
{
    calculationType: 'percentage_labor',
    laborPercentage: 15,  // 15% от суммы выполненных работ
    laborServiceCategories: ['ТО', 'Ремонт']  // опционально: только для определенных категорий
}
```

### 4. Процент от запчастей
```typescript
{
    calculationType: 'percentage_parts',
    partsPercentage: 5  // 5% от суммы проданных запчастей
}
```

### Комбинирование

Можно задать несколько правил с разными приоритетами. Например:
- Приоритет 1: Фиксированный оклад 30000₽
- Приоритет 2: 15% от выполненных работ
- Приоритет 3: 5% от проданных запчастей

Итоговая зарплата = 30000 + (15% от работ) + (5% от запчастей) + бонусы - удержания

## 📊 UI Компоненты

Модуль интегрирован в раздел **"Расчет ЗП"** CRM панели.

### Вкладки:

1. **Расчетные ведомости** - просмотр и создание расчетов
2. **Правила расчета** - управление схемами мотивации
3. **Учет времени** - добавление записей о рабочем времени
4. **Бонусы/Удержания** - управление бонусами и штрафами

## 🚀 Примеры использования

### Пример 1: Простой расчет (только процент от работ)

```typescript
// Устанавливаем правило: 20% от всех выполненных работ
const rule = {
    id: 0,
    employeeId: 2,
    calculationType: 'percentage_labor',
    laborPercentage: 20,
    priority: 1,
    isActive: true,
    effectiveFrom: '2025-01-01'
};
PayrollService.saveRule(rule);

// Рассчитываем зарплату за январь
const calc = PayrollService.calculateSalary(
    2, '2025-01-01', '2025-01-31', 
    workOrders, 1
);
```

### Пример 2: Комбинированная схема

```typescript
// Оклад
PayrollService.saveRule({
    id: 0, employeeId: 2,
    calculationType: 'fixed_salary',
    fixedSalaryAmount: 40000,
    priority: 1, isActive: true,
    effectiveFrom: '2025-01-01'
});

// + 15% от работ
PayrollService.saveRule({
    id: 0, employeeId: 2,
    calculationType: 'percentage_labor',
    laborPercentage: 15,
    priority: 2, isActive: true,
    effectiveFrom: '2025-01-01'
});

// + 5% от запчастей
PayrollService.saveRule({
    id: 0, employeeId: 2,
    calculationType: 'percentage_parts',
    partsPercentage: 5,
    priority: 3, isActive: true,
    effectiveFrom: '2025-01-01'
});
```

## 📝 Методы PayrollService

### Правила расчета
- `getEmployeeRules(employeeId)` - получить все правила сотрудника
- `getActiveRulesForDate(employeeId, date)` - получить активные правила на дату
- `saveRule(rule)` - сохранить/обновить правило
- `deleteRule(ruleId)` - удалить правило

### Учет времени
- `saveWorkLog(log)` - сохранить запись о рабочем времени
- `getWorkLogsForPeriod(employeeId, periodStart, periodEnd)` - получить записи за период
- `deleteWorkLog(logId)` - удалить запись

### Бонусы и удержания
- `saveAdjustment(adjustment)` - добавить бонус/удержание
- `getAdjustmentsForPeriod(employeeId, periodStart, periodEnd)` - получить за период
- `deleteAdjustment(adjustmentId)` - удалить

### Расчеты
- `calculateSalary(employeeId, periodStart, periodEnd, workOrders, calculatedBy)` - **основной метод расчета**
- `saveCalculation(calculation)` - сохранить расчетную ведомость
- `getCalculationsForEmployee(employeeId)` - получить все расчеты сотрудника
- `approveCalculation(calculationId, approvedBy)` - одобрить расчет
- `markAsPaid(calculationId)` - отметить как выплаченное

## 🔄 Интеграция с существующими данными

Модуль автоматически использует:
- Заказ-наряды (`WorkOrder`) со статусом "Завершено"
- Услуги (`WorkOrderService`) для расчета процента от работ
- Запчасти (`WorkOrderPart`) для расчета процента от запчастей
- Сотрудники (`User` с `role: 'employee'`)

## ⚠️ Важные замечания

1. **Хранение данных**: Сейчас используется `localStorage`. При переходе на реальную БД нужно будет заменить методы `PayrollService` на обращения к API.

2. **Периоды расчета**: Рекомендуется использовать стандартные периоды (месяц). Допускаются любые периоды, но следует избегать пересечений.

3. **Приоритеты правил**: Правила применяются все одновременно, а не по принципу "первое найденное". Каждый тип расчета суммируется.

4. **Категории услуг**: Поддержка фильтрации по категориям в правилах `percentage_labor` требует доработки для полной интеграции с системой услуг.

## 📈 Дальнейшее развитие

- [ ] Модальные окна для создания/редактирования правил
- [ ] Визуальный редактор схем мотивации
- [ ] Экспорт расчетных ведомостей в PDF/Excel
- [ ] Уведомления о готовности расчетов
- [ ] Интеграция с бухгалтерскими системами
- [ ] Графики и аналитика по зарплатам

## 📞 Поддержка

При возникновении вопросов проверьте:
1. Что все таблицы созданы в БД (или данные есть в localStorage)
2. Что у сотрудника заданы активные правила на период расчета
3. Что есть завершенные заказ-наряды за указанный период


