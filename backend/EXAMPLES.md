# 📝 Примеры Использования Payroll API

## Настройка окружения

```bash
cd backend
npm install
cp .env.example .env
# Настройте DATABASE_URL в .env
npx prisma migrate dev
npx prisma generate
npm run dev
```

## 1. Создание настроек для сотрудника

```typescript
import { PrismaClient } from '@prisma/client';
import Decimal from 'decimal.js';

const prisma = new PrismaClient();

// Создание настроек зарплаты для сотрудника
await prisma.employeeSettings.create({
  data: {
    employeeId: 1,
    baseSalary: new Decimal(50000),        // 50000 руб/месяц
    salesCommissionRate: new Decimal(0.1), // 10% от прибыли
    serviceCommissionRate: new Decimal(0.2), // 20% от стоимости работ
    isActive: true
  }
});
```

## 2. Расчет зарплаты за период

```bash
curl -X POST http://localhost:3001/api/payroll/calculate \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "start_date": "2024-01-01T00:00:00Z",
    "end_date": "2024-01-31T23:59:59Z"
  }'
```

**Ответ:**
```json
{
  "success": true,
  "data": {
    "payrollPeriod": {
      "id": 1,
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": "2024-01-31T23:59:59.000Z",
      "status": "CALCULATED",
      "totalCalculated": "125000.00",
      "totalPaid": "0.00"
    },
    "entries": [
      {
        "id": 1,
        "employeeId": 1,
        "baseSalaryPart": "50000.00",
        "salesBonus": "15000.00",
        "serviceBonus": "60000.00",
        "deductions": "0.00",
        "totalAmount": "125000.00",
        "isPaid": false,
        "paymentDate": null
      }
    ],
    "totalCalculated": "125000.00"
  }
}
```

## 3. Получение всех периодов

```bash
curl -X GET http://localhost:3001/api/payroll/periods \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## 4. Получение деталей периода

```bash
curl -X GET http://localhost:3001/api/payroll/periods/1 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Ответ включает:**
- Детали периода
- Все расчетные листы с именами сотрудников
- Связанные заказ-наряды для каждого листа

## 5. Получение своих расчетных листов (для сотрудника)

```bash
curl -X GET http://localhost:3001/api/payroll/my \
  -H "Authorization: Bearer EMPLOYEE_JWT_TOKEN"
```

## 6. Отметка как оплаченный

```bash
curl -X POST http://localhost:3001/api/payroll/entry/1/pay \
  -H "Authorization: Bearer ADMIN_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "payment_date": "2024-02-01T00:00:00Z"
  }'
```

## 7. Пример расчета в TypeScript

```typescript
import { PayrollCalculatorService } from './services/PayrollCalculatorService';

// Расчет зарплаты за январь 2024
const result = await PayrollCalculatorService.calculatePayrollForPeriod({
  startDate: new Date('2024-01-01'),
  endDate: new Date('2024-01-31')
});

console.log(`Период: ${result.payrollPeriod.id}`);
console.log(`Всего расчетных листов: ${result.entries.length}`);
console.log(`Общая сумма: ${result.totalCalculated.toString()} руб.`);

// Отметка как оплаченный
await PayrollCalculatorService.markEntryAsPaid(
  result.entries[0].id,
  new Date()
);
```

## 8. Важные моменты

### Идемпотентность
Если попытаться рассчитать зарплату за тот же период повторно, система выдаст ошибку о пересечении периодов. Это предотвращает двойные выплаты.

### Автоматическое исключение учтенных заказ-нарядов
Система автоматически проверяет, не были ли заказ-наряды уже учтены в других расчетных периодах (кроме закрытых).

### Расчет прибыли
Для правильного расчета бонусов за продажи необходимо, чтобы:
1. В `InventoryItem` было заполнено поле `costPrice`
2. При создании `WorkOrderPart` копировался `costPrice` из `InventoryItem`

## 9. Обработка ошибок

```typescript
try {
  const result = await PayrollCalculatorService.calculatePayrollForPeriod({
    startDate: new Date('2024-01-01'),
    endDate: new Date('2024-01-31')
  });
} catch (error) {
  if (error.message.includes('пересекается')) {
    console.error('Период уже был рассчитан');
  } else if (error.message.includes('Неверная дата')) {
    console.error('Проверьте формат дат');
  } else {
    console.error('Неизвестная ошибка:', error);
  }
}
```

