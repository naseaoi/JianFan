
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { JuanTimeComponents, EmojiParticle } from '../types';

const JUAN_LEAVE_DATE = "2025-03-01";
const VIEWPORT_BOTTOM_THRESHOLD = 15; // Pixels from the bottom edge to trigger footer visibility

const FooterInfo: React.FC = () => {
  const [timeComponents, setTimeComponents] = useState<JuanTimeComponents | null>(null);
  const [particles, setParticles] = useState<EmojiParticle[]>([]);
  const [isFooterVisible, setIsFooterVisible] = useState<boolean>(false); // State for footer visibility
  const particleIdCounterRef = useRef(0); // Use ref for persistent counter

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
    const intervalId = setInterval(updateMessage, 1000);
    return () => clearInterval(intervalId);
  }, [calculateDaysDetailed]);

  useEffect(() => {
    const handleMouseMove = (event: MouseEvent) => {
      if ((window.innerHeight - event.clientY) < VIEWPORT_BOTTOM_THRESHOLD) {
        setIsFooterVisible(true);
      } else {
        setIsFooterVisible(false);
      }
    };

    // Listen to mousemove on the whole document element
    document.documentElement.addEventListener('mousemove', handleMouseMove);

    return () => {
      document.documentElement.removeEventListener('mousemove', handleMouseMove);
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
      return `🕘距离娟离开还有${days}天${hours}小时，舍不得TA😭`;
    } else {
      return `🕘娟离开的第${days}天${hours}小时，想TA😭`;
    }
  };

  return (
    <>
      <div
        id="juan-message"
        className={`
          fixed bottom-0 left-0 right-0 w-full text-center p-3
          bg-gray-100 dark:bg-neutral-800
          text-gray-600 dark:text-neutral-300 text-sm
          cursor-pointer shadow-inner-top z-40
          transform transition-all duration-300 ease-in-out
          ${isFooterVisible ? 'translate-y-0 opacity-80' : 'translate-y-full opacity-0 pointer-events-none'}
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
