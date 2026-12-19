# FrameNotes Developer Setup Guide

## Requirements

- Node.js >= 20.0.0
- npm >= 10.0.0
- Chrome, Edge, or Brave browser (supporting Manifest V3, `chrome.sidePanel`, and the File System Access API)

## Directory Layout

- `extension/` — Chrome / Edge extension source code (React, Vite, TypeScript, Tailwind)
- `extension/dist/` — Compiled production build ready to load in the browser (gitignored)
- `security/` — Automated security verification scripts and generated reports
- `docs/` — Documentation, privacy policy, and store submission notes
- `packages/types/` — Shared legacy TypeScript schemas (currently unused by the standalone extension)

## Development Workflow

```bash
# 1. Install dependencies from the repository root
npm install

# 2. Typecheck, test, and format-check
npm run lint
npm test

# 3. Build production bundle into extension/dist
npm run build

# 4. Run static security & secret audit
npm run security:audit
```

## Pre-Commit Secret Hook

Enable the repository's pre-commit hook to block accidental secret commits:

```bash
git config core.hooksPath .githooks
```

If [gitleaks](https://github.com/gitleaks/gitleaks) is installed, the hook runs `gitleaks protect --staged` using `.gitleaks.toml`. Otherwise it runs a lightweight POSIX regex scan.

## Loading the Unpacked Extension

1. Open `chrome://extensions/` (or `edge://extensions/`).
2. Enable **Developer mode**.
3. Click **Load unpacked** and select `extension/dist` inside your cloned repository folder.
