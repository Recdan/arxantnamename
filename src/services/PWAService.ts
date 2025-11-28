/**
 * PWA Service
 * Управление установкой и обновлениями PWA
 */

export class PWAService {
  private static deferredPrompt: any = null;
  private static installButton: HTMLElement | null = null;

  /**
   * Инициализация PWA сервиса
   */
  static init() {
    // Регистрация Service Worker
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('/service-worker.js')
          .then((registration) => {
            console.log('[PWA] Service Worker registered:', registration.scope);

            // Проверка обновлений каждые 60 секунд
            setInterval(() => {
              registration.update();
            }, 60000);

            // Обработка обновлений
            registration.addEventListener('updatefound', () => {
              const newWorker = registration.installing;
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    // Новый service worker доступен
                    this.showUpdateNotification();
                  }
                });
              }
            });
          })
          .catch((error) => {
            console.error('[PWA] Service Worker registration failed:', error);
          });
      });

      // Обработка сообщений от Service Worker
      navigator.serviceWorker.addEventListener('message', (event) => {
        console.log('[PWA] Message from service worker:', event.data);
      });
    }

    // Обработка события beforeinstallprompt
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.showInstallButton();
    });

    // Обработка установки приложения
    window.addEventListener('appinstalled', () => {
      console.log('[PWA] App installed');
      this.deferredPrompt = null;
      this.hideInstallButton();
    });
  }

  /**
   * Показать кнопку установки
   */
  static showInstallButton() {
    // Создаем кнопку установки, если её нет
    if (!this.installButton) {
      this.installButton = document.createElement('button');
      this.installButton.id = 'pwa-install-button';
      this.installButton.className = 'fixed bottom-4 right-4 z-50 bg-cyan-500 hover:bg-cyan-600 text-white font-bold py-3 px-6 rounded-full shadow-lg transition-all duration-300 transform hover:scale-105 flex items-center gap-2';
      this.installButton.innerHTML = `
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <span>Установить приложение</span>
      `;
      this.installButton.addEventListener('click', () => this.installApp());
      document.body.appendChild(this.installButton);
    }
    this.installButton.style.display = 'flex';
  }

  /**
   * Скрыть кнопку установки
   */
  static hideInstallButton() {
    if (this.installButton) {
      this.installButton.style.display = 'none';
    }
  }

  /**
   * Установить приложение
   */
  static async installApp(): Promise<boolean> {
    if (!this.deferredPrompt) {
      return false;
    }

    try {
      // Показываем промпт установки
      this.deferredPrompt.prompt();
      
      // Ждем ответа пользователя
      const { outcome } = await this.deferredPrompt.userChoice;
      
      console.log('[PWA] User choice:', outcome);
      
      // Очищаем промпт
      this.deferredPrompt = null;
      this.hideInstallButton();
      
      return outcome === 'accepted';
    } catch (error) {
      console.error('[PWA] Installation failed:', error);
      return false;
    }
  }

  /**
   * Проверить, установлено ли приложение
   */
  static isInstalled(): boolean {
    return window.matchMedia('(display-mode: standalone)').matches ||
           (window.navigator as any).standalone === true ||
           document.referrer.includes('android-app://');
  }

  /**
   * Показать уведомление об обновлении
   */
  static showUpdateNotification() {
    const notification = document.createElement('div');
    notification.id = 'pwa-update-notification';
    notification.className = 'fixed top-4 right-4 z-50 bg-blue-500 text-white p-4 rounded-lg shadow-lg max-w-sm';
    notification.innerHTML = `
      <div class="flex items-center justify-between gap-4">
        <div>
          <p class="font-semibold">Доступно обновление</p>
          <p class="text-sm">Перезагрузите страницу для применения обновлений</p>
        </div>
        <button id="pwa-reload-button" class="bg-white text-blue-500 px-4 py-2 rounded font-semibold hover:bg-blue-50 transition-colors">
          Обновить
        </button>
      </div>
    `;
    
    document.body.appendChild(notification);
    
    const reloadButton = notification.querySelector('#pwa-reload-button');
    reloadButton?.addEventListener('click', () => {
      window.location.reload();
    });

    // Автоматически скрыть через 10 секунд
    setTimeout(() => {
      notification.remove();
    }, 10000);
  }

  /**
   * Проверить наличие обновлений
   */
  static async checkForUpdates(): Promise<boolean> {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.update();
        return true;
      }
    }
    return false;
  }

  /**
   * Получить информацию о кэше
   */
  static async getCacheInfo(): Promise<{ size: number; keys: string[] }> {
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      let totalSize = 0;
      const allKeys: string[] = [];

      for (const cacheName of cacheNames) {
        const cache = await caches.open(cacheName);
        const keys = await cache.keys();
        allKeys.push(...keys.map(key => key.url));
      }

      return {
        size: totalSize,
        keys: allKeys
      };
    }

    return { size: 0, keys: [] };
  }

  /**
   * Очистить кэш
   */
  static async clearCache(): Promise<void> {
    if ('caches' in window) {
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames.map(name => caches.delete(name)));
      console.log('[PWA] Cache cleared');
    }
  }
}

