-- ============================================
-- МИГРАЦИЯ 017: Добавление системы логирования изменений
-- ============================================

BEGIN;

-- Создаем ENUM для типов действий
DO $$ BEGIN
    CREATE TYPE ActivityAction AS ENUM (
        'LOGIN',
        'LOGOUT',
        'CREATE',
        'UPDATE',
        'DELETE',
        'STATUS_CHANGE',
        'PAYMENT',
        'CALCULATION',
        'EXPORT',
        'IMPORT',
        'SETTINGS_CHANGE',
        'PERMISSION_CHANGE'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Создаем таблицу для логов активности
CREATE TABLE IF NOT EXISTS activity_logs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action ActivityAction NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INTEGER,
    entity_name VARCHAR(255),
    description TEXT NOT NULL,
    changes JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Создаем индексы для быстрого поиска
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity_type ON activity_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity_id ON activity_logs(entity_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created_at ON activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_activity_logs_entity_type_id ON activity_logs(entity_type, entity_id);

-- Комментарии к таблице и полям
COMMENT ON TABLE activity_logs IS 'Логи всех действий пользователей в системе';
COMMENT ON COLUMN activity_logs.user_id IS 'ID пользователя, выполнившего действие (NULL для системных действий)';
COMMENT ON COLUMN activity_logs.action IS 'Тип действия (LOGIN, CREATE, UPDATE, DELETE и т.д.)';
COMMENT ON COLUMN activity_logs.entity_type IS 'Тип сущности (User, WorkOrder, Vehicle и т.д.)';
COMMENT ON COLUMN activity_logs.entity_id IS 'ID измененной сущности';
COMMENT ON COLUMN activity_logs.entity_name IS 'Название сущности для удобства отображения';
COMMENT ON COLUMN activity_logs.description IS 'Описание действия';
COMMENT ON COLUMN activity_logs.changes IS 'JSON с деталями изменений (старое/новое значение)';
COMMENT ON COLUMN activity_logs.ip_address IS 'IP адрес пользователя';
COMMENT ON COLUMN activity_logs.user_agent IS 'User Agent браузера';
COMMENT ON COLUMN activity_logs.metadata IS 'Дополнительные метаданные в формате JSON';

COMMIT;

