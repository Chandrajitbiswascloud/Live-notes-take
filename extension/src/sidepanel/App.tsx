import React, { useState, useEffect, useRef, useCallback } from 'react';
import { FileText, MessageSquare, Sliders, CheckCircle2, Key, AlertCircle } from 'lucide-react';
import { Header } from './components/Header';
import { Editor } from './components/Editor';
import { ChatAssistant } from './components/ChatAssistant';
import { VideoControls } from './components/VideoControls';
import { SettingsModal } from './components/SettingsModal';
import { VideoBridge, VideoStatePayload } from '@/services/videoBridge';
import { ObsidianVaultSync, VaultFrame } from '@/services/vault';
import { GeminiService } from '@/services/gemini';
import { extensionFromDataUrl, formatAiNote, formatAutoSlideNote } from '@/services/markdown';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'notes' | 'chat' | 'controls'>('notes');
  const [videoState, setVideoState] = useState<VideoStatePayload>({ available: false });
  const [notes, setNotes] = useState<string>('');
  const [frames, setFrames] = useState<VaultFrame[]>([]);
  const [vaultConnected, setVaultConnected] = useState<boolean>(false);
  const [vaultName, setVaultName] = useState<string | null>(null);
  const [noteExistsInVault, setNoteExistsInVault] = useState<boolean>(false);
  const [autoCapture, setAutoCapture] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>('English');
  const [vaultSubfolder, setVaultSubfolder] = useState<string>('FrameNotes');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const autoCaptureRef = useRef<boolean>(false);
  const videoStateRef = useRef<VideoStatePayload>({ available: false });
  const vaultConnectedRef = useRef<boolean>(false);
  const targetLanguageRef = useRef<string>('English');
  const vaultSubfolderRef = useRef<string>('FrameNotes');
  const activeVideoUrlRef = useRef<string | null>(null);
  const isAutoCapturingRef = useRef<boolean>(false);

  useEffect(() => {
    autoCaptureRef.current = autoCapture;
  }, [autoCapture]);
  useEffect(() => {
    videoStateRef.current = videoState;
  }, [videoState]);
  useEffect(() => {
    vaultConnectedRef.current = vaultConnected;
  }, [vaultConnected]);
  useEffect(() => {
    targetLanguageRef.current = targetLanguage;
  }, [targetLanguage]);
  useEffect(() => {
    vaultSubfolderRef.current = vaultSubfolder;
  }, [vaultSubfolder]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  const persistNotes = useCallback(
    (newNotes: string, url?: string) => {
      const updates: Record<string, string> = { notes_draft: newNotes };
      if (url) {
        updates[`notes_${encodeURIComponent(url)}`] = newNotes;
      }
      chrome.storage.local.set(updates, () => {
        if (chrome.runtime.lastError) {
          showToast('Local storage is nearly full. Sync notes to Obsidian to avoid losing drafts.');
        }
      });
    },
    [showToast]
  );

  const persistFrames = useCallback(
    (updated: VaultFrame[], url?: string) => {
      const updates: Record<string, VaultFrame[]> = { frames_draft: updated };
      if (url) {
        updates[`notes_${encodeURIComponent(url)}_frames`] = updated;
      }
      chrome.storage.local.set(updates, () => {
        if (chrome.runtime.lastError) {
          showToast('Storage quota reached for cached frames. Sync to Obsidian to save images safely.');
        }
      });
    },
    [showToast]
  );

  const handleNotesChange = useCallback(
    (newNotes: string) => {
      setNotes(newNotes);
      persistNotes(newNotes, activeVideoUrlRef.current ?? videoStateRef.current.url);
    },
    [persistNotes]
  );

  const handleAppendNotes = useCallback(
    (addition: string) => {
      const url = activeVideoUrlRef.current ?? videoStateRef.current.url;
      setNotes((prev) => {
        const next = prev + addition;
        persistNotes(next, url);
        return next;
      });
    },
    [persistNotes]
  );

  const handleAddFrame = useCallback(
    (frame: VaultFrame) => {
      const url = activeVideoUrlRef.current ?? videoStateRef.current.url;
      setFrames((prev) => {
        const updated = [...prev, frame];
        persistFrames(updated, url);
        return updated;
      });
    },
    [persistFrames]
  );

  const loadPreferences = useCallback(() => {
    chrome.storage.sync.get(['targetLanguage', 'vaultSubfolder'], (res) => {
      if (chrome.runtime.lastError) return;
      if (typeof res.targetLanguage === 'string' && res.targetLanguage) {
        setTargetLanguage(res.targetLanguage);
      }
      if (typeof res.vaultSubfolder === 'string') {
        setVaultSubfolder(res.vaultSubfolder);
      }
    });
  }, []);

  const checkVaultStatus = useCallback(async () => {
    const connected = await ObsidianVaultSync.hasPermission();
    setVaultConnected(connected);
    const name = await ObsidianVaultSync.getConnectedVaultName();
    setVaultName(name);
  }, []);

  const checkApiKey = useCallback(async () => {
    const key = await GeminiService.getApiKey();
    setHasApiKey(Boolean(key));
  }, []);

  const loadNotesForUrl = useCallback((url: string | null) => {
    if (url && !url.startsWith('chrome://')) {
      const key = `notes_${encodeURIComponent(url)}`;
      chrome.storage.local.get([key, `${key}_frames`], (res) => {
        if (chrome.runtime.lastError) return;
        setNotes(typeof res[key] === 'string' ? res[key] : '');
        setFrames(Array.isArray(res[`${key}_frames`]) ? res[`${key}_frames`] : []);
      });
    } else {
      chrome.storage.local.get(['notes_draft', 'frames_draft'], (res) => {
        if (chrome.runtime.lastError) return;
        setNotes(typeof res.notes_draft === 'string' ? res.notes_draft : '');
        setFrames(Array.isArray(res.frames_draft) ? res.frames_draft : []);
      });
    }
  }, []);

  const fetchVideoState = useCallback(
    async (attemptInject: boolean = false) => {
      const state = await VideoBridge.getVideoState(attemptInject);
      setVideoState(state);

      if (state.available && state.url && state.url !== activeVideoUrlRef.current) {
        activeVideoUrlRef.current = state.url;
        loadNotesForUrl(state.url);
      }

      if (state.available && state.title && vaultConnectedRef.current) {
        const exists = await ObsidianVaultSync.checkNoteExists(state.title, vaultSubfolderRef.current);
        setNoteExistsInVault(exists);
      } else {
        setNoteExistsInVault(false);
      }
    },
    [loadNotesForUrl]
  );

  const handleAutoSlideNote = useCallback(
    async (timestampStr: string) => {
      if (!autoCaptureRef.current || isAutoCapturingRef.current) return;
      isAutoCapturingRef.current = true;

      try {
        const currentVideo = videoStateRef.current;
        const captureResult = await VideoBridge.captureFrame(0.8);
        if (!captureResult.success || !captureResult.dataUrl) {
          showToast(captureResult.error || 'Auto-capture could not grab a frame.');
          return;
        }

        const frameObj: VaultFrame = {
          timestamp: captureResult.timestamp ?? 0,
          formattedTime: captureResult.formattedTime || timestampStr,
          dataUrl: captureResult.dataUrl
        };

        handleAddFrame(frameObj);

        const safeTitle = ObsidianVaultSync.sanitizeFilename(currentVideo.title || 'Video');
        const ext = extensionFromDataUrl(frameObj.dataUrl);
        const apiKey = await GeminiService.getApiKey();

        let noteEntry: string;
        if (apiKey) {
          const aiResponse = await GeminiService.analyzeFrame({
            frameDataUrl: captureResult.dataUrl,
            videoTitle: currentVideo.title || 'Video Lecture',
            timestamp: frameObj.formattedTime,
            transcript: currentVideo.captions,
            targetLanguage: targetLanguageRef.current
          });
          noteEntry = formatAiNote(safeTitle, frameObj, aiResponse, ext);
        } else {
          noteEntry = formatAutoSlideNote(safeTitle, frameObj, ext);
        }

        handleAppendNotes(noteEntry);
        showToast(`Auto-created note at [${frameObj.formattedTime}]`);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : 'Auto slide note failed.';
        showToast(msg);
      } finally {
        isAutoCapturingRef.current = false;
      }
    },
    [handleAddFrame, handleAppendNotes, showToast]
  );

  useEffect(() => {
    void fetchVideoState(false);
    void checkVaultStatus();
    void checkApiKey();
    loadPreferences();
    loadNotesForUrl(null);

    const interval = window.setInterval(() => {
      void fetchVideoState(false);
    }, 2000);

    const messageListener = (message: { action?: string; formattedTime?: string }) => {
      if (message?.action === 'SLIDE_CHANGE_DETECTED' && typeof message.formattedTime === 'string') {
        showToast(`Slide change detected at [${message.formattedTime}]`);
        void handleAutoSlideNote(message.formattedTime);
      }
    };
    chrome.runtime.onMessage.addListener(messageListener);

    return () => {
      clearInterval(interval);
      chrome.runtime.onMessage.removeListener(messageListener);
      if (toastTimerRef.current !== null) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [
    checkApiKey,
    checkVaultStatus,
    fetchVideoState,
    handleAutoSlideNote,
    loadNotesForUrl,
    loadPreferences,
    showToast
  ]);

  const handleToggleAutoCapture = async () => {
    const next = !autoCapture;
    const ok = await VideoBridge.setAutoCapture(next);
    if (!ok && next) {
      showToast('No active video tab found. Open a video and click Refresh first.');
      return;
    }
    setAutoCapture(next);
    showToast(next ? 'Auto-capture enabled: notes will be created on slide changes' : 'Auto-capture disabled');
  };

  return (
    <div className="flex flex-col h-screen bg-slate-950 text-slate-100 font-sans select-none">
      <Header
        videoState={videoState}
        vaultConnected={vaultConnected}
        vaultName={vaultName}
        noteExistsInVault={noteExistsInVault}
        autoCapture={autoCapture}
        onToggleAutoCapture={() => void handleToggleAutoCapture()}
        onOpenSettings={() => setSettingsOpen(true)}
        onRefreshVideo={() => void fetchVideoState(true)}
      />

      {hasApiKey === false && (
        <div className="mx-3 mt-2 p-2.5 bg-brand-500/10 border border-brand-500/30 rounded-xl text-xs flex items-center justify-between text-brand-300">
          <div className="flex items-center gap-1.5 overflow-hidden">
            <Key className="w-3.5 h-3.5 text-brand-400 shrink-0" />
            <span className="truncate">
              Add your <strong>Google Gemini API key</strong> to enable AI code, math, and slide notes.
            </span>
          </div>
          <button
            onClick={() => setSettingsOpen(true)}
            className="px-2.5 py-1 bg-brand-600 hover:bg-brand-500 text-white rounded font-medium text-[11px] shrink-0 ml-2 transition"
          >
            Settings
          </button>
        </div>
      )}

      {!videoState.available && (
        <div className="mx-3 mt-2 p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <span>No video detected. Open a lecture video and click Refresh to connect.</span>
          </div>
          <button
            onClick={() => void fetchVideoState(true)}
            className="text-brand-400 hover:text-brand-300 font-medium text-[11px] shrink-0 ml-2"
          >
            Refresh
          </button>
        </div>
      )}

      <nav className="flex items-center border-b border-slate-800 bg-slate-900/40 px-3 pt-2 gap-1">
        <button
          onClick={() => setActiveTab('notes')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold transition border-b-2 ${
            activeTab === 'notes'
              ? 'border-brand-500 text-white bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Notes</span>
        </button>

        <button
          onClick={() => setActiveTab('chat')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold transition border-b-2 ${
            activeTab === 'chat'
              ? 'border-brand-500 text-white bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>Study Assistant</span>
        </button>

        <button
          onClick={() => setActiveTab('controls')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg text-xs font-semibold transition border-b-2 ${
            activeTab === 'controls'
              ? 'border-brand-500 text-white bg-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Video Controls</span>
        </button>
      </nav>

      <main className="flex-1 p-3 overflow-hidden">
        {activeTab === 'notes' && (
          <Editor
            videoState={videoState}
            notes={notes}
            onNotesChange={handleNotesChange}
            onAppendNotes={handleAppendNotes}
            frames={frames}
            onAddFrame={handleAddFrame}
            vaultConnected={vaultConnected}
            vaultSubfolder={vaultSubfolder}
            targetLanguage={targetLanguage}
            onSyncCompleted={showToast}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'chat' && (
          <ChatAssistant videoState={videoState} notes={notes} onAppendToNotes={handleAppendNotes} />
        )}

        {activeTab === 'controls' && (
          <VideoControls videoState={videoState} onRefresh={() => void fetchVideoState(true)} />
        )}
      </main>

      {toastMessage && (
        <div className="fixed bottom-4 right-4 left-4 z-50 bg-brand-600 text-white px-3 py-2 rounded-lg text-xs font-medium shadow-lg flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => {
          setSettingsOpen(false);
          void checkApiKey();
          void checkVaultStatus();
          loadPreferences();
        }}
        vaultConnected={vaultConnected}
        vaultName={vaultName}
        onVaultChanged={() => void checkVaultStatus()}
      />
    </div>
  );
};

export default App;
