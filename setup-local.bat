@echo off
setlocal enabledelayedexpansion

REM 🚀 Скрипт автоматической настройки локальной среды разработки CRM Автосервис для Windows
REM Версия: 1.0
REM Поддерживает: Windows 10/11

echo 🚀 Автоматическая настройка локальной среды разработки CRM Автосервис
echo ==================================================================
echo.

REM Проверка прав администратора
net session >nul 2>&1
if %errorLevel% == 0 (
    echo [ERROR] Не запускайте этот скрипт от имени администратора
    pause
    exit /b 1
)

REM Проверка Node.js
echo [INFO] Проверка Node.js...
node --version >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] Node.js не установлен
    echo [INFO] Скачайте и установите Node.js 18+ с https://nodejs.org/
    pause
    exit /b 1
) else (
    for /f "tokens=1 delims=." %%a in ('node --version') do set NODE_MAJOR=%%a
    set NODE_MAJOR=!NODE_MAJOR:v=!
    if !NODE_MAJOR! lss 18 (
        echo [WARNING] Установлена старая версия Node.js. Рекомендуется версия 18+
    ) else (
        echo [SUCCESS] Node.js установлен: 
        node --version
    )
)

REM Проверка PostgreSQL
echo [INFO] Проверка PostgreSQL...
psql --version >nul 2>&1
if %errorLevel% neq 0 (
    echo [ERROR] PostgreSQL не установлен
    echo [INFO] Скачайте и установите PostgreSQL 14+ с https://www.postgresql.org/download/windows/
    echo [INFO] Запомните пароль для пользователя postgres
    pause
    exit /b 1
) else (
    echo [SUCCESS] PostgreSQL установлен:
    psql --version
)

REM Генерация пароля для БД
set "chars=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"
set "password="
for /l %%i in (1,1,12) do (
    set /a "rand=!random! %% 62"
    for %%j in (!rand!) do set "password=!password!!chars:~%%j,1!"
)

echo [INFO] Настройка базы данных...
echo [INFO] Сгенерированный пароль для crm_user: %password%

REM Создание SQL скрипта для настройки БД
echo -- Создаем базу данных > setup_db.sql
echo DROP DATABASE IF EXISTS crm_autoservice; >> setup_db.sql
echo CREATE DATABASE crm_autoservice; >> setup_db.sql
echo. >> setup_db.sql
echo -- Создаем пользователя >> setup_db.sql
echo DROP USER IF EXISTS crm_user; >> setup_db.sql
echo CREATE USER crm_user WITH PASSWORD '%password%'; >> setup_db.sql
echo. >> setup_db.sql
echo -- Даем права пользователю >> setup_db.sql
echo GRANT ALL PRIVILEGES ON DATABASE crm_autoservice TO crm_user; >> setup_db.sql
echo \c crm_autoservice >> setup_db.sql
echo GRANT ALL ON SCHEMA public TO crm_user; >> setup_db.sql
echo GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO crm_user; >> setup_db.sql
echo GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO crm_user; >> setup_db.sql
echo ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO crm_user; >> setup_db.sql
echo ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO crm_user; >> setup_db.sql

echo [INFO] Выполнение SQL скрипта...
echo [INFO] Введите пароль для пользователя postgres:
psql -U postgres -f setup_db.sql
if %errorLevel% neq 0 (
    echo [ERROR] Ошибка настройки базы данных
    pause
    exit /b 1
)

REM Удаляем временный SQL файл
del setup_db.sql

echo [SUCCESS] База данных настроена

REM Генерация JWT секрета
set "jwt_chars=ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/="
set "jwt_secret="
for /l %%i in (1,1,32) do (
    set /a "rand=!random! %% 65"
    for %%j in (!rand!) do set "jwt_secret=!jwt_secret!!jwt_chars:~%%j,1!"
)

REM Создание .env файла
echo [INFO] Создание .env файла...
echo # База данных > .env
echo DATABASE_URL="postgresql://crm_user:%password%@localhost:5432/crm_autoservice" >> .env
echo. >> .env
echo # JWT секрет >> .env
echo JWT_SECRET="%jwt_secret%" >> .env
echo. >> .env
echo # Порты >> .env
echo BACKEND_PORT=3001 >> .env
echo FRONTEND_PORT=3000 >> .env
echo. >> .env
echo # Режим разработки >> .env
echo NODE_ENV=development >> .env
echo. >> .env
echo # CORS настройки для локальной разработки >> .env
echo CORS_ORIGIN="http://localhost:3000" >> .env
echo. >> .env
echo # Логирование >> .env
echo LOG_LEVEL=debug >> .env
echo. >> .env
echo # Дата создания >> .env
echo CREATED_AT="%date% %time%" >> .env

echo [SUCCESS] .env файл создан

REM Установка зависимостей
echo [INFO] Установка зависимостей...

if exist "backend" (
    echo [INFO] Устанавливаем зависимости backend...
    cd backend
    npm install
    if %errorLevel% neq 0 (
        echo [ERROR] Ошибка установки зависимостей backend
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo [SUCCESS] Зависимости backend установлены
)

if exist "frontend" (
    echo [INFO] Устанавливаем зависимости frontend...
    cd frontend
    npm install
    if %errorLevel% neq 0 (
        echo [ERROR] Ошибка установки зависимостей frontend
        cd ..
        pause
        exit /b 1
    )
    cd ..
    echo [SUCCESS] Зависимости frontend установлены
)

if exist "package.json" (
    echo [INFO] Устанавливаем корневые зависимости...
    npm install
    if %errorLevel% neq 0 (
        echo [ERROR] Ошибка установки корневых зависимостей
        pause
        exit /b 1
    )
    echo [SUCCESS] Корневые зависимости установлены
)

REM Настройка Prisma
if exist "backend\prisma\schema.prisma" (
    echo [INFO] Настройка Prisma...
    cd backend
    
    echo [INFO] Генерируем Prisma клиент...
    npx prisma generate
    if %errorLevel% neq 0 (
        echo [ERROR] Ошибка генерации Prisma клиента
        cd ..
        pause
        exit /b 1
    )
    
    echo [INFO] Применяем миграции Prisma...
    npx prisma db push
    if %errorLevel% neq 0 (
        echo [WARNING] Возможны ошибки в миграциях Prisma
    )
    
    cd ..
    echo [SUCCESS] Prisma настроен
)

REM Применение SQL миграций
if exist "database\migrations" (
    echo [INFO] Применяем SQL миграции...
    for %%f in (database\migrations\*.sql) do (
        echo [INFO] Применяем %%~nxf...
        set PGPASSWORD=%password%
        psql -U crm_user -d crm_autoservice -h localhost -f "%%f"
    )
    echo [SUCCESS] SQL миграции применены
)

REM Создание тестовых данных
echo [INFO] Создание тестовых данных...

REM Создаем seed.js файл
echo const { PrismaClient } = require('prisma/client'); > seed.js
echo const bcrypt = require('bcrypt'); >> seed.js
echo. >> seed.js
echo const prisma = new PrismaClient(); >> seed.js
echo. >> seed.js
echo async function main() { >> seed.js
echo   console.log('🌱 Создание тестовых данных...'); >> seed.js
echo. >> seed.js
echo   // Создаем администратора >> seed.js
echo   const hashedAdminPassword = await bcrypt.hash('admin123', 10); >> seed.js
echo   const admin = await prisma.user.upsert({ >> seed.js
echo     where: { email: 'admin@crm.local' }, >> seed.js
echo     update: {}, >> seed.js
echo     create: { >> seed.js
echo       name: 'Администратор', >> seed.js
echo       email: 'admin@crm.local', >> seed.js
echo       password: hashedAdminPassword, >> seed.js
echo       role: 'admin', >> seed.js
echo       position: 'Администратор', >> seed.js
echo       phone: '+7 (999) 123-45-67' >> seed.js
echo     } >> seed.js
echo   }); >> seed.js
echo. >> seed.js
echo   // Создаем клиента >> seed.js
echo   const hashedClientPassword = await bcrypt.hash('client123', 10); >> seed.js
echo   const client = await prisma.user.upsert({ >> seed.js
echo     where: { email: 'client@test.local' }, >> seed.js
echo     update: {}, >> seed.js
echo     create: { >> seed.js
echo       name: 'Тестовый Клиент', >> seed.js
echo       email: 'client@test.local', >> seed.js
echo       password: hashedClientPassword, >> seed.js
echo       role: 'client', >> seed.js
echo       phone: '+7 (999) 987-65-43', >> seed.js
echo       address: 'г. Москва, ул. Тестовая, д. 1' >> seed.js
echo     } >> seed.js
echo   }); >> seed.js
echo. >> seed.js
echo   console.log('✅ Тестовые данные созданы!'); >> seed.js
echo   console.log('👤 Администратор: admin@crm.local / admin123'); >> seed.js
echo   console.log('👤 Клиент: client@test.local / client123'); >> seed.js
echo } >> seed.js
echo. >> seed.js
echo main().catch(console.error).finally(() => prisma.$disconnect()); >> seed.js

REM Запускаем создание тестовых данных
if exist "backend" (
    cd backend
    node ..\seed.js
    cd ..
) else (
    node seed.js
)

del seed.js
echo [SUCCESS] Тестовые данные созданы

REM Создание скриптов запуска
echo [INFO] Создание скриптов запуска...

REM start-dev.bat
echo @echo off > start-dev.bat
echo echo 🚀 Запуск CRM Автосервис... >> start-dev.bat
echo. >> start-dev.bat
echo REM Проверяем PostgreSQL >> start-dev.bat
echo sc query postgresql-x64-14 ^| find "RUNNING" ^>nul >> start-dev.bat
echo if %%errorLevel%% neq 0 ( >> start-dev.bat
echo     echo ⚠️  PostgreSQL не запущен. Запускаем... >> start-dev.bat
echo     net start postgresql-x64-14 >> start-dev.bat
echo     timeout /t 3 >> start-dev.bat
echo ) >> start-dev.bat
echo. >> start-dev.bat
echo mkdir logs 2^>nul >> start-dev.bat
echo. >> start-dev.bat
echo echo 🔄 Запуск backend... >> start-dev.bat
echo cd backend >> start-dev.bat
echo start "CRM Backend" /min cmd /c "npm run dev ^> ..\logs\backend.log 2^>^&1" >> start-dev.bat
echo cd .. >> start-dev.bat
echo. >> start-dev.bat
echo timeout /t 3 >> start-dev.bat
echo. >> start-dev.bat
echo echo 🔄 Запуск frontend... >> start-dev.bat
echo cd frontend >> start-dev.bat
echo start "CRM Frontend" /min cmd /c "npm run dev ^> ..\logs\frontend.log 2^>^&1" >> start-dev.bat
echo cd .. >> start-dev.bat
echo. >> start-dev.bat
echo echo. >> start-dev.bat
echo echo 🎉 CRM Автосервис запущен! >> start-dev.bat
echo echo 📱 Frontend: http://localhost:3000 >> start-dev.bat
echo echo 🔧 Backend API: http://localhost:3001 >> start-dev.bat
echo echo. >> start-dev.bat
echo echo 📋 Учетные записи для входа: >> start-dev.bat
echo echo    👑 Администратор: admin@crm.local / admin123 >> start-dev.bat
echo echo    👤 Клиент: client@test.local / client123 >> start-dev.bat
echo echo. >> start-dev.bat
echo pause >> start-dev.bat

REM stop-dev.bat
echo @echo off > stop-dev.bat
echo echo 🛑 Остановка CRM Автосервис... >> stop-dev.bat
echo taskkill /f /im node.exe 2^>nul >> stop-dev.bat
echo echo ✅ Все Node.js процессы остановлены >> stop-dev.bat
echo pause >> stop-dev.bat

echo [SUCCESS] Скрипты запуска созданы

echo.
echo 🎉 Настройка завершена успешно!
echo ================================
echo.
echo 📋 Что дальше:
echo 1. Запустите проект: start-dev.bat
echo 2. Откройте браузер: http://localhost:3000
echo 3. Войдите как администратор: admin@crm.local / admin123
echo.
echo 🛠️  Полезные команды:
echo    start-dev.bat     - Запуск в режиме разработки
echo    stop-dev.bat      - Остановка сервисов
echo.
echo 📖 Подробная документация: LOCAL_DEVELOPMENT_SETUP.md
echo.
echo [SUCCESS] Удачной разработки! 🚀

pause
