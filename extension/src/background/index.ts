// FrameNotes Service Worker (Manifest V3)

const SUPPORTED_URL_PATTERNS = [
  '*://*.youtube.com/*',
  '*://youtu.be/*',
  '*://*.udemy.com/*',
  '*://*.coursera.org/*',
  '*://*.linkedin.com/*',
  '*://*.vimeo.com/*',
  '*://*.panopto.com/*',
  '*://*.panopto.eu/*',
  '*://*.bilibili.com/*',
  '*://*.khanacademy.org/*',
  '*://*.edx.org/*',
  '*://*.loom.com/*'
];

// 1. Auto-inject content script into open supported tabs when extension starts/updates
chrome.runtime.onInstalled.addListener(async () => {
  try {
    const tabs = await chrome.tabs.query({ url: SUPPORTED_URL_PATTERNS });
    for (const tab of tabs) {
      if (tab.id) {
        chrome.scripting
          .executeScript({
            target: { tabId: tab.id, allFrames: false },
            files: ['content.js']
          })
          .catch(() => {});
      }
    }
  } catch {
    // Non-fatal: content scripts will still load on page refresh.
  }
});

// 2. Configure side panel to open on action button click
try {
  chrome.sidePanel?.setPanelBehavior({ openPanelOnActionClick: true }).catch(() => {});
} catch {
  // sidePanel API unavailable in this browser context.
}

// Fallback: handle action click explicitly and inject on active tab if needed
chrome.action?.onClicked?.addListener(async (tab) => {
  if (tab?.id && tab.url && /^https?:\/\//.test(tab.url)) {
    chrome.scripting
      .executeScript({
        target: { tabId: tab.id, allFrames: false },
        files: ['content.js']
      })
      .catch(() => {});
  }
  if (tab?.windowId) {
    try {
      await chrome.sidePanel.open({ windowId: tab.windowId });
    } catch {
      // Browser may require direct user gesture to open side panel.
    }
  }
});

// 3. Central Message Listener
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // Security verification: ensure message originates from our extension
  if (sender.id !== chrome.runtime.id) {
    sendResponse({ success: false, error: 'Unauthorized sender' });
    return false;
  }

  if (!message || typeof message.action !== 'string') {
    sendResponse({ success: false, error: 'Invalid message format' });
    return false;
  }

  // Action: Open side panel from content script button click
  if (message.action === 'OPEN_SIDE_PANEL') {
    if (sender.tab?.windowId) {
      chrome.sidePanel
        .open({ windowId: sender.tab.windowId })
        .then(() => sendResponse({ success: true }))
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : 'Unable to open side panel.';
          sendResponse({ success: false, error: msg, promptToolbar: true });
        });
      return true;
    }
    sendResponse({ success: false, error: 'No active tab window.', promptToolbar: true });
    return false;
  }

  // Action: Tab capture fallback when canvas is restricted by CORS/DRM
  if (message.action === 'CAPTURE_VISIBLE_TAB') {
    const windowId = sender.tab?.windowId ?? chrome.windows.WINDOW_ID_CURRENT;
    chrome.tabs.captureVisibleTab(windowId, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError || !dataUrl) {
        sendResponse({
          success: false,
          error:
            chrome.runtime.lastError?.message ||
            'Tab capture is unavailable. Click the FrameNotes toolbar icon to grant active tab access.'
        });
      } else {
        sendResponse({ success: true, dataUrl });
      }
    });
    return true;
  }

  // Action: On-demand injection into the currently active tab (for custom LMS sites)
  if (message.action === 'INJECT_ACTIVE_TAB' && typeof message.tabId === 'number') {
    chrome.scripting
      .executeScript({
        target: { tabId: message.tabId, allFrames: false },
        files: ['content.js']
      })
      .then(() => sendResponse({ success: true }))
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Cannot access this tab.';
        sendResponse({ success: false, error: msg });
      });
    return true;
  }

  return false;
});
