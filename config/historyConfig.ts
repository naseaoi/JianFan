export const DEFAULT_HISTORY_LIMIT = 200;
export const MIN_HISTORY_LIMIT = 1;
export const MAX_HISTORY_LIMIT = 200;

export const DEFAULT_HISTORY_MAX_CHARS = 2000000;
export const MIN_HISTORY_MAX_CHARS = 1000;
export const MAX_HISTORY_CHARS = 10000000;

export const HISTORY_STORAGE_KEY = 'savedHistory';
export const HISTORY_STORAGE_MODE_KEY = 'historyStorageMode';
export const HISTORY_DATABASE_KEY = 'saved-history';
export const REDO_HISTORY_STORAGE_KEY = 'savedRedoHistory';
export const HISTORY_LIMIT_STORAGE_KEY = 'historyLimit';
export const HISTORY_MAX_CHARS_STORAGE_KEY = 'historyMaxChars';
export const HISTORY_STORAGE_WRITE_DEBOUNCE_MS = 450;
export const HISTORY_STORAGE_IDLE_TIMEOUT_MS = 1000;
export const PERSIST_REDO_HISTORY = false;
export const HISTORY_TRIM_HINT_MESSAGE = '历史记录已达上限，较早条目已自动裁剪';
