# 🔧 Руководство по исправлению проблем с авторизацией и регистрацией

## 🚨 СРОЧНОЕ ИСПРАВЛЕНИЕ

Если после установки проекта не работает авторизация и регистрация, выполните следующие шаги:

### Шаг 1: Запустите скрипт автоматического исправления

```bash
cd /var/www/arxant-crm/backend
sudo chmod +x fix-auth.sh
sudo ./fix-auth.sh
```

Скрипт автоматически:
- ✅ Проверит конфигурацию окружения (.env)
- ✅ Проверит подключение к базе данных
- ✅ Создаст отсутствующие таблицы
- ✅ Проверит структуру таблицы User
- ✅ Установит отсутствующие зависимости
- ✅ Сгенерирует Prisma клиент
- ✅ Соберет проект

### Шаг 2: Проверьте конфигурацию .env

Убедитесь, что в файле `backend/.env` присутствуют все необходимые переменные:

```env
# База данных
DATABASE_URL="postgresql://user:password@localhost:5432/dbname?schema=public"

# JWT секрет (обязательно!)
JWT_SECRET="your-very-long-secret-key-min-32-chars"

# Порт сервера
PORT=3001

# CORS (один из вариантов)
CORS_ORIGIN="https://your-domain.com"
# ИЛИ
FRONTEND_URL="https://your-domain.com"

# Окружение
NODE_ENV=production
```

### Шаг 3: Проверьте подключение к базе данных

```bash
cd /var/www/arxant-crm/backend
npx prisma db pull
```

Если команда выполняется без ошибок, подключение работает.

### Шаг 4: Убедитесь, что таблица User существует

```bash
cd /var/www/arxant-crm/backend
npx prisma db push --accept-data-loss
npx prisma generate
```

### Шаг 5: Перезапустите backend

```bash
sudo systemctl restart arxant-crm-backend
sudo systemctl status arxant-crm-backend
```

### Шаг 6: Проверьте health endpoint

```bash
curl http://localhost:3001/health
```

Должен вернуть:
```json
{
  "status": "ok",
  "timestamp": "...",
  "database": "connected"
}
```

## 🔍 Диагностика проблем

### Проблема 1: "Ошибка подключения к базе данных"

**Причина:** Неправильный DATABASE_URL или БД недоступна

**Решение:**
1. Проверьте DATABASE_URL в `.env`
2. Убедитесь, что PostgreSQL запущен: `sudo systemctl status postgresql`
3. Проверьте подключение: `psql -U user -d dbname -h localhost`

### Проблема 2: "Таблица User не найдена"

**Причина:** Миграции не применены

**Решение:**
```bash
cd /var/www/arxant-crm/backend
npx prisma db push --accept-data-loss
npx prisma generate
npm run build
sudo systemctl restart arxant-crm-backend
```

### Проблема 3: "CORS ошибка"

**Причина:** Неправильная настройка CORS

**Решение:**
1. Добавьте в `backend/.env`:
   ```env
   CORS_ORIGIN="https://your-domain.com"
   ```
2. Перезапустите backend:
   ```bash
   sudo systemctl restart arxant-crm-backend
   ```

### Проблема 4: "Пароль не проходит валидацию"

**Причина:** Несоответствие требований к паролю

**Требования к паролю:**
- Минимум 8 символов
- Хотя бы одна заглавная буква (A-Z, А-Я)
- Хотя бы одна строчная буква (a-z, а-я)
- Хотя бы одна цифра (0-9)

**Примеры правильных паролей:**
- `Password123`
- `МойПароль2024`
- `SecurePass1`

### Проблема 5: "JWT_SECRET не найден"

**Причина:** Отсутствует JWT_SECRET в .env

**Решение:**
```bash
cd /var/www/arxant-crm/backend
echo "JWT_SECRET=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-64)" >> .env
sudo systemctl restart arxant-crm-backend
```

### Проблема 6: "Ошибка 500 при авторизации"

**Причина:** Проблемы с зависимостями или сборкой

**Решение:**
```bash
cd /var/www/arxant-crm/backend
npm install
npm run build
sudo systemctl restart arxant-crm-backend
# Проверьте логи
sudo journalctl -u arxant-crm-backend -n 50
```

## 📋 Чек-лист исправления

- [ ] Запущен скрипт `fix-auth.sh`
- [ ] Проверен файл `.env` (DATABASE_URL, JWT_SECRET, CORS_ORIGIN)
- [ ] Проверено подключение к БД (`npx prisma db pull`)
- [ ] Создана/проверена таблица User (`npx prisma db push`)
- [ ] Установлены все зависимости (`npm install`)
- [ ] Сгенерирован Prisma клиент (`npx prisma generate`)
- [ ] Проект собран (`npm run build`)
- [ ] Backend перезапущен (`sudo systemctl restart arxant-crm-backend`)
- [ ] Health endpoint отвечает (`curl http://localhost:3001/health`)
- [ ] Проверена авторизация через API

## 🔐 Требования к паролю (важно!)

После обновления валидация пароля на клиенте и сервере синхронизирована:

**Минимум:**
- 8 символов
- 1 заглавная буква
- 1 строчная буква
- 1 цифра

**Рекомендуется:**
- 12+ символов
- Специальные символы (опционально)

## 📞 Дополнительная помощь

Если проблемы остались:

1. **Проверьте логи backend:**
   ```bash
   sudo journalctl -u arxant-crm-backend -f
   ```

2. **Проверьте логи Nginx:**
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

3. **Проверьте подключение к БД вручную:**
   ```bash
   cd /var/www/arxant-crm/backend
   npx prisma studio
   ```

4. **Проверьте API напрямую:**
   ```bash
   curl -X POST http://localhost:3001/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"email":"test@example.com","password":"Test1234"}'
   ```

## ✅ После исправления

После выполнения всех шагов авторизация и регистрация должны работать корректно.

**Проверка:**
1. Откройте сайт в браузере
2. Попробуйте зарегистрироваться с паролем, соответствующим требованиям
3. Попробуйте авторизоваться

---

**Версия:** 1.0.0  
**Дата:** 2025-01-29  
**Статус:** Production-ready

