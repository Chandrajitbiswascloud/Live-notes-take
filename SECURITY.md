# Security Policy

## Supported Versions

| Version | Supported |
| :------ | :-------- |
| `1.0.x` | Yes       |

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues.**

If you discover a security issue (such as XSS in Markdown rendering, path traversal in Obsidian vault saving, CSP bypass, or secret exposure), please report it privately using one of the following:

1. **GitHub Private Vulnerability Reporting**: Open a draft advisory in the repository's **Security** tab (`https://github.com/Chandrajitbiswascloud/Live-notes-take/security/advisories/new`).
2. **GitHub Profile Contact**: Reach out via the contact details listed on [@Chandrajitbiswascloud](https://github.com/Chandrajitbiswascloud) if Private Vulnerability Reporting is unavailable.

Please include:

- A clear description of the vulnerability and its impact
- Steps to reproduce or a minimal proof of concept
- Affected version and browser version

We aim to acknowledge reports within **3 business days** and provide a remediation timeline after triage.

## Security Design Principles

- User-supplied Gemini API keys are stored strictly in `chrome.storage.local` and never bundled, synced, or logged.
- Outbound AI requests go only to `https://generativelanguage.googleapis.com`.
- Strict Manifest V3 CSP: `script-src 'self'; object-src 'self';`
- All Markdown preview HTML is sanitized with DOMPurify.
- Vault filenames and subfolder paths are sanitized against path traversal and OS-reserved names.
