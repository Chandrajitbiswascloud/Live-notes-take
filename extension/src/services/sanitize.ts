import DOMPurify from 'dompurify';
import { marked } from 'marked';

// Configure marked with safe GFM defaults
marked.setOptions({
  gfm: true,
  breaks: true
});

/**
 * Replaces [mm:ss] / [h:mm:ss] tokens with clickable timestamp pills outside
 * fenced code blocks and inline code spans so syntax like `arr[12:34]` stays intact.
 */
export function injectTimestampPills(markdown: string): string {
  // Split while preserving fenced code blocks (```...```) and inline code (`...`)
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g);
  return segments
    .map((segment, index) => {
      // Odd indices are matched code segments
      if (index % 2 === 1) return segment;
      return segment.replace(
        /\[(\d{1,2}:\d{2}(?::\d{2})?)\]/g,
        '<button type="button" class="fn-timestamp-pill" data-timestamp="$1">⏱ $1</button>'
      );
    })
    .join('');
}

export class MarkdownSanitizer {
  /**
   * Converts Markdown text to sanitized HTML safe for direct DOM insertion.
   * Strips dangerous tags, inline JS event handlers, and unsafe URL protocols.
   */
  static renderToSafeHtml(markdown: string): string {
    if (!markdown) return '';

    const timestampProcessed = injectTimestampPills(markdown);
    const rawHtml = marked.parse(timestampProcessed) as string;

    const clean = DOMPurify.sanitize(rawHtml, {
      ALLOWED_TAGS: [
        'h1',
        'h2',
        'h3',
        'h4',
        'h5',
        'h6',
        'p',
        'b',
        'i',
        'strong',
        'em',
        's',
        'del',
        'strike',
        'code',
        'pre',
        'ul',
        'ol',
        'li',
        'blockquote',
        'hr',
        'table',
        'thead',
        'tbody',
        'tr',
        'th',
        'td',
        'a',
        'img',
        'span',
        'div',
        'button',
        'br'
      ],
      ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'class', 'target', 'rel', 'data-timestamp', 'type'],
      ALLOW_UNKNOWN_PROTOCOLS: false,
      ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto):|data:image\/(?:png|jpe?g|webp|gif);base64,|#)/i,
      FORBID_TAGS: ['script', 'iframe', 'object', 'embed', 'form', 'input', 'textarea', 'style', 'svg', 'math'],
      FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'style']
    });

    // Ensure external links open safely without tabnabbing
    if (typeof DOMParser !== 'undefined') {
      const parser = new DOMParser();
      const doc = parser.parseFromString(clean, 'text/html');
      doc.querySelectorAll('a[href]').forEach((anchor) => {
        const href = anchor.getAttribute('href') || '';
        if (/^data:/i.test(href)) {
          anchor.removeAttribute('href');
          return;
        }
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      });
      return doc.body.innerHTML;
    }

    return clean;
  }

  /**
   * Sanitizes a plain text string before inserting into templates or prompts.
   */
  static sanitizePlainText(text: string): string {
    return text.replace(/[<>]/g, '').trim();
  }
}
