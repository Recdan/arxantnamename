# 🔧 ИСПРАВЛЕНИЕ ПРОБЛЕМЫ ОТОБРАЖЕНИЯ САЙТА

## 🚨 Проблема

После установки сайт отображается как простая HTML страница без стилей и React приложения, показывая только текст "ВАШ ПАРТНЕР" и кнопки.

## ✅ Решение

### Автоматическое исправление

Скрипт установки был обновлен и теперь:
1. ✅ Удален лишний importmap из index.html
2. ✅ Улучшена конфигурация Nginx для правильной раздачи статических файлов
3. ✅ Добавлены проверки после сборки проекта
4. ✅ Добавлена правильная установка прав доступа к файлам
5. ✅ Добавлена проверка отображения сайта после установки

**Просто запустите установку заново:**

```bash
sudo ./install.sh
```

---

## 🔍 Ручное исправление

Если проблема сохраняется, выполните следующие шаги:

### 1. Проверка сборки frontend

```bash
cd /var/www/arxant-crm
npm run build
```

### 2. Проверка содержимого dist

```bash
# Проверка наличия файлов
ls -la dist/
ls -la dist/assets/

# Проверка index.html
cat dist/index.html | head -30
```

**Должно быть:**
- `dist/index.html` - главный HTML файл
- `dist/assets/*.js` - собранные JavaScript файлы
- `dist/assets/*.css` - собранные CSS файлы

### 3. Проверка прав доступа

```bash
# Установка правильных прав
chown -R www-data:www-data /var/www/arxant-crm/dist
chmod -R 755 /var/www/arxant-crm/dist
```

### 4. Проверка конфигурации Nginx

Проверьте файл `/etc/nginx/sites-available/arxant-crm`:

```nginx
server {
    listen 80;
    server_name your-domain.com;
    
    # Frontend - React приложение
    location / {
        root /var/www/arxant-crm/dist;
        try_files $uri $uri/ /index.html;
        index index.html;
    }
    
    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        # ... остальные настройки
    }
}
```

### 5. Проверка конфигурации Nginx

```bash
# Проверка синтаксиса
nginx -t

# Перезагрузка Nginx
systemctl reload nginx
```

### 6. Проверка отображения

```bash
# Проверка через curl
curl http://localhost/ | head -30

# Должно содержать:
# - <div id="root"></div>
# - <script type="module" src="/assets/...js"></script>
# - <link rel="stylesheet" href="/assets/...css">
```

---

## 🐛 Диагностика проблем

### Проблема: React приложение не загружается

**Причины:**
1. JS файлы не найдены (404 ошибка)
2. CORS ошибки
3. Ошибки JavaScript в консоли

**Решение:**
1. Проверьте консоль браузера (F12) на наличие ошибок
2. Проверьте Network tab - загружаются ли JS и CSS файлы
3. Проверьте права доступа к файлам
4. Проверьте конфигурацию Nginx

### Проблема: Белый экран

**Причины:**
1. React приложение не монтируется
2. Ошибки в коде
3. Проблемы с API подключением

**Решение:**
1. Откройте консоль браузера (F12)
2. Проверьте ошибки JavaScript
3. Проверьте подключение к API: `http://your-domain.com/api/health`
4. Используйте debug.html для диагностики

### Проблема: Стили не применяются

**Причины:**
1. CSS файлы не загружаются
2. Неправильный путь к CSS
3. Проблемы с Tailwind CSS

**Решение:**
1. Проверьте загрузку CSS файлов в Network tab
2. Проверьте наличие `dist/assets/*.css`
3. Пересоберите проект: `npm run build`

---

## 📋 Чеклист проверки

- [ ] `dist/index.html` существует
- [ ] `dist/assets/*.js` файлы существуют
- [ ] `dist/assets/*.css` файлы существуют
- [ ] Права доступа установлены (www-data:www-data)
- [ ] Nginx конфигурация правильная
- [ ] Nginx перезагружен
- [ ] Backend работает (`/api/health`)
- [ ] Frontend доступен через Nginx
- [ ] В консоли браузера нет ошибок
- [ ] JS и CSS файлы загружаются (Network tab)

---

## 🔄 Пересборка проекта

Если нужно пересобрать проект:

```bash
cd /var/www/arxant-crm

# Очистка предыдущей сборки
rm -rf dist

# Пересборка
npm run build

# Проверка
ls -la dist/
ls -la dist/assets/

# Установка прав
chown -R www-data:www-data dist
chmod -R 755 dist

# Перезагрузка Nginx
systemctl reload nginx
```

---

## 🆘 Если ничего не помогает

1. **Проверьте логи Nginx:**
```bash
tail -f /var/log/nginx/error.log
tail -f /var/log/nginx/access.log
```

2. **Проверьте логи backend:**
```bash
journalctl -u arxant-crm-backend -f
```

3. **Используйте debug.html:**
Откройте `http://your-domain.com/debug.html` для диагностики

4. **Проверьте консоль браузера:**
Откройте DevTools (F12) и проверьте вкладки Console и Network

---

**Обновленный скрипт установки автоматически исправляет все эти проблемы!**
