import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttachmentFilename,
  extensionFromDataUrl,
  formatAiNote,
  formatAutoSlideNote,
  formatMissingKeyNote,
  formatSnapshotNote,
  formatTimestamp,
  parseTimestamp
} from '../src/services/markdown';

describe('Markdown Generation Helpers', () => {
  it('formats and parses mm:ss and h:mm:ss timestamps accurately', () => {
    assert.equal(formatTimestamp(145), '2:25');
    assert.equal(formatTimestamp(3725), '1:02:05');
    assert.equal(parseTimestamp('2:25'), 145);
    assert.equal(parseTimestamp('1:02:05'), 3725);
    assert.equal(parseTimestamp('invalid'), null);
    assert.equal(parseTimestamp('1:99'), null);
  });

  it('builds consistent attachment filenames and infers extensions from data URLs', () => {
    assert.equal(buildAttachmentFilename('Lecture 1', 120, 'jpg'), 'Lecture 1_120.jpg');
    assert.equal(extensionFromDataUrl('data:image/png;base64,abc'), 'png');
    assert.equal(extensionFromDataUrl('data:image/webp;base64,abc'), 'webp');
    assert.equal(extensionFromDataUrl('data:image/jpeg;base64,abc'), 'jpg');
  });

  it('generates snapshot, fallback, AI, and auto-slide Markdown notes', () => {
    const frame = { timestamp: 145, formattedTime: '2:25' };

    const snap = formatSnapshotNote('AsyncIO', frame, 'jpg');
    assert.ok(snap.includes('### [2:25] Visual Frame'));
    assert.ok(snap.includes('![[AsyncIO_145.jpg]]'));

    const missing = formatMissingKeyNote('AsyncIO', frame, 'png');
    assert.ok(missing.includes('![[AsyncIO_145.png]]'));
    assert.ok(missing.includes('Google Gemini API key'));

    const ai = formatAiNote('AsyncIO', frame, '```python\nprint("hi")\n```', 'jpg');
    assert.ok(ai.includes('## [2:25] Notes'));
    assert.ok(ai.includes('```python'));

    const auto = formatAutoSlideNote('AsyncIO', frame, 'jpg');
    assert.ok(auto.includes('## [2:25] Visual Slide'));
  });
});
