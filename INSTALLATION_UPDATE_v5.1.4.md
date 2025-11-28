# 📦 ОБНОВЛЕНИЕ УСТАНОВЩИКА v5.1.4

## ✅ Что обновлено

### Скрипт автоматической установки (`install.sh`)

**Версия:** 5.1.4

**Ключевые улучшения:**

1. **Исправлена ошибка TypeScript с PORT**
   - Backend теперь компилируется без ошибок
   - Добавлена проверка сборки без ошибок TypeScript

2. **Улучшена проверка сборки backend**
   - Проверка наличия ошибок TypeScript в выводе сборки
   - Проверка размера собранного файла
   - Детальное логирование ошибок

3. **Улучшена проверка работоспособности**
   - Проверка статуса backend сервиса
   - Проверка health endpoint с анализом ответа
   - Проверка подключения к базе данных
   - Проверка API endpoints
   - Проверка доступности через Nginx

4. **Улучшена диагностика**
   - Вывод последних логов при ошибках
   - Детальная информация о проблемах
   - Ссылки на документацию

5. **Исправление опечаток в домене**
   - Автоматическое исправление опечатки `arxanr-servis.ru` → `arxant-servis.ru`
   - Проверка и исправление существующего `.env.production`
   - Убеждение, что `VITE_API_URL` заканчивается на `/api`
   - Проверка после сборки frontend

### Инструкции

**Обновлены файлы:**
- `INSTALLATION_GUIDE_V5.md` - обновлена до v5.1.4
- `QUICK_INSTALL_GUIDE.md` - обновлена до v5.1.4
- `CHANGELOG_v5.1.4.md` - полный список изменений

**Новые файлы:**
- `URGENT_BACKEND_FIX.md` - экстренное исправление backend
- `LOGIN_FIX_v5.1.3.md` - исправления авторизации
- `BACKEND_DIAGNOSTICS.md` - подробная диагностика
- `FIX_DOMAIN_TYPO.md` - исправление опечаток в домене

## 🚀 Как использовать

### Первая установка

1. Загрузите проект на VPS
2. Запустите скрипт установки:
   ```bash
   chmod +x install.sh
   sudo ./install.sh
   ```
3. Следуйте инструкциям скрипта
4. После установки проверьте работоспособность

### Обновление существующей установки

1. Обновите код:
   ```bash
   cd /var/www/arxant-crm
   git pull
   ```

2. Пересоберите backend:
   ```bash
   cd backend
   npm run build
   ```

3. Пересоберите frontend:
   ```bash
   cd ..
   npm run build
   ```

4. Перезапустите сервисы:
   ```bash
   systemctl restart arxant-crm-backend
   systemctl reload nginx
   ```

5. Проверьте работоспособность:
   ```bash
   systemctl status arxant-crm-backend
   curl http://localhost:3001/health
   ```

## ✅ Что проверяется при установке

1. **Сборка backend:**
   - Компиляция TypeScript без ошибок
   - Наличие файла `dist/index.js`
   - Размер файла (должен быть > 1 KB)

2. **Сборка frontend:**
   - Наличие `dist/index.html`
   - Наличие JS и CSS файлов
   - Размер CSS файла (должен быть > 90 KB)
   - Наличие классов градиентов в CSS

3. **Backend сервис:**
   - Статус сервиса (должен быть active)
   - Health endpoint (должен отвечать)
   - Подключение к базе данных

4. **API endpoints:**
   - Доступность через прямой порт
   - Доступность через Nginx

5. **Frontend:**
   - Доступность через Nginx
   - Правильное содержимое index.html

## 🔍 Диагностика проблем

### Если установка завершилась с ошибками

1. **Проверьте логи установки:**
   - Все ошибки выводятся в консоль
   - Проверьте последние строки вывода

2. **Проверьте конкретные компоненты:**
   - Backend: `cd /var/www/arxant-crm/backend && npm run build`
   - Frontend: `cd /var/www/arxant-crm && npm run build`
   - PostgreSQL: `systemctl status postgresql`
   - Nginx: `nginx -t`

3. **См. документацию:**
   - `URGENT_BACKEND_FIX.md` - если backend не работает
   - `QUICK_FIX_BACKEND_TIMEOUT.md` - если таймауты API
   - `BACKEND_DIAGNOSTICS.md` - подробная диагностика

### Если после установки что-то не работает

1. **Проверьте статус сервисов:**
   ```bash
   systemctl status arxant-crm-backend
   systemctl status postgresql
   systemctl status nginx
   ```

2. **Проверьте health endpoint:**
   ```bash
   curl http://localhost:3001/health
   ```

3. **Проверьте логи:**
   ```bash
   journalctl -u arxant-crm-backend -n 50
   ```

4. **См. инструкции по исправлению:**
   - `URGENT_BACKEND_FIX.md` - экстренное исправление
   - `QUICK_FIX_BACKEND_TIMEOUT.md` - быстрое исправление
   - `INSTALLATION_GUIDE_V5.md` - раздел "Решение проблем"

## 📋 Чеклист после установки

- [ ] Backend сервис запущен: `systemctl status arxant-crm-backend`
- [ ] Health endpoint отвечает: `curl http://localhost:3001/health`
- [ ] Frontend доступен: `curl http://localhost/`
- [ ] API доступен: `curl http://localhost/api/health`
- [ ] Нет ошибок в логах: `journalctl -u arxant-crm-backend -n 50`
- [ ] Сайт открывается в браузере
- [ ] Авторизация работает (кнопка "Войти" показывает индикатор загрузки)

## 📚 Документация

- `INSTALLATION_GUIDE_V5.md` - полная инструкция по установке
- `QUICK_INSTALL_GUIDE.md` - быстрая установка
- `CHANGELOG_v5.1.4.md` - список всех изменений
- `URGENT_BACKEND_FIX.md` - экстренное исправление backend
- `QUICK_FIX_BACKEND_TIMEOUT.md` - быстрое исправление таймаутов
- `LOGIN_FIX_v5.1.3.md` - исправления авторизации
- `FIX_DOMAIN_TYPO.md` - исправление опечаток в домене
- `BACKEND_DIAGNOSTICS.md` - подробная диагностика

## 🎯 Результат

После установки v5.1.4:

✅ Backend компилируется без ошибок TypeScript  
✅ Авторизация работает с таймаутами и индикаторами  
✅ Опечатки в домене автоматически исправляются  
✅ VITE_API_URL всегда заканчивается на `/api`  
✅ Все компоненты проверяются при установке  
✅ Детальная диагностика проблем  
✅ Понятные сообщения об ошибках  
✅ Полная документация по исправлению проблем  

**Система готова к работе!** 🚀

