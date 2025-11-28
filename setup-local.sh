#!/bin/bash

# 🚀 Скрипт автоматической настройки локальной среды разработки CRM Автосервис
# Версия: 1.0
# Поддерживает: macOS, Linux (Ubuntu/Debian)

set -e

# Цвета для вывода
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Функции для логирования
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Проверка операционной системы
detect_os() {
    if [[ "$OSTYPE" == "darwin"* ]]; then
        OS="macos"
        log_info "Обнаружена macOS"
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if command -v apt-get &> /dev/null; then
            OS="ubuntu"
            log_info "Обнаружена Ubuntu/Debian"
        else
            log_error "Поддерживается только Ubuntu/Debian для Linux"
            exit 1
        fi
    else
        log_error "Неподдерживаемая операционная система: $OSTYPE"
        log_info "Используйте Windows Subsystem for Linux (WSL) для Windows"
        exit 1
    fi
}

# Проверка и установка Node.js
install_nodejs() {
    log_info "Проверка Node.js..."
    
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_VERSION" -ge 18 ]; then
            log_success "Node.js уже установлен: $(node --version)"
            return
        else
            log_warning "Установлена старая версия Node.js: $(node --version)"
        fi
    fi
    
    log_info "Устанавливаем Node.js 18..."
    
    if [ "$OS" = "macos" ]; then
        if ! command -v brew &> /dev/null; then
            log_info "Устанавливаем Homebrew..."
            /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
        fi
        brew install node@18
        brew link node@18 --force
    elif [ "$OS" = "ubuntu" ]; then
        curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
        sudo apt-get install -y nodejs
    fi
    
    log_success "Node.js установлен: $(node --version)"
}

# Проверка и установка PostgreSQL
install_postgresql() {
    log_info "Проверка PostgreSQL..."
    
    if command -v psql &> /dev/null; then
        log_success "PostgreSQL уже установлен"
        return
    fi
    
    log_info "Устанавливаем PostgreSQL..."
    
    if [ "$OS" = "macos" ]; then
        brew install postgresql@14
        brew services start postgresql@14
        
        # Создаем пользователя postgres если его нет
        if ! psql postgres -c '\du' | grep -q postgres; then
            createuser -s postgres
        fi
    elif [ "$OS" = "ubuntu" ]; then
        sudo apt update
        sudo apt install -y postgresql postgresql-contrib
        sudo systemctl start postgresql
        sudo systemctl enable postgresql
    fi
    
    log_success "PostgreSQL установлен"
}

# Настройка базы данных
setup_database() {
    log_info "Настройка базы данных..."
    
    # Генерируем случайный пароль
    DB_PASSWORD=$(openssl rand -base64 12 | tr -d "=+/" | cut -c1-12)
    
    # Создаем базу данных и пользователя
    if [ "$OS" = "macos" ]; then
        PSQL_CMD="psql postgres"
    elif [ "$OS" = "ubuntu" ]; then
        PSQL_CMD="sudo -u postgres psql"
    fi
    
    $PSQL_CMD << EOF
-- Создаем базу данных
DROP DATABASE IF EXISTS crm_autoservice;
CREATE DATABASE crm_autoservice;

-- Создаем пользователя
DROP USER IF EXISTS crm_user;
CREATE USER crm_user WITH PASSWORD '$DB_PASSWORD';

-- Даем права пользователю
GRANT ALL PRIVILEGES ON DATABASE crm_autoservice TO crm_user;
\c crm_autoservice
GRANT ALL ON SCHEMA public TO crm_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO crm_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO crm_user;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO crm_user;
EOF
    
    # Сохраняем пароль в переменную для .env файла
    echo "$DB_PASSWORD" > .db_password_temp
    
    log_success "База данных настроена. Пароль: $DB_PASSWORD"
}

# Создание .env файла
create_env_file() {
    log_info "Создание .env файла..."
    
    DB_PASSWORD=$(cat .db_password_temp)
    JWT_SECRET=$(openssl rand -base64 32)
    
    cat > .env << EOF
# База данных
DATABASE_URL="postgresql://crm_user:${DB_PASSWORD}@localhost:5432/crm_autoservice"

# JWT секрет
JWT_SECRET="${JWT_SECRET}"

# Порты
BACKEND_PORT=3001
FRONTEND_PORT=3000

# Режим разработки
NODE_ENV=development

# CORS настройки для локальной разработки
CORS_ORIGIN="http://localhost:3000"

# Логирование
LOG_LEVEL=debug

# Дата создания
CREATED_AT="$(date)"
EOF
    
    # Удаляем временный файл с паролем
    rm -f .db_password_temp
    
    log_success ".env файл создан"
}

# Установка зависимостей
install_dependencies() {
    log_info "Установка зависимостей..."
    
    # Backend
    if [ -d "backend" ]; then
        log_info "Устанавливаем зависимости backend..."
        cd backend
        npm install
        cd ..
        log_success "Зависимости backend установлены"
    fi
    
    # Frontend
    if [ -d "frontend" ]; then
        log_info "Устанавливаем зависимости frontend..."
        cd frontend
        npm install
        cd ..
        log_success "Зависимости frontend установлены"
    fi
    
    # Корневые зависимости (если есть)
    if [ -f "package.json" ]; then
        log_info "Устанавливаем корневые зависимости..."
        npm install
        log_success "Корневые зависимости установлены"
    fi
}

# Настройка Prisma и миграций
setup_prisma() {
    log_info "Настройка Prisma..."
    
    if [ -d "backend" ]; then
        cd backend
        
        # Генерируем Prisma клиент
        if [ -f "prisma/schema.prisma" ]; then
            log_info "Генерируем Prisma клиент..."
            npx prisma generate
            
            log_info "Применяем миграции Prisma..."
            npx prisma db push
            
            log_success "Prisma настроен"
        fi
        
        cd ..
    fi
    
    # Применяем SQL миграции если есть
    if [ -d "database/migrations" ]; then
        log_info "Применяем SQL миграции..."
        
        DB_PASSWORD=$(grep "DATABASE_URL" .env | cut -d':' -f3 | cut -d'@' -f1)
        
        for migration in database/migrations/*.sql; do
            if [ -f "$migration" ]; then
                log_info "Применяем $(basename "$migration")..."
                PGPASSWORD="$DB_PASSWORD" psql -U crm_user -d crm_autoservice -h localhost -f "$migration" || log_warning "Ошибка в миграции $(basename "$migration")"
            fi
        done
        
        log_success "SQL миграции применены"
    fi
}

# Создание тестовых данных
create_seed_data() {
    log_info "Создание тестовых данных..."
    
    cat > seed.js << 'EOF'
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Создание тестовых данных...');

  // Создаем администратора
  const hashedAdminPassword = await bcrypt.hash('admin123', 10);
  
  const admin = await prisma.user.upsert({
    where: { email: 'admin@crm.local' },
    update: {},
    create: {
      name: 'Администратор',
      email: 'admin@crm.local',
      password: hashedAdminPassword,
      role: 'admin',
      position: 'Администратор',
      phone: '+7 (999) 123-45-67'
    }
  });

  // Создаем сотрудника
  const hashedEmployeePassword = await bcrypt.hash('employee123', 10);
  
  const employee = await prisma.user.upsert({
    where: { email: 'employee@crm.local' },
    update: {},
    create: {
      name: 'Мастер Иван',
      email: 'employee@crm.local',
      password: hashedEmployeePassword,
      role: 'employee',
      position: 'Мастер',
      phone: '+7 (999) 234-56-78'
    }
  });

  // Создаем тестового клиента
  const hashedClientPassword = await bcrypt.hash('client123', 10);
  
  const client = await prisma.user.upsert({
    where: { email: 'client@test.local' },
    update: {},
    create: {
      name: 'Петров Петр Петрович',
      email: 'client@test.local',
      password: hashedClientPassword,
      role: 'client',
      phone: '+7 (999) 987-65-43',
      address: 'г. Москва, ул. Тестовая, д. 1, кв. 10'
    }
  });

  // Создаем тестовые автомобили
  const vehicles = await Promise.all([
    prisma.vehicle.upsert({
      where: { licensePlate: 'А123БВ777' },
      update: {},
      create: {
        clientId: client.id,
        brand: 'Toyota',
        model: 'Camry',
        year: 2020,
        licensePlate: 'А123БВ777',
        vin: '1HGBH41JXMN109186',
        engineNumber: 'TEST123456',
        bodyNumber: 'BODY123456',
        color: 'Белый'
      }
    }),
    prisma.vehicle.upsert({
      where: { licensePlate: 'В456ГД999' },
      update: {},
      create: {
        clientId: client.id,
        brand: 'BMW',
        model: 'X5',
        year: 2019,
        licensePlate: 'В456ГД999',
        vin: '2HGBH41JXMN109187',
        engineNumber: 'BMW123456',
        bodyNumber: 'BMWBODY123',
        color: 'Черный'
      }
    })
  ]);

  // Создаем тестовые услуги
  const services = await Promise.all([
    prisma.service.upsert({
      where: { code: 'OIL_CHANGE' },
      update: {},
      create: {
        name: 'Замена масла',
        code: 'OIL_CHANGE',
        description: 'Замена моторного масла и фильтра',
        price: 2500,
        standardHours: 1
      }
    }),
    prisma.service.upsert({
      where: { code: 'ENGINE_DIAG' },
      update: {},
      create: {
        name: 'Диагностика двигателя',
        code: 'ENGINE_DIAG',
        description: 'Компьютерная диагностика двигателя',
        price: 1500,
        standardHours: 0.5
      }
    }),
    prisma.service.upsert({
      where: { code: 'BRAKE_CHECK' },
      update: {},
      create: {
        name: 'Проверка тормозов',
        code: 'BRAKE_CHECK',
        description: 'Диагностика тормозной системы',
        price: 1200,
        standardHours: 0.75
      }
    })
  ]);

  // Создаем тестовые запчасти
  const parts = await Promise.all([
    prisma.inventoryItem.upsert({
      where: { code: 'OIL_5W30' },
      update: {},
      create: {
        name: 'Масло моторное 5W-30',
        code: 'OIL_5W30',
        description: 'Синтетическое моторное масло',
        quantity: 50,
        price: 800,
        supplier: 'Тест Поставщик'
      }
    }),
    prisma.inventoryItem.upsert({
      where: { code: 'OIL_FILTER' },
      update: {},
      create: {
        name: 'Фильтр масляный',
        code: 'OIL_FILTER',
        description: 'Масляный фильтр для Toyota',
        quantity: 25,
        price: 350,
        supplier: 'Тест Поставщик'
      }
    }),
    prisma.inventoryItem.upsert({
      where: { code: 'BRAKE_PADS' },
      update: {},
      create: {
        name: 'Колодки тормозные',
        code: 'BRAKE_PADS',
        description: 'Передние тормозные колодки',
        quantity: 15,
        price: 1200,
        supplier: 'Тест Поставщик'
      }
    })
  ]);

  console.log('✅ Тестовые данные созданы успешно!');
  console.log('');
  console.log('👤 Учетные записи:');
  console.log('   Администратор: admin@crm.local / admin123');
  console.log('   Сотрудник: employee@crm.local / employee123');
  console.log('   Клиент: client@test.local / client123');
  console.log('');
  console.log('🚗 Автомобили:', vehicles.length);
  console.log('🔧 Услуги:', services.length);
  console.log('📦 Запчасти:', parts.length);
  console.log('');
  console.log('🌐 Откройте http://localhost:3000 для доступа к системе');
}

main()
  .catch((e) => {
    console.error('❌ Ошибка создания тестовых данных:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
EOF
    
    # Запускаем создание тестовых данных
    if [ -d "backend" ]; then
        cd backend
        node ../seed.js
        cd ..
    else
        node seed.js
    fi
    
    # Удаляем временный файл
    rm -f seed.js
    
    log_success "Тестовые данные созданы"
}

# Создание скриптов запуска
create_run_scripts() {
    log_info "Создание скриптов запуска..."
    
    # Скрипт запуска всего проекта
    cat > start-dev.sh << 'EOF'
#!/bin/bash

# Скрипт запуска CRM Автосервис в режиме разработки

echo "🚀 Запуск CRM Автосервис..."

# Проверяем, что PostgreSQL запущен
if ! pgrep -x "postgres" > /dev/null; then
    echo "⚠️  PostgreSQL не запущен. Запускаем..."
    if [[ "$OSTYPE" == "darwin"* ]]; then
        brew services start postgresql@14
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        sudo systemctl start postgresql
    fi
    sleep 2
fi

# Функция для запуска в фоне с логированием
run_service() {
    local service_name=$1
    local directory=$2
    local command=$3
    
    echo "🔄 Запуск $service_name..."
    cd "$directory"
    $command > "../logs/${service_name}.log" 2>&1 &
    echo $! > "../logs/${service_name}.pid"
    cd ..
    echo "✅ $service_name запущен (PID: $(cat "logs/${service_name}.pid"))"
}

# Создаем папку для логов
mkdir -p logs

# Запускаем backend
if [ -d "backend" ]; then
    run_service "backend" "backend" "npm run dev"
else
    echo "❌ Папка backend не найдена"
    exit 1
fi

# Ждем запуска backend
sleep 3

# Запускаем frontend
if [ -d "frontend" ]; then
    run_service "frontend" "frontend" "npm run dev"
else
    echo "❌ Папка frontend не найдена"
    exit 1
fi

echo ""
echo "🎉 CRM Автосервис запущен!"
echo "📱 Frontend: http://localhost:3000"
echo "🔧 Backend API: http://localhost:3001"
echo "🗄️  Prisma Studio: npx prisma studio (в папке backend)"
echo ""
echo "📋 Учетные записи для входа:"
echo "   👑 Администратор: admin@crm.local / admin123"
echo "   👷 Сотрудник: employee@crm.local / employee123"
echo "   👤 Клиент: client@test.local / client123"
echo ""
echo "🛑 Для остановки используйте: ./stop-dev.sh"
EOF

    # Скрипт остановки
    cat > stop-dev.sh << 'EOF'
#!/bin/bash

echo "🛑 Остановка CRM Автосервис..."

# Останавливаем сервисы по PID
for service in backend frontend; do
    if [ -f "logs/${service}.pid" ]; then
        pid=$(cat "logs/${service}.pid")
        if kill -0 "$pid" 2>/dev/null; then
            echo "🔄 Остановка $service (PID: $pid)..."
            kill "$pid"
            rm -f "logs/${service}.pid"
            echo "✅ $service остановлен"
        else
            echo "⚠️  $service уже остановлен"
            rm -f "logs/${service}.pid"
        fi
    fi
done

echo "✅ CRM Автосервис остановлен"
EOF

    # Делаем скрипты исполняемыми
    chmod +x start-dev.sh stop-dev.sh
    
    log_success "Скрипты запуска созданы"
}

# Главная функция
main() {
    echo "🚀 Автоматическая настройка локальной среды разработки CRM Автосервис"
    echo "=================================================================="
    echo ""
    
    # Проверяем права
    if [ "$EUID" -eq 0 ]; then
        log_error "Не запускайте этот скрипт от имени root"
        exit 1
    fi
    
    # Определяем ОС
    detect_os
    
    # Устанавливаем компоненты
    install_nodejs
    install_postgresql
    
    # Настраиваем проект
    setup_database
    create_env_file
    install_dependencies
    setup_prisma
    create_seed_data
    create_run_scripts
    
    echo ""
    echo "🎉 Настройка завершена успешно!"
    echo "================================"
    echo ""
    echo "📋 Что дальше:"
    echo "1. Запустите проект: ./start-dev.sh"
    echo "2. Откройте браузер: http://localhost:3000"
    echo "3. Войдите как администратор: admin@crm.local / admin123"
    echo ""
    echo "🛠️  Полезные команды:"
    echo "   ./start-dev.sh    - Запуск в режиме разработки"
    echo "   ./stop-dev.sh     - Остановка сервисов"
    echo "   cd backend && npx prisma studio - Просмотр БД"
    echo ""
    echo "📖 Подробная документация: LOCAL_DEVELOPMENT_SETUP.md"
    echo ""
    log_success "Удачной разработки! 🚀"
}

# Запускаем главную функцию
main "$@"
