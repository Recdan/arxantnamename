# ⚡ БЫСТРАЯ УСТАНОВКА CRM АВТОСЕРВИС v5.1.5

## 🚀 Установка за 3 шага

### Шаг 1: Загрузите проект на сервер

```bash
# Вариант A: Через Git
cd /tmp
git clone https://your-repo-url.git arxant-crm
cd arxant-crm

# Вариант B: Через SCP (с локальной машины)
scp -r arxant-crm root@your-server:/tmp/
ssh root@your-server
cd /tmp/arxant-crm
```

### Шаг 2: Запустите установщик

```bash
chmod +x install.sh
sudo ./install.sh
```

### Шаг 3: Следуйте инструкциям

Скрипт попросит ввести:
- Доменное имя (или нажмите Enter для localhost)
- Установить PostgreSQL? (y/n)
- Пароль для БД (или Enter для автогенерации)
- Установить SSL? (y/n)
- Данные администратора

## ✅ Готово!

После установки откройте в браузере:
- `http://your-domain.com` - Frontend
- `http://your-domain.com/api/health` - Backend health check

## 📋 Полезные команды

```bash
# Статус сервисов
systemctl status arxant-crm-backend
systemctl status nginx

# Логи backend
journalctl -u arxant-crm-backend -f

# Перезапуск backend
systemctl restart arxant-crm-backend

# Перезагрузка Nginx
systemctl reload nginx
```

## 🆘 Проблемы?

1. **Сайт без стилей или белая страница?**
   ```bash
   cd /var/www/arxant-crm
   rm -rf dist
   npm run build
   
   # Проверка размера CSS файла (должен быть > 90 KB)
   CSS_FILE=$(find dist/assets -name "*.css" -type f | head -1)
   if [ -n "$CSS_FILE" ]; then
       CSS_SIZE=$(stat -c%s "$CSS_FILE" 2>/dev/null || stat -f%z "$CSS_FILE" 2>/dev/null)
       CSS_SIZE_KB=$((CSS_SIZE / 1024))
       echo "Размер CSS: ${CSS_SIZE_KB} KB"
   fi
   
   chown -R www-data:www-data dist
   chmod -R 755 dist
   systemctl reload nginx
   ```
   См. `DESIGN_FIX_v5.1.2.md` для подробностей

2. **Авторизация не работает (долгая загрузка)?**
   ```bash
   # Проверьте backend
   systemctl status arxant-crm-backend
   curl http://localhost:3001/health
   
   # Проверьте .env.production
   cat .env.production | grep VITE_API_URL
   ```
   См. `LOGIN_TIMEOUT_FIX_v5.1.5.md` для подробностей

3. **Ошибка ERR_NAME_NOT_RESOLVED (опечатка в домене)?**
   ```bash
   cd /var/www/arxant-crm
   
   # Исправьте опечатку в домене
   sed -i 's/arxanr-servis/arxant-servis/g' .env.production
   sed -i 's|VITE_API_URL=.*|VITE_API_URL=https://arxant-servis.ru/api|' .env.production
   
   # Пересоберите frontend
   npm run build
   chown -R www-data:www-data dist
   systemctl reload nginx
   ```
   См. `FIX_DOMAIN_TYPO.md` для подробностей

4. **Все API запросы таймаутятся (критическая проблема)?**
   ```bash
   # Проверьте статус backend
   systemctl status arxant-crm-backend
   
   # Запустите, если не запущен
   systemctl start arxant-crm-backend
   
   # Проверьте health endpoint
   curl http://localhost:3001/health
   
   # Проверьте логи
   journalctl -u arxant-crm-backend -n 50
   ```
   См. `BACKEND_TIMEOUT_CRITICAL_FIX.md` для подробностей

5. **Backend не отвечает или таймауты API?**
   ```bash
   # Проверьте статус backend
   systemctl status arxant-crm-backend
   
   # Запустите, если не запущен
   systemctl start arxant-crm-backend
   
   # Проверьте health endpoint
   curl http://localhost:3001/health
   
   # Проверьте логи
   journalctl -u arxant-crm-backend -n 50
   ```
   См. `URGENT_BACKEND_FIX.md` для экстренного исправления
   См. `QUICK_FIX_BACKEND_TIMEOUT.md` для быстрого исправления

6. **Проверьте логи:**
   ```bash
   journalctl -u arxant-crm-backend -n 50
   ```

7. **Проверьте порты:**
   ```bash
   netstat -tulpn | grep 3001
   ```

8. **Проверьте конфигурацию:**
   ```bash
   nginx -t
   ```

**Полная инструкция:** См. `INSTALLATION_GUIDE_V5.md`  
**Что нового:** См. `CHANGELOG_v5.1.4.md`  
**Исправления:** См. `LOGIN_FIX_v5.1.3.md`, `LOGIN_TIMEOUT_FIX_v5.1.5.md`, `BACKEND_TIMEOUT_CRITICAL_FIX.md`, `URGENT_BACKEND_FIX.md`, `FIX_DOMAIN_TYPO.md`
