
import React, { useState, useEffect, useCallback } from 'react';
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
    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
  </svg>
);


const App: React.FC = () => {
  const [textInput, setTextInput] = useState<string>('');
  const [historyStack, setHistoryStack] = useState<string[]>([]);
  const [theme, setTheme] = useState<Theme>('light');
  const [notification, setNotification] = useState<NotificationState>({ message: '', show: false, key: 0 });
  const [isFullScreen, setIsFullScreen] = useState<boolean>(false);
  const [customPunctuation, setCustomPunctuation] = useState<string>('');
  
  // Theme Management
  useEffect(() => {
    const storedTheme = localStorage.getItem('theme') as Theme | null;
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (storedTheme) {
      setTheme(storedTheme);
    } else if (prefersDark) {
      setTheme('dark');
    } else {
      setTheme('light'); 
    }
  }, []);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'light' ? 'dark' : 'light'));
    showNotification(theme === 'light' ? '已切换到深色主题' : '已切换到浅色主题');
  };

  // Fullscreen Management
  const toggleFullScreen = () => {
    setIsFullScreen(prev => !prev);
  };

  useEffect(() => {
    const body = document.body;
    const htmlElement = document.documentElement;
    if (isFullScreen) {
      body.style.overflow = 'hidden'; 
      htmlElement.style.overflow = 'hidden';
    } else {
      body.style.overflow = '';
      htmlElement.style.overflow = '';
    }
    return () => {
      body.style.overflow = ''; 
      htmlElement.style.overflow = '';
    };
  }, [isFullScreen]);


  // History Management & Text Persistence
  const addToHistory = useCallback((textValue: string) => {
    setHistoryStack(prev => {
      if (prev.length === 0 || prev[prev.length - 1] !== textValue) {
        const newHistory = [...prev, textValue];
        return newHistory.slice(-20); 
      }
      return prev;
    });
  }, []);

  useEffect(() => {
    const savedText = localStorage.getItem('textareaContent');
    const initialText = savedText || '';
    setTextInput(initialText);
    setHistoryStack([initialText]); 
  }, []);

  const saveTextToLocalStorage = useCallback((text: string) => {
    localStorage.setItem('textareaContent', text);
  }, []);

  // Notification
  const showNotification = useCallback((message: string) => {
    setNotification(prev => ({ message, show: true, key: prev.key + 1 }));
  }, []);

  const dismissNotification = useCallback(() => {
    setNotification(prev => ({ ...prev, show: false, message: '' })); 
  }, []);
  
  const handleTextChange = (newText: string) => {
    setTextInput(newText);
    saveTextToLocalStorage(newText);
    addToHistory(newText); 
  };
  
  const commonActionWrapper = (action: (currentText: string) => string, successMessage: string) => {
    const currentTextBeforeAction = textInput;
    const newText = action(currentTextBeforeAction);
    
    if (currentTextBeforeAction !== newText) {
      setTextInput(newText);
      saveTextToLocalStorage(newText);
      addToHistory(newText); 
      showNotification(successMessage);
    } else {
      showNotification("文本无变化");
    }
  };
  
  const convertText = (from: string, to: string) => {
    if (!window.OpenCC) {
        showNotification("OpenCC 库未加载。");
        return;
    }
    commonActionWrapper(
      (currentText) => window.OpenCC.Converter({ from, to })(currentText),
      `文本已转换为${to === 'tw' ? '繁体' : '简体'}`
    );
  };

  const copyText = async () => {
    if (textInput.trim() === '') {
        showNotification('文本内容为空');
        return;
    }
    try {
      await navigator.clipboard.writeText(textInput);
      showNotification('文本已复制');
    } catch (err) {
      showNotification('复制失败');
      console.error('Failed to copy text: ', err);
    }
  };

  const clearText = () => {
    if (textInput.trim() === '') {
        showNotification('文本已为空');
        return;
    }
    setTextInput('');
    saveTextToLocalStorage('');
    addToHistory(''); 
    showNotification('文本已清空');
  };

  const insertUppercaseNumbers = () => {
    commonActionWrapper(
      (currentText) => {
        const simplifiedNumbers = "一二三四五六七八九十";
        const traditionalNumbers = "壹贰叁肆伍陆柒捌玖拾";
        return currentText + (currentText.trim() !== '' ? '\n' : '') + simplifiedNumbers + '\n' + traditionalNumbers;
      },
      '大写数字已插入'
    );
  };

  const removeParenthesesContent = () => {
    commonActionWrapper(
      (currentText) => {
        let modifiedText = currentText;
        let tempText;
        // Regex to match:
        // 1. Half-width '(' followed by non-parentheses content, closed by ')' or '）'.
        // 2. Full-width '（' followed by non-parentheses content, closed by ')' or '）'.
        // 3. Half-width '[' followed by non-parentheses content, closed by ']' or '】'.
        // 4. Full-width '【' followed by non-parentheses content, closed by ']' or '】'.
        // The [^()\[\]【】（）]* part ensures it matches content *without* any type of parentheses,
        // so innermost brackets are processed first in the loop.
        // const parenthesesRegex = /\([^()\[\]【】（）]*[\)）]|（[^()\[\]【】（）]*[\)）]|\[[^()\[\]【】（）]*[\]】]|【[^()\[\]【】（）]*[\]】]/g;
        const parenthesesRegex = /\([^()\[\]（）]*[\)）]|（[^()\[\]（）]*[\)）]|\[[^()\[\]（）]*[\]]|[^()\[\]（）]*[\]]/g;
        
        do {
          tempText = modifiedText;
          modifiedText = tempText.replace(parenthesesRegex, '');
        } while (modifiedText !== tempText);
        
        return modifiedText;
      },
      '已去除括号内文字'
    );
  };

  const removeChineseLines = () => {
    commonActionWrapper(
      (currentText) => {
        return currentText.split('\n')
          .filter(line => !/[\u4e00-\u9fa5]/gu.test(line))
          .join('\n');
      },
      '已去除包含中文的行'
    );
  };
  
  const removeEmptyLines = () => {
    commonActionWrapper(
      (currentText) => {
        return currentText.split('\n')
          .filter(line => line.trim() !== '')
          .join('\n');
      },
      '已去除空行'
    );
  };

  const applyCustomPunctuation = () => {
    if (customPunctuation.trim() === '') {
      showNotification('请输入句末符号');
      return;
    }
    commonActionWrapper(
      (currentText) => {
        const lines = currentText.split('\n');
        const commonPunctuationRegex = /[，。！？；,.!?;、]$/; // Added Chinese comma '、'
        return lines.map(line => {
          const trimmedLineEnd = line.trimEnd(); 
          if (trimmedLineEnd.length > 0 && !commonPunctuationRegex.test(trimmedLineEnd)) {
            return line.substring(0, line.length - (line.length - trimmedLineEnd.length)) + customPunctuation;
          }
          return line; 
        }).join('\n');
      },
      `已添加句末符号 "${customPunctuation}"`
    );
  };


  const toggleFullWidth = () => {
     commonActionWrapper(
      (currentText) => {
        let result = "";
        let isCurrentlyFullWidth = false;
        for (let i = 0; i < currentText.length; i++) {
          const charCode = currentText.charCodeAt(i);
          if ((charCode >= 65281 && charCode <= 65374) || charCode === 12288) {
            isCurrentlyFullWidth = true;
            break;
          }
        }

        if (!isCurrentlyFullWidth) { // Convert to full-width
          for (let i = 0; i < currentText.length; i++) {
            const charCode = currentText.charCodeAt(i);
            if (charCode >= 33 && charCode <= 126) { 
              result += String.fromCharCode(charCode + 65248);
            } else if (charCode === 32) { 
              result += String.fromCharCode(12288);
            } else {
              result += currentText[i];
            }
          }
        } else { // Convert to half-width
          for (let i = 0; i < currentText.length; i++) {
            const charCode = currentText.charCodeAt(i);
            if (charCode >= 65281 && charCode <= 65374) { 
              result += String.fromCharCode(charCode - 65248);
            } else if (charCode === 12288) { 
              result += String.fromCharCode(32);
            } else {
              result += currentText[i];
            }
          }
        }
        return result;
      },
      '已切换全/半角'
    );
  };

  const undoEdit = () => {
    if (historyStack.length > 1) { 
      const newHistory = [...historyStack];
      newHistory.pop(); 
      const previousState = newHistory[newHistory.length - 1];
      
      setTextInput(previousState);
      saveTextToLocalStorage(previousState);
      setHistoryStack(newHistory); 
      showNotification("已撤销编辑");
    } else {
      showNotification('没有可撤销的编辑');
    }
  };

  const iconButtonClasses = "p-2 rounded-md hover:bg-gray-200 dark:hover:bg-neutral-700 text-gray-500 dark:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-800 focus:ring-offset-white transition-colors duration-150";
  
  const charCount = textInput.length;
  const lineCount = textInput === '' ? 0 : textInput.split('\n').length;

  return (
    <div className={`
        min-h-screen bg-gray-50 dark:bg-neutral-900 text-gray-900 dark:text-neutral-100
        flex flex-col items-center justify-center
        ${isFullScreen ? '' : 'p-4 sm:p-6'}
      `}
    >
      <div 
        className={`
          flex flex-col bg-white dark:bg-neutral-800
          overflow-y-auto custom-scrollbar
          ${isFullScreen
            ? 'fixed inset-0 z-30 w-screen h-screen rounded-none shadow-none pb-12' 
            : 'relative w-full max-w-md md:max-w-6xl aspect-[9/16] md:aspect-[16/9] max-h-[85vh] rounded-xl shadow-xl mb-16' 
          }
        `}
      >
        
        <div className="p-4 sm:p-6 border-b border-gray-200 dark:border-neutral-700 grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 flex-shrink-0 transition-colors duration-300 ease-in-out">
            <div>{/* Left empty spacer for balance */}</div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-700 dark:text-neutral-200 tracking-tight transition-colors duration-300 ease-in-out text-center">
            文本转换工具
            </h1>
            <div className="flex items-center space-x-1 sm:space-x-2 justify-self-end">
              <button 
                onClick={toggleTheme} 
                title={theme === 'light' ? '切换到深色主题' : '切换到浅色主题'}
                aria-label={theme === 'light' ? 'Activate dark mode' : 'Activate light mode'}
                className={iconButtonClasses}
              >
                {theme === 'light' ? <MoonIcon /> : <SunIcon />}
              </button>
              <button 
                onClick={toggleFullScreen} 
                title={isFullScreen ? '退出全屏' : '进入全屏'}
                aria-label={isFullScreen ? 'Exit fullscreen mode' : 'Enter fullscreen mode'}
                className={iconButtonClasses}
              >
                {isFullScreen ? <FullscreenExitIcon /> : <FullscreenEnterIcon />}
              </button>
            </div>
        </div>
        
        <div className={`flex flex-col md:flex-row flex-1 overflow-hidden`}>
          <div className="p-4 sm:p-6 flex flex-col flex-1 md:w-2/3 md:flex-none min-h-0"> 
            <MainTextArea
              value={textInput}
              onChange={handleTextChange}
              onCopy={copyText}
              onClear={clearText}
              charCount={charCount}
              lineCount={lineCount}
            />
          </div>
          <div className={`
              w-full md:w-1/3 p-4 sm:p-6 flex-shrink-0 
              border-gray-200 dark:border-neutral-600 
              md:border-l md:border-t-0 border-t mt-4 md:mt-0 pt-4 md:pt-6 
              border-dashed md:border-solid transition-colors duration-300 ease-in-out
              overflow-y-auto custom-scrollbar md:overflow-y-visible 
            `}
          >
            <ActionButtonsPanel
              onConvert={convertText}
              onRemoveParentheses={removeParenthesesContent}
              onRemoveChinese={removeChineseLines}
              onInsertUppercaseNumbers={insertUppercaseNumbers}
              onToggleFullWidth={toggleFullWidth}
              onUndo={undoEdit}
              canUndo={historyStack.length > 1}
              onRemoveEmptyLines={removeEmptyLines}
              onApplyCustomPunctuation={applyCustomPunctuation}
              customPunctuation={customPunctuation}
              onCustomPunctuationChange={setCustomPunctuation}
            />
          </div>
        </div>
      </div>
      <FooterInfo />
      <NotificationToast notification={notification} onDismiss={dismissNotification} />
    </div>
  );
};

export default App;
