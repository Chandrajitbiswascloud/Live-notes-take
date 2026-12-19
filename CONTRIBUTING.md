# Contributing to FrameNotes

Thanks for your interest in contributing to FrameNotes!

## Getting Started

1. Fork and clone the repository.
2. Ensure you have Node.js `>= 20.0.0` and npm `>= 10.0.0`.
3. Install dependencies and enable the pre-commit secret check:
   ```bash
   npm install
   git config core.hooksPath .githooks
   ```
4. Create a feature or fix branch from `main`.

## Development Checks

Before opening a pull request, make sure all checks pass:

```bash
npm run format:check
npm run typecheck
npm test
npm run build
npm run security:audit
```

## Security & Privacy Guidelines

- **Never commit API keys, tokens, local file paths, or personal vault data.**
- **Never log** API keys, full user prompts, or base64 frame image data.
- Keep extension permissions minimal and avoid introducing third-party network endpoints or remote scripts.
- Sanitize all HTML inserted into the DOM (via `MarkdownSanitizer`) and all filesystem paths/filenames (via `ObsidianVaultSync`).
- Ensure `extension/dist/content.js` remains a self-contained script with no static ES module `import` statements.

## Pull Request Process

1. Keep PRs focused and small.
2. Add or update unit tests for any pure logic changes (mock external API calls like Gemini).
3. Update `CHANGELOG.md` and docs if user-facing behavior changes.
4. Fill out the pull request template completely.
