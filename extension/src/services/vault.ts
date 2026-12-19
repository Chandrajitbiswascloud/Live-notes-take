// Obsidian Vault synchronization engine using native File System Access API
import { buildAttachmentFilename, extensionFromDataUrl } from './markdown';

const DB_NAME = 'framenotes_vault_db';
const STORE_NAME = 'handles';
const HANDLE_KEY = 'obsidian_vault_root';
const MAX_FILENAME_LENGTH = 120;
const WINDOWS_RESERVED_NAMES = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i;
const VALID_IMAGE_DATA_URL = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\s]+$/;

function openHandleDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function persistHandle(handle: FileSystemDirectoryHandle): Promise<void> {
  const db = await openHandleDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(handle, HANDLE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function loadPersistedHandle(): Promise<FileSystemDirectoryHandle | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openHandleDB();
    return await new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(HANDLE_KEY);
      req.onsuccess = () => resolve((req.result as FileSystemDirectoryHandle | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

function escapeYamlString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n');
}

function dataUrlToBlob(dataUrl: string): Blob {
  const match = dataUrl.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,(.+)$/s);
  if (!match) {
    throw new Error('Invalid image data format for attachment.');
  }
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const binary = atob(match[2].replace(/\s+/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export interface SyncResult {
  success: boolean;
  message: string;
  filePath?: string;
  attachmentsSaved?: number;
}

export interface VaultFrame {
  timestamp: number;
  formattedTime: string;
  dataUrl: string;
}

export class ObsidianVaultSync {
  private static cachedHandle: FileSystemDirectoryHandle | null = null;

  /**
   * Sanitizes a single filename component for Windows, macOS, and Linux,
   * preventing path traversal, reserved device names, and control characters.
   */
  static sanitizeFilename(name: string): string {
    // Strip ASCII control characters, path separators, and illegal Windows chars
    const cleaned = name
      // eslint-disable-next-line no-control-regex
      .replace(/[\x00-\x1f\x7f]/g, '')
      .replace(/[/\\?%*:|"<>]/g, '_')
      .replace(/\s+/g, ' ')
      .trim()
      // Remove leading/trailing dots so "." / ".." / hidden files cannot be created
      .replace(/^\.+|\.+$/g, '')
      .trim();

    if (!cleaned || cleaned === '.' || cleaned === '..') {
      return 'Untitled Video';
    }

    const truncated = cleaned.slice(0, MAX_FILENAME_LENGTH).replace(/\.+$/g, '').trim() || 'Untitled Video';
    if (WINDOWS_RESERVED_NAMES.test(truncated)) {
      return `_${truncated}`;
    }
    return truncated;
  }

  /**
   * Sanitizes a relative vault subfolder path (e.g. "FrameNotes/CS101").
   * Rejects absolute prefixes, "." and ".." traversal segments, and illegal characters.
   */
  static sanitizeFolderPath(folderPath: string): string[] {
    if (!folderPath) return [];
    return folderPath
      .split(/[\\/]+/)
      .map((segment) => segment.trim())
      .filter((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
      .map((segment) => this.sanitizeFilename(segment));
  }

  /**
   * Validates that a frame data URL is a base64-encoded image before writing to disk.
   */
  static isValidImageDataUrl(dataUrl: string): boolean {
    return VALID_IMAGE_DATA_URL.test(dataUrl);
  }

  static async requestVaultAccess(): Promise<{ success: boolean; vaultName?: string; error?: string }> {
    try {
      if (!('showDirectoryPicker' in window)) {
        return {
          success: false,
          error: 'File System Access API is not supported in this browser. Please use Chrome, Edge, or Brave.'
        };
      }

      const handle = await (
        window as unknown as {
          showDirectoryPicker: (opts: {
            id: string;
            mode: 'readwrite';
            startIn: string;
          }) => Promise<FileSystemDirectoryHandle>;
        }
      ).showDirectoryPicker({
        id: 'framenotes_obsidian_vault',
        mode: 'readwrite',
        startIn: 'documents'
      });

      this.cachedHandle = handle;
      await persistHandle(handle);

      return { success: true, vaultName: handle.name };
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { success: false, error: 'Vault selection was cancelled.' };
      }
      const message = err instanceof Error ? err.message : 'Failed to select directory.';
      return { success: false, error: message };
    }
  }

  static async getConnectedVaultName(): Promise<string | null> {
    if (!this.cachedHandle) {
      this.cachedHandle = await loadPersistedHandle();
    }
    return this.cachedHandle ? this.cachedHandle.name : null;
  }

  static async disconnectVault(): Promise<void> {
    this.cachedHandle = null;
    const db = await openHandleDB();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(HANDLE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } finally {
      db.close();
    }
  }

  /**
   * Checks readwrite permission without prompting the user.
   */
  static async hasPermission(): Promise<boolean> {
    if (!this.cachedHandle) {
      this.cachedHandle = await loadPersistedHandle();
    }
    if (!this.cachedHandle) return false;

    try {
      const handleWithPerm = this.cachedHandle as unknown as {
        queryPermission: (opts: { mode: 'readwrite' }) => Promise<PermissionState>;
      };
      const status = await handleWithPerm.queryPermission({ mode: 'readwrite' });
      return status === 'granted';
    } catch {
      return false;
    }
  }

  /**
   * Ensures readwrite permission, requesting it if necessary (use only from user gestures).
   */
  static async verifyPermission(interactive: boolean = false): Promise<boolean> {
    if (!this.cachedHandle) {
      this.cachedHandle = await loadPersistedHandle();
    }
    if (!this.cachedHandle) return false;

    try {
      const handleWithPerm = this.cachedHandle as unknown as {
        queryPermission: (opts: { mode: 'readwrite' }) => Promise<PermissionState>;
        requestPermission: (opts: { mode: 'readwrite' }) => Promise<PermissionState>;
      };
      const status = await handleWithPerm.queryPermission({ mode: 'readwrite' });
      if (status === 'granted') return true;
      if (!interactive) return false;

      const req = await handleWithPerm.requestPermission({ mode: 'readwrite' });
      return req === 'granted';
    } catch {
      return false;
    }
  }

  private static async resolveSubdirectory(
    root: FileSystemDirectoryHandle,
    segments: string[],
    create: boolean
  ): Promise<FileSystemDirectoryHandle> {
    let current = root;
    for (const seg of segments) {
      current = await current.getDirectoryHandle(seg, { create });
    }
    return current;
  }

  /**
   * Checks if a note already exists for this video title (never prompts for permission).
   */
  static async checkNoteExists(videoTitle: string, subfolder: string = 'FrameNotes'): Promise<boolean> {
    if (!(await this.hasPermission()) || !this.cachedHandle) return false;

    try {
      const sanitized = this.sanitizeFilename(videoTitle);
      const segments = this.sanitizeFolderPath(subfolder);
      const targetFolder =
        segments.length > 0 ? await this.resolveSubdirectory(this.cachedHandle, segments, false) : this.cachedHandle;
      await targetFolder.getFileHandle(`${sanitized}.md`);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Generates standard YAML frontmatter for Obsidian notes with proper escaping.
   */
  static generateFrontmatter(
    title: string,
    platform: string,
    url: string,
    tags: string[] = ['video-notes', 'framenotes'],
    dateOverride?: string
  ): string {
    const today = dateOverride ?? new Date().toISOString().split('T')[0];
    const safeTitle = escapeYamlString(title);
    const safePlatform = escapeYamlString(platform);
    const safeUrl = escapeYamlString(url);
    const safeTags = tags.map((tag) => tag.replace(/[^a-zA-Z0-9/_-]/g, '').trim()).filter((tag) => tag.length > 0);

    return `---
title: "${safeTitle}"
platform: "${safePlatform}"
url: "${safeUrl}"
date: ${today}
tags: [${safeTags.join(', ')}]
---

`;
  }

  /**
   * Saves notes and embedded screenshot attachments directly into the local Obsidian Vault.
   */
  static async saveNoteToVault(params: {
    videoTitle: string;
    platform: string;
    url: string;
    content: string;
    frames: VaultFrame[];
    subfolder?: string;
  }): Promise<SyncResult> {
    const { videoTitle, platform, url, content, frames, subfolder = 'FrameNotes' } = params;

    if (!(await this.verifyPermission(true)) || !this.cachedHandle) {
      return {
        success: false,
        message:
          'Vault path is not connected or permission was denied. Click "Select Obsidian Vault Folder" in Settings.'
      };
    }

    try {
      const sanitizedTitle = this.sanitizeFilename(videoTitle);
      const folderSegments = this.sanitizeFolderPath(subfolder);

      // 1. Get or create target notes folder (strictly within vault root)
      const notesDir =
        folderSegments.length > 0
          ? await this.resolveSubdirectory(this.cachedHandle, folderSegments, true)
          : this.cachedHandle;

      // 2. Get or create attachments folder
      const attachmentsDir = await this.cachedHandle.getDirectoryHandle('attachments', { create: true });

      // 3. Save all valid image frames to attachments
      let attachmentsCount = 0;
      for (const frame of frames) {
        if (!frame.dataUrl || !this.isValidImageDataUrl(frame.dataUrl)) continue;

        const ext = extensionFromDataUrl(frame.dataUrl);
        const imgFileName = buildAttachmentFilename(sanitizedTitle, frame.timestamp, ext);
        const imgFileHandle = await attachmentsDir.getFileHandle(imgFileName, { create: true });
        const writable = await imgFileHandle.createWritable();
        try {
          await writable.write(dataUrlToBlob(frame.dataUrl));
        } finally {
          await writable.close();
        }
        attachmentsCount++;
      }

      // 4. Build full markdown document with YAML frontmatter
      const frontmatter = this.generateFrontmatter(videoTitle, platform, url);
      const fullDocument = frontmatter + content;

      // 5. Write .md file to vault
      const noteHandle = await notesDir.getFileHandle(`${sanitizedTitle}.md`, { create: true });
      const noteWritable = await noteHandle.createWritable();
      try {
        await noteWritable.write(fullDocument);
      } finally {
        await noteWritable.close();
      }

      const finalPath =
        folderSegments.length > 0 ? `${folderSegments.join('/')}/${sanitizedTitle}.md` : `${sanitizedTitle}.md`;

      return {
        success: true,
        message: `Saved to Obsidian: ${finalPath} (${attachmentsCount} attachment${attachmentsCount === 1 ? '' : 's'})`,
        filePath: finalPath,
        attachmentsSaved: attachmentsCount
      };
    } catch (err: unknown) {
      if (err instanceof DOMException && (err.name === 'NotAllowedError' || err.name === 'SecurityError')) {
        return {
          success: false,
          message: 'Permission denied writing to the Obsidian vault. Reconnect the vault folder in Settings.'
        };
      }
      if (err instanceof DOMException && err.name === 'NotFoundError') {
        return {
          success: false,
          message:
            'Obsidian vault folder could not be found (it may have been moved or deleted). Reconnect in Settings.'
        };
      }
      const message = err instanceof Error ? err.message : 'Unknown filesystem error.';
      return {
        success: false,
        message: `Failed to write to Obsidian vault: ${message}`
      };
    }
  }
}
