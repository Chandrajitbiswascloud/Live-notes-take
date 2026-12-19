import { VideoDetector } from './detector';
import { FrameCapture } from './capture';
import { SlideDetector } from './slideDetect';
import { VideoOverlay } from './overlay';

interface FrameNotesWindow extends Window {
  __framenotes_injected__?: boolean;
}

const win = window as FrameNotesWindow;
if (!win.__framenotes_injected__) {
  win.__framenotes_injected__ = true;
  initFrameNotesContent();
}

function sendSafeMessage(payload: Record<string, unknown>) {
  try {
    chrome.runtime.sendMessage(payload, () => {
      // Ignore missing-receiver errors when side panel is closed
      void chrome.runtime.lastError;
    });
  } catch {
    // Extension context invalidated after reload/update
  }
}

function initFrameNotesContent() {
  let autoCaptureEnabled = false;
  let slideCheckInterval: number | null = null;
  let lastVideoUrl = window.location.href;

  VideoDetector.startWatching((info) => {
    if (info) {
      if (info.url !== lastVideoUrl) {
        lastVideoUrl = info.url;
        SlideDetector.reset();
      }
      VideoOverlay.inject(() => {
        chrome.runtime.sendMessage({ action: 'OPEN_SIDE_PANEL' }, (res) => {
          if (chrome.runtime.lastError || res?.promptToolbar) {
            VideoOverlay.showHint('Click the FrameNotes icon in your browser toolbar to open the side panel!');
          }
        });
      });
      VideoOverlay.toggleButtonVisibility(true);
    } else {
      VideoOverlay.toggleButtonVisibility(false);
    }
  });

  // Watch for YouTube SPA navigation
  window.addEventListener('yt-navigate-finish', () => {
    SlideDetector.reset();
    lastVideoUrl = window.location.href;
    setTimeout(() => {
      const info = VideoDetector.getVideoInfo();
      VideoOverlay.toggleButtonVisibility(!!info);
    }, 800);
  });

  function configureSlideDetection(enabled: boolean) {
    autoCaptureEnabled = enabled;
    SlideDetector.reset();

    if (slideCheckInterval !== null) {
      clearInterval(slideCheckInterval);
      slideCheckInterval = null;
    }

    if (enabled) {
      slideCheckInterval = window.setInterval(() => {
        const video = VideoDetector.getActiveVideo();
        if (!video || video.paused) return;

        const { isSlideChange } = SlideDetector.checkSlideChange(video);
        if (isSlideChange) {
          const ts = Number.isFinite(video.currentTime) && video.currentTime >= 0 ? Math.floor(video.currentTime) : 0;
          sendSafeMessage({
            action: 'SLIDE_CHANGE_DETECTED',
            timestamp: ts,
            formattedTime: FrameCapture.formatTime(ts)
          });
        }
      }, 3000);
    }
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (sender.id !== chrome.runtime.id || !message || typeof message.action !== 'string') {
      sendResponse({ success: false, error: 'Unauthorized or invalid message' });
      return false;
    }

    const video = VideoDetector.getActiveVideo();

    switch (message.action) {
      case 'GET_VIDEO_STATE': {
        const info = VideoDetector.getVideoInfo();
        if (!info) {
          sendResponse({ available: false });
        } else {
          sendResponse({
            available: true,
            title: info.title,
            platform: info.platform,
            url: info.url,
            currentTime: info.currentTime,
            formattedTime: FrameCapture.formatTime(info.currentTime),
            duration: info.duration,
            paused: info.paused,
            playbackRate: info.playbackRate,
            captions: VideoDetector.getPageCaptions()
          });
        }
        return false;
      }

      case 'CAPTURE_FRAME': {
        if (!video) {
          sendResponse({ success: false, error: 'No video element found on this page.' });
          return false;
        }
        const quality = typeof message.quality === 'number' ? message.quality : 0.85;
        sendResponse(FrameCapture.capture(video, quality));
        return false;
      }

      case 'SEEK_VIDEO': {
        if (video && typeof message.seconds === 'number' && Number.isFinite(message.seconds)) {
          const maxTime = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : message.seconds;
          video.currentTime = Math.max(0, Math.min(message.seconds, maxTime));
          sendResponse({ success: true, currentTime: video.currentTime });
        } else {
          sendResponse({ success: false, error: 'Cannot seek: video element not found.' });
        }
        return false;
      }

      case 'SET_PLAYBACK_RATE': {
        if (video && typeof message.rate === 'number' && Number.isFinite(message.rate)) {
          video.preservesPitch = true;
          video.playbackRate = Math.max(0.1, Math.min(message.rate, 16));
          sendResponse({ success: true, playbackRate: video.playbackRate });
        } else {
          sendResponse({ success: false, error: 'Cannot set playback rate: video element not found.' });
        }
        return false;
      }

      case 'PLAY_PAUSE': {
        if (!video) {
          sendResponse({ success: false, error: 'No video element found.' });
          return false;
        }
        if (video.paused) {
          video
            .play()
            .then(() => sendResponse({ success: true, paused: video.paused }))
            .catch(() => sendResponse({ success: false, error: 'Playback could not be started.' }));
          return true;
        }
        video.pause();
        sendResponse({ success: true, paused: video.paused });
        return false;
      }

      case 'SET_AUTO_CAPTURE': {
        configureSlideDetection(Boolean(message.enabled));
        sendResponse({ success: true, enabled: autoCaptureEnabled });
        return false;
      }

      default:
        sendResponse({ success: false, error: 'Unhandled action.' });
        return false;
    }
  });
}
