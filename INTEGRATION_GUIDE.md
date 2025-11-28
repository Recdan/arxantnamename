# 📘 Руководство по интеграции синхронизации данных

## Что было сделано

✅ Созданы API endpoints для всех основных сущностей  
✅ Создан `ApiService` для работы с API  
✅ Создан `DataSyncService` для синхронизации  
✅ Добавлена базовая синхронизация при загрузке в `App.tsx`

## Что нужно доделать

### 1. Обновить функции создания/обновления/удаления

В `App.tsx` нужно обновить все функции, которые создают/обновляют/удаляют данные, чтобы они также синхронизировались с сервером.

#### Пример для заказ-нарядов:

Найдите функцию создания заказ-наряда (например, `handleCreateWorkOrder`) и добавьте синхронизацию:

```typescript
const handleCreateWorkOrder = async (workOrderData: WorkOrder) => {
    // Сохраняем в localStorage (как было)
    const newWorkOrder = { ...workOrderData, id: Date.now() };
    setWorkOrders(prev => [...prev, newWorkOrder]);
    
    // Синхронизируем с сервером
    await DataSyncService.syncToServer('workOrder', 'create', newWorkOrder);
};
```

#### Пример для обновления:

```typescript
const handleUpdateWorkOrder = async (id: number, updates: Partial<WorkOrder>) => {
    // Обновляем в localStorage
    setWorkOrders(prev => prev.map(wo => wo.id === id ? { ...wo, ...updates } : wo));
    
    // Синхронизируем с сервером
    await DataSyncService.syncToServer('workOrder', 'update', updates, id);
};
```

#### Пример для удаления:

```typescript
const handleDeleteWorkOrder = async (id: number) => {
    // Удаляем из localStorage
    setWorkOrders(prev => prev.filter(wo => wo.id !== id));
    
    // Синхронизируем с сервером
    await DataSyncService.syncToServer('workOrder', 'delete', {}, id);
};
```

### 2. Применить для всех сущностей

Нужно обновить функции для:
- ✅ WorkOrders (заказ-наряды)
- ✅ Users (пользователи)
- ✅ Vehicles (транспортные средства)
- ✅ Inventory (склад)
- ✅ Services (услуги)

### 3. Добавить периодическую синхронизацию (опционально)

Можно добавить автоматическую синхронизацию каждые N секунд:

```typescript
useEffect(() => {
    const interval = setInterval(async () => {
        const syncedData = await DataSyncService.syncFromServer();
        // Обновить состояние если нужно
    }, 30000); // Каждые 30 секунд
    
    return () => clearInterval(interval);
}, []);
```

### 4. Обработка ошибок

Добавьте обработку ошибок при синхронизации:

```typescript
try {
    await DataSyncService.syncToServer('workOrder', 'create', data);
} catch (error) {
    console.error('Ошибка синхронизации:', error);
    // Показать уведомление пользователю
    createNotification('system', 'Ошибка синхронизации', 'Изменения сохранены локально, но не синхронизированы с сервером');
}
```

## Быстрый старт

1. **Запустите backend:**
   ```bash
   cd backend
   npm install
   # Создайте .env с DISABLE_AUTH=true
   npm run dev
   ```

2. **Проверьте работу:**
   - Откройте приложение в двух разных браузерах
   - Создайте запись в одном браузере
   - Обновите страницу в другом - данные должны появиться

3. **Если не работает:**
   - Проверьте консоль браузера на ошибки
   - Проверьте, что backend запущен: `curl http://localhost:3001/health`
   - Проверьте переменную `VITE_API_URL` в `.env`

## Важные замечания

⚠️ **Аутентификация временно отключена** - в production обязательно включите!

⚠️ **Данные в localStorage** - используются как резервная копия, если API недоступен

⚠️ **Конфликты** - при одновременном редактировании на разных устройствах могут возникнуть конфликты. В будущем нужно добавить обработку конфликтов.

## Следующие шаги

1. Реализовать полную синхронизацию для всех операций CRUD
2. Добавить систему аутентификации
3. Добавить обработку конфликтов
4. Добавить индикатор синхронизации в UI
5. Добавить очередь изменений для офлайн-режима

