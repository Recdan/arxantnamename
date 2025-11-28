import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
// FIX: Import 'process' to provide type definitions and resolve 'process.cwd' error.
import process from 'process';

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react()],
      // Vite автоматически загружает переменные с префиксом VITE_ в import.meta.env
      // Не нужно определять их вручную, они доступны автоматически
      resolve: {
        alias: {
          '@': path.resolve(process.cwd(), '.'),
        }
      },
      // PWA конфигурация
      build: {
        rollupOptions: {
          output: {
            manualChunks: {
              'react-vendor': ['react', 'react-dom'],
            }
          }
        }
      },
      // Копирование файлов PWA в dist
      publicDir: 'public'
    };
});