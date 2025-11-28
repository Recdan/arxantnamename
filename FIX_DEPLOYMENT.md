# 🔧 Исправление проблем с деплоем

## Проблема

Сайт не открывается, в логах Nginx ошибки:
- `open() "/var/www/arxant-crm/dist/index.css" failed (2: No such file or directory)`
- `open() "/var/www/arxant-crm/dist/favicon.ico" failed (2: No such file or directory)`

## Причина

1. В исходном `index.html` была ссылка на несуществующий файл `/index.css`
2. Проект не был правильно пересобран после изменений
3. Vite создает файлы с хешами в директории `assets/`, а не в корне `dist/`

## Решение

### Шаг 1: Обновить файлы на сервере

Сначала нужно обновить исправленный `index.html` на сервере:

```bash
# На локальном компьютере - скопируйте исправленный index.html на сервер
scp index.html root@89.111.171.190:/var/www/arxant-crm/
```

Или используйте SFTP клиент (FileZilla, WinSCP) для загрузки файла.

### Шаг 2: Запустить скрипт исправления

```bash
# Подключитесь к серверу
ssh root@89.111.171.190

# Перейдите в директорию проекта
cd /var/www/arxant-crm

# Скачайте скрипт исправления (если его еще нет)
# Или создайте его вручную, скопировав содержимое из fix-deployment.sh

# Сделайте скрипт исполняемым
chmod +x fix-deployment.sh

# Запустите скрипт
sudo ./fix-deployment.sh
```

### Альтернативный способ (вручную)

Если скрипт недоступен, выполните команды вручную:

```bash
# 1. Перейдите в директорию проекта
cd /var/www/arxant-crm

# 2. Убедитесь, что исправленный index.html на месте
# (он не должен содержать ссылку на /index.css)

# 3. Очистите старую сборку
rm -rf dist

# 4. Пересоберите проект
npm run build

# 5. Проверьте, что dist создан
ls -la dist/

# 6. Установите правильные права
chown -R www-data:www-data dist
chmod -R 755 dist

# 7. Создайте пустой favicon.ico (чтобы избежать ошибок)
touch dist/favicon.ico
chown www-data:www-data dist/favicon.ico
chmod 644 dist/favicon.ico

# 8. Перезагрузите Nginx
sudo nginx -t
sudo systemctl reload nginx
```

## Проверка результата

После выполнения скрипта проверьте:

1. **Структура dist:**
   ```bash
   ls -la /var/www/arxant-crm/dist/
   ls -la /var/www/arxant-crm/dist/assets/
   ```

2. **Содержимое index.html:**
   ```bash
   cat /var/www/arxant-crm/dist/index.html | grep -E "(css|js|assets)"
   ```
   
   Должны быть ссылки на файлы в `assets/` с хешами, например:
   - `assets/index-abc123.js`
   - `assets/index-xyz789.css`

3. **Логи Nginx:**
   ```bash
   tail -f /var/log/nginx/arxant-crm-error.log
   ```

4. **Доступность сайта:**
   ```bash
   curl -I http://arxant-servis.ru
   ```

## Что было исправлено

1. ✅ Удалена ссылка на несуществующий `/index.css` из `index.html`
2. ✅ Создан скрипт для автоматического исправления деплоя
3. ✅ Добавлена проверка и создание `favicon.ico`

## Предотвращение проблемы в будущем

1. **Всегда проверяйте сборку локально:**
   ```bash
   npm run build
   npm run preview
   ```

2. **Проверяйте содержимое dist после сборки:**
   ```bash
   ls -la dist/
   cat dist/index.html
   ```

3. **Не добавляйте ссылки на несуществующие файлы в index.html**

4. **Используйте Vite для обработки всех ресурсов** - он автоматически обработает импорты CSS из JS/TS файлов

## Дополнительная информация

- Vite автоматически обрабатывает импорты CSS из JavaScript/TypeScript файлов
- Все CSS файлы собираются в `assets/` с хешами для кеширования
- Не нужно вручную добавлять ссылки на CSS в `index.html` - Vite сделает это автоматически

