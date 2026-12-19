# Chrome Web Store Submission Guide

## Extension Metadata

- **Name:** FrameNotes - Visual AI Notes for Video
- **Short Name:** FrameNotes
- **Category:** Productivity / Education
- **Version:** 1.0.0

## Permission Justifications for Web Store Reviewers

| Permission  | Justification                                                                                                                                                                      |
| :---------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sidePanel` | Needed to open a split-view note-taking workspace alongside educational and lecture videos so users can watch and take notes simultaneously.                                       |
| `activeTab` | Required to detect the active `<video>` element on the page, read playback state, and capture screen frames when requested by the user.                                            |
| `storage`   | Used to persist the user's Gemini API key and note drafts in `chrome.storage.local`, and non-sensitive preferences (target language, Obsidian subfolder) in `chrome.storage.sync`. |
| `scripting` | Used to inject the video frame capture content script on supported sites and on demand when the user clicks the extension icon on custom video pages.                              |

## Single Purpose Description

FrameNotes is a visual note-taking assistant that captures video frames, analyzes them with the user's own Google Gemini API key to extract programming code, mathematical formulas, and structured summaries, and saves them directly to the user's local Obsidian vault.
