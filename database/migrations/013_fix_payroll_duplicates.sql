-- Миграция для исправления дублирующихся моделей зарплатного модуля
-- Версия: v4.4.0
-- Дата: 2025-11-21

-- Удаляем старые таблицы, если они существуют (с каскадным удалением)
DROP TABLE IF EXISTS "PayrollEntryPayrollWorkOrder" CASCADE;
DROP TABLE IF EXISTS "PayrollEntry" CASCADE;
DROP TABLE IF EXISTS "PayrollPeriod" CASCADE;
DROP TYPE IF EXISTS "PayrollPeriodStatus" CASCADE;

-- Создаем enum для статуса периода зарплаты
CREATE TYPE "PayrollPeriodStatus" AS ENUM ('DRAFT', 'CALCULATED', 'PAID', 'CLOSED');

-- Создаем таблицу периодов зарплаты
CREATE TABLE "PayrollPeriod" (
    "id" SERIAL NOT NULL,
    "startDate" DATE NOT NULL,
    "endDate" DATE NOT NULL,
    "status" "PayrollPeriodStatus" NOT NULL DEFAULT 'DRAFT',
    "totalCalculated" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalPaid" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollPeriod_pkey" PRIMARY KEY ("id")
);

-- Создаем таблицу записей зарплаты
CREATE TABLE "PayrollEntry" (
    "id" SERIAL NOT NULL,
    "payrollPeriodId" INTEGER NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "baseSalaryPart" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "salesBonus" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "serviceBonus" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "deductions" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paymentDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollEntry_pkey" PRIMARY KEY ("id")
);

-- Создаем таблицу связей записей зарплаты с работами
CREATE TABLE "PayrollWorkRelation" (
    "id" SERIAL NOT NULL,
    "payrollEntryId" INTEGER NOT NULL,
    "workOrderId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollWorkRelation_pkey" PRIMARY KEY ("id")
);

-- Создаем таблицу бонусов
CREATE TABLE "PayrollBonus" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "description" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollBonus_pkey" PRIMARY KEY ("id")
);

-- Создаем таблицу удержаний
CREATE TABLE "PayrollDeduction" (
    "id" SERIAL NOT NULL,
    "employeeId" INTEGER NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "description" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PayrollDeduction_pkey" PRIMARY KEY ("id")
);

-- Создаем индексы для PayrollPeriod
CREATE INDEX "PayrollPeriod_startDate_idx" ON "PayrollPeriod"("startDate");
CREATE INDEX "PayrollPeriod_endDate_idx" ON "PayrollPeriod"("endDate");
CREATE INDEX "PayrollPeriod_status_idx" ON "PayrollPeriod"("status");

-- Создаем уникальный индекс и обычные индексы для PayrollEntry
CREATE UNIQUE INDEX "PayrollEntry_payrollPeriodId_employeeId_key" ON "PayrollEntry"("payrollPeriodId", "employeeId");
CREATE INDEX "PayrollEntry_payrollPeriodId_idx" ON "PayrollEntry"("payrollPeriodId");
CREATE INDEX "PayrollEntry_employeeId_idx" ON "PayrollEntry"("employeeId");
CREATE INDEX "PayrollEntry_isPaid_idx" ON "PayrollEntry"("isPaid");

-- Создаем уникальный индекс и обычные индексы для PayrollWorkRelation
CREATE UNIQUE INDEX "PayrollWorkRelation_payrollEntryId_workOrderId_key" ON "PayrollWorkRelation"("payrollEntryId", "workOrderId");
CREATE INDEX "PayrollWorkRelation_payrollEntryId_idx" ON "PayrollWorkRelation"("payrollEntryId");
CREATE INDEX "PayrollWorkRelation_workOrderId_idx" ON "PayrollWorkRelation"("workOrderId");

-- Создаем индексы для PayrollBonus
CREATE INDEX "PayrollBonus_employeeId_idx" ON "PayrollBonus"("employeeId");
CREATE INDEX "PayrollBonus_date_idx" ON "PayrollBonus"("date");

-- Создаем индексы для PayrollDeduction
CREATE INDEX "PayrollDeduction_employeeId_idx" ON "PayrollDeduction"("employeeId");
CREATE INDEX "PayrollDeduction_date_idx" ON "PayrollDeduction"("date");

-- Добавляем внешние ключи
ALTER TABLE "PayrollEntry" ADD CONSTRAINT "PayrollEntry_payrollPeriodId_fkey" FOREIGN KEY ("payrollPeriodId") REFERENCES "PayrollPeriod"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PayrollEntry" ADD CONSTRAINT "PayrollEntry_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PayrollWorkRelation" ADD CONSTRAINT "PayrollWorkRelation_payrollEntryId_fkey" FOREIGN KEY ("payrollEntryId") REFERENCES "PayrollEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PayrollWorkRelation" ADD CONSTRAINT "PayrollWorkRelation_workOrderId_fkey" FOREIGN KEY ("workOrderId") REFERENCES "work_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PayrollBonus" ADD CONSTRAINT "PayrollBonus_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PayrollDeduction" ADD CONSTRAINT "PayrollDeduction_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Комментарии для документации
COMMENT ON TABLE "PayrollPeriod" IS 'Периоды расчета зарплаты';
COMMENT ON TABLE "PayrollEntry" IS 'Записи зарплаты сотрудников за период';
COMMENT ON TABLE "PayrollWorkRelation" IS 'Связь записей зарплаты с выполненными работами';
COMMENT ON TABLE "PayrollBonus" IS 'Бонусы и премии сотрудников';
COMMENT ON TABLE "PayrollDeduction" IS 'Удержания и штрафы сотрудников';

COMMENT ON COLUMN "PayrollEntry"."baseSalaryPart" IS 'Часть оклада за период';
COMMENT ON COLUMN "PayrollEntry"."salesBonus" IS 'Бонус за продажи товаров';
COMMENT ON COLUMN "PayrollEntry"."serviceBonus" IS 'Бонус за выполненные работы';
COMMENT ON COLUMN "PayrollEntry"."deductions" IS 'Штрафы и удержания';
COMMENT ON COLUMN "PayrollEntry"."totalAmount" IS 'Итого к выплате';
