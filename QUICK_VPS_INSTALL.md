# ⚡ Быстрая установка на VPS (5 минут)

## 🚀 Быстрый старт

### 1. Подключитесь к серверу

```bash
ssh root@your-server-ip
```

### 2. Загрузите проект

```bash
# Вариант A: Через Git
cd /opt
git clone <your-repo-url> arxant-crm
cd arxant-crm

# Вариант B: Через архив
# (загрузите архив на сервер, затем:)
cd /opt
tar -xzf arxant-crm.tar.gz -C arxant-crm
cd arxant-crm
```

### 3. Запустите установку

```bash
chmod +x install.sh
sudo ./install.sh
```

### 4. Ответьте на вопросы

- **Доменное имя**: `your-domain.com`
- **Установить PostgreSQL?**: `y` ✅ (обязательно для синхронизации!)
- **Пароль БД**: придумайте надежный пароль
- Остальное - по умолчанию (нажимайте Enter)

### 5. Готово! 🎉

Сайт будет доступен по адресу: `http://your-domain.com`

Данные автоматически синхронизируются между устройствами!

## ✅ Проверка

```bash
# Проверка backend
curl http://localhost:3001/health

# Проверка PM2
pm2 status

# Проверка сайта
curl http://localhost
```

## 📖 Подробная инструкция

См. `VPS_INSTALLATION_GUIDE.md` для полной документации.

## ⚠️ Важно

После установки **обязательно** измените `DISABLE_AUTH=false` в production:

```bash
nano /var/www/arxant-crm/backend/.env
# Измените: DISABLE_AUTH=false
pm2 restart arxant-crm-backend
```

