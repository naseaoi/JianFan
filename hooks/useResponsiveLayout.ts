import { useEffect, useMemo, useState } from 'react';

interface ResponsiveLayoutState {
  isPortrait: boolean;
  isNarrowViewport: boolean;
}

const readResponsiveLayoutState = (): ResponsiveLayoutState => {
  if (typeof window === 'undefined') {
    return {
      isPortrait: true,
      isNarrowViewport: true,
    };
  }

  return {
    isPortrait: window.innerHeight > window.innerWidth,
    isNarrowViewport: window.innerWidth < 768,
  };
};

export function useResponsiveLayout(isAppFullscreen: boolean) {
  const [layoutState, setLayoutState] = useState<ResponsiveLayoutState>(readResponsiveLayoutState);

  useEffect(() => {
    const updateLayoutState = () => setLayoutState(readResponsiveLayoutState());
    window.addEventListener('resize', updateLayoutState);
    updateLayoutState();
    return () => window.removeEventListener('resize', updateLayoutState);
  }, []);

  return useMemo(() => {
    const { isPortrait, isNarrowViewport } = layoutState;
    const isMobileOrPortraitLayout = isPortrait || isNarrowViewport;

    let appContainerClasses = `
      flex flex-col overflow-hidden
      bg-white/80 dark:bg-black/40
      backdrop-blur-xl
      border border-white/50 dark:border-white/10
      transition-all duration-500 ease-in-out
    `;

    if (isAppFullscreen) {
      appContainerClasses += ' fixed inset-0 z-50 rounded-none shadow-none';
    } else {
      appContainerClasses +=
        ' relative rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]';
      if (isPortrait) {
        appContainerClasses += ' w-full max-w-[min(92vw,540px)] h-full max-h-[92vh]';
      } else {
        appContainerClasses += ' w-full max-w-screen-xl aspect-[16/9] max-h-[90vh]';
      }
    }

    const mainContentLayoutClasses = isMobileOrPortraitLayout ? 'flex-col space-y-4' : 'flex-row space-x-6';
    const textAreaWidthClass = isMobileOrPortraitLayout
      ? 'w-full h-[34dvh] min-h-[13rem] max-h-[20rem] flex-shrink-0'
      : isAppFullscreen
        ? 'w-3/4'
        : 'w-3/5';
    const panelWidthClass = isMobileOrPortraitLayout ? 'w-full flex-grow min-h-0' : isAppFullscreen ? 'w-1/4' : 'w-2/5';

    const panelContainerClasses = `
      p-4 md:p-5 rounded-2xl flex flex-col order-2
      bg-white/50 dark:bg-white/5
      border border-white/40 dark:border-white/5
      shadow-sm backdrop-blur-md
      transition-all duration-300 ease-in-out
      ${panelWidthClass}
      overflow-hidden md:overflow-y-auto md:custom-scrollbar
    `;

    return {
      appContainerClasses,
      mainContentLayoutClasses,
      mainContainerScrollClass: 'overflow-hidden',
      textAreaWidthClass,
      panelContainerClasses,
    };
  }, [isAppFullscreen, layoutState]);
}
