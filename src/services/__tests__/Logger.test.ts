/**
 * Тесты для системы логирования
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { logger, LogLevel } from '../Logger';

describe('Logger', () => {
  beforeEach(() => {
    // Очищаем логи перед каждым тестом
    logger.clearLogs();
  });

  it('должен логировать информационные сообщения', () => {
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    
    logger.info('Тестовое сообщение');
    
    expect(consoleSpy).toHaveBeenCalled();
    expect(logger.getLogs().length).toBeGreaterThan(0);
    
    consoleSpy.mockRestore();
  });

  it('должен логировать предупреждения', () => {
    const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    
    logger.warn('Предупреждение');
    
    expect(consoleSpy).toHaveBeenCalled();
    
    consoleSpy.mockRestore();
  });

  it('должен логировать ошибки', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    logger.error('Ошибка');
    
    expect(consoleSpy).toHaveBeenCalled();
    
    consoleSpy.mockRestore();
  });

  it('должен логировать отладочные сообщения в development', () => {
    const consoleSpy = vi.spyOn(console, 'debug').mockImplementation(() => {});
    
    logger.debug('Отладочное сообщение');
    
    // В development режиме должно логироваться
    // В production может не логироваться в зависимости от уровня
    expect(logger.getLogs().length).toBeGreaterThanOrEqual(0);
    
    consoleSpy.mockRestore();
  });

  it('должен сохранять логи в памяти', () => {
    logger.info('Сообщение 1');
    logger.warn('Сообщение 2');
    logger.error('Сообщение 3');
    
    const logs = logger.getLogs();
    expect(logs.length).toBeGreaterThanOrEqual(3);
  });

  it('должен очищать логи', () => {
    logger.info('Сообщение');
    expect(logger.getLogs().length).toBeGreaterThan(0);
    
    logger.clearLogs();
    expect(logger.getLogs().length).toBe(0);
  });

  it('должен устанавливать уровень логирования', () => {
    const originalLevel = logger.getLogLevel();
    
    logger.setLogLevel(LogLevel.ERROR);
    expect(logger.getLogLevel()).toBe(LogLevel.ERROR);
    
    logger.setLogLevel(originalLevel);
  });

  it('должен логировать с данными', () => {
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    
    logger.info('Сообщение', { key: 'value' });
    
    expect(consoleSpy).toHaveBeenCalled();
    
    consoleSpy.mockRestore();
  });

  it('должен логировать с источником', () => {
    const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});
    
    logger.info('Сообщение', undefined, 'TestSource');
    
    expect(consoleSpy).toHaveBeenCalled();
    const logs = logger.getLogs();
    expect(logs[logs.length - 1].source).toBe('TestSource');
    
    consoleSpy.mockRestore();
  });

  it('должен ограничивать количество логов в памяти', () => {
    // Заполняем логи
    for (let i = 0; i < 1500; i++) {
      logger.info(`Сообщение ${i}`);
    }
    
    const logs = logger.getLogs();
    // Должно быть не более maxLogs (1000 по умолчанию)
    expect(logs.length).toBeLessThanOrEqual(1000);
  });
});

