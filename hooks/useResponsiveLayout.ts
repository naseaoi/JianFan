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
      flex flex-col w-screen h-dvh overflow-hidden
      bg-[#F8FAFC] dark:bg-[#090A0F]
      text-slate-900 dark:text-zinc-100
      transition-colors duration-200
    `;

    if (isAppFullscreen) {
      appContainerClasses += ' fixed inset-0 z-50';
    } else {
      appContainerClasses += ' relative';
    }

    const mainContentLayoutClasses = isMobileOrPortraitLayout ? 'flex-col' : 'flex-row';

    const textAreaWidthClass = isMobileOrPortraitLayout
      ? 'w-full h-[36dvh] min-h-[12.5rem] max-h-[20rem] flex-shrink-0 border-b border-slate-200/85 dark:border-white/[0.07]'
      : isAppFullscreen
        ? 'w-[72%] xl:w-[75%] min-w-0'
        : 'flex-1 min-w-0';

    const panelWidthClass = isMobileOrPortraitLayout
      ? 'w-full flex-grow min-h-0'
      : isAppFullscreen
        ? 'w-[28%] xl:w-[25%] min-w-[350px] max-w-[440px] border-l border-slate-200/85 dark:border-white/[0.07]'
        : 'w-[370px] lg:w-[400px] xl:w-[430px] flex-shrink-0 border-l border-slate-200/85 dark:border-white/[0.07]';

    const panelContainerClasses = `
      px-3.5 py-2.5 md:px-4 md:py-3 flex flex-col order-2
      bg-[#F1F5F9]/85 dark:bg-[#0D0F16]/95
      backdrop-blur-xl
      transition-colors duration-200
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
