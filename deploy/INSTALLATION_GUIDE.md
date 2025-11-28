# 📦 Руководство по установке CRM Автосервис на VPS

## 📋 Содержание

1. [Требования](#требования)
2. [Быстрая установка](#быстрая-установка)
3. [Ручная установка](#ручная-установка)
4. [Настройка](#настройка)
5. [Обслуживание](#обслуживание)
6. [Устранение неполадок](#устранение-неполадок)

## 🔧 Требования

### Минимальные требования к серверу:
- **ОС**: Ubuntu 20.04+ / Debian 11+ / CentOS 8+ / RHEL 8+
- **RAM**: 1 GB (рекомендуется 2 GB)
- **CPU**: 1 ядро (рекомендуется 2 ядра)
- **Диск**: 10 GB свободного места
- **Сеть**: Статический IP-адрес или доменное имя

### Программное обеспечение:
- Node.js 18+ и npm
- Nginx
- PM2 (менеджер процессов)
- Git (опционально)

## 🚀 Быстрая установка

### Шаг 1: Подготовка сервера

Подключитесь к вашему VPS по SSH:

```bash
ssh root@your-server-ip
```

### Шаг 2: Загрузка скрипта установки

```bash
# Скачайте проект или скопируйте файлы на сервер
# Если используете git:
git clone <your-repository-url> /opt/crm-autoservice

# Или загрузите файлы через scp/sftp
```

### Шаг 3: Запуск автоматической установки

```bash
cd /opt/crm-autoservice
chmod +x deploy/vps-install.sh
sudo ./deploy/vps-install.sh
```

Скрипт автоматически:
- ✅ Обновит систему
- ✅ Установит Node.js, Nginx, PM2
- ✅ Создаст пользователя для приложения
- ✅ Установит зависимости
- ✅ Соберет проект
- ✅ Настроит Nginx
- ✅ Запустит приложение

### Шаг 4: Настройка переменных окружения

Отредактируйте файл `.env.production`:

```bash
nano /opt/crm-autoservice/.env.production
```

Укажите ваш API ключ Gemini:

```env
VITE_GEMINI_API_KEY=your_actual_api_key_here
```

Перезапустите приложение:

```bash
sudo -u crm-app pm2 restart crm-autoservice
```

## 📝 Ручная установка

Если автоматический скрипт не подходит, выполните установку вручную:

### 1. Обновление системы

```bash
# Ubuntu/Debian
sudo apt-get update
sudo apt-get upgrade -y
sudo apt-get install -y curl wget git build-essential

# CentOS/RHEL
sudo yum update -y
sudo yum install -y curl wget git gcc gcc-c++ make
```

### 2. Установка Node.js

```bash
# Ubuntu/Debian
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# CentOS/RHEL
curl -fsSL https://rpm.nodesource.com/setup_20.x | sudo bash -
sudo yum install -y nodejs

# Проверка
node -v  # Должно быть v20.x.x
npm -v
```

### 3. Установка Nginx

```bash
# Ubuntu/Debian
sudo apt-get install -y nginx

# CentOS/RHEL
sudo yum install -y nginx

# Запуск и автозапуск
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 4. Установка PM2

```bash
sudo npm install -g pm2
pm2 startup systemd -u $USER --hp $HOME
```

### 5. Создание пользователя приложения

```bash
sudo useradd -m -s /bin/bash crm-app
```

### 6. Копирование проекта

```bash
sudo mkdir -p /opt/crm-autoservice
sudo chown crm-app:crm-app /opt/crm-autoservice

# Копируйте файлы проекта в /opt/crm-autoservice
# или используйте git clone
sudo -u crm-app git clone <repository-url> /opt/crm-autoservice
```

### 7. Установка зависимостей и сборка

```bash
cd /opt/crm-autoservice
sudo -u crm-app npm install
sudo -u crm-app npm run build
```

### 8. Настройка переменных окружения

```bash
sudo -u crm-app nano /opt/crm-autoservice/.env.production
```

Добавьте:

```env
NODE_ENV=production
PORT=3000
HOST=0.0.0.0
VITE_GEMINI_API_KEY=your_api_key_here
```

### 9. Настройка PM2

Создайте файл `ecosystem.config.cjs` (используем расширение .cjs, т.к. package.json содержит "type": "module"):

```javascript
module.exports = {
  apps: [{
    name: 'crm-autoservice',
    script: 'node_modules/vite/bin/vite.js',
    args: 'preview --host 0.0.0.0 --port 3000',
    cwd: '/opt/crm-autoservice',
    instances: 1,
    exec_mode: 'fork',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: '/var/log/crm-autoservice/error.log',
    out_file: '/var/log/crm-autoservice/out.log',
    autorestart: true,
    watch: false,
    max_memory_restart: '1G'
  }]
};
```

Создайте директорию для логов:

```bash
sudo mkdir -p /var/log/crm-autoservice
sudo chown crm-app:crm-app /var/log/crm-autoservice
```

### 10. Настройка Nginx

Создайте конфигурацию `/etc/nginx/sites-available/crm-autoservice`:

```nginx
server {
    listen 80;
    server_name your-domain.com www.your-domain.com;
    
    access_log /var/log/nginx/crm-autoservice-access.log;
    error_log /var/log/nginx/crm-autoservice-error.log;
    
    client_max_body_size 50M;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }
}
```

Активируйте конфигурацию:

```bash
sudo ln -s /etc/nginx/sites-available/crm-autoservice /etc/nginx/sites-enabled/
sudo rm /etc/nginx/sites-enabled/default  # Удалить дефолтную конфигурацию
sudo nginx -t  # Проверка конфигурации
sudo systemctl reload nginx
```

### 11. Запуск приложения

```bash
cd /opt/crm-autoservice
sudo -u crm-app pm2 start ecosystem.config.cjs
sudo -u crm-app pm2 save
```

### 12. Настройка Firewall

```bash
# UFW (Ubuntu/Debian)
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable

# Firewalld (CentOS/RHEL)
sudo firewall-cmd --permanent --add-service=ssh
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 🔐 Настройка SSL (Let's Encrypt)

### Установка Certbot

```bash
# Ubuntu/Debian
sudo apt-get install -y certbot python3-certbot-nginx

# CentOS/RHEL
sudo yum install -y certbot python3-certbot-nginx
```

### Получение сертификата

```bash
sudo certbot --nginx -d your-domain.com -d www.your-domain.com
```

### Автоматическое обновление

```bash
sudo systemctl enable certbot.timer
```

## 🛠️ Обслуживание

### Просмотр статуса приложения

```bash
sudo -u crm-app pm2 status
```

### Просмотр логов

```bash
# Логи приложения
sudo -u crm-app pm2 logs crm-autoservice

# Логи Nginx
sudo tail -f /var/log/nginx/crm-autoservice-access.log
sudo tail -f /var/log/nginx/crm-autoservice-error.log
```

### Перезапуск приложения

```bash
sudo -u crm-app pm2 restart crm-autoservice
```

### Остановка приложения

```bash
sudo -u crm-app pm2 stop crm-autoservice
```

### Обновление приложения

```bash
cd /opt/crm-autoservice
sudo -u crm-app git pull  # Если используете git
# Или скопируйте новые файлы

sudo -u crm-app npm install
sudo -u crm-app npm run build
sudo -u crm-app pm2 restart crm-autoservice
```

### Очистка логов

```bash
sudo -u crm-app pm2 flush
```

## 🔍 Устранение неполадок

### Приложение не запускается

1. Проверьте логи:
   ```bash
   sudo -u crm-app pm2 logs crm-autoservice --lines 50
   ```

2. Проверьте переменные окружения:
   ```bash
   cat /opt/crm-autoservice/.env.production
   ```

3. Проверьте порт:
   ```bash
   sudo netstat -tlnp | grep 3000
   ```

### Nginx не работает

1. Проверьте конфигурацию:
   ```bash
   sudo nginx -t
   ```

2. Проверьте логи:
   ```bash
   sudo tail -f /var/log/nginx/error.log
   ```

3. Проверьте статус:
   ```bash
   sudo systemctl status nginx
   ```

### ❌ Ошибка: EACCES: permission denied

Если при установке зависимостей вы получили ошибку:
```
npm error Error: EACCES: permission denied
npm error path /opt/crm-autoservice/node_modules/...
```

**Быстрое решение:**

```bash
# 1. Установите правильные права на всю директорию
chown -R crm-app:crm-app /opt/crm-autoservice
chmod -R 755 /opt/crm-autoservice

# 2. Удалите старый node_modules (если есть)
cd /opt/crm-autoservice
rm -rf node_modules

# 3. Переустановите зависимости
sudo -u crm-app npm install

# 4. Соберите проект
sudo -u crm-app npm run build
```

**Подробная инструкция:** См. [deploy/FIX_PERMISSIONS.md](./FIX_PERMISSIONS.md)

### Проблемы с правами доступа (общие)

```bash
sudo chown -R crm-app:crm-app /opt/crm-autoservice
sudo chown -R crm-app:crm-app /var/log/crm-autoservice
```

### Проблемы с памятью

Если приложение потребляет много памяти:

1. Увеличьте лимит в `ecosystem.config.cjs`:
   ```javascript
   max_memory_restart: '2G'
   ```

2. Или добавьте swap:
   ```bash
   sudo fallocate -l 2G /swapfile
   sudo chmod 600 /swapfile
   sudo mkswap /swapfile
   sudo swapon /swapfile
   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
   ```

## 📊 Мониторинг

### PM2 Monitoring

```bash
sudo -u crm-app pm2 monit
```

### Системные ресурсы

```bash
htop  # или top
df -h  # Использование диска
free -h  # Использование памяти
```

## 🔄 Резервное копирование

### Резервное копирование данных

Данные хранятся в localStorage браузера, но можно настроить экспорт:

```bash
# Создайте скрипт резервного копирования
cat > /opt/crm-autoservice/backup.sh << 'EOF'
#!/bin/bash
BACKUP_DIR="/var/backups/crm-autoservice"
mkdir -p $BACKUP_DIR
DATE=$(date +%Y%m%d_%H%M%S)
tar -czf $BACKUP_DIR/backup_$DATE.tar.gz /opt/crm-autoservice
find $BACKUP_DIR -name "backup_*.tar.gz" -mtime +7 -delete
EOF

chmod +x /opt/crm-autoservice/backup.sh
```

Добавьте в crontab:

```bash
sudo crontab -e
# Добавьте строку:
0 2 * * * /opt/crm-autoservice/backup.sh
```

## 📞 Поддержка

При возникновении проблем:
1. Проверьте логи приложения и Nginx
2. Убедитесь, что все сервисы запущены
3. Проверьте настройки firewall
4. Проверьте переменные окружения

---

**Версия документа**: 1.0.0  
**Дата обновления**: 2025-01-XX

