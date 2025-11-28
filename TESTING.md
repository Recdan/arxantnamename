# Руководство по тестированию

## Обзор

Проект использует [Vitest](https://vitest.dev/) для unit-тестирования критических функций системы.

## Установка

```bash
npm install
```

## Запуск тестов

### Все тесты
```bash
npm test
```

### Тесты в watch режиме
```bash
npm test -- --watch
```

### Тесты с UI
```bash
npm run test:ui
```

### Тесты с покрытием кода
```bash
npm run test:coverage
```

## Структура тестов

Тесты организованы рядом с тестируемым кодом:

```
src/
  utils/
    __tests__/
      numberToWords.test.ts
      discountCalculation.test.ts
  services/
    __tests__/
      Logger.test.ts

backend/
  src/
    utils/
      __tests__/
        validation.test.ts
    services/
      __tests__/
        PayrollCalculator.test.ts
        workingDays.test.ts
```

## Покрытие тестами

### Критические функции

1. **Расчет зарплаты (PayrollCalculatorService)**
   - Расчет оклада за период
   - Расчет бонусов за продажи
   - Расчет бонусов за работы
   - Подсчет рабочих дней
   - Итоговые расчеты

2. **Преобразование чисел в слова (numberToWordsRu)**
   - Единицы, десятки, сотни
   - Тысячи и миллионы
   - Копейки
   - Граничные случаи

3. **Расчет скидок**
   - Индивидуальные скидки
   - Общие скидки на услуги/запчасти
   - Скидки клиента
   - Комбинированные скидки

4. **Валидация данных**
   - Валидация диапазонов дат
   - Валидация числовых значений
   - Проверка граничных случаев

5. **Система логирования (Logger)**
   - Разные уровни логирования
   - Сохранение логов в памяти
   - Очистка логов

## Примеры тестов

### Тест функции преобразования чисел

```typescript
import { describe, it, expect } from 'vitest';
import { numberToWordsRu } from '../numberToWords';

describe('numberToWordsRu', () => {
  it('должен корректно преобразовывать единицы', () => {
    expect(numberToWordsRu(1)).toContain('Один рубль');
    expect(numberToWordsRu(5)).toContain('Пять рублей');
  });
});
```

### Тест валидации

```typescript
import { describe, it, expect } from 'vitest';
import { validateDateRange, ValidationError } from '../validation';

describe('validateDateRange', () => {
  it('должен принимать корректный диапазон дат', () => {
    const startDate = new Date('2024-01-01');
    const endDate = new Date('2024-01-31');
    expect(() => validateDateRange(startDate, endDate)).not.toThrow();
  });
});
```

## Написание новых тестов

При добавлении новых критических функций обязательно создавайте тесты:

1. Создайте файл `__tests__/functionName.test.ts` рядом с функцией
2. Покройте основные сценарии использования
3. Добавьте тесты для граничных случаев
4. Добавьте тесты для обработки ошибок

## Best Practices

1. **Именование**: Используйте описательные имена тестов
2. **Изоляция**: Каждый тест должен быть независимым
3. **Очистка**: Используйте `beforeEach`/`afterEach` для очистки состояния
4. **Моки**: Используйте моки для внешних зависимостей (БД, API)
5. **Покрытие**: Стремитесь к покрытию критических функций на 80%+

## CI/CD

Тесты автоматически запускаются при:
- Pull Request
- Push в main ветку
- Перед деплоем

## Отчеты

После запуска `npm run test:coverage` отчеты доступны в:
- `coverage/index.html` - HTML отчет
- `coverage/coverage-final.json` - JSON отчет

## Полезные ссылки

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library](https://testing-library.com/)
- [Jest Migration Guide](https://vitest.dev/guide/migration.html)

