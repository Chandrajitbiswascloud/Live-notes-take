// Pure Markdown note generation helpers (no browser or storage side effects)

export interface FrameMetadata {
  timestamp: number;
  formattedTime: string;
}

/**
 * Formats seconds into mm:ss or h:mm:ss.
 */
export function formatTimestamp(seconds: number): string {
  const safeSeconds = Number.isFinite(seconds) && seconds >= 0 ? Math.floor(seconds) : 0;
  const h = Math.floor(safeSeconds / 3600);
  const m = Math.floor((safeSeconds % 3600) / 60);
  const s = safeSeconds % 60;
  if (h > 0) {
    return `${h}:${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

/**
 * Parses a mm:ss or h:mm:ss timestamp string into seconds. Returns null if invalid.
 */
export function parseTimestamp(timeStr: string): number | null {
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  if (match[3] !== undefined) {
    const h = Number(match[1]);
    const m = Number(match[2]);
    const s = Number(match[3]);
    if (m >= 60 || s >= 60) return null;
    return h * 3600 + m * 60 + s;
  }
  const m = Number(match[1]);
  const s = Number(match[2]);
  if (s >= 60) return null;
  return m * 60 + s;
}

/**
 * Builds an Obsidian wikilink image filename for a captured frame.
 */
export function buildAttachmentFilename(
  sanitizedVideoTitle: string,
  timestampSeconds: number,
  extension: 'jpg' | 'png' | 'webp' = 'jpg'
): string {
  const safeTime = Number.isFinite(timestampSeconds) && timestampSeconds >= 0 ? Math.floor(timestampSeconds) : 0;
  return `${sanitizedVideoTitle}_${safeTime}.${extension}`;
}

/**
 * Infers image file extension from a data URL MIME header.
 */
export function extensionFromDataUrl(dataUrl: string): 'jpg' | 'png' | 'webp' {
  if (dataUrl.startsWith('data:image/png;')) return 'png';
  if (dataUrl.startsWith('data:image/webp;')) return 'webp';
  return 'jpg';
}

/**
 * Generates a Markdown section for a manual screenshot without AI analysis.
 */
export function formatSnapshotNote(
  sanitizedVideoTitle: string,
  frame: FrameMetadata,
  extension: 'jpg' | 'png' | 'webp' = 'jpg'
): string {
  const filename = buildAttachmentFilename(sanitizedVideoTitle, frame.timestamp, extension);
  return `\n\n### [${frame.formattedTime}] Visual Frame\n![[${filename}]]\n`;
}

/**
 * Generates a Markdown section for a frame with AI-extracted content.
 */
export function formatAiNote(
  sanitizedVideoTitle: string,
  frame: FrameMetadata,
  aiMarkdown: string,
  extension: 'jpg' | 'png' | 'webp' = 'jpg'
): string {
  const filename = buildAttachmentFilename(sanitizedVideoTitle, frame.timestamp, extension);
  return `\n\n## [${frame.formattedTime}] Notes\n![[${filename}]]\n\n${aiMarkdown.trim()}\n`;
}

/**
 * Generates a fallback Markdown section when no Gemini API key is configured.
 */
export function formatMissingKeyNote(
  sanitizedVideoTitle: string,
  frame: FrameMetadata,
  extension: 'jpg' | 'png' | 'webp' = 'jpg'
): string {
  const filename = buildAttachmentFilename(sanitizedVideoTitle, frame.timestamp, extension);
  return `\n\n## [${frame.formattedTime}] Visual Snapshot\n![[${filename}]]\n\n> *Note: Add your Google Gemini API key in Settings to automatically extract code, equations, and key points from frames.*\n`;
}

/**
 * Generates a Markdown section for an auto-captured slide change without AI text.
 */
export function formatAutoSlideNote(
  sanitizedVideoTitle: string,
  frame: FrameMetadata,
  extension: 'jpg' | 'png' | 'webp' = 'jpg'
): string {
  const filename = buildAttachmentFilename(sanitizedVideoTitle, frame.timestamp, extension);
  return `\n\n## [${frame.formattedTime}] Visual Slide\n![[${filename}]]\n`;
}
