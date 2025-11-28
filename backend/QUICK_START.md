# 🚀 Быстрый Старт: Модуль Payroll

## Шаг 1: Установка

```bash
cd backend
npm install
```

## Шаг 2: Настройка Базы Данных

1. Создайте `.env` файл:
```bash
cp .env.example .env
```

2. Настройте `DATABASE_URL`:
```
DATABASE_URL="postgresql://user:password@localhost:5432/arxant_crm?schema=public"
```

3. Выполните миграции:
```bash
npx prisma migrate dev --name init_payroll
npx prisma generate
```

## Шаг 3: Запуск

```bash
npm run dev
```

Сервер запустится на `http://localhost:3001`

## Шаг 4: Тестирование

### 1. Создайте настройки для сотрудника

```typescript
import { PrismaClient } from '@prisma/client';
import Decimal from 'decimal.js';

const prisma = new PrismaClient();

await prisma.employeeSettings.create({
  data: {
    employeeId: 1, // ID сотрудника
    baseSalary: new Decimal(50000),
    salesCommissionRate: new Decimal(0.1), // 10%
    serviceCommissionRate: new Decimal(0.2), // 20%
    isActive: true
  }
});
```

### 2. Рассчитайте зарплату

```bash
curl -X POST http://localhost:3001/api/payroll/calculate \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "start_date": "2024-01-01T00:00:00Z",
    "end_date": "2024-01-31T23:59:59Z"
  }'
```

## ⚠️ Важно!

Перед расчетом убедитесь, что:
1. В `InventoryItem` заполнено поле `costPrice` (для расчета прибыли)
2. При создании `WorkOrderPart` копируется `costPrice` из `InventoryItem`
3. У сотрудников созданы `EmployeeSettings` с настройками зарплаты

## 📚 Дополнительная документация

- `README.md` - Описание системы
- `IMPLEMENTATION_GUIDE.md` - Подробное руководство
- `EXAMPLES.md` - Примеры использования API
- `SUMMARY.md` - Резюме реализации

