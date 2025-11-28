/**
 * Swipeable Component
 * Компонент с поддержкой свайпов
 */

import React, { useRef, useState, useEffect } from 'react';
import { useTouchGestures } from '../hooks/useTouchGestures';

interface SwipeableProps {
  children: React.ReactNode;
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  onLongPress?: () => void;
  onDoubleTap?: () => void;
  threshold?: number;
  className?: string;
  disabled?: boolean;
}

export const Swipeable: React.FC<SwipeableProps> = ({
  children,
  onSwipeLeft,
  onSwipeRight,
  onSwipeUp,
  onSwipeDown,
  onLongPress,
  onDoubleTap,
  threshold = 50,
  className = '',
  disabled = false
}) => {
  const [isSwiping, setIsSwiping] = useState(false);
  const [swipeDirection, setSwipeDirection] = useState<'left' | 'right' | 'up' | 'down' | null>(null);
  const [swipeDistance, setSwipeDistance] = useState(0);
  const elementRef = useRef<HTMLDivElement>(null);

  const handleSwipe = (direction: 'left' | 'right' | 'up' | 'down', distance: number) => {
    setIsSwiping(true);
    setSwipeDirection(direction);
    setSwipeDistance(distance);

    setTimeout(() => {
      setIsSwiping(false);
      setSwipeDirection(null);
      setSwipeDistance(0);
    }, 300);
  };

  useTouchGestures(
    {
      onSwipeLeft: () => {
        handleSwipe('left', 0);
        onSwipeLeft?.();
      },
      onSwipeRight: () => {
        handleSwipe('right', 0);
        onSwipeRight?.();
      },
      onSwipeUp: () => {
        handleSwipe('up', 0);
        onSwipeUp?.();
      },
      onSwipeDown: () => {
        handleSwipe('down', 0);
        onSwipeDown?.();
      },
      onLongPress,
      onDoubleTap,
      onSwipe: handleSwipe
    },
    {
      threshold,
      enabled: !disabled,
      preventDefault: false
    }
  );

  // Привязываем ref к элементу
  useEffect(() => {
    if (elementRef.current) {
      const ref = useTouchGestures as any;
      // Ref уже установлен через useTouchGestures
    }
  }, []);

  return (
    <div
      ref={elementRef}
      className={`relative ${className} ${isSwiping ? 'transition-transform duration-300' : ''}`}
      style={{
        transform: isSwiping && swipeDirection
          ? `translate${swipeDirection === 'left' || swipeDirection === 'right' ? 'X' : 'Y'}(${swipeDirection === 'left' || swipeDirection === 'up' ? '-' : ''}${Math.min(swipeDistance, 100)}px)`
          : undefined
      }}
    >
      {children}
    </div>
  );
};

