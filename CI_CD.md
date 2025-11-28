# 🚀 CI/CD Конфигурация

## 📋 Обзор

Настроена полная система CI/CD для автоматической сборки, тестирования и развертывания приложения.

## 🔧 Компоненты

### 1. GitHub Actions Workflows

#### CI Pipeline (`.github/workflows/ci.yml`)
- **Триггеры**: Push и Pull Request в `main`, `develop`, `master`
- **Задачи**:
  - Линтинг фронтенда и бэкенда
  - Запуск тестов
  - Проверка типов TypeScript
  - Сборка приложения
- **Сервисы**: PostgreSQL, Redis

#### CD Pipeline (`.github/workflows/cd.yml`)
- **Триггеры**: Push в `main`/`master` или теги `v*`
- **Задачи**:
  - Сборка production версий
  - Создание deployment пакета
  - Деплой через SSH (опционально)
  - Сборка Docker образов

#### Release Pipeline (`.github/workflows/release.yml`)
- **Триггеры**: Теги `v*.*.*`
- **Задачи**:
  - Генерация changelog
  - Создание GitHub Release

### 2. Docker Конфигурация

#### Frontend (`Dockerfile.frontend`)
- Multi-stage build
- Nginx для production
- Оптимизированный размер образа

#### Backend (`backend/Dockerfile`)
- Multi-stage build
- Production зависимости
- Health checks
- Безопасность (non-root user)

#### Docker Compose (`docker-compose.yml`)
- PostgreSQL
- Redis
- Backend API
- Frontend (Nginx)
- Health checks для всех сервисов
- Volumes для данных

### 3. Скрипты Деплоя

#### `scripts/deploy.sh`
- Автоматический деплой на сервер
- Создание бэкапов
- Применение миграций
- Перезапуск сервисов
- Проверка здоровья

#### `scripts/rollback.sh`
- Откат к предыдущей версии
- Восстановление из бэкапа

## 🚀 Быстрый Старт

### Локальная разработка с Docker

```bash
# Запуск всех сервисов
docker-compose up -d

# Просмотр логов
docker-compose logs -f

# Остановка
docker-compose down

# Остановка с удалением volumes
docker-compose down -v
```

### Сборка Docker образов

```bash
# Frontend
docker build -f Dockerfile.frontend -t arxant-crm-frontend .

# Backend
cd backend
docker build -t arxant-crm-backend .
```

### Ручной деплой

```bash
# На сервере
sudo ./scripts/deploy.sh production

# Откат
sudo ./scripts/rollback.sh backup_20240101_120000.tar.gz
```

## ⚙️ Настройка GitHub Actions

### Необходимые Secrets

В настройках репозитория GitHub (`Settings > Secrets and variables > Actions`) добавьте:

#### Для SSH деплоя:
- `DEPLOY_SSH_HOST` - IP адрес сервера
- `DEPLOY_SSH_USER` - пользователь SSH
- `DEPLOY_SSH_KEY` - приватный SSH ключ
- `DEPLOY_SSH_PORT` - порт SSH (по умолчанию 22)

#### Для Docker Hub:
- `DOCKER_USERNAME` - имя пользователя Docker Hub
- `DOCKER_PASSWORD` - токен доступа Docker Hub

#### Для сборки:
- `VITE_API_URL` - URL API для фронтенда (опционально)

### Переменные окружения

Можно добавить в `Settings > Secrets and variables > Actions > Variables`:
- `NODE_ENV=production`
- `DATABASE_URL` (для тестов)
- `REDIS_URL` (для тестов)

## 📦 Структура Deployment

```
deploy/
├── frontend/          # Собранный фронтенд
├── backend/           # Собранный бэкенд
│   ├── dist/          # Скомпилированный TypeScript
│   └── prisma/        # Prisma схемы
├── database/          # SQL миграции
└── install.sh         # Скрипт установки
```

## 🔄 Процесс CI/CD

### 1. Разработка
```bash
git checkout -b feature/new-feature
# ... разработка ...
git push origin feature/new-feature
```

### 2. Pull Request
- Автоматически запускается CI pipeline
- Проверка кода, тесты, сборка
- После успешной проверки - merge

### 3. Деплой в Production
```bash
git checkout main
git merge feature/new-feature
git push origin main
# Автоматически запускается CD pipeline
```

### 4. Релиз
```bash
git tag -a v1.0.0 -m "Release version 1.0.0"
git push origin v1.0.0
# Автоматически создается GitHub Release
```

## 🐳 Docker Compose Переменные

Создайте `.env` файл:

```env
# Database
POSTGRES_USER=postgres
POSTGRES_PASSWORD=your_secure_password
POSTGRES_DB=arxant_crm

# Backend
NODE_ENV=production
JWT_SECRET=your_jwt_secret_key
DATABASE_URL=postgresql://postgres:your_secure_password@postgres:5432/arxant_crm
REDIS_URL=redis://redis:6379

# Frontend
VITE_API_URL=http://localhost:3001/api
```

## 🏥 Health Checks

Все сервисы имеют health checks:

- **Backend**: `http://localhost:3001/health`
- **Frontend**: `http://localhost/health`
- **PostgreSQL**: `pg_isready`
- **Redis**: `redis-cli ping`

## 📊 Мониторинг

### GitHub Actions
- Просмотр статуса: `Actions` вкладка в GitHub
- Логи выполнения каждого шага
- Уведомления о статусе

### Docker
```bash
# Статус контейнеров
docker-compose ps

# Логи
docker-compose logs backend
docker-compose logs frontend

# Использование ресурсов
docker stats
```

## 🔒 Безопасность

### Рекомендации:
1. **Secrets**: Никогда не коммитьте секреты в репозиторий
2. **SSH ключи**: Используйте отдельные ключи для деплоя
3. **Docker**: Используйте non-root пользователей
4. **Переменные окружения**: Храните в GitHub Secrets
5. **Бэкапы**: Регулярно создавайте бэкапы перед деплоем

## 🛠️ Troubleshooting

### CI/CD не запускается
- Проверьте наличие файлов `.github/workflows/*.yml`
- Убедитесь, что ветка соответствует триггерам
- Проверьте права доступа к репозиторию

### Docker build падает
- Проверьте `.dockerignore` файлы
- Убедитесь, что все зависимости установлены
- Проверьте логи: `docker-compose logs`

### Деплой не работает
- Проверьте SSH подключение
- Убедитесь, что все secrets настроены
- Проверьте права на сервере
- Смотрите логи в GitHub Actions

## 📚 Дополнительные Ресурсы

- [GitHub Actions Documentation](https://docs.github.com/en/actions)
- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)

