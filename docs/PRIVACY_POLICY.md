# Privacy Policy for FrameNotes

**Effective Date:** December 19, 2026

## 1. Local-First Data Philosophy

FrameNotes is designed as a **local-first, privacy-focused browser extension**:

- Your notes, screenshots, and Markdown files are written directly to your local file system via the browser's native File System Access API.
- No notes, transcripts, API keys, or video frames are stored on any remote cloud database operated by FrameNotes.

## 2. External AI Processing

- FrameNotes connects directly from your browser to the **Google Gemini API** (`https://generativelanguage.googleapis.com`) using your own personal API key.
- When you trigger AI analysis ("Snap & AI", auto-capture with a configured key, or Study Assistant chat), the captured frame and prompt text are transmitted directly to Google's API servers and are subject to Google's API Terms of Service and Privacy Policy.
- Your Gemini API key is stored locally in `chrome.storage.local` on your device. It is never synced to `chrome.storage.sync`, never bundled in the extension, and never logged.

## 3. Telemetry and Analytics

- FrameNotes contains **zero telemetry**, zero tracking pixels, zero external CDN requests, and zero advertising trackers.

## 4. Permissions Use

- **`sidePanel`**: Renders the note-taking workspace alongside your active video.
- **`activeTab`**: Accesses the currently active tab when you click the extension icon (including custom LMS sites).
- **`scripting`**: Injects the video detection and frame capture script on demand.
- **`storage`**: Stores your Gemini API key and draft notes in `chrome.storage.local`, and non-sensitive preferences (output language, vault subfolder name) in `chrome.storage.sync`.
- **Host permissions**: Scoped to supported video platforms (`youtube.com`, `youtu.be`, `udemy.com`, `coursera.org`, `linkedin.com`, `vimeo.com`, `panopto.com`, `panopto.eu`, `bilibili.com`, `khanacademy.org`, `edx.org`, `loom.com`, `file://*/*`) and `https://generativelanguage.googleapis.com/*`.
