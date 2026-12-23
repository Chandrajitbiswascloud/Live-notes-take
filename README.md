# FrameNotes

Turn watched lecture and tutorial videos into structured, local Markdown study notes with embedded screenshots synced directly to your Obsidian vault.

![CI](https://img.shields.io/badge/CI-GitHub_Actions-blue)
![Manifest](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-purple)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Features

- **Visual Frame Capture**: Grab screenshots from `<video>` elements with automatic black-frame/DRM detection and a visible-tab capture fallback.
- **AI Extraction (Bring Your Own Key)**: Uses Google Gemini (`gemini-2.0-flash`) to transcribe on-screen code, LaTeX equations, diagrams (Mermaid), and key bullet points directly from each video frame.
- **Slide-Change Detection & Auto-Capture**: Uses 8x8 average perceptual hashing (aHash) to detect slide transitions during playback and optionally auto-create notes.
- **Study Assistant Chat**: Ask questions about the current frame and your accumulated notes, then append useful answers straight into your Markdown note.
- **Playback, Seek & Speed Controls**: Play/pause, jump `-30s`/`-10s`/`+10s`/`+30s`, adjust playback speed (`0.5x`–`3.0x` UI, `0.1x`–`16x` API) with pitch preservation, and click `[mm:ss]` timestamp pills in Preview mode to jump right back to that moment.
- **Local Obsidian Vault Sync**: Uses the browser's native File System Access API to save `.md` files (with escaped YAML frontmatter) and image attachments into your chosen local vault folder and optional subfolder.
- **Multilingual Output**: Generate study notes in 13 languages directly from videos in any language.

---

## Architecture

```mermaid
flowchart LR
  VID["HTML5 Video Tab / Local File"]
  CS["Content Script (Frame Grab + 8x8 aHash Slide Detect)"]
  PANEL["Side Panel UI (chrome.sidePanel, React + Vite)"]
  STORE[("chrome.storage.local (Drafts + API Key)")]
  GEM["Google Gemini API (gemini-2.0-flash, BYO Key)"]
  VAULT["Local Obsidian Vault (.md + Images via File System Access API)"]

  VID --> CS --> PANEL
  PANEL <--> STORE
  PANEL <-->|"frames + prompts"| GEM
  PANEL -->|"sanitized Markdown + assets"| VAULT
```

---

## Demo

> _Add a demo GIF and screenshots here before publishing._
>
> | Side Panel Notes & AI Extraction           | Study Assistant Chat                      | Obsidian Output                               |
> | :----------------------------------------- | :---------------------------------------- | :-------------------------------------------- |
> | `docs/assets/demo-notes.png` (placeholder) | `docs/assets/demo-chat.png` (placeholder) | `docs/assets/demo-obsidian.png` (placeholder) |

---

## Install (Load Unpacked)

**Requirements**

- Node.js `>= 20.0.0` and npm `>= 10.0.0`
- A Chromium browser supporting Manifest V3, `chrome.sidePanel`, and the File System Access API (Google Chrome, Microsoft Edge, or Brave)

**Build & Load**

```bash
git clone https://github.com/Chandrajitbiswascloud/Live-notes-take.git
cd Live-notes-take
npm install
npm run build
```

1. Open `chrome://extensions/` (or `edge://extensions/`).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the built `extension/dist` folder inside this repository.
5. _(Optional, for local `file://` videos)_ Open **Details** on FrameNotes and toggle **Allow access to file URLs**.

---

## Setup

1. **Get a Google Gemini API key**: Create a personal key at [Google AI Studio](https://aistudio.google.com/app/apikey).
2. **Add the key in FrameNotes**: Open the FrameNotes side panel, click the **Settings** (gear) icon, paste your key, and click **Save**.
   - Your key is stored **strictly locally** in `chrome.storage.local` on your device. It is never synced to the cloud (`chrome.storage.sync`), never bundled in the build, and never logged.
3. **Connect your Obsidian vault**: In **Settings**, click **Select Obsidian Vault Folder** and pick your local Obsidian vault root. Optionally set a **Notes subfolder** (defaults to `FrameNotes`). Image attachments are saved to `<vault>/attachments/`.
   - Because Chrome remembers the directory handle in IndexedDB, you only pick the folder once (you may be asked to re-confirm write permission after browser restarts).
4. **Choose output language** _(optional)_: Pick your preferred language for generated notes under **AI Notes Output Language**.

---

## Usage Walkthrough

1. Open a lecture or tutorial video (e.g., YouTube, Udemy, Coursera, Vimeo, Panopto, or a local MP4 file).
2. Click the **FrameNotes** icon in the browser toolbar (or the floating **Take Notes** button on supported sites) to open the side panel.
3. **Manual snapshot**: Click the camera button to capture a frame and insert an Obsidian wikilink (`![[...]]`) into your notes.
4. **Snap & AI**: Click **Snap & AI** to capture the current frame and send it (plus visible captions, if any) to Gemini to extract code, equations, diagrams, and key points.
5. **Auto-capture**: Toggle **Auto** in the header to automatically watch for slide changes and append notes during playback.
6. **Review & seek**: Switch between **Edit** and **Preview** modes. Click any `[mm:ss]` badge in Preview mode (or any thumbnail in the strip below the editor) to seek the video.
7. **Study Assistant**: Open the **Study Assistant** tab to ask questions about the current frame and notes, and click **Add to notes** on any helpful answer.
8. **Save to Obsidian**: Click **Sync** to write `<subfolder>/<video-title>.md` and all screenshot attachments into your vault.

---

## Supported Sites

Automatic content-script injection is enabled for:

- YouTube (`youtube.com`, `youtu.be`)
- Udemy (`udemy.com`)
- Coursera (`coursera.org`)
- LinkedIn Learning (`linkedin.com`)
- Vimeo (`vimeo.com`)
- Panopto (`*.panopto.com`, `*.panopto.eu`)
- Bilibili (`bilibili.com`)
- Khan Academy (`khanacademy.org`)
- edX (`edx.org`)
- Loom (`loom.com`)
- Local video files (`file://` — requires enabling **Allow access to file URLs**)

On other HTML5 video sites (such as custom university LMS portals), open the video, click the FrameNotes toolbar icon to grant `activeTab` access, and click **Refresh** in the side panel.

---

## Limitations

- **DRM-protected video (Widevine/EME)**: Browsers block reading pixels from DRM-protected videos; FrameNotes detects black frames and attempts a visible-tab capture fallback, but OS-level/DRM protection may still produce black screenshots.
- **Cross-origin / tainted canvas & iframes**: Cross-origin video streams without CORS headers trigger the visible-tab capture fallback. Videos nested inside cross-origin `<iframe>`s cannot be inspected directly from the top-level content script.
- **Chromium only**: Relies on `chrome.sidePanel` and the File System Access API (`window.showDirectoryPicker`), which are not currently supported in Firefox or Safari.
- **API quotas & costs**: Gemini usage counts against your personal Google AI Studio API key quota and billing settings.
- **Draft storage quota**: Unsynced base64 frame drafts are cached in `chrome.storage.local` (subject to browser storage limits); sync to Obsidian regularly during long lectures.

---

## Privacy & Security

- **No FrameNotes backend**: FrameNotes has no cloud server, database, accounts, telemetry, or analytics.
- **Gemini API only**: Outbound requests containing captured frames, captions, or chat prompts go **only** to Google's Gemini API (`https://generativelanguage.googleapis.com/*`) using your own API key.
- **Local storage**: Your API key is stored in `chrome.storage.local`. Notes and screenshots are written directly to your local Obsidian vault.
- **Minimum permissions**: Requests `sidePanel`, `activeTab`, `storage`, and `scripting`, with scoped host permissions for supported video sites plus `optional_host_permissions` for custom sites.
- **XSS & path-traversal protection**: Rendered Markdown is sanitized with DOMPurify, and vault filenames/subfolders are sanitized to block traversal segments (`..`), control characters, and reserved OS device names.

See [docs/PRIVACY_POLICY.md](docs/PRIVACY_POLICY.md) and [SECURITY.md](SECURITY.md) for details.

---

## Local Development & Pre-Commit Secret Check

```bash
npm run dev            # Vite dev server for extension UI
npm run typecheck      # TypeScript check
npm test               # Unit tests (Node test runner + tsx)
npm run lint           # Typecheck + Prettier format check
npm run format         # Auto-format with Prettier
npm run build          # Production build -> extension/dist
npm run security:audit # Static bundle & secret scan -> security/report.md
```

Enable the included pre-commit secret check hook (uses `gitleaks` with `.gitleaks.toml` if installed, or falls back to a built-in regex scan):

```bash
git config core.hooksPath .githooks
```

---

## Troubleshooting

- **"No video detected"**: Wait for the video to finish loading, then click **Refresh** in the side panel. For local files, confirm **Allow access to file URLs** is enabled in `chrome://extensions/`. For non-listed sites, click the FrameNotes toolbar icon first.
- **Black screenshots**: Disable hardware acceleration in browser settings if capturing non-DRM video, or check whether the stream uses DRM protection.
- **"Gemini API key is not set" / invalid key**: Re-enter your key in Settings and verify it is active in Google AI Studio.
- **Rate limit / quota error**: FrameNotes automatically retries transient errors with exponential backoff. If errors persist, pause auto-capture or check your API quota.
- **Cannot write to Obsidian vault**: Click **Disconnect** and re-select your vault folder in Settings to refresh read/write permission.

---

## Roadmap

- Local bundled KaTeX math rendering in Preview mode (offline, no external CDN)
- Configurable slide-change sensitivity slider and capture cooldown
- Keyboard shortcut (`Alt+Shift+N`) wired directly through Chrome `commands` API
- Optional export to standalone Markdown bundle (ZIP) for browsers without File System Access API
- Support for cross-origin iframe video players via explicit `all_frames` permission opt-in

---

## Disclaimer

FrameNotes is intended **for personal study and educational note-taking only**. Please respect each platform's Terms of Service, DRM protections, and content creators' copyrights when capturing frames or generating study notes.

## License

Released under the [MIT License](LICENSE).

