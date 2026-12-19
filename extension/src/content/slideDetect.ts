// Perceptual hashing (aHash) for detecting slide changes and scene transitions in videos

export class SlideDetector {
  private static canvas: HTMLCanvasElement | null = null;
  private static ctx: CanvasRenderingContext2D | null = null;
  private static lastHash: string | null = null;

  private static getContext(): CanvasRenderingContext2D | null {
    if (!this.canvas) {
      this.canvas = document.createElement('canvas');
      this.canvas.width = 8;
      this.canvas.height = 8;
      this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    }
    return this.ctx;
  }

  /**
   * Computes an 8x8 average perceptual hash (64-bit binary string) from RGBA pixels.
   * Returns null for uniform black/blank frames (e.g. fade-to-black or DRM) to avoid false triggers.
   */
  static computeHashFromPixels(imgData: Uint8ClampedArray): string | null {
    if (imgData.length < 64 * 4) return null;

    const grays: number[] = new Array(64);
    let sum = 0;
    let min = 255;
    let max = 0;

    for (let i = 0; i < 64; i++) {
      const offset = i * 4;
      const gray = Math.floor(0.299 * imgData[offset] + 0.587 * imgData[offset + 1] + 0.114 * imgData[offset + 2]);
      grays[i] = gray;
      sum += gray;
      if (gray < min) min = gray;
      if (gray > max) max = gray;
    }

    // Ignore flat/solid black or blank frames
    if (max < 10 || max - min < 4) {
      return null;
    }

    const avg = sum / 64;
    let hash = '';
    for (let i = 0; i < 64; i++) {
      hash += grays[i] >= avg ? '1' : '0';
    }
    return hash;
  }

  /**
   * Computes an 8x8 average perceptual hash (64-bit binary string) from a video element.
   */
  static computeHash(video: HTMLVideoElement): string | null {
    if (typeof video.readyState === 'number' && video.readyState < 2) {
      return null;
    }
    const ctx = this.getContext();
    if (!ctx) return null;

    try {
      ctx.drawImage(video, 0, 0, 8, 8);
      const imgData = ctx.getImageData(0, 0, 8, 8).data;
      return this.computeHashFromPixels(imgData);
    } catch {
      return null;
    }
  }

  /**
   * Calculates the Hamming distance (number of bit differences) between two 64-bit hashes.
   */
  static hammingDistance(hash1: string, hash2: string): number {
    if (hash1.length !== hash2.length) return 64;
    let dist = 0;
    for (let i = 0; i < hash1.length; i++) {
      if (hash1[i] !== hash2[i]) dist++;
    }
    return dist;
  }

  /**
   * Checks whether the current frame hash differs enough from the previous hash.
   */
  static evaluateHash(
    currentHash: string | null,
    threshold: number = 12
  ): { isSlideChange: boolean; distance: number } {
    if (!currentHash) {
      return { isSlideChange: false, distance: 0 };
    }

    if (!this.lastHash) {
      this.lastHash = currentHash;
      return { isSlideChange: false, distance: 0 };
    }

    const distance = this.hammingDistance(this.lastHash, currentHash);
    const isChange = distance >= threshold;

    if (isChange) {
      this.lastHash = currentHash;
    }

    return { isSlideChange: isChange, distance };
  }

  /**
   * Checks if the current video frame represents a slide change or scene transition.
   */
  static checkSlideChange(
    video: HTMLVideoElement,
    threshold: number = 12
  ): { isSlideChange: boolean; distance: number } {
    return this.evaluateHash(this.computeHash(video), threshold);
  }

  static reset() {
    this.lastHash = null;
  }
}
