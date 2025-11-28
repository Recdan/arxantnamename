-- Миграция для добавления новых таблиц модуля зарплаты
-- Создание таблицы PayrollEmployeeSettings

CREATE TABLE IF NOT EXISTS "PayrollEmployeeSettings" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "position" TEXT NOT NULL,
    "baseSalary" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "salesCommissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "serviceCommissionRate" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "standardHourRate" DECIMAL(8,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollEmployeeSettings_pkey" PRIMARY KEY ("id")
);

-- Добавление внешнего ключа
ALTER TABLE "PayrollEmployeeSettings" ADD CONSTRAINT "PayrollEmployeeSettings_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Добавление уникального индекса
CREATE UNIQUE INDEX IF NOT EXISTS "PayrollEmployeeSettings_employeeId_key" ON "PayrollEmployeeSettings"("employeeId");

-- Добавление индексов для производительности
CREATE INDEX IF NOT EXISTS "PayrollEmployeeSettings_employeeId_idx" ON "PayrollEmployeeSettings"("employeeId");
CREATE INDEX IF NOT EXISTS "PayrollEmployeeSettings_isActive_idx" ON "PayrollEmployeeSettings"("isActive");
