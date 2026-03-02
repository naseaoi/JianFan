
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { JuanTimeComponents, EmojiParticle } from '../types';

const JUAN_LEAVE_DATE = "2025-03-01";
const VIEWPORT_BOTTOM_THRESHOLD = 60; // Pixels from the bottom edge to trigger footer visibility
const HOVER_MEDIA_QUERY = '(hover: hover) and (pointer: fine)';

const FooterInfo: React.FC = () => {
  const [timeComponents, setTimeComponents] = useState<JuanTimeComponents | null>(null);
  const [particles, setParticles] = useState<EmojiParticle[]>([]);
  const [isFooterVisible, setIsFooterVisible] = useState<boolean>(false); // State for footer visibility
  const particleIdCounterRef = useRef(0); // Use ref for persistent counter
  const lastPointerYRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const footerVisibleRef = useRef(false);

  const calculateDaysDetailed = useCallback((): JuanTimeComponents => {
    const startDate = new Date(JUAN_LEAVE_DATE);
    const today = new Date();
    const timeDiff = startDate.getTime() - today.getTime();
    const totalDiff = Math.abs(timeDiff);

    const days = Math.floor(totalDiff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((totalDiff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((totalDiff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((totalDiff % (1000 * 60)) / 1000);

    return { days, hours, minutes, seconds, timeDiff };
  }, []);

  useEffect(() => {
    const updateMessage = () => {
      setTimeComponents(calculateDaysDetailed());
    };

    updateMessage();

    if (!isFooterVisible) {
      return;
    }

    const intervalId = window.setInterval(updateMessage, 1000);
    return () => window.clearInterval(intervalId);
  }, [calculateDaysDetailed, isFooterVisible]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }

    const mediaQuery = window.matchMedia(HOVER_MEDIA_QUERY);
    if (!mediaQuery.matches) {
      setIsFooterVisible(true);
      footerVisibleRef.current = true;
      return;
    }

    const updateVisibility = () => {
      rafIdRef.current = null;

      if (lastPointerYRef.current === null) {
        return;
      }

      const shouldShow = (window.innerHeight - lastPointerYRef.current) < VIEWPORT_BOTTOM_THRESHOLD;
      if (shouldShow !== footerVisibleRef.current) {
        footerVisibleRef.current = shouldShow;
        setIsFooterVisible(shouldShow);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      lastPointerYRef.current = event.clientY;
      if (rafIdRef.current === null) {
        rafIdRef.current = window.requestAnimationFrame(updateVisibility);
      }
    };

    document.documentElement.addEventListener('pointermove', handlePointerMove, { passive: true });

    return () => {
      document.documentElement.removeEventListener('pointermove', handlePointerMove);
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []); // Empty dependency array ensures this runs only on mount and unmount

  const handleMessageClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX;
    const y = event.clientY - rect.height / 2;

    const newParticleId = particleIdCounterRef.current++;
    const newParticle: EmojiParticle = {
      id: newParticleId,
      x: x,
      y: y,
      emoji: '😭',
    };
    setParticles(prev => [...prev, newParticle]);

    setTimeout(() => {
      setParticles(prev => prev.filter(p => p.id !== newParticle.id));
    }, 1500);
  };

  const getMessageText = () => {
    if (!timeComponents) return "";
    const { days, hours, timeDiff } = timeComponents;
    if (timeDiff > 0) {
      return `🕘距离娟离开还有${days}天${hours}小时😭`;
    } else {
      return `🕘娟离开的第${days}天${hours}小时😭`;
    }
  };

  return (
    <>
      <div
        id="juan-message"
        className={`
          fixed bottom-4 left-1/2 z-40 w-[min(92vw,640px)] -translate-x-1/2 px-5 py-3 text-center
          bg-white/80 dark:bg-black/40
          backdrop-blur-xl
          border border-white/50 dark:border-white/10
          rounded-3xl
          text-gray-700 dark:text-neutral-200 text-sm
          cursor-pointer
          shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]
          transform transition-all duration-300 ease-in-out
          ${isFooterVisible ? 'translate-y-0 opacity-95' : 'translate-y-full opacity-0 pointer-events-none'}
        `}
        onClick={handleMessageClick}
        aria-hidden={!isFooterVisible}
      >
        {getMessageText()}
      </div>
      <div id="emoji-particle-container" className="fixed top-0 left-0 w-full h-full pointer-events-none z-[9999] overflow-hidden">
        {particles.map(p => (
          <span
            key={p.id}
            className="absolute text-2xl animate-emoji-fade-out"
            style={{ left: `${p.x}px`, top: `${p.y}px`, transform: 'translateX(-50%) translateY(-50%)' }}
          >
            {p.emoji}
          </span>
        ))}
      </div>
    </>
  );
};

export default FooterInfo;
