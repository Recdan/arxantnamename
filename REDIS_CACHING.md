# 🚀 Кэширование с Redis

## 📋 Обзор

Реализована система кэширования на основе Redis для улучшения производительности приложения. Кэширование применяется к часто запрашиваемым данным: заказ-наряды, пользователи, автомобили, склад.

## 🏗️ Архитектура

### Компоненты

1. **CacheService** (`backend/src/services/CacheService.ts`)
   - Управление подключением к Redis
   - Базовые операции: get, set, delete
   - Поддержка TTL (время жизни)
   - Автоматическое переподключение
   - Graceful degradation (работа без Redis)

2. **CacheKeys** (`backend/src/utils/cacheKeys.ts`)
   - Единообразная генерация ключей кэша
   - Паттерны для инвалидации
   - Организация по доменам

3. **Cache Middleware** (`backend/src/middleware/cacheMiddleware.ts`)
   - Автоматическое кэширование GET запросов
   - Настраиваемые TTL и ключи

## 🔧 Установка и Настройка

### 1. Установка Redis

#### Ubuntu/Debian:
```bash
sudo apt update
sudo apt install redis-server
sudo systemctl start redis-server
sudo systemctl enable redis-server
```

#### macOS:
```bash
brew install redis
brew services start redis
```

#### Docker:
```bash
docker run -d -p 6379:6379 --name redis redis:latest
```

### 2. Установка зависимостей

```bash
cd backend
npm install redis@^4.6.0
```

### 3. Настройка переменных окружения

Добавьте в `.env`:

```env
# Redis конфигурация
REDIS_URL=redis://localhost:6379

# Опционально: пароль (если используется)
# REDIS_PASSWORD=your_password

# Опционально: база данных (по умолчанию 0)
# REDIS_DB=0
```

## 📊 Использование

### В контроллерах

```typescript
import { cacheService } from '../services/CacheService';
import { CacheKeys } from '../utils/cacheKeys';

// Получение с кэшированием
const cacheKey = CacheKeys.workOrder(id);
const cached = await cacheService.get(cacheKey);
if (cached) {
    return res.json(cached);
}

// Получение данных из БД
const data = await prisma.workOrder.findUnique({ where: { id } });

// Сохранение в кэш
await cacheService.set(cacheKey, data, 300); // TTL 5 минут

// Инвалидация при обновлении
await cacheService.delete(cacheKey);
await cacheService.invalidate(CacheKeys.workOrdersPattern());
```

### Использование getOrSet

```typescript
const data = await cacheService.getOrSet(
    CacheKeys.workOrder(id),
    async () => {
        // Функция для получения данных, если нет в кэше
        return await prisma.workOrder.findUnique({ where: { id } });
    },
    300 // TTL в секундах
);
```

### Использование Middleware

```typescript
import { cacheMiddleware } from '../middleware/cacheMiddleware';

// Кэширование всех GET запросов на 1 минуту
router.get('/work-orders', cacheMiddleware({ ttl: 60 }), WorkOrderController.getAll);

// С кастомным ключом
router.get('/work-orders/:id', cacheMiddleware({
    ttl: 300,
    keyGenerator: (req) => `work-order:${req.params.id}`
}), WorkOrderController.getById);
```

## ⏱️ TTL (Время жизни кэша)

Рекомендуемые значения:

- **Заказ-наряды (список)**: 60 секунд (1 минута)
- **Заказ-наряд (один)**: 300 секунд (5 минут)
- **Пользователи**: 600 секунд (10 минут)
- **Автомобили**: 600 секунд (10 минут)
- **Склад**: 300 секунд (5 минут)
- **Настройки**: 3600 секунд (1 час)

## 🔄 Инвалидация кэша

Кэш автоматически инвалидируется при:

1. **Создании** новой записи
2. **Обновлении** существующей записи
3. **Удалении** записи

### Ручная инвалидация

```typescript
// Удалить конкретный ключ
await cacheService.delete(CacheKeys.workOrder(id));

// Удалить по паттерну
await cacheService.invalidate(CacheKeys.workOrdersPattern());

// Очистить весь кэш (осторожно!)
await cacheService.clear();
```

## 📈 Метрики и Мониторинг

### Проверка статуса Redis

```typescript
if (cacheService.isReady()) {
    console.log('Redis подключен');
} else {
    console.log('Redis недоступен, работаем без кэша');
}
```

### Логирование

Все операции кэширования логируются:
- Успешные операции: уровень DEBUG
- Ошибки: уровень ERROR
- Переподключения: уровень WARN

## 🛡️ Обработка Ошибок

Система спроектирована для graceful degradation:

- Если Redis недоступен, приложение продолжает работать
- Все операции кэша возвращают `null` при ошибках
- Логируются все ошибки для диагностики

## 🔍 Отладка

### Проверка подключения

```bash
redis-cli ping
# Должен вернуть: PONG
```

### Просмотр ключей

```bash
redis-cli
> KEYS *
> GET wo:123
> TTL wo:123
```

### Очистка кэша

```bash
redis-cli FLUSHDB
```

## 📝 Примеры Интеграции

### WorkOrderController

```typescript
// GET /api/work-orders
static async getAll(req: Request, res: Response) {
    const cacheKey = CacheKeys.workOrders({ status: req.query.status });
    const cached = await cacheService.get(cacheKey);
    if (cached) return res.json(cached);
    
    const data = await prisma.workOrder.findMany();
    await cacheService.set(cacheKey, data, 60);
    return res.json(data);
}

// PUT /api/work-orders/:id
static async update(req: Request, res: Response) {
    const id = parseInt(req.params.id);
    
    // Инвалидируем кэш
    await cacheService.delete(CacheKeys.workOrder(id));
    await cacheService.invalidate(CacheKeys.workOrdersPattern());
    
    const updated = await prisma.workOrder.update({...});
    return res.json(updated);
}
```

## 🚀 Производительность

### Ожидаемые улучшения

- **Снижение нагрузки на БД**: до 80% запросов обслуживаются из кэша
- **Ускорение ответов**: в 10-100 раз быстрее для кэшированных данных
- **Масштабируемость**: Redis может обслуживать тысячи запросов в секунду

### Мониторинг

Рекомендуется отслеживать:
- Hit rate (процент попаданий в кэш)
- Miss rate (процент промахов)
- Время ответа Redis
- Использование памяти

## 🔐 Безопасность

1. **Пароль**: Используйте пароль для production
2. **Firewall**: Ограничьте доступ к Redis только с сервера приложения
3. **TLS**: Используйте `rediss://` для защищенного соединения
4. **Изоляция**: Используйте разные базы данных для разных окружений

## 📚 Дополнительные Ресурсы

- [Redis Documentation](https://redis.io/docs/)
- [Node Redis Client](https://github.com/redis/node-redis)
- [Redis Best Practices](https://redis.io/docs/manual/patterns/)

