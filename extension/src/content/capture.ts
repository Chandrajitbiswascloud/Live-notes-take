// Video frame grabber with DRM, readiness, and black-frame detection

export interface FrameCaptureResult {
  success: boolean;
  dataUrl?: string; // base64 JPEG
  timestamp: number;
  formattedTime: string;
  isBlackFrame?: boolean;
  error?: string;
  needsTabCapture?: boolean;
  width?: number;
  height?: number;
}

export class FrameCapture {
  // Kept local so the MV3 content script bundles cleanly with zero ES module imports.
  static formatTime(seconds: number): string {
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
   * Analyzes raw RGBA pixel data to check if a frame is completely black, blank, or transparent.
   * Commonly occurs when browser hardware acceleration or DRM (EME/Widevine) blocks canvas readback.
   */
  static isBlackOrBlankPixels(data: Uint8ClampedArray, threshold: number = 8): boolean {
    const step = 16; // sample every 16th pixel for speed
    let totalLuminance = 0;
    let sampleCount = 0;

    for (let i = 0; i < data.length; i += 4 * step) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];

      if (a === 0) continue;

      // Standard ITU-R BT.601 luminance
      totalLuminance += 0.299 * r + 0.587 * g + 0.114 * b;
      sampleCount++;
    }

    if (sampleCount === 0) return true;
    return totalLuminance / sampleCount < threshold;
  }

  static isBlackOrBlankFrame(imageData: ImageData, threshold: number = 8): boolean {
    return this.isBlackOrBlankPixels(imageData.data, threshold);
  }

  /**
   * Captures a frame from the given HTMLVideoElement into a JPEG data URL.
   */
  static capture(video: HTMLVideoElement, quality: number = 0.85): FrameCaptureResult {
    const currentTime =
      Number.isFinite(video.currentTime) && video.currentTime >= 0 ? Math.floor(video.currentTime) : 0;
    const formattedTime = this.formatTime(currentTime);

    // Ensure the video has decoded frame data (HAVE_CURRENT_DATA = 2)
    if (typeof video.readyState === 'number' && video.readyState < 2) {
      return {
        success: false,
        timestamp: currentTime,
        formattedTime,
        error: 'Video is still loading. Start playback or wait for a frame to render.'
      };
    }

    const width = video.videoWidth || video.clientWidth || 0;
    const height = video.videoHeight || video.clientHeight || 0;

    if (width === 0 || height === 0) {
      return {
        success: false,
        timestamp: currentTime,
        formattedTime,
        error: 'Video has zero dimensions or is not yet loaded.'
      };
    }

    const safeQuality = Number.isFinite(quality) ? Math.min(1, Math.max(0.1, quality)) : 0.85;

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return {
        success: false,
        timestamp: currentTime,
        formattedTime,
        error: 'Could not create 2D canvas context.'
      };
    }

    try {
      ctx.drawImage(video, 0, 0, width, height);

      // Perform black-frame / DRM check on a tiny downsampled canvas
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 64;
      sampleCanvas.height = 36;
      const sampleCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });
      let isBlack = false;

      if (sampleCtx) {
        sampleCtx.drawImage(canvas, 0, 0, 64, 36);
        const sampleData = sampleCtx.getImageData(0, 0, 64, 36);
        isBlack = this.isBlackOrBlankFrame(sampleData);
      }

      const dataUrl = canvas.toDataURL('image/jpeg', safeQuality);

      return {
        success: true,
        dataUrl,
        timestamp: currentTime,
        formattedTime,
        isBlackFrame: isBlack,
        width,
        height
      };
    } catch {
      // Tainted canvas (CORS restriction on cross-domain video streams)
      return {
        success: false,
        needsTabCapture: true,
        timestamp: currentTime,
        formattedTime,
        error: 'Canvas access is restricted by CORS or DRM. Trying tab capture fallback.'
      };
    }
  }
}
