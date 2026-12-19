# Changelog

All notable changes to FrameNotes will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-19

### Added

- Manifest V3 Chrome/Edge extension with Side Panel workspace (Notes, Study Assistant, Video Controls).
- Video frame capture with readiness check, black-frame/DRM detection, and visible-tab fallback.
- Open shadow DOM and same-origin iframe video detection across YouTube, Udemy, Coursera, LinkedIn Learning, Vimeo, Panopto, Bilibili, Khan Academy, edX, Loom, and local `file://` videos.
- Google Gemini (`gemini-2.0-flash`) integration for extracting code, LaTeX equations, diagrams, and summaries, plus contextual Study Assistant chat.
- Exponential backoff retry logic and user-friendly error messages for missing/invalid API keys, quota limits, and network failures.
- Perceptual hashing (aHash) slide-change detection with flat-frame filtering and auto-capture lock.
- Local Obsidian vault synchronization via File System Access API with path-traversal protection, data URL validation, configurable subfolder, and escaped YAML frontmatter.
- Pure Markdown generation helpers (`extension/src/services/markdown.ts`) and DOMPurify-sanitized preview with clickable `[mm:ss]` timestamp pills (preserving code blocks).
- Pre-commit secret scanning hook (`.githooks/pre-commit`), `.gitleaks.toml`, GitHub Actions CI, issue/PR templates, and community health documentation.

### Security

- Migrated Gemini API key storage from `chrome.storage.sync` to `chrome.storage.local` (with one-time migration and cleanup).
- Narrowed manifest permissions (`sidePanel`, `activeTab`, `storage`, `scripting`), scoped host permissions to supported video sites + Gemini API, and moved wildcard hosts to `optional_host_permissions`.
- Removed external KaTeX CDN stylesheet request from `sidepanel.html`.
- Removed `innerHTML` from the floating content script overlay and added sender verification to content script message handling.
- Removed unused dependencies and updated `dompurify` to `3.5.1`.
