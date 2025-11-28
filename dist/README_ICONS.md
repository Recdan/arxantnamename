# Генерация иконок для PWA

## Автоматическая генерация (требуется ImageMagick)

```bash
./scripts/generate-icons.sh arxantlogo.jpg public
```

## Ручная генерация

Если ImageMagick не установлен, создайте иконки вручную:

### Требуемые размеры:
- 16x16, 32x32 - для favicon
- 72x72, 96x96, 128x128, 144x144, 152x152 - для мобильных устройств
- 192x192, 384x384, 512x512 - для PWA и Android

### Онлайн-инструменты:
- https://realfavicongenerator.net/
- https://www.pwabuilder.com/imageGenerator
- https://favicon.io/

### Рекомендации:
- Исходное изображение должно быть квадратным (512x512 или больше)
- Используйте PNG формат с прозрачным фоном
- Сохраните все иконки в директорию `public/`

## Файлы для создания:
- icon-16x16.png
- icon-32x32.png
- icon-72x72.png
- icon-96x96.png
- icon-128x128.png
- icon-144x144.png
- icon-152x152.png
- icon-192x192.png
- icon-384x384.png
- icon-512x512.png
- favicon.ico

