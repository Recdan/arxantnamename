# ☁️ Настройка Cloudflare SSL для CRM

## 📋 Обзор

Cloudflare предоставляет бесплатный SSL сертификат без ограничений Let's Encrypt. Это идеальное решение для production окружения.

---

## 🚀 Пошаговая инструкция

### Шаг 1: Регистрация на Cloudflare

1. Перейдите на [cloudflare.com](https://www.cloudflare.com)
2. Зарегистрируйтесь или войдите в аккаунт
3. Нажмите "Add a Site"
4. Введите ваш домен (например: `arxant-servis.ru`)
5. Выберите бесплатный план (Free)

### Шаг 2: Изменение DNS записей

Cloudflare покажет вам два сервера имен (nameservers), например:
- `alice.ns.cloudflare.com`
- `bob.ns.cloudflare.com`

**На вашем регистраторе домена:**
1. Войдите в панель управления доменом
2. Найдите раздел "DNS" или "Nameservers"
3. Измените nameservers на те, что предоставил Cloudflare
4. Сохраните изменения

**Важно:** Изменения DNS могут занять до 24 часов, обычно 1-2 часа.

### Шаг 3: Настройка DNS записей в Cloudflare

После того как Cloudflare обнаружит ваш домен:

1. Перейдите в раздел "DNS" → "Records"
2. Добавьте A-запись:
   - **Type:** A
   - **Name:** @ (или ваш домен)
   - **IPv4 address:** IP адрес вашего VPS сервера
   - **Proxy status:** Proxied (оранжевое облако) ✅
   - **TTL:** Auto

3. (Опционально) Добавьте запись для www:
   - **Type:** A
   - **Name:** www
   - **IPv4 address:** IP адрес вашего VPS сервера
   - **Proxy status:** Proxied (оранжевое облако) ✅

### Шаг 4: Настройка SSL в Cloudflare

1. Перейдите в раздел "SSL/TLS"
2. Выберите режим SSL:
   - **Flexible** - SSL между пользователем и Cloudflare (рекомендуется для начала)
   - **Full** - SSL везде (требует сертификат на сервере)
   - **Full (strict)** - SSL везде с проверкой сертификата

**Для начала используйте "Flexible"** - это самый простой вариант.

### Шаг 5: Настройка Nginx для Cloudflare

Обновите конфигурацию Nginx:

```bash
nano /etc/nginx/sites-available/arxant-crm
```

Добавьте конфигурацию:

```nginx
server {
    listen 80;
    server_name arxant-servis.ru;

    # Cloudflare будет обрабатывать SSL, но нужен сертификат для Nginx (опционально)
    # Для режима Flexible можно оставить только HTTP
    
    root /var/www/arxant-crm/dist;
    index index.html;

    # Frontend
    location / {
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Cloudflare IP ranges (опционально, для безопасности)
        set_real_ip_from 173.245.48.0/20;
        set_real_ip_from 103.21.244.0/22;
        set_real_ip_from 103.22.200.0/22;
        set_real_ip_from 103.31.4.0/22;
        set_real_ip_from 141.101.64.0/18;
        set_real_ip_from 108.162.192.0/18;
        set_real_ip_from 190.93.240.0/20;
        set_real_ip_from 188.114.96.0/20;
        set_real_ip_from 197.234.240.0/22;
        set_real_ip_from 198.41.128.0/17;
        set_real_ip_from 162.158.0.0/15;
        set_real_ip_from 104.16.0.0/13;
        set_real_ip_from 104.24.0.0/14;
        set_real_ip_from 172.64.0.0/13;
        set_real_ip_from 131.0.72.0/22;
        real_ip_header CF-Connecting-IP;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:3001/health;
    }
}
```

Проверьте и перезагрузите:

```bash
nginx -t
systemctl reload nginx
```

### Шаг 6: Обновление VITE_API_URL

Обновите `.env.production` для использования HTTPS:

```bash
cd /var/www/arxant-crm
sed -i 's|VITE_API_URL=http://|VITE_API_URL=https://|g' .env.production
npm run build
```

---

## 🔒 Режимы SSL в Cloudflare

### Flexible (Рекомендуется для начала)

- SSL между пользователем и Cloudflare
- HTTP между Cloudflare и вашим сервером
- Не требует сертификата на сервере
- Самый простой вариант

### Full

- SSL везде
- Требует сертификат на сервере (можно самоподписанный)
- Более безопасный

### Full (strict)

- SSL везде с проверкой сертификата
- Требует валидный сертификат на сервере
- Самый безопасный вариант

---

## ✅ Проверка работы

1. Откройте сайт в браузере: `https://arxant-servis.ru`
2. Проверьте, что в адресной строке есть замок 🔒
3. Проверьте API: `https://arxant-servis.ru/api/health`

---

## 🔧 Дополнительные настройки

### Автоматическое перенаправление HTTP → HTTPS

Cloudflare автоматически перенаправляет HTTP на HTTPS, если включен режим SSL.

### Кэширование (опционально)

В разделе "Caching" можно настроить кэширование статических файлов для ускорения загрузки.

### Минификация (опционально)

В разделе "Speed" → "Optimization" можно включить автоматическую минификацию HTML, CSS, JavaScript.

---

## ⚠️ Важные замечания

1. **DNS изменения** могут занять до 24 часов
2. **Прокси Cloudflare** (оранжевое облако) должно быть включено для SSL
3. **Режим Flexible** не требует сертификата на сервере
4. **Режим Full** требует сертификат на сервере (можно самоподписанный)

---

## 🐛 Решение проблем

### Проблема: SSL не работает

1. Проверьте, что DNS записи изменены на Cloudflare
2. Проверьте, что Proxy включен (оранжевое облако)
3. Проверьте режим SSL в настройках Cloudflare
4. Подождите несколько минут для применения изменений

### Проблема: Сайт недоступен

1. Проверьте A-запись в Cloudflare (правильный IP сервера)
2. Проверьте, что Nginx запущен: `systemctl status nginx`
3. Проверьте логи: `tail -f /var/log/nginx/error.log`

---

**Версия:** 3.1.0  
**Дата:** 2025-01-XX

