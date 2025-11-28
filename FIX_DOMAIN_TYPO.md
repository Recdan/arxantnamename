# 🔧 Исправление опечатки в домене

## Проблема

В консоли браузера видна ошибка:
```
GET https://arxanr-servis.ru/user-settings/siteSettings net::ERR_NAME_NOT_RESOLVED
```

**Опечатка:** `arxanr-servis.ru` вместо `arxant-servis.ru` (пропущена буква "t")

## ⚡ Быстрое исправление на VPS

### Шаг 1: Подключитесь к VPS

```bash
ssh root@arxant-servis.ru
# или
ssh ваш_пользователь@ваш_ip
```

### Шаг 2: Исправьте .env.production

```bash
cd /var/www/arxant-crm

# Проверьте текущий VITE_API_URL
cat .env.production | grep VITE_API_URL

# Исправьте опечатку
sed -i 's/arxanr-servis/arxant-servis/g' .env.production

# Убедитесь, что URL заканчивается на /api
sed -i 's|VITE_API_URL=.*|VITE_API_URL=https://arxant-servis.ru/api|' .env.production

# Проверьте результат
cat .env.production | grep VITE_API_URL
```

**Ожидаемый результат:**
```
VITE_API_URL=https://arxant-servis.ru/api
```

### Шаг 3: Пересоберите frontend

```bash
cd /var/www/arxant-crm

# Пересоберите frontend с правильным URL
npm run build

# Установите права доступа
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагрузите Nginx
systemctl reload nginx
```

### Шаг 4: Проверьте результат

1. Откройте сайт в браузере
2. Откройте консоль (F12)
3. Убедитесь, что запросы идут на правильный домен: `https://arxant-servis.ru/api/...`

## 🔍 Проверка всех мест, где может быть опечатка

```bash
cd /var/www/arxant-crm

# Проверьте .env.production
grep -i "arxanr" .env.production

# Проверьте собранные файлы (если нужно)
grep -r "arxanr" dist/ 2>/dev/null || echo "Опечаток в dist не найдено"

# Проверьте конфигурацию Nginx
grep -i "arxanr" /etc/nginx/sites-available/arxant-crm
```

## 🛠️ Автоматическое исправление

Выполните на VPS:

```bash
cd /var/www/arxant-crm

# Исправляем опечатку в .env.production
sed -i 's/arxanr-servis/arxant-servis/g' .env.production

# Убеждаемся, что URL правильный
if ! grep -q "VITE_API_URL=https://arxant-servis.ru/api" .env.production; then
    sed -i 's|VITE_API_URL=.*|VITE_API_URL=https://arxant-servis.ru/api|' .env.production
fi

# Пересобираем frontend
npm run build

# Устанавливаем права
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагружаем Nginx
systemctl reload nginx

echo "✅ Исправление завершено!"
echo "Проверьте .env.production:"
cat .env.production | grep VITE_API_URL
```

## 📋 Что было исправлено в установщике

В версии 5.1.4 установщик теперь:

1. **Автоматически исправляет опечатки** при вводе домена
2. **Проверяет и исправляет** существующий `.env.production`
3. **Убеждается**, что `VITE_API_URL` заканчивается на `/api`
4. **Исправляет опечатки** в домене при обновлении

## ✅ После исправления

1. Очистите кеш браузера (Ctrl+Shift+R или Cmd+Shift+R)
2. Откройте сайт заново
3. Проверьте консоль браузера (F12)
4. Убедитесь, что запросы идут на правильный домен

## 🔍 Если проблема не решена

1. **Проверьте DNS:**
   ```bash
   dig arxant-servis.ru
   nslookup arxant-servis.ru
   ```

2. **Проверьте конфигурацию Nginx:**
   ```bash
   cat /etc/nginx/sites-available/arxant-crm | grep server_name
   ```

3. **Проверьте SSL сертификат:**
   ```bash
   certbot certificates
   ```

4. **Проверьте, что домен правильно указан везде:**
   ```bash
   cd /var/www/arxant-crm
   grep -r "arxanr" . --exclude-dir=node_modules --exclude-dir=dist 2>/dev/null
   ```

