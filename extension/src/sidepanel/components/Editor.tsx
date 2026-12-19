import React, { useState } from 'react';
import { Camera, Sparkles, Clock, Save, Eye, Edit3, AlertTriangle, Copy, Check } from 'lucide-react';
import { MarkdownSanitizer } from '@/services/sanitize';
import { VideoBridge, VideoStatePayload } from '@/services/videoBridge';
import { GeminiService } from '@/services/gemini';
import { ObsidianVaultSync, VaultFrame } from '@/services/vault';
import {
  extensionFromDataUrl,
  formatAiNote,
  formatMissingKeyNote,
  formatSnapshotNote,
  parseTimestamp
} from '@/services/markdown';

interface EditorProps {
  videoState: VideoStatePayload;
  notes: string;
  onNotesChange: (notes: string) => void;
  onAppendNotes: (addition: string) => void;
  frames: VaultFrame[];
  onAddFrame: (frame: VaultFrame) => void;
  vaultConnected: boolean;
  vaultSubfolder: string;
  targetLanguage: string;
  onSyncCompleted: (message: string) => void;
  onOpenSettings?: () => void;
}

export const Editor: React.FC<EditorProps> = ({
  videoState,
  notes,
  onNotesChange,
  onAppendNotes,
  frames,
  onAddFrame,
  vaultConnected,
  vaultSubfolder,
  targetLanguage,
  onSyncCompleted,
  onOpenSettings
}) => {
  const [viewMode, setViewMode] = useState<'preview' | 'edit'>('edit');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [drmWarning, setDrmWarning] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const handlePreviewClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const button = target.closest('.fn-timestamp-pill');
    if (!button) return;

    const timeStr = button.getAttribute('data-timestamp');
    if (!timeStr) return;

    const seconds = parseTimestamp(timeStr);
    if (seconds !== null) {
      void VideoBridge.seekTo(seconds);
    }
  };

  const handleQuickScreenshot = async () => {
    setDrmWarning(null);
    const result = await VideoBridge.captureFrame(0.9);

    if (!result.success || !result.dataUrl) {
      setDrmWarning(result.error || 'No video found or frame capture failed.');
      return;
    }

    if (result.isBlackFrame) {
      setDrmWarning(
        'Warning: The captured frame appears completely black. Hardware acceleration or DRM may be active.'
      );
    }

    const newFrame: VaultFrame = {
      timestamp: result.timestamp ?? 0,
      formattedTime: result.formattedTime || '0:00',
      dataUrl: result.dataUrl
    };

    onAddFrame(newFrame);
    const safeTitle = ObsidianVaultSync.sanitizeFilename(videoState.title || 'Video');
    const ext = extensionFromDataUrl(newFrame.dataUrl);
    onAppendNotes(formatSnapshotNote(safeTitle, newFrame, ext));
  };

  const handleSnapAndAIExplain = async () => {
    setDrmWarning(null);
    setIsAnalyzing(true);

    try {
      const captureResult = await VideoBridge.captureFrame(0.85);

      if (!captureResult.success || !captureResult.dataUrl) {
        setDrmWarning(captureResult.error || 'Could not capture frame from video. Make sure a video is loaded.');
        return;
      }

      if (captureResult.isBlackFrame) {
        setDrmWarning('The video frame appears black (possible DRM). Frame saved; attempting AI analysis.');
      }

      const frameObj: VaultFrame = {
        timestamp: captureResult.timestamp ?? 0,
        formattedTime: captureResult.formattedTime || '0:00',
        dataUrl: captureResult.dataUrl
      };

      onAddFrame(frameObj);
      const safeTitle = ObsidianVaultSync.sanitizeFilename(videoState.title || 'Video');
      const ext = extensionFromDataUrl(frameObj.dataUrl);

      const apiKey = await GeminiService.getApiKey();
      if (!apiKey) {
        onAppendNotes(formatMissingKeyNote(safeTitle, frameObj, ext));
        setDrmWarning('Visual note created! Add your Gemini API key in Settings for automatic code/math extraction.');
        return;
      }

      const aiResponse = await GeminiService.analyzeFrame({
        frameDataUrl: captureResult.dataUrl,
        videoTitle: videoState.title || 'Video Lecture',
        timestamp: frameObj.formattedTime,
        transcript: videoState.captions,
        targetLanguage
      });

      onAppendNotes(formatAiNote(safeTitle, frameObj, aiResponse, ext));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'AI analysis failed.';
      setDrmWarning(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleInsertTimestamp = () => {
    const time = videoState.formattedTime || '0:00';
    onAppendNotes(` [${time}] `);
  };

  const handleCopyMarkdown = async () => {
    try {
      await navigator.clipboard.writeText(notes);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setDrmWarning('Could not copy to clipboard. Check browser clipboard permissions.');
    }
  };

  const handleSyncToObsidian = async () => {
    if (!vaultConnected) {
      const hasAnyVault = await ObsidianVaultSync.getConnectedVaultName();
      if (!hasAnyVault) {
        onSyncCompleted('No Obsidian vault connected. Click "Select Obsidian Vault Folder" in Settings.');
        if (onOpenSettings) onOpenSettings();
        return;
      }
    }

    setIsSyncing(true);
    try {
      const result = await ObsidianVaultSync.saveNoteToVault({
        videoTitle: videoState.title || 'Video Notes',
        platform: videoState.platform || 'Web',
        url: videoState.url || '',
        content: notes,
        frames,
        subfolder: vaultSubfolder
      });
      onSyncCompleted(result.message);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-1.5 p-2 bg-slate-900/60 rounded-xl border border-slate-800">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => void handleSnapAndAIExplain()}
            disabled={isAnalyzing}
            title="Capture frame and let AI extract code, math, and notes"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-brand-600 to-indigo-600 hover:from-brand-500 hover:to-indigo-500 text-white text-xs font-semibold shadow-md shadow-brand-500/20 disabled:opacity-50 transition"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
            <span>{isAnalyzing ? 'Analyzing...' : 'Snap & AI'}</span>
          </button>

          <button
            onClick={() => void handleQuickScreenshot()}
            title="Take snapshot at current timestamp"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            <Camera className="w-4 h-4" />
          </button>

          <button
            onClick={handleInsertTimestamp}
            title="Insert current video timestamp"
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-mono text-brand-300 transition"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{videoState.formattedTime || '0:00'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setViewMode(viewMode === 'edit' ? 'preview' : 'edit')}
            title={viewMode === 'edit' ? 'Switch to Preview' : 'Switch to Edit'}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            {viewMode === 'edit' ? <Eye className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
          </button>

          <button
            onClick={() => void handleCopyMarkdown()}
            title="Copy Markdown"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
          </button>

          <button
            onClick={() => void handleSyncToObsidian()}
            disabled={isSyncing}
            title="Save to Obsidian Vault"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              vaultConnected
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/20'
                : 'bg-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <Save className={`w-3.5 h-3.5 ${isSyncing ? 'animate-bounce' : ''}`} />
            <span>{isSyncing ? 'Saving...' : 'Sync'}</span>
          </button>
        </div>
      </div>

      {drmWarning && (
        <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs text-amber-300 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
          <div className="flex-1">
            <p>{drmWarning}</p>
          </div>
          <button onClick={() => setDrmWarning(null)} className="text-amber-400 hover:text-amber-200 text-sm">
            ×
          </button>
        </div>
      )}

      <div className="flex-1 min-h-[350px] relative rounded-xl border border-slate-800 bg-slate-950/50 overflow-hidden flex flex-col">
        {viewMode === 'edit' ? (
          <textarea
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder={`Start typing your notes here...\n\n• Click "Snap & AI" to extract code, math, and diagrams from the video.\n• Click the camera icon for a visual screenshot.\n• Click the timestamp button to insert seekable time badges like [4:12].`}
            className="w-full flex-1 p-4 bg-transparent text-slate-200 text-sm font-mono placeholder:text-slate-600 focus:outline-none resize-none leading-relaxed"
          />
        ) : (
          <div
            onClick={handlePreviewClick}
            dangerouslySetInnerHTML={{ __html: MarkdownSanitizer.renderToSafeHtml(notes) }}
            className="w-full flex-1 p-4 overflow-y-auto text-sm text-slate-200 prose prose-invert max-w-none prose-pre:bg-slate-900 prose-pre:border prose-pre:border-slate-800 prose-code:text-brand-300"
          />
        )}
      </div>

      {frames.length > 0 && (
        <div className="space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
            Captured Frames ({frames.length})
          </span>
          <div className="flex gap-2 overflow-x-auto pb-1 pt-1">
            {frames.map((frame, idx) => (
              <div
                key={`${frame.timestamp}_${idx}`}
                onClick={() => void VideoBridge.seekTo(frame.timestamp)}
                title={`Seek to ${frame.formattedTime}`}
                className="relative group shrink-0 w-24 h-14 rounded-lg overflow-hidden border border-slate-800 hover:border-brand-500 cursor-pointer transition shadow"
              >
                <img
                  src={frame.dataUrl}
                  alt={`Frame at ${frame.formattedTime}`}
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 right-1 bg-black/75 px-1 py-0.5 rounded text-[9px] font-mono font-semibold text-white">
                  {frame.formattedTime}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
