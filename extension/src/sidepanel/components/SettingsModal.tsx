import React, { useState, useEffect } from 'react';
import { X, Key, Folder, Globe, Shield, Check, ExternalLink, Trash2 } from 'lucide-react';
import { GeminiService } from '@/services/gemini';
import { ObsidianVaultSync } from '@/services/vault';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  vaultConnected: boolean;
  vaultName: string | null;
  onVaultChanged: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  vaultConnected,
  vaultName,
  onVaultChanged
}) => {
  const [apiKey, setApiKey] = useState<string>('');
  const [savedKey, setSavedKey] = useState<boolean>(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [targetLanguage, setTargetLanguage] = useState<string>('English');
  const [subfolder, setSubfolder] = useState<string>('FrameNotes');
  const [vaultError, setVaultError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setKeyError(null);
    setVaultError(null);
    void GeminiService.getApiKey().then((key) => setApiKey(key));
    chrome.storage.sync.get(['targetLanguage', 'vaultSubfolder'], (res) => {
      if (chrome.runtime.lastError) return;
      if (typeof res.targetLanguage === 'string' && res.targetLanguage) {
        setTargetLanguage(res.targetLanguage);
      }
      if (typeof res.vaultSubfolder === 'string') {
        setSubfolder(res.vaultSubfolder);
      }
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSaveApiKey = async () => {
    setKeyError(null);
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      setKeyError('Enter a valid Gemini API key or click Clear to remove it.');
      return;
    }
    try {
      await GeminiService.saveApiKey(cleanKey);
      setSavedKey(true);
      setTimeout(() => setSavedKey(false), 2000);
    } catch (err: unknown) {
      setKeyError(err instanceof Error ? err.message : 'Failed to save API key locally.');
    }
  };

  const handleClearApiKey = async () => {
    setKeyError(null);
    await GeminiService.clearApiKey();
    setApiKey('');
  };

  const handleLanguageChange = (lang: string) => {
    setTargetLanguage(lang);
    chrome.storage.sync.set({ targetLanguage: lang });
  };

  const handleSubfolderChange = (value: string) => {
    setSubfolder(value);
    const safePath = ObsidianVaultSync.sanitizeFolderPath(value).join('/');
    chrome.storage.sync.set({ vaultSubfolder: safePath });
  };

  const handleConnectVault = async () => {
    setVaultError(null);
    const result = await ObsidianVaultSync.requestVaultAccess();
    if (result.success) {
      onVaultChanged();
    } else {
      setVaultError(result.error || 'Failed to connect vault.');
    }
  };

  const handleDisconnectVault = async () => {
    await ObsidianVaultSync.disconnectVault();
    onVaultChanged();
  };

  const languages = [
    'English',
    'Spanish',
    'Hindi',
    'Chinese',
    'Japanese',
    'French',
    'German',
    'Portuguese',
    'Russian',
    'Arabic',
    'Korean',
    'Italian',
    'Dutch'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-brand-400" />
            <h2 className="text-base font-bold text-white">FrameNotes Settings</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6 text-sm text-slate-300">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="gemini-api-key" className="font-semibold text-white flex items-center gap-1.5">
                <Key className="w-4 h-4 text-brand-400" />
                <span>Google Gemini API Key</span>
              </label>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1"
              >
                <span>Get key</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <div className="flex gap-2">
              <input
                id="gemini-api-key"
                type="password"
                autoComplete="off"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="YOUR_GEMINI_API_KEY_HERE"
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-brand-500 font-mono"
              />
              <button
                onClick={() => void handleSaveApiKey()}
                className="px-3 py-2 bg-brand-600 hover:bg-brand-500 text-white rounded-lg font-medium transition flex items-center gap-1 text-xs"
              >
                {savedKey ? <Check className="w-4 h-4 text-emerald-300" /> : 'Save'}
              </button>
              {apiKey && (
                <button
                  onClick={() => void handleClearApiKey()}
                  title="Remove saved API key"
                  aria-label="Remove saved API key"
                  className="p-2 bg-slate-800 hover:bg-red-900/60 text-slate-300 hover:text-red-300 rounded-lg transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            {keyError && <p className="text-xs text-red-400">{keyError}</p>}
            <p className="text-[11px] text-slate-400">
              Stored strictly on this device in <code className="text-slate-300">chrome.storage.local</code> (never
              synced to the cloud, bundled, or logged). Sent only to Google&apos;s Gemini API.
            </p>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-800">
            <label className="font-semibold text-white flex items-center gap-1.5">
              <Folder className="w-4 h-4 text-emerald-400" />
              <span>Obsidian Vault Connection</span>
            </label>

            {vaultConnected ? (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-emerald-300 font-medium">
                    Connected to: <strong>{vaultName}</strong>
                  </span>
                  <button
                    onClick={() => void handleDisconnectVault()}
                    className="text-xs text-red-400 hover:text-red-300 underline"
                  >
                    Disconnect
                  </button>
                </div>
                <p className="text-[11px] text-slate-400">
                  Notes and screenshots are saved locally using the File System Access API.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={() => void handleConnectVault()}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-medium text-xs shadow-md shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                >
                  <Folder className="w-4 h-4" />
                  <span>Select Obsidian Vault Folder</span>
                </button>
                {vaultError && <p className="text-xs text-red-400">{vaultError}</p>}
                <p className="text-[11px] text-slate-400">
                  Pick your local Obsidian vault folder once. You may be asked to confirm write permission after browser
                  restarts.
                </p>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="vault-subfolder" className="text-xs text-slate-300 font-medium">
                Notes subfolder inside vault
              </label>
              <input
                id="vault-subfolder"
                type="text"
                value={subfolder}
                onChange={(e) => handleSubfolderChange(e.target.value)}
                placeholder="FrameNotes"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-white focus:outline-none focus:border-brand-500 font-mono"
              />
              <p className="text-[11px] text-slate-400">
                Leave blank to save at the vault root. Traversal segments like{' '}
                <code className="text-slate-300">..</code> are stripped automatically.
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-800">
            <label htmlFor="target-language" className="font-semibold text-white flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-indigo-400" />
              <span>AI Notes Output Language</span>
            </label>
            <select
              id="target-language"
              value={targetLanguage}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm text-white focus:outline-none focus:border-brand-500"
            >
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-400">
              Watch videos in any language and generate structured notes in your preferred language.
            </p>
          </div>
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-medium text-xs transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
