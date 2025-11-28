# 🏗️ Архитектура Системы - CRM Автосервис (Production)

## 📋 Обзор

Микросервисная архитектура для высокотехнологичного автосервиса. Все сервисы общаются через API, единая база данных PostgreSQL как источник правды.

## 🎯 Принципы

1. **API-First**: Все взаимодействие через REST/GraphQL API
2. **Event-Driven**: Критические события (статус заказа, резервирование) через события
3. **Caching**: Кеширование тяжелых операций (слоты, цены поставщиков, метрики BI)
4. **Async Processing**: Фоновые задачи для уведомлений, аналитики, закупок
5. **Monitoring**: Логирование всех операций, метрики производительности

## 🔧 Микросервисы

### 1. Core Service (Ядро)
**Назначение**: Центральный сервис для основных операций
**Порт**: 3001

**Функции**:
- CRUD операции для клиентов, автомобилей, заказ-нарядов
- Базовые бизнес-правила
- Аутентификация и авторизация

**API Endpoints**:
```
POST   /api/v1/vehicles              - Создать ТС
GET    /api/v1/vehicles/:id           - Получить ТС
PUT    /api/v1/vehicles/:id           - Обновить ТС
POST   /api/v1/work-orders            - Создать заказ-наряд
GET    /api/v1/work-orders/:id        - Получить заказ-наряд
PUT    /api/v1/work-orders/:id/status - Изменить статус
```

### 2. Appointment Service (Умная запись)
**Назначение**: Управление записями с интеллектуальной проверкой
**Порт**: 3002

**Функции**:
- Проверка доступности слотов (ресурсы + механики)
- Проверка наличия запчастей на складе
- Автоматическое резервирование запчастей
- Расчет доступных слотов

**API Endpoints**:
```
POST   /api/v1/appointments/available-slots    - Получить доступные слоты
POST   /api/v1/appointments                   - Создать запись
GET    /api/v1/appointments/:id               - Получить запись
PUT    /api/v1/appointments/:id               - Обновить запись
DELETE /api/v1/appointments/:id               - Отменить запись
```

**Алгоритм "Умной записи"**:
1. Получить список услуг запроса
2. Проверить требуемые запчасти (service_parts_requirements)
3. Проверить наличие на складе (inventory_items)
4. Найти доступные слоты (resources + employees + appointments)
5. Отфильтровать слоты, где одновременно:
   - Свободен ресурс
   - Свободен механик
   - Есть все необходимые запчасти
6. Вернуть отфильтрованные слоты клиенту

### 3. Inventory Service (Склад)
**Назначение**: Управление складом и автоматическое списание
**Порт**: 3003

**Функции**:
- Учет остатков
- Автоматическое резервирование при записи
- Автоматическое списание при выполнении работы
- Мониторинг минимальных остатков
- Создание черновиков заказов

**API Endpoints**:
```
GET    /api/v1/inventory                   - Список товаров
POST   /api/v1/inventory/reserve            - Резервирование
POST   /api/v1/inventory/consume           - Списание
GET    /api/v1/inventory/low-stock         - Товары с низким остатком
POST   /api/v1/inventory/auto-reorder      - Создать черновик заказа
```

**Триггеры**:
- **При создании appointment**: Автоматически резервировать запчасти (appointment_part_reservations)
- **При завершении работы механиком**: Автоматически списывать (inventory_transactions)

### 4. Workshop Service (Цифровой цех)
**Назначение**: Планшеты механиков, учет времени
**Порт**: 3004

**Функции**:
- Отображение очереди заказ-нарядов для механика
- Цифровые чек-листы инспекции
- Загрузка фото/видео с планшета
- Учет времени выполнения задач
- Расчет эффективности (план/факт)

**API Endpoints**:
```
GET    /api/v1/workshop/queue/:mechanic_id        - Очередь механика
POST   /api/v1/workshop/inspection                - Начать инспекцию
POST   /api/v1/workshop/time-tracking/start       - Начать работу
POST   /api/v1/workshop/time-tracking/stop         - Завершить работу
POST   /api/v1/workshop/photos                    - Загрузить фото
GET    /api/v1/workshop/efficiency/:mechanic_id   - Эффективность механика
```

### 5. Diagnostic Service (Диагностика)
**Назначение**: Интеграция со сканерами
**Порт**: 3005

**Функции**:
- Импорт DTC кодов из сканеров
- Расшифровка кодов
- Связь кодов с заказ-нарядами
- История диагностики

**API Endpoints**:
```
POST   /api/v1/diagnostic/import-codes    - Импорт кодов со сканера
GET    /api/v1/diagnostic/:work_order_id  - Коды для заказ-наряда
PUT    /api/v1/diagnostic/:id/clear       - Очистить код
```

### 6. VIN Decoder Service (VIN-декодер)
**Назначение**: Декодирование VIN номеров
**Порт**: 3006

**Функции**:
- Декодирование VIN через внешние API
- Кеширование результатов
- Автозаполнение данных автомобиля

**API Endpoints**:
```
POST   /api/v1/vin/decode          - Декодировать VIN
GET    /api/v1/vin/:vin            - Получить декодированные данные
```

**Интеграции**:
- NHTSA API (бесплатный)
- VINDecoder API (платный, более точный)

### 7. Notification Service (Уведомления)
**Назначение**: Многоканальные уведомления
**Порт**: 3007

**Функции**:
- SMS через Twilio/SMS.ru
- WhatsApp через Twilio API
- Email через SMTP/SendGrid
- Push уведомления

**API Endpoints**:
```
POST   /api/v1/notifications/send          - Отправить уведомление
GET    /api/v1/notifications/:id/status    - Статус доставки
```

**Автоматические события**:
- Подтверждение записи (сразу)
- Напоминание за 24 часа
- Напоминание за 3 часа
- "Автомобиль принят в работу"
- "Готов к выдаче"
- Запрос отзыва (через 1 день)

### 8. Client Portal Service (Клиентский портал)
**Назначение**: Личный кабинет клиента
**Порт**: 3008

**Функции**:
- История обслуживания
- Статус текущего ремонта
- Рекомендации по ТО
- Цифровая сервисная книжка
- Программа лояльности

**API Endpoints**:
```
GET    /api/v1/portal/client/:id/history           - История
GET    /api/v1/portal/vehicle/:id/service-book     - Сервисная книжка
GET    /api/v1/portal/vehicle/:id/recommendations  - Рекомендации ТО
GET    /api/v1/portal/client/:id/loyalty           - Программа лояльности
```

### 9. Analytics Service (BI)
**Назначение**: Аналитика и отчеты
**Порт**: 3009

**Функции**:
- Финансовый дашборд
- Операционные метрики
- Отчет "Потерянные клиенты"
- Предиктивная аналитика ТО

**API Endpoints**:
```
GET    /api/v1/analytics/revenue              - Выручка
GET    /api/v1/analytics/mechanic-efficiency  - Эффективность механиков
GET    /api/v1/analytics/lost-customers       - Потерянные клиенты
GET    /api/v1/analytics/predictive-to        - Предиктивная аналитика ТО
```

### 10. Supplier Integration Service (Поставщики)
**Назначение**: Интеграция с API поставщиков
**Порт**: 3010

**Функции**:
- Поиск запчастей у поставщиков
- Сравнение цен
- Создание заказов через API

**API Endpoints**:
```
POST   /api/v1/suppliers/search              - Поиск запчасти
GET    /api/v1/suppliers/:id/prices          - Сравнение цен
POST   /api/v1/suppliers/:id/orders          - Создать заказ
```

## 🔄 Потоки Данных

### Сценарий: Клиент записывается на замену масла

```
1. Client Portal → Appointment Service
   POST /api/v1/appointments
   {
     "service_id": 1,
     "client_id": 123,
     "vehicle_id": 456,
     "preferred_date": "2024-01-15"
   }

2. Appointment Service → Inventory Service
   GET /api/v1/inventory/check-availability
   Проверка: есть ли масло и фильтр?

3. Appointment Service → Workshop Service
   GET /api/v1/workshop/available-slots
   Проверка: свободные слоты механиков

4. Appointment Service → Inventory Service
   POST /api/v1/inventory/reserve
   Резервирование запчастей

5. Appointment Service → Notification Service
   POST /api/v1/notifications/send
   Отправка подтверждения

6. Appointment Service → Core Service
   POST /api/v1/work-orders
   Создание предварительного заказ-наряда
```

### Сценарий: Механик завершает работу

```
1. Workshop Service → Core Service
   PUT /api/v1/work-orders/:id/status
   Статус: "Завершено"

2. Workshop Service → Inventory Service
   POST /api/v1/inventory/consume
   Автоматическое списание запчастей

3. Notification Service → Client Portal
   POST /api/v1/notifications/send
   "Автомобиль готов к выдаче"

4. Analytics Service → BI Cache
   Обновление метрик эффективности
```

## 📊 База Данных

**Тип**: PostgreSQL 14+
**Подключение**: Все сервисы подключаются к одной БД
**Миграции**: Flyway или аналогичный инструмент
**Бэкапы**: Автоматические ежедневные

## 🔐 Безопасность

1. **JWT токены** для аутентификации
2. **Role-Based Access Control (RBAC)**
3. **API Rate Limiting**
4. **HTTPS обязательно**
5. **Шифрование чувствительных данных** (пароли, API ключи)

## 📡 Мониторинг

- **Logging**: Централизованное логирование (ELK Stack)
- **Metrics**: Prometheus + Grafana
- **Tracing**: Distributed tracing (Jaeger)
- **Health Checks**: Для каждого сервиса

## 🚀 Развертывание

**Вариант 1: Docker Compose** (для разработки)
```yaml
services:
  core-service:
    build: ./services/core
    ports: ["3001:3001"]
  appointment-service:
    build: ./services/appointment
    ports: ["3002:3002"]
  # ... и т.д.
```

**Вариант 2: Kubernetes** (для production)
- Отдельный deployment для каждого сервиса
- Service mesh (Istio) для управления трафиком
- Horizontal Pod Autoscaling

## 📝 API Документация

**Swagger/OpenAPI** для всех сервисов:
- Автогенерация документации из кода
- Интерактивная документация на `/docs`
- Postman коллекции для тестирования

