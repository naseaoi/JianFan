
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
  const [theme, setTheme] = useState<Theme>(localStorage.getItem('theme') as Theme || 'light');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(document.fullscreenElement !== null);
  const [customPunctuation, setCustomPunctuation] = useState<string>('。');
  const openCCConverterRef = useRef<{
    cn2tw: (text: string) => string;
    tw2cn: (text: string) => string;
  } | null>(null);

  useEffect(() => {
    if (window.OpenCC) {
      openCCConverterRef.current = {
        cn2tw: window.OpenCC.Converter({ from: 'cn', to: 'twp' }), // twp for Taiwan Standard
        tw2cn: window.OpenCC.Converter({ from: 'twp', to: 'cn' }),
      };
    } else {
      console.warn("OpenCC library not found. Conversion features will be unavailable.");
    }
  }, []);

  const showNotification = useCallback((message: string) => {
    setNotification(prev => ({ message, show: true, key: prev.key + 1 }));
  }, []);

  const addToHistory = useCallback((newText: string) => {
    // Only add to history if the text actually changed
    if (newText !== text) {
      setHistory(prev => [...prev, text]); // Save current text before update
      setText(newText);
    }
  }, [text]);

  const handleTextChange = useCallback((newText: string) => {
    setText(newText); // Direct update, history is managed by operations
  }, []);

  const undo = useCallback(() => {
    if (history.length > 0) {
      const previousText = history[history.length - 1];
      setText(previousText);
      setHistory(prev => prev.slice(0, -1));
      showNotification('已撤销');
    }
  }, [history, showNotification]);

  const convertText = useCallback((from: string, to: string) => {
    if (!openCCConverterRef.current) {
        showNotification("OpenCC 转换器未加载!");
        return;
    }
    const converter = from === 'cn' ? openCCConverterRef.current.cn2tw : openCCConverterRef.current.tw2cn;
    const convertedText = converter(text);
    addToHistory(convertedText);
    showNotification(from === 'cn' ? '已转为繁体' : '已转为简体');
  }, [text, addToHistory, showNotification]);

  const removeParentheses = useCallback(() => {
    const newText = text.replace(/[（）()\[\]【】{}｛｝]/g, '');
    addToHistory(newText);
    showNotification('括号已移除');
  }, [text, addToHistory, showNotification]);

  const removeChinese = useCallback(() => {
    const newText = text.split('\n').filter(line => !/[\u4e00-\u9fa5]/.test(line)).join('\n');
    addToHistory(newText);
    showNotification('中文行已移除');
  }, [text, addToHistory, showNotification]);

  const autoWrapLines = useCallback(() => {
    const punctuation = /([，。！？,.!?])(?!\n|$)/g; // Added lookahead for existing newlines or end of string
    const newText = text.replace(punctuation, '$1\n');
    addToHistory(newText);
    showNotification('已自动换行');
  }, [text, addToHistory, showNotification]);


  const toggleFullWidth = useCallback(() => {
    const newText = text.replace(/[\uff01-\uff5e]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0xFEE0))
                        .replace(/[!-~]/g, (char) => String.fromCharCode(char.charCodeAt(0) + 0xFEE0));
    addToHistory(newText);
    showNotification('全/半角已切换');
  }, [text, addToHistory, showNotification]);

  const removeEmptyLines = useCallback(() => {
    const newText = text.split('\n').filter(line => line.trim() !== '').join('\n');
    addToHistory(newText);
    showNotification('空行已去除');
  }, [text, addToHistory, showNotification]);

  const applyCustomPunctuation = useCallback(() => {
    if (!customPunctuation.trim()) {
      showNotification('请输入自定义标点');
      return;
    }
    const lines = text.split('\n');
    const newText = lines.map(line => {
      const trimmedLine = line.trimEnd();
      if (trimmedLine === '') return ''; // Keep empty lines as they are
      // Avoid adding if the line already ends with any common punctuation or the custom one
      if (/[，。！？,.!?]$/.test(trimmedLine) || trimmedLine.endsWith(customPunctuation)) {
        return line; // Return original line to preserve original spacing if needed
      }
      return trimmedLine + customPunctuation;
    }).join('\n');
    addToHistory(newText);
    showNotification(`已添加句末标点 "${customPunctuation}"`);
  }, [text, customPunctuation, addToHistory, showNotification]);

  const removeEndOfLinePunctuation = useCallback(() => {
    const lines = text.split('\n');
    const newText = lines.map(line => {
      let trimmedLine = line.trimEnd(); // Remove trailing spaces first
      // Regex to match one or more common punctuation marks at the end of the string
      const punctuationRegex = /[.,;:!?。，；：！？]$/;
      while (punctuationRegex.test(trimmedLine)) {
        trimmedLine = trimmedLine.slice(0, -1);
      }
      return trimmedLine.trimEnd(); // Trim again in case removing symbols revealed new spaces
    }).join('\n');
    addToHistory(newText);
    showNotification('已去除句末符号');
  }, [text, addToHistory, showNotification]);


  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  }, []);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try {
        await document.documentElement.requestFullscreen();
      } catch (err) {
        console.error("Fullscreen request failed:", err);
        showNotification("进入全屏失败");
      }
    } else {
      if (document.exitFullscreen) {
        try {
          await document.exitFullscreen();
        } catch (err) {
          console.error("Exit fullscreen failed:", err);
          showNotification("退出全屏失败");
        }
      }
    }
  }, [showNotification]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement !== null);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const charCount = text.length;
  const lineCount = text.split('\n').length;

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-neutral-900 transition-colors duration-300 ease-in-out">
      <header className="p-3 bg-white dark:bg-neutral-850 shadow-md flex justify-between items-center transition-colors duration-300 ease-in-out">
        <div className="flex items-center">
          <img src="https://cdn-icons-png.flaticon.com/128/8417/8417157.png" alt="App Logo" className="w-8 h-8 mr-3" />
          <h1 className="text-xl font-semibold text-sky-600 dark:text-sky-400">文本转换工具</h1>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-colors duration-150"
            aria-label={theme === 'light' ? "切换到深色模式" : "切换到浅色模式"}
            title={theme === 'light' ? "切换到深色模式" : "切换到浅色模式"}
          >
            {theme === 'light' ? <MoonIcon /> : <SunIcon />}
          </button>
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-full hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-600 dark:text-neutral-300 transition-colors duration-150"
            aria-label={isFullscreen ? "退出全屏" : "进入全屏"}
            title={isFullscreen ? "退出全屏" : "进入全屏"}
          >
            {isFullscreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
          </button>
        </div>
      </header>

      <main className="flex-grow flex flex-col md:flex-row p-4 gap-4 overflow-hidden min-h-0"> {/* Ensure min-h-0 for flex children */}
        <div className="flex-grow md:w-3/5 min-w-0"> {/* Ensure min-w-0 */}
          <MainTextArea
            value={text}
            onChange={handleTextChange}
            onCopy={() => { navigator.clipboard.writeText(text); showNotification('已复制到剪贴板'); }}
            onClear={() => { if (text) { addToHistory(''); showNotification('文本已清空');} }}
            placeholder="在此输入或粘贴文本..."
            charCount={charCount}
            lineCount={lineCount}
          />
        </div>
        <aside className="md:w-2/5 lg:w-1/4 xl:w-1/5 bg-white dark:bg-neutral-850 p-4 rounded-lg shadow-lg overflow-y-auto custom-scrollbar transition-colors duration-300 ease-in-out">
          <ActionButtonsPanel
            onConvert={convertText}
            onRemoveParentheses={removeParentheses}
            onRemoveChinese={removeChinese}
            onAutoWrapLines={autoWrapLines}
            onToggleFullWidth={toggleFullWidth}
            onUndo={undo}
            canUndo={history.length > 0}
            onRemoveEmptyLines={removeEmptyLines}
            onApplyCustomPunctuation={applyCustomPunctuation}
            customPunctuation={customPunctuation}
            onCustomPunctuationChange={setCustomPunctuation}
            onRemoveEndOfLinePunctuation={removeEndOfLinePunctuation}
          />
        </aside>
      </main>
      
      <FooterInfo />
      <NotificationToast notification={notification} onDismiss={() => setNotification(prev => ({ ...prev, show: false }))} />
    </div>
  );
};

export default App;
