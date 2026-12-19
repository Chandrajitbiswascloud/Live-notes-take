import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';

// Provide DOM globals before importing MarkdownSanitizer (DOMPurify binds to globalThis.window)
const dom = new JSDOM('');
(globalThis as Record<string, unknown>).window = dom.window;
(globalThis as Record<string, unknown>).DOMParser = dom.window.DOMParser;

const { MarkdownSanitizer, injectTimestampPills } = await import('../src/services/sanitize');

describe('MarkdownSanitizer & Timestamp Badges', () => {
  it('transforms [04:15] into a clickable timestamp pill button outside code', () => {
    const markdown = 'Important concept at [04:15] regarding closures.';
    const html = MarkdownSanitizer.renderToSafeHtml(markdown);

    assert.ok(html.includes('class="fn-timestamp-pill"'));
    assert.ok(html.includes('data-timestamp="04:15"'));
    assert.ok(html.includes('⏱ 04:15'));
  });

  it('does not corrupt array slicing inside fenced or inline code blocks', () => {
    const md = 'Inline `arr[12:34]` and:\n```python\nx = items[01:23]\n```\nJump to [01:23].';
    const processed = injectTimestampPills(md);

    assert.ok(processed.includes('`arr[12:34]`'));
    assert.ok(processed.includes('x = items[01:23]'));
    assert.ok(processed.includes('data-timestamp="01:23"'));
  });

  it('strips malicious <script> tags and inline event handlers', () => {
    const attack = 'Test <script>alert("xss")</script> <img src="x" onerror="fetch(\'https://evil.example\')">';
    const safeHtml = MarkdownSanitizer.renderToSafeHtml(attack);

    assert.equal(safeHtml.includes('<script>'), false);
    assert.equal(safeHtml.includes('alert('), false);
    assert.equal(safeHtml.includes('onerror'), false);
    assert.equal(safeHtml.includes('evil.example'), false);
  });

  it('adds rel="noopener noreferrer" and target="_blank" to external links', () => {
    const html = MarkdownSanitizer.renderToSafeHtml('[Docs](https://example.com)');
    assert.ok(html.includes('target="_blank"'));
    assert.ok(html.includes('rel="noopener noreferrer"'));
  });

  it('preserves clean code blocks and formatting', () => {
    const md = '```typescript\nconst add = (a: number, b: number) => a + b;\n```';
    const html = MarkdownSanitizer.renderToSafeHtml(md);

    assert.ok(html.includes('<pre>'));
    assert.ok(html.includes('<code'));
    assert.ok(html.includes('const add = (a: number, b: number) =&gt; a + b;'));
  });
});
