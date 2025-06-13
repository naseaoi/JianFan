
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
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
  </svg>
);

const MoonIcon: React.FC<{ className?: string }> = ({ className = "w-5 h-5" }) => (
  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21c3.089 0 5.897-1.156 7.996-3.002S21.752 15.002 21.752 15.002z" />
  </svg>
);


const App: React.FC = () => {
  const [text, setText] = useState<string>('');
  const [history, setHistory] = useState<string[]>([]);
  const [notification, setNotification] = useState<NotificationState>({ message: '', show: false, key: 0 });
  const [theme, setTheme] = useState<Theme>(() => (localStorage.getItem('theme') as Theme || 'light'));
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false); // Initialized to false, effect updates
  const [customPunctuation, setCustomPunctuation] = useState<string>('。');
  
  const openCCConverterRef = useRef<{
    cn2tw: (text: string) => string;
    tw2cn: (text: string) => string;
  } | null>(null);

  useEffect(() => {
    if (window.OpenCC) {
      try {
        openCCConverterRef.current = {
          cn2tw: window.OpenCC.Converter({ from: 'cn', to: 'twp' }),
          tw2cn: window.OpenCC.Converter({ from: 'twp', to: 'cn' }),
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

  const showNotification = useCallback((message: string) => {
    setNotification(prev => ({ message, show: true, key: prev.key + 1 }));
  }, []);

  const dismissNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, show: false }));
  }, []);

  const updateText = useCallback((newText: string, showNotif: boolean = true, notifMessage?: string) => {
    if (text !== newText) {
      setHistory(prev => [...prev, text]);
      setText(newText);
      if (showNotif) {
        showNotification(notifMessage || '操作完成');
      }
    } else if (showNotif) {
      showNotification('内容无变化');
    }
  }, [text, showNotification]);

  const handleTextChange = (newText: string) => {
    // No history push on direct typing, only from actions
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
    const newText = text.replace(/[（）()【】[\]｛｝{}]/g, '');
    updateText(newText, true, '括号已去除');
  };

  const handleRemoveChinese = () => {
    const newText = text.split('\n').filter(line => !/[\u4e00-\u9fa5]/.test(line)).join('\n');
    updateText(newText, true, '中文行已去除');
  };

  const handleAutoWrapLines = () => {
    const newText = text
        .split('\n')
        .map(line => {
            // Updated regex to handle various punctuations and preserve them
            return line.replace(/([,.!?;"':。，、？！；‘’：“”])\s*/g, '$1\n').trim();
        })
        .join('\n')
        .replace(/\n{2,}/g, '\n'); // Remove multiple newlines created
    updateText(newText, true, '已自动换行');
  };
  
  const handleToggleFullWidth = () => {
    const toFullWidth = (char: string) => {
      const code = char.charCodeAt(0);
      if (code > 32 && code < 127) return String.fromCharCode(code + 65248);
      if (code === 32) return String.fromCharCode(12288); // Space
      return char;
    };
    const toHalfWidth = (char: string) => {
      const code = char.charCodeAt(0);
      if (code > 65280 && code < 65375) return String.fromCharCode(code - 65248);
      if (code === 12288) return String.fromCharCode(32); // Space
      return char;
    };
    // Basic check: if some common half-width punctuation exists, convert to full. Otherwise, to half.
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
        line = line.trimEnd(); // Trim trailing spaces before checking/adding punctuation
        if (line === '') return ''; // Keep empty lines as they are
        // Regex to check if the line ends with any common punctuation
        const endsWithPunctuation = /[.,;:?!。，；：？！]$/.test(line);
        return endsWithPunctuation ? line : line + customPunctuation;
      })
      .join('\n');
    updateText(newText, true, `句末符号 (${customPunctuation}) 已应用`);
  };

  const handleRemoveEndOfLinePunctuation = () => {
    const newText = text
      .split('\n')
      .map(line => {
        // More comprehensive list of punctuations including Chinese and English ones
        return line.replace(/[.,;:?!。，；：？！"'`~（）()<>{}[\]、—…\s]*$/, '');
      })
      .join('\n');
    updateText(newText, true, '句末标点已去除');
  };


  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    showNotification(`主题切换为 ${theme === 'light' ? '深色' : '浅色'}`);
  };

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
        .catch(err => console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`));
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement !== null);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    // Initial check
    setIsFullscreen(document.fullscreenElement !== null);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);
  
  const charCount = text.length;
  const lineCount = text.split('\n').length;


  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-neutral-850 transition-colors duration-300 ease-in-out">
      {/* Header */}
      <header className="flex items-center justify-between p-3.5 border-b border-gray-200 dark:border-neutral-700/70 shadow-sm flex-shrink-0">
        <h1 className="text-xl font-semibold text-sky-600 dark:text-sky-400">
          文本转换工具
        </h1>
        <div className="flex items-center space-x-3">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-colors"
            title={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
            aria-label={theme === 'light' ? '切换到深色模式' : '切换到浅色模式'}
          >
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-colors"
            title={isFullscreen ? '退出全屏' : '进入全屏'}
            aria-label={isFullscreen ? '退出全屏' : '进入全屏'}
          >
            {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex flex-col flex-grow p-4 md:p-6 space-y-4 md:space-y-0 md:space-x-4 overflow-hidden">
        <div className="flex flex-col md:flex-row flex-grow w-full gap-4 min-h-0"> {/* This div splits into text area and action buttons panel */}
          
          {/* Text Area Column */}
          <div className="flex-grow flex flex-col w-full md:w-3/5 order-2 md:order-1 min-h-0">
            <MainTextArea
              value={text}
              onChange={handleTextChange} // Changed to direct state update
              onCopy={handleCopy}
              onClear={handleClear}
              placeholder="输入文本..."
              charCount={charCount}
              lineCount={lineCount}
            />
          </div>

          {/* Action Buttons Column */}
          <div className="w-full md:w-2/5 order-1 md:order-2 bg-gray-50 dark:bg-neutral-800 p-4 rounded-lg shadow custom-scrollbar overflow-y-auto min-h-0 max-h-[calc(100vh-200px)] md:max-h-none"> {/* Added min-h-0 and max-height for mobile scroll */}
            <ActionButtonsPanel
              onConvert={handleConvert}
              onRemoveParentheses={handleRemoveParentheses}
              onRemoveChinese={handleRemoveChinese}
              onAutoWrapLines={handleAutoWrapLines}
              onToggleFullWidth={handleToggleFullWidth}
              onUndo={handleUndo}
              canUndo={history.length > 0}
              onRemoveEmptyLines={handleRemoveEmptyLines}
              onApplyCustomPunctuation={handleApplyCustomPunctuation}
              customPunctuation={customPunctuation}
              onCustomPunctuationChange={setCustomPunctuation}
              onRemoveEndOfLinePunctuation={handleRemoveEndOfLinePunctuation}
            />
          </div>
        </div>
      </main>

      {/* Footer & Notifications */}
      <FooterInfo />
      <NotificationToast notification={notification} onDismiss={dismissNotification} />
    </div>
  );
};

export default App;
