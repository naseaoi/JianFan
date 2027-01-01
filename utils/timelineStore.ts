import type { TimelineStep } from '../types';
import { openDatabase, STORE_NAME } from './persistentStore';
import type { Timeline } from './timeline';

const TIMELINE_KEY = 'timeline';
const STEP_KEY_PREFIX = 'timeline-step:';
const VERSION = 2;

interface StoredTimeline extends Timeline {
  version: number;
}

function stepKeyRange(): IDBKeyRange {
  return IDBKeyRange.bound(STEP_KEY_PREFIX, `${STEP_KEY_PREFIX}\uffff`);
}

// 步骤文本每次变化都会更新时间（见 appendStep），因此同一个键对应的文本不变，写入时只需补上缺少的键。
function stepKey({ id, updatedAt }: Pick<TimelineStep, 'id' | 'updatedAt'>): string {
  return `${STEP_KEY_PREFIX}${id}:${updatedAt}`;
}

/**
 * 没有记录时返回 undefined，否则返回未经校验的时间线；版本 1 把全部文本存在同一条记录里。
 * 无法识别的记录会抛错，由调用方避免覆盖。
 */
export async function readStoredTimeline(): Promise<unknown> {
  const database = await openDatabase();
  const [timeline, texts] = await new Promise<[StoredTimeline | undefined, Map<IDBValidKey, string>]>(
    (resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const record = store.get(TIMELINE_KEY);
      const keys = store.getAllKeys(stepKeyRange());
      const values = store.getAll(stepKeyRange());
      transaction.oncomplete = () =>
        resolve([record.result, new Map(keys.result.map((key, index) => [key, values.result[index]]))]);
      transaction.onabort = () => reject(transaction.error ?? new Error('Failed to read timeline'));
    },
  );
  if (timeline === undefined || timeline.version === 1) {
    return timeline;
  }
  if (timeline.version !== VERSION) {
    throw new Error(`Unsupported timeline version: ${timeline.version}`);
  }
  return {
    cursor: timeline.cursor,
    steps: timeline.steps.map((step) => ({ ...step, text: texts.get(stepKey(step)) })),
  };
}

/** 每步文本单独存放，只写入新增的步骤，并在同一事务内清除已不存在的步骤。 */
export async function writeStoredTimeline({ steps, cursor }: Timeline): Promise<void> {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    const texts = new Map<IDBValidKey, string>(steps.map((step) => [stepKey(step), step.text]));
    const keys = store.getAllKeys(stepKeyRange());
    keys.onsuccess = () => {
      const stored = new Set(keys.result);
      // 先删后写，降低接近存储配额时的峰值占用。
      for (const key of stored) {
        if (!texts.has(key)) store.delete(key);
      }
      for (const [key, text] of texts) {
        if (!stored.has(key)) store.put(text, key);
      }
      store.put({ version: VERSION, cursor, steps: steps.map((step) => ({ ...step, text: undefined })) }, TIMELINE_KEY);
    };
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error ?? new Error('Failed to write timeline'));
  });
}
