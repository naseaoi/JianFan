import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import ActionRail from './components/ActionRail';
import AppHeader from './components/AppHeader';
import DocumentMargin from './components/DocumentMargin';
import Editor, { EditorHandle } from './components/editor/Editor';
import FindBar, { FindBarHandle } from './components/FindBar';
import FooterInfo from './components/FooterInfo';
import HistoryDialog from './components/HistoryDialog';
import RecipeDialog, { RecipeDraft } from './components/RecipeDialog';
import SettingsDialog from './components/SettingsDialog';
import Toast from './components/Toast';
import UndoRedoButtons from './components/UndoRedoButtons';
import { RECIPE_MAX_COUNT } from './config/recipeConfig';
import { CleanupAction } from './config/textActions';
import { TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH } from './config/textTransformConfig';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useNotifications } from './hooks/useNotifications';
import { useOpenCCConverter } from './hooks/useOpenCCConverter';
import { usePersistentText } from './hooks/usePersistentText';
import { useRecipes } from './hooks/useRecipes';
import { useReadingPreferences } from './hooks/useReadingPreferences';
import { useTextActions } from './hooks/useTextActions';
import { useTextAnalysis } from './hooks/useTextAnalysis';
import { useTextTimeline } from './hooks/useTextTimeline';
import { useThemePreference } from './hooks/useThemePreference';
import { FindHighlightState, FooterInfoContent } from './types';
import { readStoredFooterInfo, writeStoredFooterInfo } from './utils/footerInfo';
import {
  HIGHLIGHT_BRACKET_STORAGE_KEY,
  HighlightBracketId,
  readStoredHighlightBracketIds,
  resolveHighlightBracketPairs,
} from './utils/highlightBracketSettings';
import { collectRecipeActions } from './utils/recipes';
import { readStorageItem, writeStorageItem } from './utils/safeStorage';
import { countCharacters, countLines } from './utils/textStats';

const FOOTER_INFO_VISIBLE_STORAGE_KEY = 'footerInfoVisible';
const PUNCTUATION_STORAGE_KEY = 'customPunctuation';
const WIDE_LAYOUT_QUERY = '(min-width: 1180px)';
const NO_FIND_HIGHLIGHT: FindHighlightState = { matches: [], activeMatchIndex: -1, navigationVersion: 0 };

const App: React.FC = () => {
  const { text, setText, isHydrated, persistenceWarning } = usePersistentText();
  const { theme, setThemePreference } = useThemePreference();
  const { measure, setMeasure, textSize, setTextSize } = useReadingPreferences();
  const { notification, notify, dismiss } = useNotifications();
  const isWideLayout = useMediaQuery(WIDE_LAYOUT_QUERY);

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [isFooterInfoVisible, setIsFooterInfoVisible] = useState(
    () => readStorageItem(FOOTER_INFO_VISIBLE_STORAGE_KEY) !== 'false',
  );
  const [footerInfo, setFooterInfo] = useState(readStoredFooterInfo);
  const [punctuation, setPunctuation] = useState(() =>
    (readStorageItem(PUNCTUATION_STORAGE_KEY) ?? '').slice(0, TEXT_TRANSFORM_MAX_PUNCTUATION_LENGTH),
  );
  const [bracketIds, setBracketIds] = useState<HighlightBracketId[]>(readStoredHighlightBracketIds);
  const [findHighlight, setFindHighlight] = useState(NO_FIND_HIGHLIGHT);
  // 预览只对悬停时的那份文本有效：执行后按钮可能变为禁用而收不到 pointerleave。
  const [preview, setPreview] = useState<{ action: CleanupAction; text: string } | null>(null);

  const editorRef = useRef<EditorHandle>(null);
  const findBarRef = useRef<FindBarHandle>(null);

  useEffect(() => {
    if (persistenceWarning) {
      notify(persistenceWarning, 'error');
    }
  }, [notify, persistenceWarning]);

  const timeline = useTextTimeline({ text, setText, isTextHydrated: isHydrated });
  const bracketPairs = useMemo(() => resolveHighlightBracketPairs(bracketIds), [bracketIds]);
  const analysis = useTextAnalysis({ text, bracketPairs });
  const { convert, preload } = useOpenCCConverter();
  const actions = useTextActions({
    text,
    bracketPairs,
    punctuation,
    commit: timeline.commit,
    notify,
    convert,
    preload,
  });

  const { recipes, saveRecipe, deleteRecipe } = useRecipes();
  const [recipeDraft, setRecipeDraft] = useState<RecipeDraft | null>(null);
  const recordedActions = useMemo(
    () => collectRecipeActions(timeline.steps, timeline.cursor),
    [timeline.cursor, timeline.steps],
  );

  const handleCreateRecipe = () => {
    setIsHistoryOpen(false);
    if (recipes.length >= RECIPE_MAX_COUNT) {
      notify(`最多保存 ${RECIPE_MAX_COUNT} 个流程`, 'error');
      return;
    }
    setRecipeDraft({ name: '', actions: recordedActions });
  };

  const openFind = (field: 'find' | 'replace') => findBarRef.current?.open(field, editorRef.current?.getSelectedText());

  useKeyboardShortcuts({
    onUndo: timeline.undo,
    onRedo: timeline.redo,
    onFind: () => openFind('find'),
    onReplace: () => openFind('replace'),
  });

  const handleBracketIdsChange = (ids: HighlightBracketId[]) => {
    setBracketIds(ids);
    writeStorageItem(HIGHLIGHT_BRACKET_STORAGE_KEY, JSON.stringify(ids));
  };

  const handlePunctuationChange = (value: string) => {
    setPunctuation(value);
    writeStorageItem(PUNCTUATION_STORAGE_KEY, value);
  };

  const handleFooterInfoVisibleChange = (visible: boolean) => {
    setIsFooterInfoVisible(visible);
    writeStorageItem(FOOTER_INFO_VISIBLE_STORAGE_KEY, String(visible));
  };

  const handleFooterInfoSave = (info: FooterInfoContent) => {
    if (!writeStoredFooterInfo(info)) {
      notify('底部信息栏保存失败', 'error');
      return false;
    }
    setFooterInfo(info);
    return true;
  };

  const statsText = useDeferredValue(text);
  const characterCount = useMemo(() => countCharacters(statsText), [statsText]);
  const lineCount = useMemo(() => countLines(statsText), [statsText]);

  const undoRedo = (
    <UndoRedoButtons
      canUndo={timeline.canUndo}
      canRedo={timeline.canRedo}
      onUndo={timeline.undo}
      onRedo={timeline.redo}
    />
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <AppHeader
        theme={theme}
        onThemeChange={setThemePreference}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenHistory={() => setIsHistoryOpen(true)}
        compactControls={
          isWideLayout ? null : (
            <>
              <span className="mr-1 whitespace-nowrap text-[13px] tabular-nums text-dim">
                {characterCount.toLocaleString()} 字
              </span>
              {undoRedo}
            </>
          )
        }
      />

      <main className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_260px] md:grid-rows-[minmax(0,1fr)] md:pl-5 min-[1180px]:grid-cols-[minmax(220px,1fr)_minmax(0,var(--measure))_minmax(264px,1fr)] min-[1180px]:pl-0">
        {isWideLayout ? (
          <DocumentMargin
            characterCount={characterCount}
            lineCount={lineCount}
            steps={timeline.steps}
            cursor={timeline.cursor}
            onGoTo={timeline.goTo}
            onClearHistory={timeline.clear}
            canSaveRecipe={recordedActions.length > 0}
            onSaveRecipe={handleCreateRecipe}
            undoRedo={undoRedo}
          />
        ) : null}

        <section className="flex min-h-0 flex-col overflow-hidden bg-sheet md:rounded-t-lg" aria-label="正文">
          <FindBar
            ref={findBarRef}
            isOpen={isFindOpen}
            onOpen={() => setIsFindOpen(true)}
            onClose={() => {
              setIsFindOpen(false);
              editorRef.current?.focus();
            }}
            currentText={text}
            onReplaceAll={actions.replaceAll}
            onHighlightChange={setFindHighlight}
          />
          <Editor
            ref={editorRef}
            value={text}
            onEdit={timeline.edit}
            onUndo={timeline.undo}
            onRedo={timeline.redo}
            analysis={analysis}
            previewAction={preview?.text === text ? preview.action : null}
            findHighlight={findHighlight}
          />
        </section>

        <ActionRail
          actions={actions}
          isTextEmpty={!text.trim()}
          cleanup={analysis?.cleanup ?? null}
          onPreviewChange={(action) => setPreview(action && { action, text })}
          punctuation={punctuation}
          onPunctuationChange={handlePunctuationChange}
          onOpenFind={() => openFind('find')}
          recipes={recipes}
          onEditRecipe={setRecipeDraft}
        />
      </main>

      <SettingsDialog
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        measure={measure}
        onMeasureChange={setMeasure}
        textSize={textSize}
        onTextSizeChange={setTextSize}
        bracketIds={bracketIds}
        onBracketIdsChange={handleBracketIdsChange}
        isFooterInfoVisible={isFooterInfoVisible}
        onFooterInfoVisibleChange={handleFooterInfoVisibleChange}
        footerInfo={footerInfo}
        onFooterInfoSave={handleFooterInfoSave}
      />
      <HistoryDialog
        isOpen={isHistoryOpen && !isWideLayout}
        onClose={() => setIsHistoryOpen(false)}
        steps={timeline.steps}
        cursor={timeline.cursor}
        onGoTo={timeline.goTo}
        onClear={timeline.clear}
        canSaveRecipe={recordedActions.length > 0}
        onSaveRecipe={handleCreateRecipe}
      />
      {recipeDraft ? (
        <RecipeDialog
          key={recipeDraft.id ?? 'new'}
          draft={recipeDraft}
          onClose={() => setRecipeDraft(null)}
          onSave={(draft) => {
            if (saveRecipe(draft)) {
              setRecipeDraft(null);
            } else {
              notify('流程保存失败', 'error');
            }
          }}
          onDelete={(id) => {
            deleteRecipe(id);
            setRecipeDraft(null);
          }}
        />
      ) : null}
      {isFooterInfoVisible ? <FooterInfo info={footerInfo} /> : null}
      <Toast notification={notification} onDismiss={dismiss} />
    </div>
  );
};

export default App;
