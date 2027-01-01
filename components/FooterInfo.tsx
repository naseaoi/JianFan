import React, { useState, useEffect, useCallback, useRef } from 'react';
import { JuanTimeComponents, EmojiParticle } from '../types';

const JUAN_LEAVE_DATE = '2025-03-01';
const VIEWPORT_BOTTOM_THRESHOLD = 60;
const HOVER_MEDIA_QUERY = '(hover: hover) and (pointer: fine)';

const FooterInfo: React.FC = () => {
  const [timeComponents, setTimeComponents] = useState<JuanTimeComponents | null>(null);
  const [particles, setParticles] = useState<EmojiParticle[]>([]);
  const [isFooterVisible, setIsFooterVisible] = useState<boolean>(false);
  const particleIdCounterRef = useRef(0);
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
      return;
    }

    const updateVisibility = () => {
      rafIdRef.current = null;

      if (lastPointerYRef.current === null) {
        return;
      }

      const shouldShow = window.innerHeight - lastPointerYRef.current < VIEWPORT_BOTTOM_THRESHOLD;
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
  }, []);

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
    setParticles((prev) => [...prev, newParticle]);

    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== newParticle.id));
    }, 1500);
  };

  const getMessageText = () => {
    if (!timeComponents) return '';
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
        className={`fixed bottom-4 left-1/2 z-40 w-[min(92vw,640px)] -translate-x-1/2 cursor-pointer rounded-md border border-line bg-sheet px-5 py-2.5 text-center text-sm tabular-nums text-ink transition-[transform,opacity] duration-200 ${
          isFooterVisible ? 'translate-y-0 opacity-95' : 'pointer-events-none translate-y-full opacity-0'
        }`}
        onClick={handleMessageClick}
        aria-hidden={!isFooterVisible}
      >
        {getMessageText()}
      </div>
      <div
        id="emoji-particle-container"
        className="pointer-events-none fixed left-0 top-0 z-[9999] h-full w-full overflow-hidden"
      >
        {particles.map((p) => (
          <span
            key={p.id}
            className="animate-emoji-fade-out absolute text-2xl"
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
