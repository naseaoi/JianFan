
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Theme, NotificationItem } from './types';
import MainTextArea from './components/MainTextArea';
import ActionButtonsPanel from './components/ActionButtonsPanel';
import NotificationToast from './components/NotificationToast';
import FooterInfo from './components/FooterInfo';
import SettingsPanel from './components/SettingsPanel';

// SVG Icons
const FullscreenEnterIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3.75v4.5m0-4.5h4.5m-4.5 0L9.75 9.75M20.25 3.75v4.5m0-4.5h-4.5m4.5 0L14.25 9.75M3.75 20.25v-4.5m0 4.5h4.5m-4.5 0L9.75 14.25m10.5 5.25v-4.5m0 4.5h-4.5m4.5 0L14.25 14.25" />
  </svg>
);

const FullscreenExitIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5M15 15l5.25 5.25" />
  </svg>
);

const SettingsIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M9.95401 2.2106C11.2876 1.93144 12.6807 1.92263 14.0449 2.20785C14.2219 3.3674 14.9048 4.43892 15.9997 5.07103C17.0945 5.70313 18.364 5.75884 19.4566 5.3323C20.3858 6.37118 21.0747 7.58203 21.4997 8.87652C20.5852 9.60958 19.9997 10.736 19.9997 11.9992C19.9997 13.2632 20.5859 14.3902 21.5013 15.1232C21.29 15.7636 21.0104 16.3922 20.6599 16.9992C20.3094 17.6063 19.9049 18.1627 19.4559 18.6659C18.3634 18.2396 17.0943 18.2955 15.9997 18.9274C14.9057 19.559 14.223 20.6294 14.0453 21.7879C12.7118 22.067 11.3187 22.0758 9.95443 21.7906C9.77748 20.6311 9.09451 19.5595 7.99967 18.9274C6.90484 18.2953 5.63539 18.2396 4.54272 18.6662C3.61357 17.6273 2.92466 16.4164 2.49964 15.1219C3.41412 14.3889 3.99968 13.2624 3.99968 11.9992C3.99968 10.7353 3.41344 9.60827 2.49805 8.87524C2.70933 8.23482 2.98894 7.60629 3.33942 6.99923C3.68991 6.39217 4.09443 5.83576 4.54341 5.33257C5.63593 5.75881 6.90507 5.703 7.99967 5.07103C9.09364 4.43942 9.7764 3.3691 9.95401 2.2106ZM11.9997 14.9992C13.6565 14.9992 14.9997 13.6561 14.9997 11.9992C14.9997 10.3424 13.6565 8.99923 11.9997 8.99923C10.3428 8.99923 8.99967 10.3424 8.99967 11.9992C8.99967 13.6561 10.3428 14.9992 11.9997 14.9992Z"></path>
  </svg>
);

const UndoIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 7V11L2 6L8 1V5H13C17.4183 5 21 8.58172 21 13C21 17.4183 17.4183 21 13 21H4V19H13C16.3137 19 19 16.3137 19 13C19 9.68629 16.3137 7 13 7H8Z"></path>
  </svg>
);

// Helper function to determine the initial theme
const getInitialTheme = (): Theme => {
  if (typeof window === 'undefined') return 'system';
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme === 'light' || savedTheme === 'dark' || savedTheme === 'system') {
    return savedTheme as Theme;
  }
  return 'system';
};


const App: React.FC = () => {
  const [text, setText] = useState<string>(() => localStorage.getItem('savedText') || '');
  const [history, setHistory] = useState<string[]>([]);
  const [historyLimit, setHistoryLimit] = useState<number>(10);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [isAppFullscreen, setIsAppFullscreen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [customPunctuation, setCustomPunctuation] = useState<string>('');
  const [isPortrait, setIsPortrait] = useState<boolean>(typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : true);

  const openCCConverterRef = useRef<{
    cn2tw: (text: string) => string;
    tw2cn: (text: string) => string;
  } | null>(null);

  useEffect(() => {
    localStorage.setItem('savedText', text);
  }, [text]);

  useEffect(() => {
    if (window.OpenCC) {
      try {
        openCCConverterRef.current = {
          cn2tw: window.OpenCC.Converter({ from: 'cn', to: 'tw' }),
          tw2cn: window.OpenCC.Converter({ from: 'tw', to: 'cn' }),
        };
      } catch (error) {
        console.error("Error initializing OpenCC:", error);
      }
    } else {
      console.warn("OpenCC library not found. Conversion features will be unavailable.");
    }
  }, []);

  useEffect(() => {
    const checkOrientation = () => setIsPortrait(window.innerHeight > window.innerWidth);
    window.addEventListener('resize', checkOrientation);
    checkOrientation();
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const showNotification = useCallback((message: string) => {
    const newItem = { message, id: Date.now() };
    // Add new notification and keep a maximum of 3
    setNotifications(prev => [...prev, newItem].slice(-3));
  }, []);

  const dismissNotification = useCallback((id: number) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const updateText = useCallback((newText: string, showNotif: boolean = true, notifMessage?: string) => {
    const currentText = text;
    if (currentText !== newText) {
      setHistory(prev => {
        const newHistory = [...prev, currentText];
        return newHistory.slice(-historyLimit);
      });
      setText(newText);
      if (showNotif) {
        showNotification(notifMessage || '操作完成');
      }
    } else if (showNotif) {
      showNotification('内容无变化');
    }
  }, [showNotification, text, historyLimit]);

  const handleTextChange = (newText: string) => {
    setText(newText);
  };

  const handleUndo = () => {
    if (history.length > 0) {
      const previousText = history[history.length - 1];
      setHistory(prev => prev.slice(0, -1));
      setText(previousText);
      showNotification('已撤销');
    } else {
      showNotification('没有可撤销的操作');
    }
  };

  const handleRestoreHistory = (restoredText: string) => {
    updateText(restoredText, true, '已恢复历史记录');
  };

  const handleConvert = (from: string, to: string) => {
    if (!openCCConverterRef.current) {
      showNotification("转换功能不可用");
      return;
    }
    const converter = from === 'cn' ? openCCConverterRef.current.cn2tw : openCCConverterRef.current.tw2cn;
    if (!text.trim()) {
        showNotification("请输入文本后再转换");
        return;
    }
    updateText(converter(text), true, `已转为${to === 'tw' ? '繁体' : '简体'}`);
  };

  const handleCopy = () => {
    if (!text) {
      showNotification("内容为空");
      return;
    }
    navigator.clipboard.writeText(text)
      .then(() => showNotification('已复制到剪贴板'))
      .catch(err => {
        console.error('Failed to copy: ', err);
        showNotification('复制失败');
      });
  };

  const handleClear = () => {
    if (!text) {
        showNotification("内容已为空");
        return;
    }
    updateText('', true, '已清空');
  };

  const handleRemoveParentheses = () => {
    const originalText = text;
    if (!originalText.trim()) {
      showNotification("内容为空");
      return;
    }

    const parenPatterns = [
      /（[^（）]*?）/g, /｛[^｛｝]*?｝/g, /【[^【】]*?】/g,
      /\([^()]*?\)/g, /\{[^{}]*?\}/g, /\[[^[\]]*?\]/g,
    ];
    let newText = originalText;
    let textChangedInIteration;
    do {
      textChangedInIteration = false;
      for (const pattern of parenPatterns) {
        const replacedText = newText.replace(pattern, '');
        if (replacedText !== newText) {
          newText = replacedText;
          textChangedInIteration = true;
        }
      }
    } while (textChangedInIteration);
    updateText(newText, true, '括号及其内容已去除');
  };

  const handleRemoveChinese = () => {
    const newText = text.split('\n').filter(line => !/[\u4e00-\u9fa5]/.test(line)).join('\n');
    updateText(newText, true, '中文行已去除');
  };

  const handleAutoWrapLines = () => {
    const newText = text
        .split('\n')
        .map(line => line.replace(/([，。？！,.?!])\s*/g, '$1\n').trim())
        .join('\n')
        .replace(/\n{2,}/g, '\n');
    updateText(newText, true, '已自动换行');
  };

  const handleToggleFullWidth = () => {
    const toFullWidth = (char: string) => {
      const code = char.charCodeAt(0);
      if (code > 32 && code < 127) return String.fromCharCode(code + 65248);
      if (code === 32) return String.fromCharCode(12288);
      return char;
    };
    const toHalfWidth = (char: string) => {
      const code = char.charCodeAt(0);
      if (code > 65280 && code < 65375) return String.fromCharCode(code - 65248);
      if (code === 12288) return String.fromCharCode(32);
      return char;
    };
    const hasHalfWidthPunct = /[!,.:;?]/.test(text);
    const newText = Array.from(text).map(hasHalfWidthPunct ? toFullWidth : toHalfWidth).join('');
    updateText(newText, true, `已转换为${hasHalfWidthPunct ? '全角' : '半角'}`);
  };

  const handleRemoveEmptyLines = () => {
    const newText = text.split('\n').filter(line => line.trim() !== '').join('\n');
    updateText(newText, true, '空行已去除');
  };

  const handleApplyCustomPunctuation = () => {
    if (!customPunctuation.trim()) {
      showNotification('请输入有效的句末符号');
      return;
    }
    const newText = text
      .split('\n')
      .map(line => {
        line = line.trimEnd();
        if (line === '') return '';
        const endsWithPunctuation = /[.,;:?!。，；：？！]$/.test(line);
        return endsWithPunctuation ? line : line + customPunctuation;
      })
      .join('\n');
    updateText(newText, true, `句末符号 (${customPunctuation}) 已应用`);
  };

  const handleRemoveEndOfLinePunctuation = () => {
    const newText = text
      .split('\n')
      .map(line => line.replace(/[.,;:?!。，；：？！"'`~（）()<>{}[\]、—…\s]*$/, ''))
      .join('\n');
    updateText(newText, true, '句末标点已去除');
  };

  // Theme management effect
  useEffect(() => {
    const applyTheme = () => {
      const isDark = 
        theme === 'dark' || 
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      
      document.documentElement.classList.toggle('dark', isDark);
    };

    applyTheme();

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemChange = () => {
      if (theme === 'system') {
        applyTheme();
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, [theme]);

  const handleThemeChange = (newTheme: Theme) => {
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const toggleAppFullscreen = useCallback(() => {
    setIsAppFullscreen(prev => !prev);
  }, []);

  const charCount = text.length;
  const lineCount = text.split('\n').length;

  // Glassmorphism Base Classes for the App Container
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
    // Increased rounding and added a softer, colored shadow for "float" effect
    appContainerClasses += ' relative rounded-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]';
    if (isPortrait) {
      appContainerClasses += ' w-full max-w-[min(92vw,540px)] h-full max-h-[92vh]';
    } else {
      appContainerClasses += ' w-full max-w-screen-xl aspect-[16/9] max-h-[90vh]'; 
    }
  }

  const isMobileOrPortraitLayout = isPortrait || (typeof window !== 'undefined' && window.innerWidth < 768);

  const mainContentLayoutClasses = isMobileOrPortraitLayout
    ? 'flex-col space-y-4'
    : 'flex-row space-x-6';

  const mainContainerScrollClass = isMobileOrPortraitLayout ? 'overflow-y-auto custom-scrollbar' : 'overflow-hidden';

  let textAreaWidthClass: string;
  let panelWidthClass: string;

  if (isMobileOrPortraitLayout) {
    textAreaWidthClass = 'w-full';
    panelWidthClass = 'w-full flex-shrink-0';
  } else {
    if (isAppFullscreen) {
      textAreaWidthClass = 'w-3/4';
      panelWidthClass = 'w-1/4';
    } else {
      textAreaWidthClass = 'w-3/5';
      panelWidthClass = 'w-2/5';
    }
  }
  
  // Panel now uses transparency to blend with the glass container
  const panelContainerClasses = `
    p-5 rounded-2xl flex flex-col order-2
    bg-white/50 dark:bg-white/5 
    border border-white/40 dark:border-white/5
    shadow-sm backdrop-blur-md
    transition-all duration-300 ease-in-out
    ${panelWidthClass}
    ${!isMobileOrPortraitLayout ? 'h-full custom-scrollbar overflow-y-auto' : ''}
  `;

  return (
    <>
      <div className={appContainerClasses}>
        <header className="relative flex items-center justify-between px-6 py-4 border-b border-gray-200/50 dark:border-white/10 flex-shrink-0">
          <h1 className="text-xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-sky-600 to-indigo-600 dark:from-sky-400 dark:to-indigo-400">
            文本编辑工具
          </h1>
          <div className="flex items-center space-x-1.5">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-all duration-200 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
              title="撤销编辑"
              aria-label="撤销编辑"
            >
              <UndoIcon />
            </button>
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-all duration-200 active:scale-95"
              title="设置"
              aria-label="打开设置"
            >
              <SettingsIcon />
            </button>
            <button
              onClick={toggleAppFullscreen}
              className="p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-all duration-200 active:scale-95"
              title={isAppFullscreen ? '退出容器全屏' : '容器全屏'}
              aria-label={isAppFullscreen ? '退出容器全屏' : '容器全屏'}
            >
              {isAppFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
            </button>
          </div>
        </header>

        <main className={`
          flex flex-grow p-4 md:p-6 min-h-0
          ${mainContentLayoutClasses}
          ${mainContainerScrollClass}
        `}>
          <div className={`
            flex flex-col min-h-0 order-1 flex-grow
            ${textAreaWidthClass}
          `}>
            <MainTextArea
              value={text}
              onChange={handleTextChange}
              onCopy={handleCopy}
              onClear={handleClear}
              placeholder="在此处输入文本..."
              charCount={charCount}
              lineCount={lineCount}
            />
          </div>

          <div className={panelContainerClasses}>
            <ActionButtonsPanel
              onConvert={handleConvert}
              onRemoveParentheses={handleRemoveParentheses}
              onRemoveChinese={handleRemoveChinese}
              onAutoWrapLines={handleAutoWrapLines}
              onToggleFullWidth={handleToggleFullWidth}
              onRemoveEmptyLines={handleRemoveEmptyLines}
              onApplyCustomPunctuation={handleApplyCustomPunctuation}
              customPunctuation={customPunctuation}
              onCustomPunctuationChange={setCustomPunctuation}
              onRemoveEndOfLinePunctuation={handleRemoveEndOfLinePunctuation}
            />
          </div>
        </main>
      </div>

      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        theme={theme}
        onToggleTheme={handleThemeChange}
        historyLimit={historyLimit}
        onHistoryLimitChange={setHistoryLimit}
        history={history}
        onRestoreHistory={handleRestoreHistory}
      />

      {!isAppFullscreen && <FooterInfo />}
      
      {/* Notification Container */}
      <div className="fixed bottom-6 right-6 z-[60] w-full max-w-sm pointer-events-none" aria-live="assertive">
        <div className="relative w-full flex flex-col items-end space-y-2">
          {notifications.map((n, index) => (
            <NotificationToast
              key={n.id}
              message={n.message}
              position={notifications.length - 1 - index}
              onDismiss={() => dismissNotification(n.id)}
            />
          ))}
        </div>
      </div>
    </>
  );
};

export default App;
