// Communication bridge between the Side Panel and Content Script in the active tab

export interface VideoStatePayload {
  available: boolean;
  title?: string;
  platform?: string;
  url?: string;
  currentTime?: number;
  formattedTime?: string;
  duration?: number;
  paused?: boolean;
  playbackRate?: number;
  captions?: string | null;
}

export interface CapturedFramePayload {
  success: boolean;
  dataUrl?: string;
  timestamp?: number;
  formattedTime?: string;
  isBlackFrame?: boolean;
  error?: string;
  width?: number;
  height?: number;
}

export class VideoBridge {
  static async getActiveTabId(): Promise<number | null> {
    try {
      const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
      if (tab?.id) return tab.id;

      const [tabCurrent] = await chrome.tabs.query({ active: true, currentWindow: true });
      return tabCurrent?.id ?? null;
    } catch {
      return null;
    }
  }

  private static async ensureInjected(tabId: number): Promise<boolean> {
    try {
      const res = await new Promise<{ success?: boolean }>((resolve) => {
        chrome.runtime.sendMessage({ action: 'INJECT_ACTIVE_TAB', tabId }, (response) => {
          if (chrome.runtime.lastError) {
            resolve({ success: false });
            return;
          }
          resolve(response || { success: false });
        });
      });
      return !!res.success;
    } catch {
      return false;
    }
  }

  static async getVideoState(attemptInject: boolean = false): Promise<VideoStatePayload> {
    const tabId = await this.getActiveTabId();
    if (!tabId) return { available: false };

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'GET_VIDEO_STATE' });
      return response || { available: false };
    } catch {
      if (attemptInject && (await this.ensureInjected(tabId))) {
        try {
          const retry = await chrome.tabs.sendMessage(tabId, { action: 'GET_VIDEO_STATE' });
          return retry || { available: false };
        } catch {
          return { available: false };
        }
      }
      return { available: false };
    }
  }

  static async captureFrame(quality: number = 0.85): Promise<CapturedFramePayload> {
    const tabId = await this.getActiveTabId();
    if (!tabId) {
      return { success: false, error: 'No active browser tab found.' };
    }

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'CAPTURE_FRAME', quality });

      if (response && response.success) {
        return response;
      }

      // If canvas capture was blocked by DRM/CORS, try tab capture fallback
      if (response && response.needsTabCapture) {
        const fallback = await new Promise<{ success?: boolean; dataUrl?: string; error?: string }>((resolve) => {
          chrome.runtime.sendMessage({ action: 'CAPTURE_VISIBLE_TAB' }, (res) => {
            if (chrome.runtime.lastError) {
              resolve({ success: false, error: chrome.runtime.lastError.message });
              return;
            }
            resolve(res || { success: false, error: 'Tab capture failed.' });
          });
        });

        if (fallback.success && fallback.dataUrl) {
          return {
            success: true,
            dataUrl: fallback.dataUrl,
            timestamp: response.timestamp,
            formattedTime: response.formattedTime,
            isBlackFrame: false
          };
        }

        return {
          success: false,
          error:
            fallback.error ||
            'Video frame is protected by CORS or DRM. Try clicking the FrameNotes toolbar icon to allow tab capture.'
        };
      }

      return response || { success: false, error: 'No video found on the active page.' };
    } catch {
      return {
        success: false,
        error: 'Could not reach the active video tab. Refresh the page or click the FrameNotes icon to reconnect.'
      };
    }
  }

  static async seekTo(seconds: number): Promise<boolean> {
    const tabId = await this.getActiveTabId();
    if (!tabId) return false;

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'SEEK_VIDEO', seconds });
      return !!response?.success;
    } catch {
      return false;
    }
  }

  static async setPlaybackRate(rate: number): Promise<boolean> {
    const tabId = await this.getActiveTabId();
    if (!tabId) return false;

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'SET_PLAYBACK_RATE', rate });
      return !!response?.success;
    } catch {
      return false;
    }
  }

  static async playPause(): Promise<boolean> {
    const tabId = await this.getActiveTabId();
    if (!tabId) return false;

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'PLAY_PAUSE' });
      return !!response?.success;
    } catch {
      return false;
    }
  }

  static async setAutoCapture(enabled: boolean): Promise<boolean> {
    const tabId = await this.getActiveTabId();
    if (!tabId) return false;

    try {
      const response = await chrome.tabs.sendMessage(tabId, { action: 'SET_AUTO_CAPTURE', enabled });
      return !!response?.success;
    } catch {
      return false;
    }
  }
}
