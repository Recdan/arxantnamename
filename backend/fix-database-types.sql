-- Скрипт для создания всех необходимых типов и таблиц
-- Выполните этот скрипт если миграции Prisma не работают

-- Создание enum типов
DO $$ BEGIN
    CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'EMPLOYEE', 'CLIENT');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "WorkOrderStatus" AS ENUM ('NEW', 'IN_PROGRESS', 'AWAITING_PARTS', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "CarWashStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'READY', 'COMPLETED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    CREATE TYPE "PayrollPeriodStatus" AS ENUM ('DRAFT', 'CALCULATED', 'PAID', 'CLOSED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Создание таблицы User
CREATE TABLE IF NOT EXISTS "User" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role "UserRole" NOT NULL DEFAULT 'CLIENT',
    position VARCHAR(100),
    address TEXT,
    phone VARCHAR(50),
    "discountCard" DECIMAL(5, 2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Индексы для User
CREATE INDEX IF NOT EXISTS "User_email_key" ON "User"(email);
CREATE INDEX IF NOT EXISTS "User_role_idx" ON "User"(role);
CREATE INDEX IF NOT EXISTS "User_discountCard_idx" ON "User"("discountCard");

-- Создание остальных таблиц (упрощенная версия, только основные)
-- Vehicle
CREATE TABLE IF NOT EXISTS "Vehicle" (
    id SERIAL PRIMARY KEY,
    "ownerId" INTEGER NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT,
    brand VARCHAR(255) NOT NULL,
    model VARCHAR(255) NOT NULL,
    year INTEGER,
    vin VARCHAR(255) UNIQUE,
    plate VARCHAR(50),
    mileage INTEGER,
    "engineNo" VARCHAR(100),
    "bodyNo" VARCHAR(100),
    color VARCHAR(50),
    "vehicleType" VARCHAR(100),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Vehicle_ownerId_idx" ON "Vehicle"("ownerId");

-- Service
CREATE TABLE IF NOT EXISTS "Service" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100),
    category VARCHAR(255) NOT NULL,
    "pricingType" VARCHAR(50) NOT NULL DEFAULT 'fixed',
    price DECIMAL(10, 2),
    "standardHours" DECIMAL(5, 2),
    "durationMinutes" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Service_category_idx" ON "Service"(category);
CREATE INDEX IF NOT EXISTS "Service_isActive_idx" ON "Service"("isActive");
CREATE INDEX IF NOT EXISTS "Service_pricingType_idx" ON "Service"("pricingType");

-- Supplier
CREATE TABLE IF NOT EXISTS "Supplier" (
    id SERIAL PRIMARY KEY,
    "companyName" VARCHAR(255) NOT NULL,
    "contactPerson" VARCHAR(255),
    phone VARCHAR(50),
    email VARCHAR(255),
    "apiEndpointUrl" TEXT,
    "apiKey" VARCHAR(255),
    "apiSecret" VARCHAR(255),
    "autoSyncEnabled" BOOLEAN NOT NULL DEFAULT false,
    "lastSyncAt" TIMESTAMP,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "Supplier_companyName_idx" ON "Supplier"("companyName");

-- InventoryItem
CREATE TABLE IF NOT EXISTS "InventoryItem" (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(255) UNIQUE NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 0,
    "sellingPrice" DECIMAL(10, 2) NOT NULL,
    "costPrice" DECIMAL(10, 2),
    "markupType" VARCHAR(50),
    "markupValue" DECIMAL(10, 2),
    "minQuantity" INTEGER NOT NULL DEFAULT 0,
    unit VARCHAR(50) NOT NULL DEFAULT 'шт.',
    "minStockLevel" INTEGER,
    "reorderQuantity" INTEGER,
    "autoReorderEnabled" BOOLEAN NOT NULL DEFAULT false,
    "supplierId" INTEGER REFERENCES "Supplier"(id),
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "InventoryItem_sku_idx" ON "InventoryItem"(sku);
CREATE INDEX IF NOT EXISTS "InventoryItem_costPrice_idx" ON "InventoryItem"("costPrice");
CREATE INDEX IF NOT EXISTS "InventoryItem_supplierId_idx" ON "InventoryItem"("supplierId");

-- WorkOrder
CREATE TABLE IF NOT EXISTS "WorkOrder" (
    id SERIAL PRIMARY KEY,
    "orderNumber" VARCHAR(255) UNIQUE NOT NULL,
    "clientId" INTEGER NOT NULL REFERENCES "User"(id) ON DELETE RESTRICT,
    "clientName" VARCHAR(255) NOT NULL,
    "vehicleId" INTEGER NOT NULL REFERENCES "Vehicle"(id) ON DELETE RESTRICT,
    "employeeId" INTEGER REFERENCES "User"(id),
    "managerId" INTEGER REFERENCES "User"(id),
    description TEXT NOT NULL,
    recommendations TEXT,
    status "WorkOrderStatus" NOT NULL DEFAULT 'NEW',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "scheduledDate" TIMESTAMP,
    "scheduledTime" VARCHAR(10),
    "completedAt" TIMESTAMP,
    "estimatedCompletionDate" TIMESTAMP,
    "totalPrice" DECIMAL(12, 2) NOT NULL DEFAULT 0,
    "serviceDiscount" DECIMAL(5, 2) NOT NULL DEFAULT 0,
    "partsDiscount" DECIMAL(5, 2) NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS "WorkOrder_clientId_idx" ON "WorkOrder"("clientId");
CREATE INDEX IF NOT EXISTS "WorkOrder_employeeId_idx" ON "WorkOrder"("employeeId");
CREATE INDEX IF NOT EXISTS "WorkOrder_managerId_idx" ON "WorkOrder"("managerId");
CREATE INDEX IF NOT EXISTS "WorkOrder_status_idx" ON "WorkOrder"(status);
CREATE INDEX IF NOT EXISTS "WorkOrder_completedAt_idx" ON "WorkOrder"("completedAt");

-- WorkOrderService
CREATE TABLE IF NOT EXISTS "WorkOrderService" (
    id SERIAL PRIMARY KEY,
    "workOrderId" INTEGER NOT NULL REFERENCES "WorkOrder"(id) ON DELETE CASCADE,
    "serviceId" INTEGER REFERENCES "Service"(id),
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100),
    description TEXT,
    quantity DECIMAL(5, 2) NOT NULL DEFAULT 1,
    coefficient DECIMAL(5, 2) NOT NULL DEFAULT 1,
    price DECIMAL(10, 2) NOT NULL,
    "pricingType" VARCHAR(50) DEFAULT 'fixed',
    "standardHours" DECIMAL(5, 2),
    discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "WorkOrderService_workOrderId_idx" ON "WorkOrderService"("workOrderId");
CREATE INDEX IF NOT EXISTS "WorkOrderService_serviceId_idx" ON "WorkOrderService"("serviceId");

-- WorkOrderPart
CREATE TABLE IF NOT EXISTS "WorkOrderPart" (
    id SERIAL PRIMARY KEY,
    "workOrderId" INTEGER NOT NULL REFERENCES "WorkOrder"(id) ON DELETE CASCADE,
    "inventoryItemId" INTEGER REFERENCES "InventoryItem"(id),
    name VARCHAR(255) NOT NULL,
    quantity DECIMAL(10, 2) NOT NULL DEFAULT 1,
    "sellingPrice" DECIMAL(10, 2) NOT NULL,
    "costPrice" DECIMAL(10, 2),
    discount DECIMAL(10, 2) NOT NULL DEFAULT 0,
    unit VARCHAR(50) NOT NULL DEFAULT 'шт.',
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "WorkOrderPart_workOrderId_idx" ON "WorkOrderPart"("workOrderId");
CREATE INDEX IF NOT EXISTS "WorkOrderPart_inventoryItemId_idx" ON "WorkOrderPart"("inventoryItemId");

-- CarWashOrder
DO $$ BEGIN
    CREATE TYPE "CarWashStatus" AS ENUM ('SCHEDULED', 'IN_PROGRESS', 'READY', 'COMPLETED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "CarWashOrder" (
    id SERIAL PRIMARY KEY,
    "orderNumber" VARCHAR(255) UNIQUE NOT NULL,
    "clientId" INTEGER REFERENCES "User"(id),
    "clientName" VARCHAR(255) NOT NULL,
    "vehicleId" INTEGER REFERENCES "Vehicle"(id),
    "vehicleInfo" VARCHAR(255),
    "serviceType" VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    status "CarWashStatus" NOT NULL DEFAULT 'SCHEDULED',
    "employeeId" INTEGER REFERENCES "User"(id),
    "managerId" INTEGER REFERENCES "User"(id),
    "scheduledDate" TIMESTAMP,
    "scheduledTime" VARCHAR(10),
    "completedAt" TIMESTAMP,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    description TEXT
);

CREATE INDEX IF NOT EXISTS "CarWashOrder_clientId_idx" ON "CarWashOrder"("clientId");
CREATE INDEX IF NOT EXISTS "CarWashOrder_vehicleId_idx" ON "CarWashOrder"("vehicleId");
CREATE INDEX IF NOT EXISTS "CarWashOrder_employeeId_idx" ON "CarWashOrder"("employeeId");
CREATE INDEX IF NOT EXISTS "CarWashOrder_managerId_idx" ON "CarWashOrder"("managerId");
CREATE INDEX IF NOT EXISTS "CarWashOrder_status_idx" ON "CarWashOrder"(status);
CREATE INDEX IF NOT EXISTS "CarWashOrder_completedAt_idx" ON "CarWashOrder"("completedAt");

-- EmployeeSettings
CREATE TABLE IF NOT EXISTS "EmployeeSettings" (
    id SERIAL PRIMARY KEY,
    "employeeId" INTEGER UNIQUE NOT NULL REFERENCES "User"(id) ON DELETE CASCADE,
    position VARCHAR(255) NOT NULL,
    "baseSalary" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "salesCommissionRate" DECIMAL(5, 4) NOT NULL DEFAULT 0,
    "serviceCommissionRate" DECIMAL(5, 4) NOT NULL DEFAULT 0,
    "standardHourRate" DECIMAL(10, 2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "EmployeeSettings_employeeId_idx" ON "EmployeeSettings"("employeeId");
CREATE INDEX IF NOT EXISTS "EmployeeSettings_position_idx" ON "EmployeeSettings"(position);

-- PayrollPeriod
DO $$ BEGIN
    CREATE TYPE "PayrollPeriodStatus" AS ENUM ('DRAFT', 'CALCULATED', 'PAID', 'CLOSED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "PayrollPeriod" (
    id SERIAL PRIMARY KEY,
    "startDate" TIMESTAMP NOT NULL,
    "endDate" TIMESTAMP NOT NULL,
    status "PayrollPeriodStatus" NOT NULL DEFAULT 'DRAFT',
    "totalCalculated" DECIMAL(12, 2) NOT NULL DEFAULT 0,
    "totalPaid" DECIMAL(12, 2) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "PayrollPeriod_startDate_endDate_idx" ON "PayrollPeriod"("startDate", "endDate");
CREATE INDEX IF NOT EXISTS "PayrollPeriod_status_idx" ON "PayrollPeriod"(status);

-- PayrollEntry
CREATE TABLE IF NOT EXISTS "PayrollEntry" (
    id SERIAL PRIMARY KEY,
    "payrollPeriodId" INTEGER NOT NULL REFERENCES "PayrollPeriod"(id) ON DELETE CASCADE,
    "employeeId" INTEGER NOT NULL REFERENCES "User"(id),
    "baseSalaryPart" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "salesBonus" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "serviceBonus" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "carWashBonus" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "standardHoursBonus" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    deductions DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "totalAmount" DECIMAL(10, 2) NOT NULL DEFAULT 0,
    "isPaid" BOOLEAN NOT NULL DEFAULT false,
    "paymentDate" TIMESTAMP,
    "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
    "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "PayrollEntry_payrollPeriodId_idx" ON "PayrollEntry"("payrollPeriodId");
CREATE INDEX IF NOT EXISTS "PayrollEntry_employeeId_idx" ON "PayrollEntry"("employeeId");
CREATE INDEX IF NOT EXISTS "PayrollEntry_isPaid_idx" ON "PayrollEntry"("isPaid");

-- PayrollEntryPayrollWorkOrder
CREATE TABLE IF NOT EXISTS "PayrollEntryPayrollWorkOrder" (
    id SERIAL PRIMARY KEY,
    "payrollEntryId" INTEGER NOT NULL REFERENCES "PayrollEntry"(id) ON DELETE CASCADE,
    "workOrderId" INTEGER NOT NULL REFERENCES "WorkOrder"(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS "PayrollEntryPayrollWorkOrder_payrollEntryId_workOrderId_key" ON "PayrollEntryPayrollWorkOrder"("payrollEntryId", "workOrderId");
CREATE INDEX IF NOT EXISTS "PayrollEntryPayrollWorkOrder_payrollEntryId_idx" ON "PayrollEntryPayrollWorkOrder"("payrollEntryId");
CREATE INDEX IF NOT EXISTS "PayrollEntryPayrollWorkOrder_workOrderId_idx" ON "PayrollEntryPayrollWorkOrder"("workOrderId");

-- PayrollEntryPayrollCarWashOrder
CREATE TABLE IF NOT EXISTS "PayrollEntryPayrollCarWashOrder" (
    id SERIAL PRIMARY KEY,
    "payrollEntryId" INTEGER NOT NULL REFERENCES "PayrollEntry"(id) ON DELETE CASCADE,
    "carWashOrderId" INTEGER NOT NULL REFERENCES "CarWashOrder"(id)
);

CREATE UNIQUE INDEX IF NOT EXISTS "PayrollEntryPayrollCarWashOrder_payrollEntryId_carWashOrderId_key" ON "PayrollEntryPayrollCarWashOrder"("payrollEntryId", "carWashOrderId");
CREATE INDEX IF NOT EXISTS "PayrollEntryPayrollCarWashOrder_payrollEntryId_idx" ON "PayrollEntryPayrollCarWashOrder"("payrollEntryId");
CREATE INDEX IF NOT EXISTS "PayrollEntryPayrollCarWashOrder_carWashOrderId_idx" ON "PayrollEntryPayrollCarWashOrder"("carWashOrderId");

