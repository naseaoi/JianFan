import React, { useEffect, useRef, useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Info, RotateCcw, Sparkles, X } from 'lucide-react';
import { getButtonLabelProps } from '../utils/buttonA11y';

interface NotificationToastProps {
  message: string;
  onDismiss: () => void;
  position: number;
  isStackHovered?: boolean;
}

type ToastTone = 'success' | 'info' | 'restore';

function resolveToastTone(message: string): ToastTone {
  if (message.includes('无变化') || message.includes('上限') || message.includes('失败') || message.includes('降级')) {
    return 'info';
  }
  if (message.includes('恢复') || message.includes('撤销') || message.includes('重做')) {
    return 'restore';
  }
  return 'success';
}

const ToneBadge: React.FC<{ tone: ToastTone }> = ({ tone }) => {
  if (tone === 'info') {
    return (
      <motion.div
        initial={{ scale: 0.5, rotate: -20, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 24, delay: 0.04 }}
        className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 ring-1 ring-amber-500/30 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/30"
        aria-hidden="true"
      >
        <Info className="h-3.5 w-3.5" strokeWidth={2.4} />
      </motion.div>
    );
  }

  if (tone === 'restore') {
    return (
      <motion.div
        initial={{ scale: 0.5, rotate: -45, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 24, delay: 0.04 }}
        className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 ring-1 ring-indigo-500/30 dark:bg-indigo-400/20 dark:text-indigo-300 dark:ring-indigo-400/35"
        aria-hidden="true"
      >
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.4} />
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ scale: 0.4, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 560, damping: 22, delay: 0.04 }}
      className="inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 ring-1 ring-emerald-500/30 dark:bg-emerald-400/20 dark:text-emerald-300 dark:ring-emerald-400/35"
      aria-hidden="true"
    >
      <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
    </motion.div>
  );
};

const NOTIFICATION_LIFETIME = 1800;

const NotificationToast: React.FC<NotificationToastProps> = ({
  message,
  onDismiss,
  position,
  isStackHovered = false,
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const dismissTimerRef = useRef<number | undefined>(undefined);
  const onDismissRef = useRef(onDismiss);

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  const handleDismiss = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = undefined;
    }
    onDismissRef.current();
  }, []);

  useEffect(() => {
    if (isPaused || isStackHovered) {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
        dismissTimerRef.current = undefined;
      }
      return;
    }

    dismissTimerRef.current = window.setTimeout(() => {
      handleDismiss();
    }, NOTIFICATION_LIFETIME);

    return () => {
      if (dismissTimerRef.current) {
        clearTimeout(dismissTimerRef.current);
      }
    };
  }, [handleDismiss, isPaused, isStackHovered]);

  const tone = resolveToastTone(message);
  const yOffset = isStackHovered ? position * 48 : position * 10;
  const scale = isStackHovered ? 1 : Math.max(0.88, 1 - position * 0.045);
  const opacity = position > 2 ? 0 : isStackHovered ? 1 : Math.max(0.65, 1 - position * 0.16);

  const progressColorClass =
    tone === 'info'
      ? 'from-amber-500/80 to-amber-400/40'
      : tone === 'restore'
        ? 'from-indigo-500/80 to-sky-400/40'
        : 'from-emerald-500/80 to-teal-400/40';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: -28, scale: 0.88 }}
      animate={{
        opacity,
        y: yOffset,
        scale,
      }}
      exit={{ opacity: 0, y: -20, scale: 0.9, transition: { duration: 0.16, ease: 'easeIn' } }}
      transition={{
        type: 'spring',
        stiffness: 460,
        damping: 30,
        mass: 0.75,
      }}
      style={{ zIndex: 100 - position }}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="pointer-events-auto absolute top-0 left-0 right-0 mx-auto flex w-fit max-w-full justify-center"
    >
      <div className="toast-hud-surface relative flex min-w-[200px] max-w-[min(92vw,360px)] items-center gap-2.5 overflow-hidden rounded-full border py-2 pl-2.5 pr-2 backdrop-blur-2xl">
        <ToneBadge tone={tone} />

        <span className="truncate text-[13px] font-medium tracking-tight text-slate-800 dark:text-zinc-100">
          {message}
        </span>

        <Sparkles
          className="hidden h-3 w-3 flex-shrink-0 text-indigo-400/50 dark:text-indigo-300/40 sm:block"
          aria-hidden="true"
        />

        <motion.button
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.9 }}
          type="button"
          onClick={handleDismiss}
          className="ms-auto inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white"
          {...getButtonLabelProps('关闭通知')}
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </motion.button>

        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: isPaused || isStackHovered ? 1 : 0 }}
          transition={{
            duration: isPaused || isStackHovered ? 0.2 : NOTIFICATION_LIFETIME / 1000,
            ease: 'linear',
          }}
          style={{ transformOrigin: 'left' }}
          className={`pointer-events-none absolute inset-x-3 bottom-0 h-[1.5px] bg-gradient-to-r ${progressColorClass}`}
          aria-hidden="true"
        />
      </div>
    </motion.div>
  );
};

export default NotificationToast;
