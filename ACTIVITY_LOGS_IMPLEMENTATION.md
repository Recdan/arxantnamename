# Система логирования изменений (Activity Logs)

## Обзор

Реализована полная система логирования всех действий пользователей в CRM системе. Все изменения, авторизации, создание, обновление и удаление записей автоматически записываются в базу данных и отображаются в специальной вкладке "Изменения" в CRM.

## Что логируется

### Авторизация
- ✅ Вход в систему (LOGIN)
- ✅ Выход из системы (LOGOUT)
- ✅ Регистрация новых пользователей

### CRUD операции
- ✅ Создание записей (CREATE)
  - Заказ-наряды
  - Пользователи
  - Транспортные средства
  - Товары на складе
  - Услуги
- ✅ Обновление записей (UPDATE)
  - Все изменения полей с отображением старых и новых значений
- ✅ Удаление записей (DELETE)

### Изменения статусов
- ✅ Изменение статуса заказ-наряда (STATUS_CHANGE)
  - Отображается старое и новое значение статуса

### Платежи
- ✅ Создание платежей по заказ-нарядам (PAYMENT)
  - Сумма платежа
  - Способ оплаты
  - Связь с заказ-нарядом

## Структура базы данных

### Модель ActivityLog

```prisma
model ActivityLog {
  id            Int      @id @default(autoincrement())
  userId        Int?     // ID пользователя (null для системных действий)
  action        ActivityAction // Тип действия
  entityType    String   // Тип сущности (User, WorkOrder, Vehicle и т.д.)
  entityId      Int?     // ID измененной сущности
  entityName    String?  // Название сущности для удобства
  description   String   // Описание действия
  changes       Json?    // JSON с деталями изменений (старое/новое)
  ipAddress     String?  // IP адрес пользователя
  userAgent     String?  // User Agent браузера
  metadata      Json?    // Дополнительные метаданные
  createdAt     DateTime @default(now())

  user User? @relation(fields: [userId], references: [id], onDelete: SetNull)

  @@index([userId])
  @@index([action])
  @@index([entityType])
  @@index([entityId])
  @@index([createdAt])
  @@index([entityType, entityId])
}

enum ActivityAction {
  LOGIN
  LOGOUT
  CREATE
  UPDATE
  DELETE
  STATUS_CHANGE
  PAYMENT
  CALCULATION
  EXPORT
  IMPORT
  SETTINGS_CHANGE
  PERMISSION_CHANGE
}
```

## API Endpoints

### GET /api/activity-logs
Получить список логов с фильтрацией и пагинацией

**Параметры запроса:**
- `page` - номер страницы (по умолчанию: 1)
- `limit` - количество записей на странице (по умолчанию: 50)
- `action` - фильтр по типу действия (LOGIN, CREATE, UPDATE и т.д.)
- `entityType` - фильтр по типу сущности (User, WorkOrder и т.д.)
- `entityId` - фильтр по ID сущности
- `userId` - фильтр по ID пользователя
- `startDate` - фильтр по дате начала (ISO формат)
- `endDate` - фильтр по дате окончания (ISO формат)
- `search` - поиск по описанию и названию сущности

**Пример запроса:**
```
GET /api/activity-logs?page=1&limit=50&action=CREATE&entityType=WorkOrder
```

**Ответ:**
```json
{
  "success": true,
  "data": {
    "logs": [
      {
        "id": 1,
        "userId": 1,
        "user": {
          "id": 1,
          "name": "Иван Иванов",
          "email": "ivan@example.com",
          "role": "ADMIN"
        },
        "action": "CREATE",
        "entityType": "WorkOrder",
        "entityId": 123,
        "entityName": "Заказ-наряд #123",
        "description": "Создана запись: Заказ-наряд #123",
        "changes": {
          "orderNumber": { "new": "123" },
          "status": { "new": "NEW" },
          "totalPrice": { "new": 5000 }
        },
        "ipAddress": "192.168.1.1",
        "userAgent": "Mozilla/5.0...",
        "createdAt": "2024-01-15T10:30:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 100,
      "totalPages": 2
    }
  }
}
```

### GET /api/activity-logs/:id
Получить детальную информацию о конкретном логе

### GET /api/activity-logs/stats
Получить статистику по логам

**Параметры запроса:**
- `startDate` - дата начала периода
- `endDate` - дата окончания периода

**Ответ:**
```json
{
  "success": true,
  "data": {
    "total": 1000,
    "byAction": [
      { "action": "CREATE", "count": 500 },
      { "action": "UPDATE", "count": 300 },
      { "action": "LOGIN", "count": 200 }
    ],
    "byEntityType": [
      { "entityType": "WorkOrder", "count": 400 },
      { "entityType": "User", "count": 200 }
    ],
    "byUser": [
      {
        "userId": 1,
        "count": 150,
        "user": {
          "id": 1,
          "name": "Иван Иванов",
          "email": "ivan@example.com"
        }
      }
    ],
    "recentActivity": [...]
  }
}
```

## Интеграция в контроллеры

### Пример логирования создания

```typescript
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';

// В методе create
const userId = (req as AuthRequest).user?.id || null;
const ipAddress = ActivityLogService.getIpAddress(req);
const userAgent = ActivityLogService.getUserAgent(req);

ActivityLogService.logCreate(
    userId,
    'WorkOrder',
    workOrder.id,
    `Заказ-наряд #${workOrder.orderNumber}`,
    {
        orderNumber: { new: workOrder.orderNumber },
        status: { new: workOrder.status }
    },
    ipAddress,
    userAgent
).catch(err => logger.error('Ошибка при логировании:', err));
```

### Пример логирования обновления

```typescript
// Получаем старые значения перед обновлением
const oldWorkOrder = await prisma.workOrder.findUnique({
    where: { id },
    select: { status: true, totalPrice: true }
});

// После обновления
const changes: Record<string, { old?: any; new?: any }> = {};
if (oldWorkOrder.status !== updateData.status) {
    changes.status = { old: oldWorkOrder.status, new: updateData.status };
}

ActivityLogService.logUpdate(
    userId,
    'WorkOrder',
    workOrder.id,
    `Заказ-наряд #${workOrder.orderNumber}`,
    changes,
    ipAddress,
    userAgent
).catch(err => logger.error('Ошибка при логировании:', err));
```

### Пример логирования изменения статуса

```typescript
ActivityLogService.logStatusChange(
    userId,
    'WorkOrder',
    workOrder.id,
    `Заказ-наряд #${workOrder.orderNumber}`,
    oldStatus,
    newStatus,
    ipAddress,
    userAgent
).catch(err => logger.error('Ошибка при логировании:', err));
```

## Фронтенд компонент

### ActivityLogView

Компонент для отображения логов в CRM системе.

**Расположение:** `src/components/CRM/ActivityLogView.tsx`

**Функциональность:**
- Отображение списка логов в табличном виде
- Фильтрация по действию, типу сущности, пользователю, дате
- Поиск по описанию и названию сущности
- Пагинация
- Отображение изменений (старое/новое значение)
- Цветовая индикация типов действий

**Интеграция:**
- Добавлена вкладка "Изменения" в AdminDashboard
- Использует `apiService.getActivityLogs()` для загрузки данных

## Интегрированные контроллеры

### ✅ Полностью интегрировано
- `AuthController` - логирование входа и регистрации
- `UserSessionController` - логирование выхода
- `WorkOrderController` - логирование создания, обновления, удаления, изменения статуса
- `WorkOrderPaymentController` - логирование создания и удаления платежей
- `UserController` - логирование создания, обновления, удаления пользователей
- `VehicleController` - логирование создания, обновления, удаления ТС
- `InventoryController` - логирование создания, обновления, удаления товаров
- `ServiceController` - логирование создания, обновления, удаления услуг

### ⚠️ Рекомендуется добавить
- `SupplierController` - логирование операций с поставщиками
- `ExpenseController` - логирование создания и удаления расходов
- `ApplicationController` - логирование обработки заявок
- `InvoiceController` - логирование создания и оплаты счетов
- `ReviewController` - логирование публикации отзывов
- `CarWashController` - логирование операций с мойкой

## Миграция базы данных

Для применения изменений необходимо выполнить миграцию:

```bash
cd backend
npx prisma migrate dev --name add_activity_logs
```

Или применить SQL миграцию вручную:

```bash
psql -U postgres -d arxant_crm -f database/migrations/017_add_activity_logs.sql
```

## Использование

### Просмотр логов в CRM

1. Войдите в CRM систему как администратор
2. Перейдите во вкладку "Изменения" в боковом меню
3. Используйте фильтры для поиска нужных записей
4. Просматривайте детали изменений в колонке "Изменения"

### Фильтрация

- **По действию**: Выберите тип действия из выпадающего списка
- **По типу сущности**: Введите тип сущности (User, WorkOrder, Vehicle и т.д.)
- **По дате**: Укажите диапазон дат
- **Поиск**: Введите текст для поиска по описанию и названию

## Производительность

### Индексы
Все необходимые индексы созданы для быстрого поиска:
- По пользователю (`userId`)
- По типу действия (`action`)
- По типу сущности (`entityType`)
- По ID сущности (`entityId`)
- По дате создания (`createdAt`)
- Композитный индекс (`entityType`, `entityId`)

### Оптимизация
- Логирование выполняется асинхронно и не блокирует основную операцию
- Ошибки логирования не прерывают выполнение основной операции
- Используется пагинация для больших списков

## Безопасность

- ✅ Все логи связаны с пользователями (если доступно)
- ✅ Сохраняется IP адрес и User Agent для аудита
- ✅ Логи доступны только авторизованным пользователям
- ✅ Детали изменений сохраняются в структурированном формате (JSON)

## Расширение функциональности

### Добавление логирования в новый контроллер

1. Импортируйте `ActivityLogService` и `AuthRequest`:
```typescript
import { ActivityLogService } from '../services/ActivityLogService';
import { AuthRequest } from '../middleware/auth';
```

2. Добавьте логирование в методы create, update, delete:
```typescript
const userId = (req as AuthRequest).user?.id || null;
const ipAddress = ActivityLogService.getIpAddress(req);
const userAgent = ActivityLogService.getUserAgent(req);

ActivityLogService.logCreate(
    userId,
    'EntityType',
    entity.id,
    entity.name,
    changes,
    ipAddress,
    userAgent
).catch(err => logger.error('Ошибка при логировании:', err));
```

### Добавление нового типа действия

1. Добавьте новое значение в enum `ActivityAction` в `schema.prisma`
2. Примените миграцию
3. Используйте новый тип в `ActivityLogService.log()`

## Примеры использования

### Логирование кастомного действия

```typescript
ActivityLogService.log({
    userId: req.user?.id || null,
    action: 'EXPORT',
    entityType: 'WorkOrder',
    entityId: null,
    entityName: 'Экспорт заказ-нарядов',
    description: 'Экспортировано 50 заказ-нарядов в Excel',
    metadata: {
        format: 'excel',
        count: 50,
        dateRange: { start: '2024-01-01', end: '2024-01-31' }
    },
    ipAddress: ActivityLogService.getIpAddress(req),
    userAgent: ActivityLogService.getUserAgent(req)
});
```

## Рекомендации

1. **Регулярная очистка старых логов**: Рекомендуется настроить автоматическую очистку логов старше определенного периода (например, 1 год)

2. **Архивирование**: Для долгосрочного хранения можно экспортировать логи в файл или архивную БД

3. **Мониторинг**: Настройте алерты на подозрительную активность (множественные удаления, изменения статусов и т.д.)

4. **Производительность**: При большом объеме логов рассмотрите возможность партиционирования таблицы по дате

## Статус реализации

✅ **Завершено:**
- Модель базы данных
- Миграция
- Сервис логирования
- Контроллер и API endpoints
- Фронтенд компонент
- Интеграция в основные контроллеры (Auth, WorkOrder, User, Vehicle, Inventory, Service, Payment)

⚠️ **Рекомендуется добавить:**
- Логирование в остальные контроллеры (Supplier, Expense, Application, Invoice, Review, CarWash)
- Автоматическая очистка старых логов
- Экспорт логов в файл
- Статистика и аналитика по логам

