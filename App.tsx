import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Theme, NotificationState } from './types';
import MainTextArea from './components/MainTextArea';
import ActionButtonsPanel from './components/ActionButtonsPanel';
import NotificationToast from './components/NotificationToast';
import FooterInfo from './components/FooterInfo';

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

const SunIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path stroke="none" d="M0 0h24v24H0z" fill="none"/>
    <path d="M12 12m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0" />
    <path d="M3 12h1m8 -9v1m8 8h1m-9 8v1m-6.4 -15.4l.7 .7m12.1 -.7l-.7 .7m0 11.4l.7 .7m-12.1 -.7l-.7 .7" />
  </svg>
);

const MoonIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21c3.089 0 5.897-1.156 7.996-3.002S21.752 15.002 21.752 15.002z" />
  </svg>
);

const UndoIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" className={className} viewBox="0 0 24 24" fill="currentColor">
    <path d="M8 7V11L2 6L8 1V5H13C17.4183 5 21 8.58172 21 13C21 17.4183 17.4183 21 13 21H4V19H13C16.3137 19 19 16.3137 19 13C19 9.68629 16.3137 7 13 7H8Z"></path>
  </svg>
);

// Helper function to determine the initial theme
const getInitialTheme = (): Theme => {
  // 1. Priority: User's choice in localStorage
  const savedTheme = localStorage.getItem('theme');
  if (savedTheme && (savedTheme === 'light' || savedTheme === 'dark')) {
    return savedTheme as Theme;
  }
  // 2. Fallback: System preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  // 3. Default
  return 'light';
};


const App: React.FC = () => {
  const [text, setText] = useState<string>(() => {
    // Load saved text from localStorage or default to empty string
    return localStorage.getItem('savedText') || '';
  });
  const [history, setHistory] = useState<string[]>([]);
  const [notification, setNotification] = useState<NotificationState>({ message: '', show: false, key: 0 });
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [isAppFullscreen, setIsAppFullscreen] = useState<boolean>(false);
  const [customPunctuation, setCustomPunctuation] = useState<string>(''); // Default to empty
  const [isPortrait, setIsPortrait] = useState<boolean>(typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : true);

  const openCCConverterRef = useRef<{
    cn2tw: (text: string) => string;
    tw2cn: (text: string) => string;
  } | null>(null);

  // Effect to save text to localStorage whenever it changes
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
        showNotification("繁简转换库加载失败");
      }
    } else {
      console.warn("OpenCC library not found. Conversion features will be unavailable.");
       showNotification("OpenCC库未找到");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const checkOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    window.addEventListener('resize', checkOrientation);
    checkOrientation(); // Initial check
    return () => window.removeEventListener('resize', checkOrientation);
  }, []);

  const showNotification = useCallback((message: string) => {
    setNotification(prev => ({ message, show: true, key: prev.key + 1 }));
  }, []);

  const dismissNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, show: false }));
  }, []);

  const updateText = useCallback((newText: string, showNotif: boolean = true, notifMessage?: string) => {
    const currentText = localStorage.getItem('savedText') || ''; // Get current value for comparison
    if (currentText !== newText) {
      setHistory(prev => [...prev, currentText]); // Save old text (from localStorage/state) to history
      setText(newText); // This will trigger the useEffect to save to localStorage
      if (showNotif) {
        showNotification(notifMessage || '操作完成');
      }
    } else if (showNotif) {
      showNotification('内容无变化');
    }
  }, [showNotification]); // Removed `text` from dependency array as it might cause stale closures

  const handleTextChange = (newText: string) => {
    setText(newText); // This will trigger the useEffect to save to localStorage
  };

  const handleUndo = () => {
    if (history.length > 0) {
      const previousText = history[history.length - 1];
      setHistory(prev => prev.slice(0, -1));
      setText(previousText); // This will trigger the useEffect to save to localStorage
      showNotification('已撤销');
    } else {
      showNotification('没有可撤销的操作');
    }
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
    updateText('', true, '已清空'); // updateText will handle saving empty string to localStorage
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

  // Effect to apply theme class and save to localStorage
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    // Only save to localStorage if it's different from the initial system-derived theme,
    // or if the user explicitly clicks the toggle button.
    // The toggle function will handle this saving explicitly.
  }, [theme]);

  // Effect to listen for system theme changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleThemeChange = (e: MediaQueryListEvent) => {
      // Only apply system theme change if the user has NOT made a manual choice
      if (!localStorage.getItem('theme')) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };
    mediaQuery.addEventListener('change', handleThemeChange);
    return () => mediaQuery.removeEventListener('change', handleThemeChange);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme); // User makes an explicit choice
    showNotification(`主题切换为 ${newTheme === 'dark' ? '深色' : '浅色'}`);
  };

  const toggleAppFullscreen = useCallback(() => {
    setIsAppFullscreen(prev => !prev);
  }, []);

  const charCount = text.length;
  const lineCount = text.split('\n').length;

  let appContainerClasses = `flex flex-col overflow-hidden bg-white dark:bg-neutral-900 transition-all duration-300 ease-in-out`;
  if (isAppFullscreen) {
    appContainerClasses += ' fixed inset-0 z-50 rounded-none shadow-none';
  } else {
    appContainerClasses += ' relative rounded-xl shadow-lg';
    if (isPortrait) {
      // Use h-full and max-h-90vh to be flexible instead of a fixed aspect ratio.
      appContainerClasses += ' w-full max-w-[min(90vw,512px)] h-full max-h-[90vh]';
    } else {
      appContainerClasses += ' w-full max-w-screen-xl aspect-[16/9]'; 
    }
  }

  const isMobileOrPortraitLayout = isPortrait || (typeof window !== 'undefined' && window.innerWidth < 768);

  const mainContentLayoutClasses = isMobileOrPortraitLayout
    ? 'flex-col space-y-4' // Vertical for mobile/portrait
    : 'flex-row space-x-4'; // Horizontal for wider landscape

  // On mobile/portrait, the main area scrolls. On landscape, it's fixed and panels scroll internally.
  const mainContainerScrollClass = isMobileOrPortraitLayout ? 'overflow-y-auto custom-scrollbar' : 'overflow-hidden';

  let textAreaWidthClass: string;
  let panelWidthClass: string;

  if (isMobileOrPortraitLayout) {
    textAreaWidthClass = 'w-full';
    panelWidthClass = 'w-full flex-shrink-0';
  } else {
    // Landscape layout
    if (isAppFullscreen) {
      textAreaWidthClass = 'w-3/4';
      panelWidthClass = 'w-1/4';
    } else {
      textAreaWidthClass = 'w-3/5';
      panelWidthClass = 'w-2/5';
    }
  }
  
  const panelContainerClasses = `
    bg-gray-50 dark:bg-neutral-800 p-4 rounded-lg shadow flex flex-col order-2
    transition-colors duration-300 ease-in-out
    ${panelWidthClass}
    ${!isMobileOrPortraitLayout ? 'h-full custom-scrollbar overflow-y-auto' : ''}
  `;

  return (
    <div className={appContainerClasses}>
      {/* Header */}
      <header className="relative flex items-center justify-center p-3.5 border-b border-gray-200 dark:border-neutral-700/70 shadow-sm flex-shrink-0">
        <h1 className="text-xl font-semibold text-sky-600 dark:text-sky-400">
          文本编辑工具
        </h1>
        <div className="absolute right-3.5 top-1/2 transform -translate-y-1/2 flex items-center space-x-2">
           <button
            onClick={handleUndo}
            disabled={history.length === 0}
            className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-all duration-150 ease-in-out hover:scale-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-transparent dark:disabled:hover:bg-transparent disabled:scale-100"
            title="撤销编辑"
            aria-label="撤销编辑"
          >
            <UndoIcon />
          </button>
          <button
            onClick={toggleTheme}
            className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-all duration-150 ease-in-out hover:scale-110 active:scale-95"
            title={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
            aria-label={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
          >
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            onClick={toggleAppFullscreen}
            className="p-2 rounded-md hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-all duration-150 ease-in-out hover:scale-110 active:scale-95"
            title={isAppFullscreen ? '退出容器全屏' : '容器全屏'}
            aria-label={isAppFullscreen ? '退出容器全屏' : '容器全屏'}
          >
            {isAppFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`
        flex flex-grow p-4 md:p-6 min-h-0
        ${mainContentLayoutClasses}
        ${mainContainerScrollClass}
      `}>
        {/* MainTextArea Container */}
        <div className={`
          flex flex-col min-h-0 order-1 flex-grow
          ${textAreaWidthClass}
        `}>
          <MainTextArea
            value={text}
            onChange={handleTextChange}
            onCopy={handleCopy}
            onClear={handleClear}
            placeholder="输入文本..."
            charCount={charCount}
            lineCount={lineCount}
          />
        </div>

        {/* ActionButtonsPanel Container */}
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

      {!isAppFullscreen && <FooterInfo />}
      {notification.show && <NotificationToast notification={notification} onDismiss={dismissNotification} />}
    </div>
  );
};

export default App;