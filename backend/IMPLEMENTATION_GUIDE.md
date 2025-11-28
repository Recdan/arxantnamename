# 📚 Руководство по Установке и Использованию Payroll Модуля

## 1. Установка

```bash
cd backend
npm install
```

## 2. Настройка Базы Данных

1. Создайте файл `.env` на основе `.env.example`
2. Настройте `DATABASE_URL` для подключения к PostgreSQL
3. Выполните миграции:

```bash
npx prisma migrate dev --name init_payroll
npx prisma generate
```

## 3. Важные Замечания по Схеме БД

### Недостающие поля в существующих моделях:

1. **InventoryItem.costPrice** - необходимо добавить в существующую таблицу:
   ```sql
   ALTER TABLE "InventoryItem" ADD COLUMN "costPrice" DECIMAL(10,2) DEFAULT 0;
   ```

2. **User.baseSalary** - можно добавить напрямую или через EmployeeSettings (рекомендуется)

3. **WorkOrderPart.costPrice** - добавлено в схему, но нужно заполнять при создании заказ-наряда

## 4. Использование API

### Аутентификация

Все запросы требуют JWT токена в заголовке:
```
Authorization: Bearer <your-jwt-token>
```

### Примеры запросов:

#### 1. Рассчитать зарплату за период
```bash
POST /api/payroll/calculate
Headers: {
  "Authorization": "Bearer <token>",
  "Content-Type": "application/json"
}
Body: {
  "start_date": "2024-01-01T00:00:00Z",
  "end_date": "2024-01-31T23:59:59Z"
}
```

#### 2. Получить все периоды
```bash
GET /api/payroll/periods
Headers: {
  "Authorization": "Bearer <token>"
}
```

#### 3. Получить детали периода
```bash
GET /api/payroll/periods/1
Headers: {
  "Authorization": "Bearer <token>"
}
```

#### 4. Получить свои расчетные листы (для сотрудника)
```bash
GET /api/payroll/my
Headers: {
  "Authorization": "Bearer <token>"
}
```

#### 5. Отметить расчетный лист как оплаченный
```bash
POST /api/payroll/entry/1/pay
Headers: {
  "Authorization": "Bearer <token>",
  "Content-Type": "application/json"
}
Body: {
  "payment_date": "2024-02-01T00:00:00Z" // Опционально, по умолчанию текущая дата
}
```

## 5. Логика Расчетов

### Базовый оклад:
- Рассчитывается пропорционально рабочим дням в периоде
- Формула: `(месячный_оклад / 22) * количество_рабочих_дней`

### Бонус за продажи:
- Рассчитывается от **ПРИБЫЛИ** (не от выручки!)
- Формула: `(selling_price - cost_price) * quantity * commission_rate`
- Учитываются только завершенные заказ-наряды за период
- Автоматически исключаются уже учтенные заказ-наряды

### Бонус за работы:
- Рассчитывается от стоимости выполненных услуг
- Формула: `service_price * quantity * coefficient - discount * commission_rate`
- Учитываются только завершенные заказ-наряды за период

### Идемпотентность:
- Повторный расчет за тот же период не создает дубликаты
- Система проверяет, не были ли заказ-наряды уже учтены в других периодах

## 6. Настройка Сотрудников

Перед расчетом зарплаты необходимо настроить `EmployeeSettings` для каждого сотрудника:

```typescript
await prisma.employeeSettings.create({
  data: {
    employeeId: 1,
    baseSalary: new Decimal(50000), // 50000 руб/месяц
    salesCommissionRate: new Decimal(0.1), // 10% от прибыли
    serviceCommissionRate: new Decimal(0.2), // 20% от стоимости работ
    isActive: true
  }
});
```

## 7. Тестирование

```bash
# Запуск в режиме разработки
npm run dev

# Запуск в продакшене
npm run build
npm start
```

## 8. Миграция Данных из localStorage

Если у вас есть данные в localStorage фронтенда, создайте скрипт миграции для переноса данных в БД.

## 9. Безопасность

- Все финансовые операции требуют прав ADMIN или ACCOUNTANT
- JWT токены должны иметь срок действия
- Используйте HTTPS в продакшене
- Валидируйте все входные данные

## 10. Мониторинг и Логирование

Рекомендуется добавить:
- Логирование всех финансовых операций
- Аудит изменений в расчетных листах
- Уведомления о создании новых периодов

