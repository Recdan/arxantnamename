-- Исправление поля description в таблице WorkOrder
-- Делаем поле description опциональным

-- Изменяем поле description, разрешая NULL значения
ALTER TABLE "WorkOrder" ALTER COLUMN "description" DROP NOT NULL;

-- Обновляем существующие записи с пустым description
UPDATE "WorkOrder" SET "description" = NULL WHERE "description" = '';

-- Добавляем комментарий
COMMENT ON COLUMN "WorkOrder"."description" IS 'Описание работ (опциональное поле)';
