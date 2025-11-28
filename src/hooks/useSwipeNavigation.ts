/**
 * useSwipeNavigation Hook
 * Хук для навигации свайпами (влево/вправо для переключения вкладок)
 */

import { useCallback } from 'react';
import { useTouchGestures } from './useTouchGestures';

interface UseSwipeNavigationOptions {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  enabled?: boolean;
  threshold?: number;
}

export const useSwipeNavigation = (
  options: UseSwipeNavigationOptions = {}
) => {
  const { onSwipeLeft, onSwipeRight, enabled = true, threshold = 100 } = options;

  const elementRef = useTouchGestures(
    {
      onSwipeLeft,
      onSwipeRight
    },
    {
      threshold,
      enabled,
      preventDefault: false
    }
  );

  return elementRef;
};

