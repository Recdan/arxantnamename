# 🚀 Руководство по развертыванию нового модуля расчета зарплаты

## ✅ Что создано

### 1. База данных
- ✅ `database/migrations/007_create_new_payroll_system.sql`
  - Таблица `employee_payment_profiles` - профили оплаты
  - Таблица `payroll_logs` - история расчетов
  - Таблица `payroll_log_details` - детализация по заказ-нарядам
  - Таблица `payroll_deductions` - вычеты

### 2. Backend сервисы
- ✅ `src/services/PayrollEngine.ts` - Ядро расчета (алгоритм)
- ✅ `src/services/PayrollServiceNew.ts` - API сервис

### 3. Frontend компоненты
- ✅ `src/components/PayrollStatement.tsx` - UI расчетного листа

### 4. API документация
- ✅ `api/payroll_api.yaml` - OpenAPI спецификация

## 📋 Шаг 1: Применить миграцию БД

```bash
# PostgreSQL
psql -U postgres -d autoservice -f database/migrations/007_create_new_payroll_system.sql

# Или через psql напрямую
psql -U postgres -d autoservice
\i database/migrations/007_create_new_payroll_system.sql
```

## 📋 Шаг 2: Создать профили оплаты для сотрудников

```sql
-- Пример: Профиль для механика
INSERT INTO employee_payment_profiles (
    employee_id,
    base_salary,
    hourly_rate,
    commission_services_percent,
    commission_parts_profit_percent,
    rate_per_standard_hour,
    is_active,
    effective_from
) VALUES (
    123,                          -- ID сотрудника
    30000,                        -- Оклад: 30,000 руб
    100,                          -- Почасовая: 100 руб/час
    40,                           -- Комиссия с работ: 40%
    10,                           -- Комиссия с запчастей: 10% от маржи
    500,                          -- Нормо-часы: 500 руб/час
    TRUE,
    CURRENT_DATE
);
```

## 📋 Шаг 3: Интеграция в Backend

### Express.js пример:

```typescript
import { PayrollServiceNew } from './services/PayrollServiceNew';
import { PayrollEngine } from './services/PayrollEngine';

// POST /api/payroll/calculate
app.post('/api/payroll/calculate', async (req, res) => {
    const { employeeId, periodStart, periodEnd } = req.body;
    
    // Получить данные из БД (заменить на ваши repository методы)
    const profile = await db.getPaymentProfile(employeeId);
    const workOrders = await db.getWorkOrders(employeeId, periodStart, periodEnd);
    const timeTracking = await db.getTimeTracking(employeeId, periodStart, periodEnd);
    const inventory = await db.getInventory();
    const services = await db.getServices();
    const deductions = await db.getDeductions(employeeId, periodStart, periodEnd);
    const employee = await db.getEmployee(employeeId);
    
    // Выполнить расчет
    const result = await PayrollEngine.calculatePayroll(
        employeeId,
        periodStart,
        periodEnd,
        profile,
        workOrders,
        timeTracking,
        inventory,
        services,
        deductions,
        employee
    );
    
    // Сохранить в payroll_logs
    await db.savePayrollLog(result);
    
    res.json({ success: true, data: result });
});
```

## 📋 Шаг 4: Интеграция в Frontend

### React пример:

```tsx
import { PayrollStatement } from './components/PayrollStatement';
import { useState, useEffect } from 'react';

function PayrollPage() {
    const [payrollData, setPayrollData] = useState(null);
    
    useEffect(() => {
        // Загрузить расчет зарплаты
        fetch('/api/payroll/calculate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                employeeId: 123,
                periodStart: '2024-01-01',
                periodEnd: '2024-01-31'
            })
        })
        .then(res => res.json())
        .then(data => setPayrollData(data.data));
    }, []);
    
    if (!payrollData) return <div>Загрузка...</div>;
    
    return (
        <PayrollStatement 
            data={payrollData}
            onPrint={() => window.print()}
            onExport={() => exportToPDF(payrollData)}
        />
    );
}
```

## 📋 Шаг 5: SQL запросы для интеграции

### Получить профиль оплаты:
```sql
SELECT * FROM employee_payment_profiles
WHERE employee_id = $1
  AND is_active = TRUE
  AND (effective_to IS NULL OR effective_to >= CURRENT_DATE)
ORDER BY effective_from DESC
LIMIT 1;
```

### Получить закрытые заказ-наряды:
```sql
SELECT 
    wo.*,
    json_agg(DISTINCT jsonb_build_object(
        'id', wos.id,
        'service_id', wos.service_id,
        'name', s.name,
        'price', wos.price,
        'quantity', wos.quantity
    )) FILTER (WHERE wos.id IS NOT NULL) as services,
    json_agg(DISTINCT jsonb_build_object(
        'id', wop.id,
        'inventory_item_id', wop.inventory_item_id,
        'name', wop.name,
        'price', wop.price,
        'quantity', wop.quantity
    )) FILTER (WHERE wop.id IS NOT NULL) as parts
FROM work_orders wo
LEFT JOIN work_order_services wos ON wo.id = wos.work_order_id
LEFT JOIN services s ON wos.service_id = s.id
LEFT JOIN work_order_parts wop ON wo.id = wop.work_order_id
WHERE wo.employee_id = $1
  AND wo.status IN ('Завершено', 'Готов к выдаче')
  AND wo.completed_at::date BETWEEN $2 AND $3
GROUP BY wo.id;
```

### Получить учет времени:
```sql
SELECT * FROM mechanic_time_tracking
WHERE mechanic_id = $1
  AND started_at::date BETWEEN $2 AND $3
  AND status = 'completed';
```

### Получить вычеты:
```sql
SELECT 
    deduction_type as type,
    amount,
    description,
    date
FROM payroll_deductions
WHERE employee_id = $1
  AND date BETWEEN $2 AND $3
  AND applied = FALSE
ORDER BY date;
```

### Сохранить расчет:
```sql
INSERT INTO payroll_logs (
    employee_id,
    period_start,
    period_end,
    profile_snapshot,
    base_salary,
    hourly_earnings,
    services_commission,
    parts_commission,
    standard_hours_payment,
    deductions_total,
    gross_salary,
    net_salary,
    work_orders_count,
    calculated_by,
    status
) VALUES (
    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 'calculated'
);
```

## 🧪 Тестирование

### Тест 1: Расчет зарплаты
```bash
curl -X POST http://localhost:3000/api/payroll/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "employeeId": 123,
    "periodStart": "2024-01-01",
    "periodEnd": "2024-01-31"
  }'
```

### Тест 2: История расчетов
```bash
curl http://localhost:3000/api/payroll/history/123
```

### Тест 3: Обновить профиль
```bash
curl -X PUT http://localhost:3000/api/employee/payment_profile/123 \
  -H "Content-Type: application/json" \
  -d '{
    "baseSalary": 35000,
    "commissionServicesPercent": 45
  }'
```

## ⚠️ Важные замечания

1. **Расчет маржи запчастей**: 
   - Требуется поле `cost_price` в таблице `inventory_items`
   - Если его нет, используется предположение (70% от retail_price)

2. **Связь запчастей с механиками**:
   - В текущей реализации все запчасти заказ-наряда приписываются механику
   - В production нужно добавить поле `mechanic_id` в `work_order_parts` или связь через `work_order_services`

3. **Нормо-часы**:
   - Используется `durationMinutes` из таблицы `services`
   - Для точности нужна интеграция с `labor_norm_catalog`

4. **Вычеты**:
   - Вычеты берутся из `payroll_deductions`
   - После применения в расчете нужно установить `applied = TRUE`

## ✅ Чеклист развертывания

- [ ] Применена миграция БД
- [ ] Созданы профили оплаты для всех сотрудников
- [ ] Интегрированы API endpoints
- [ ] Подключен UI компонент
- [ ] Протестирован расчет на тестовых данных
- [ ] Проверена интеграция с WorkOrders
- [ ] Проверена интеграция с Time Tracking
- [ ] Проверена интеграция с Inventory
- [ ] Настроены права доступа
- [ ] Добавлено логирование

## 🎉 Готово!

Новый модуль расчета зарплаты полностью готов к использованию!

