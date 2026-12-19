import React from 'react';
import { Settings as SettingsIcon, FolderCheck, FolderX, Sparkles, RefreshCw } from 'lucide-react';
import { VideoStatePayload } from '@/services/videoBridge';

interface HeaderProps {
  videoState: VideoStatePayload;
  vaultConnected: boolean;
  vaultName: string | null;
  noteExistsInVault: boolean;
  autoCapture: boolean;
  onToggleAutoCapture: () => void;
  onOpenSettings: () => void;
  onRefreshVideo: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  videoState,
  vaultConnected,
  vaultName,
  noteExistsInVault,
  autoCapture,
  onToggleAutoCapture,
  onOpenSettings,
  onRefreshVideo
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur px-4 py-3 sticky top-0 z-30">
      <div className="flex items-center justify-between gap-2">
        {/* Brand & Video Status */}
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-brand-500/20 shrink-0">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white truncate leading-tight">
              {videoState.available ? videoState.title || 'Active Video' : 'FrameNotes'}
            </h1>
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              {videoState.available ? (
                <>
                  <span className="text-brand-400 font-medium">{videoState.platform || 'Video'}</span>
                  <span>•</span>
                  <span>{videoState.formattedTime || '00:00'}</span>
                </>
              ) : (
                <span>No active video detected</span>
              )}
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Refresh connection */}
          <button
            onClick={onRefreshVideo}
            title="Refresh video connection"
            className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Auto-capture toggle */}
          <button
            onClick={onToggleAutoCapture}
            title={autoCapture ? 'Auto-capture active on slide changes' : 'Enable auto-capture on slide changes'}
            className={`px-2 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition ${
              autoCapture
                ? 'bg-brand-500/20 text-brand-300 border border-brand-500/30'
                : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${autoCapture ? 'bg-brand-400 animate-pulse' : 'bg-slate-500'}`}
            />
            Auto
          </button>

          {/* Obsidian Vault Badge */}
          <div
            title={vaultConnected ? `Connected to Obsidian Vault: ${vaultName}` : 'No Obsidian vault connected'}
            className={`p-1.5 rounded-md text-xs flex items-center gap-1 ${
              vaultConnected ? 'text-emerald-400' : 'text-slate-500'
            }`}
          >
            {vaultConnected ? <FolderCheck className="w-4 h-4" /> : <FolderX className="w-4 h-4" />}
            {noteExistsInVault && (
              <span
                className="w-2 h-2 rounded-full bg-amber-400"
                title="A note already exists for this video in your vault"
              />
            )}
          </div>

          {/* Settings */}
          <button
            onClick={onOpenSettings}
            title="Settings"
            className="p-1.5 rounded-md hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
