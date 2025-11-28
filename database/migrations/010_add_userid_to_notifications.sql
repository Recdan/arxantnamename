-- Миграция: Добавление userId в таблицу notifications
-- Дата: 2025-01-XX
-- Описание: Добавляет поле userId для привязки уведомлений к конкретным пользователям
--           null = уведомление для всех пользователей

-- Добавляем колонку userId
ALTER TABLE notifications 
ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id) ON DELETE CASCADE;

-- Создаем индекс для быстрого поиска уведомлений по пользователю
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);

-- Обновляем существующие уведомления: если они были созданы для всех, оставляем user_id = null
-- (они уже null по умолчанию, так что ничего делать не нужно)

-- Комментарий к колонке
COMMENT ON COLUMN notifications.user_id IS 'ID пользователя, для которого предназначено уведомление. NULL = для всех пользователей';

