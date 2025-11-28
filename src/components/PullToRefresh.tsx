/**
 * Pull to Refresh Component
 * Компонент для обновления данных притягиванием вниз
 */

import React, { useState, useRef, useEffect } from 'react';
import { useTouchGestures } from '../hooks/useTouchGestures';

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void;
  children: React.ReactNode;
  threshold?: number;
  disabled?: boolean;
  pullText?: string;
  releaseText?: string;
  refreshingText?: string;
}

export const PullToRefresh: React.FC<PullToRefreshProps> = ({
  onRefresh,
  children,
  threshold = 80,
  disabled = false,
  pullText = 'Потяните вниз для обновления',
  releaseText = 'Отпустите для обновления',
  refreshingText = 'Обновление...'
}) => {
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [canRefresh, setCanRefresh] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const startYRef = useRef<number>(0);
  const isPullingRef = useRef<boolean>(false);

  const handleRefresh = async () => {
    if (isRefreshing || !canRefresh) return;
    
    setIsRefreshing(true);
    setCanRefresh(false);
    
    try {
      await onRefresh();
    } catch (error) {
      console.error('Refresh error:', error);
    } finally {
      setIsRefreshing(false);
      setPullDistance(0);
    }
  };

  const handleTouchStart = (e: TouchEvent) => {
    if (disabled || isRefreshing) return;
    
    // Проверяем, что скролл в самом верху
    const container = containerRef.current;
    if (container && container.scrollTop === 0) {
      isPullingRef.current = true;
      startYRef.current = e.touches[0].clientY;
    }
  };

  const handleTouchMove = (e: TouchEvent) => {
    if (!isPullingRef.current || disabled || isRefreshing) return;

    const currentY = e.touches[0].clientY;
    const distance = Math.max(0, currentY - startYRef.current);
    
    if (distance > 0 && containerRef.current?.scrollTop === 0) {
      setPullDistance(distance);
      setCanRefresh(distance >= threshold);
      
      if (distance > 0) {
        e.preventDefault();
      }
    }
  };

  const handleTouchEnd = () => {
    if (!isPullingRef.current) return;
    
    isPullingRef.current = false;
    
    if (canRefresh && !isRefreshing) {
      handleRefresh();
    } else {
      setPullDistance(0);
      setCanRefresh(false);
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container || disabled) return;

    container.addEventListener('touchstart', handleTouchStart, { passive: false });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });

    return () => {
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
    };
  }, [disabled, isRefreshing, canRefresh]);

  const progress = Math.min(pullDistance / threshold, 1);
  const rotation = progress * 360;

  return (
    <div
      ref={containerRef}
      className="relative overflow-auto"
      style={{
        touchAction: 'pan-y'
      }}
    >
      {/* Pull to refresh indicator */}
      {pullDistance > 0 && (
        <div
          className="absolute top-0 left-0 right-0 flex items-center justify-center bg-slate-100 dark:bg-slate-800 transition-all duration-200 z-50"
          style={{
            height: `${Math.min(pullDistance, threshold * 1.5)}px`,
            opacity: Math.min(progress, 1)
          }}
        >
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full transition-transform duration-200"
              style={{
                transform: `rotate(${rotation}deg)`,
                opacity: isRefreshing ? 1 : progress
              }}
            />
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              {isRefreshing
                ? refreshingText
                : canRefresh
                ? releaseText
                : pullText}
            </span>
          </div>
        </div>
      )}

      {/* Content */}
      <div
        style={{
          transform: `translateY(${Math.min(pullDistance, threshold)}px)`,
          transition: isRefreshing ? 'transform 0.3s' : 'none'
        }}
      >
        {children}
      </div>
    </div>
  );
};

