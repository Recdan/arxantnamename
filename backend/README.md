# 📋 Описание Текущей Системы

## 1. Контекст Системы

### Технологический Стек (Фронтенд)
- **React 19.2.0** с TypeScript 5.8.2
- **Vite 6.2.0** как сборщик
- **localStorage** для хранения данных (клиентское хранилище)
- **Tailwind CSS** для стилизации (судя по классам в коде)

### Технологический Стек (Бэкенд) - ПРЕДЛАГАЕМЫЙ
- **Node.js** с **Express.js** и **TypeScript**
- **Prisma ORM** для работы с БД
- **PostgreSQL** как основная база данных
- **JWT** для аутентификации
- **Decimal.js** для точных финансовых расчетов

### Архитектура
- **Микросервисная архитектура** (рекомендуется)
- **RESTful API** для коммуникации между сервисами
- **Event-driven** архитектура для асинхронных операций (опционально)

### Система Аутентификации
- Текущая: Простая проверка в localStorage
- Предлагаемая: **JWT токены** с ролями (admin, employee, client)
- Middleware для проверки прав доступа

## 2. Существующие Модели Данных (для Интеграции)

### Модель User (Сотрудник/Клиент)
```typescript
interface User {
    id: number;
    name: string;
    email: string;
    password?: string;
    role: 'admin' | 'employee' | 'client';
    position?: 'Начальник' | 'Мастер' | 'Мойщик' | 'Автоэлектрик' | 'Менеджер';
    workPercentage?: number; // Процент от работ (устаревшее поле)
    address?: string;
    phone?: string;
}
```

### Модель Service (Услуга/Работа)
```typescript
interface Service {
    id: number;
    name: string;
    price: number; // Стоимость для клиента
    category: string;
    code?: string;
    durationMinutes?: number;
    isActive: boolean;
}
```

### Модель WorkOrder (Заказ-Наряд)
```typescript
interface WorkOrder {
    id: number;
    orderNumber: string;
    clientId: number;
    vehicleId: number;
    employeeId?: number; // Кто выполнил работу
    status: 'Новая' | 'В работе' | 'Ожидает запчастей' | 'Готов к выдаче' | 'Завершено';
    services: WorkOrderService[]; // Выполненные услуги
    parts: WorkOrderPart[]; // Использованные запчасти
    totalPrice: number; // Общая стоимость для клиента
    createdAt: string;
    completedAt?: string; // Дата завершения
}
```

### Модель WorkOrderService (Выполненная работа)
```typescript
interface WorkOrderService {
    id: number;
    name: string;
    price: number; // Цена услуги
    quantity: number;
    coefficient: number;
    discount: number;
}
```

### Модель WorkOrderPart (Использованные запчасти)
```typescript
interface WorkOrderPart {
    id: number;
    name: string;
    quantity: number;
    price: number; // Цена продажи (selling_price)
    discount: number;
    // ВАЖНО: В текущей системе нет поля cost_price
    // Нужно добавить в InventoryItem или WorkOrderPart
}
```

### Модель InventoryItem (Товар на складе)
```typescript
interface InventoryItem {
    id: number;
    name: string;
    sku: string;
    quantity: number;
    price: number; // Текущая цена продажи
    // ВАЖНО: Нужно добавить cost_price для расчета прибыли
    minQuantity: number;
    unit: 'шт.' | 'л.' | 'кг.' | 'м.';
}
```

## 3. Недостающие Данные для Payroll

1. **cost_price в InventoryItem** - для расчета прибыли от продажи запчастей
2. **base_salary в User** - базовый оклад сотрудника
3. **commission_rates** - проценты комиссий для сотрудников
4. **Отслеживание уже учтенных продаж/работ** - чтобы избежать двойного учета

## 4. Предлагаемая Структура Бэкенда

```
backend/
├── src/
│   ├── models/          # Prisma схемы
│   ├── services/        # Бизнес-логика
│   ├── controllers/     # API endpoints
│   ├── middleware/      # Auth, validation
│   ├── utils/           # Вспомогательные функции
│   └── types/           # TypeScript типы
├── prisma/
│   └── schema.prisma    # Схема БД
├── package.json
└── tsconfig.json
```

