import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ObsidianVaultSync } from '../src/services/vault';

describe('ObsidianVaultSync File, Path Traversal & Frontmatter Safety', () => {
  it('sanitizes illegal Windows and Unix path characters in video titles', () => {
    const hostileTitle = 'Lecture 1: Intro to Python? "Fast & Furious" / <Advanced> *Edition* | Vol. 1';
    const clean = ObsidianVaultSync.sanitizeFilename(hostileTitle);

    for (const ch of [':', '?', '"', '/', '\\', '<', '>', '*', '|']) {
      assert.equal(clean.includes(ch), false, `Expected ${ch} to be removed`);
    }
    assert.equal(clean, 'Lecture 1_ Intro to Python_ _Fast & Furious_ _ _Advanced_ _Edition_ _ Vol. 1');
  });

  it('prevents path traversal and reserved device names in filenames', () => {
    assert.equal(ObsidianVaultSync.sanitizeFilename('..'), 'Untitled Video');
    assert.equal(ObsidianVaultSync.sanitizeFilename('...'), 'Untitled Video');
    assert.equal(ObsidianVaultSync.sanitizeFilename('.hidden'), 'hidden');
    assert.equal(ObsidianVaultSync.sanitizeFilename('CON'), '_CON');
    assert.equal(ObsidianVaultSync.sanitizeFilename('nul.md'), '_nul.md');
    assert.equal(ObsidianVaultSync.sanitizeFilename(''), 'Untitled Video');
    assert.equal(ObsidianVaultSync.sanitizeFilename('    '), 'Untitled Video');
  });

  it('strips traversal segments from vault subfolder paths', () => {
    assert.deepEqual(ObsidianVaultSync.sanitizeFolderPath('../../etc/passwd'), ['etc', 'passwd']);
    assert.deepEqual(ObsidianVaultSync.sanitizeFolderPath('FrameNotes/CS 101'), ['FrameNotes', 'CS 101']);
    assert.deepEqual(ObsidianVaultSync.sanitizeFolderPath(''), []);
    assert.deepEqual(ObsidianVaultSync.sanitizeFolderPath('./.'), []);
  });

  it('validates image data URLs strictly', () => {
    assert.equal(ObsidianVaultSync.isValidImageDataUrl('data:image/jpeg;base64,AAAA'), true);
    assert.equal(ObsidianVaultSync.isValidImageDataUrl('data:image/png;base64,AAAA'), true);
    assert.equal(ObsidianVaultSync.isValidImageDataUrl('https://evil.example/payload.jpg'), false);
    assert.equal(ObsidianVaultSync.isValidImageDataUrl('file:///etc/passwd'), false);
    assert.equal(ObsidianVaultSync.isValidImageDataUrl('data:text/html;base64,PHNjcmlwdD4='), false);
  });

  it('generates escaped Obsidian YAML frontmatter', () => {
    const fm = ObsidianVaultSync.generateFrontmatter(
      'Rust "Async"\n---\ninjected: true',
      'YouTube',
      'https://youtube.com/watch?v=123',
      ['video-notes', 'bad tag!'],
      '2026-12-19'
    );

    assert.ok(fm.startsWith('---\n'));
    assert.ok(fm.includes('title: "Rust \\"Async\\"\\n---\\ninjected: true"'));
    assert.ok(fm.includes('platform: "YouTube"'));
    assert.ok(fm.includes('url: "https://youtube.com/watch?v=123"'));
    assert.ok(fm.includes('date: 2026-12-19'));
    assert.ok(fm.includes('tags: [video-notes, badtag]'));
    assert.ok(fm.endsWith('---\n\n'));
  });
});
