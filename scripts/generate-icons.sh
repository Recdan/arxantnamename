#!/bin/bash

# Скрипт для генерации иконок PWA из исходного изображения
# Использование: ./scripts/generate-icons.sh <source-image> [output-dir]

SOURCE_IMAGE="${1:-arxantlogo.jpg}"
OUTPUT_DIR="${2:-public}"

# Проверка наличия ImageMagick
if ! command -v convert &> /dev/null; then
    echo "Ошибка: ImageMagick не установлен."
    echo "Установите ImageMagick: sudo apt-get install imagemagick (Linux) или brew install imagemagick (Mac)"
    exit 1
fi

# Создаем директорию для иконок
mkdir -p "$OUTPUT_DIR"

# Размеры иконок для PWA
SIZES=(16 32 72 96 128 144 152 192 384 512)

echo "Генерация иконок PWA из $SOURCE_IMAGE..."

for size in "${SIZES[@]}"; do
    echo "Создание icon-${size}x${size}.png..."
    convert "$SOURCE_IMAGE" \
        -resize "${size}x${size}" \
        -background transparent \
        -gravity center \
        -extent "${size}x${size}" \
        "$OUTPUT_DIR/icon-${size}x${size}.png"
done

# Создание favicon.ico (16x16)
echo "Создание favicon.ico..."
convert "$SOURCE_IMAGE" \
    -resize "16x16" \
    -background transparent \
    -gravity center \
    -extent "16x16" \
    "$OUTPUT_DIR/favicon.ico"

echo "Иконки успешно созданы в директории $OUTPUT_DIR"

