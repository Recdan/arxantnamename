/**
 * useTouchGestures Hook
 * Хук для обработки touch жестов на мобильных устройствах
 */

import { useRef, useCallback, useEffect } from 'react';

interface TouchPoint {
  x: number;
  y: number;
  time: number;
}

interface GestureCallbacks {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onSwipe?: (direction: 'left' | 'right' | 'up' | 'down', distance: number) => void;
  onLongPress?: () => void;
  onDoubleTap?: () => void;
  onPinchStart?: () => void;
  onPinch?: (scale: number) => void;
  onPinchEnd?: () => void;
  onTap?: () => void;
}

interface UseTouchGesturesOptions {
  threshold?: number; // Минимальное расстояние для свайпа (px)
  velocityThreshold?: number; // Минимальная скорость для свайпа (px/ms)
  longPressDelay?: number; // Задержка для long press (ms)
  doubleTapDelay?: number; // Максимальная задержка между тапами (ms)
  preventDefault?: boolean; // Предотвращать стандартное поведение
  enabled?: boolean; // Включить/выключить обработку жестов
}

const DEFAULT_OPTIONS: Required<UseTouchGesturesOptions> = {
  threshold: 50,
  velocityThreshold: 0.3,
  longPressDelay: 500,
  doubleTapDelay: 300,
  preventDefault: true,
  enabled: true
};

export const useTouchGestures = (
  callbacks: GestureCallbacks,
  options: UseTouchGesturesOptions = {}
) => {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const elementRef = useRef<HTMLElement | null>(null);
  
  const touchStartRef = useRef<TouchPoint | null>(null);
  const touchEndRef = useRef<TouchPoint | null>(null);
  const longPressTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastTapRef = useRef<number>(0);
  const pinchStartDistanceRef = useRef<number | null>(null);
  const isPinchingRef = useRef<boolean>(false);

  const getTouchPoint = useCallback((touch: Touch): TouchPoint => ({
    x: touch.clientX,
    y: touch.clientY,
    time: Date.now()
  }), []);

  const getDistance = useCallback((p1: TouchPoint, p2: TouchPoint): number => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  const getAngle = useCallback((p1: TouchPoint, p2: TouchPoint): number => {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    return Math.atan2(dy, dx) * (180 / Math.PI);
  }, []);

  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!opts.enabled) return;

    if (opts.preventDefault) {
      e.preventDefault();
    }

    const touch = e.touches[0];
    touchStartRef.current = getTouchPoint(touch);

    // Long press detection
    if (callbacks.onLongPress) {
      longPressTimerRef.current = setTimeout(() => {
        callbacks.onLongPress?.();
        touchStartRef.current = null;
      }, opts.longPressDelay);
    }

    // Pinch detection (two fingers)
    if (e.touches.length === 2) {
      isPinchingRef.current = true;
      const touch1 = getTouchPoint(e.touches[0]);
      const touch2 = getTouchPoint(e.touches[1]);
      pinchStartDistanceRef.current = getDistance(touch1, touch2);
      callbacks.onPinchStart?.();
    }
  }, [opts, callbacks, getTouchPoint, getDistance]);

  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!opts.enabled) return;

    // Отменяем long press при движении
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    // Pinch handling
    if (e.touches.length === 2 && isPinchingRef.current && pinchStartDistanceRef.current !== null) {
      const touch1 = getTouchPoint(e.touches[0]);
      const touch2 = getTouchPoint(e.touches[1]);
      const currentDistance = getDistance(touch1, touch2);
      const scale = currentDistance / pinchStartDistanceRef.current;
      callbacks.onPinch?.(scale);
      
      if (opts.preventDefault) {
        e.preventDefault();
      }
    }
  }, [opts, callbacks, getTouchPoint, getDistance]);

  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!opts.enabled) return;

    // Отменяем long press
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }

    // Обработка pinch end
    if (isPinchingRef.current) {
      isPinchingRef.current = false;
      pinchStartDistanceRef.current = null;
      callbacks.onPinchEnd?.();
      return;
    }

    if (!touchStartRef.current) return;

    const touch = e.changedTouches[0];
    touchEndRef.current = getTouchPoint(touch);

    const start = touchStartRef.current;
    const end = touchEndRef.current;

    const distance = getDistance(start, end);
    const duration = end.time - start.time;
    const velocity = distance / duration;

    // Double tap detection
    const now = Date.now();
    if (now - lastTapRef.current < opts.doubleTapDelay && distance < 10) {
      callbacks.onDoubleTap?.();
      lastTapRef.current = 0;
      touchStartRef.current = null;
      touchEndRef.current = null;
      return;
    }
    lastTapRef.current = now;

    // Tap detection (small movement)
    if (distance < 10 && duration < 300) {
      callbacks.onTap?.();
      touchStartRef.current = null;
      touchEndRef.current = null;
      return;
    }

    // Swipe detection
    if (distance >= opts.threshold && velocity >= opts.velocityThreshold) {
      const angle = getAngle(start, end);
      const absAngle = Math.abs(angle);

      if (absAngle < 45) {
        // Horizontal swipe
        if (angle > 0) {
          callbacks.onSwipeDown?.();
          callbacks.onSwipe?.('down', distance);
        } else {
          callbacks.onSwipeUp?.();
          callbacks.onSwipe?.('up', distance);
        }
      } else if (absAngle > 135) {
        // Horizontal swipe (inverted)
        if (angle > 0) {
          callbacks.onSwipeUp?.();
          callbacks.onSwipe?.('up', distance);
        } else {
          callbacks.onSwipeDown?.();
          callbacks.onSwipe?.('down', distance);
        }
      } else if (angle > 0) {
        // Right swipe
        callbacks.onSwipeRight?.();
        callbacks.onSwipe?.('right', distance);
      } else {
        // Left swipe
        callbacks.onSwipeLeft?.();
        callbacks.onSwipe?.('left', distance);
      }
    }

    touchStartRef.current = null;
    touchEndRef.current = null;
  }, [opts, callbacks, getTouchPoint, getDistance, getAngle]);

  const handleTouchCancel = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    touchStartRef.current = null;
    touchEndRef.current = null;
    isPinchingRef.current = false;
    pinchStartDistanceRef.current = null;
  }, []);

  useEffect(() => {
    const element = elementRef.current;
    if (!element || !opts.enabled) return;

    element.addEventListener('touchstart', handleTouchStart, { passive: !opts.preventDefault });
    element.addEventListener('touchmove', handleTouchMove, { passive: !opts.preventDefault });
    element.addEventListener('touchend', handleTouchEnd, { passive: true });
    element.addEventListener('touchcancel', handleTouchCancel, { passive: true });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchCancel);
      
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, [handleTouchStart, handleTouchMove, handleTouchEnd, handleTouchCancel, opts.enabled]);

  return elementRef;
};

