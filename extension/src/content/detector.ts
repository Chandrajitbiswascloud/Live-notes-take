// Lightweight video detector with open shadow DOM & same-origin iframe traversal

export interface DetectedVideoInfo {
  element: HTMLVideoElement;
  title: string;
  platform: string;
  url: string;
  currentTime: number;
  duration: number;
  paused: boolean;
  playbackRate: number;
}

function collectVideosFromRoot(
  root: Document | ShadowRoot,
  out: HTMLVideoElement[],
  visited: Set<Document | ShadowRoot>
) {
  if (visited.has(root)) return;
  visited.add(root);

  const videos = root.querySelectorAll<HTMLVideoElement>('video');
  videos.forEach((v) => out.push(v));

  // Traverse open shadow roots
  const allElements = root.querySelectorAll('*');
  allElements.forEach((el) => {
    if (el.shadowRoot) {
      collectVideosFromRoot(el.shadowRoot, out, visited);
    }
  });

  // Traverse same-origin iframes (cross-origin throws SecurityError and is safely skipped)
  if ('querySelectorAll' in root) {
    const iframes = root.querySelectorAll('iframe');
    iframes.forEach((frame) => {
      try {
        if (frame.contentDocument) {
          collectVideosFromRoot(frame.contentDocument, out, visited);
        }
      } catch {
        // Cross-origin iframe cannot be inspected directly from top-level content script
      }
    });
  }
}

export class VideoDetector {
  private static checkInterval: number | null = null;
  private static onVideoChangeCallbacks: Set<(info: DetectedVideoInfo | null) => void> = new Set();
  private static currentVideo: HTMLVideoElement | null = null;

  static detectPlatform(url: string): string {
    let hostname = '';
    let protocol = '';
    try {
      const parsed = new URL(url);
      hostname = parsed.hostname.toLowerCase();
      protocol = parsed.protocol.toLowerCase();
    } catch {
      if (typeof window !== 'undefined' && window.location) {
        hostname = window.location.hostname.toLowerCase();
        protocol = window.location.protocol.toLowerCase();
      }
    }

    if (hostname.includes('youtube.com') || hostname.includes('youtu.be')) return 'YouTube';
    if (hostname.includes('udemy.com')) return 'Udemy';
    if (hostname.includes('coursera.org')) return 'Coursera';
    if (hostname.includes('linkedin.com')) return 'LinkedIn Learning';
    if (hostname.includes('bilibili.com')) return 'Bilibili';
    if (hostname.includes('vimeo.com')) return 'Vimeo';
    if (hostname.includes('khanacademy.org')) return 'Khan Academy';
    if (hostname.includes('edx.org')) return 'edX';
    if (hostname.includes('panopto.com') || hostname.includes('panopto.eu')) return 'Panopto';
    if (hostname.includes('loom.com')) return 'Loom';
    if (protocol === 'file:') return 'Local File';
    return hostname || 'Web Video';
  }

  static detectTitle(): string {
    // 1. YouTube title
    const ytTitle = document.querySelector(
      'h1.ytd-watch-metadata yt-formatted-string, #title h1 yt-formatted-string, ytd-watch-metadata #title h1'
    );
    if (ytTitle?.textContent?.trim()) {
      return ytTitle.textContent.trim();
    }

    // 2. Udemy title
    const udemyTitle = document.querySelector('[data-purpose="lead-title"], [data-purpose="course-header-title"]');
    if (udemyTitle?.textContent?.trim()) {
      return udemyTitle.textContent.trim();
    }

    // 3. Coursera title
    const courseraTitle = document.querySelector('.item-page-title, h1.video-name');
    if (courseraTitle?.textContent?.trim()) {
      return courseraTitle.textContent.trim();
    }

    // 4. Generic document title
    const rawTitle = document.title
      .replace(/\s*-\s*YouTube$/i, '')
      .replace(/\s*\|\s*Coursera$/i, '')
      .replace(/\s*\|\s*Udemy$/i, '')
      .replace(/\s*\|\s*LinkedIn Learning$/i, '')
      .trim();

    return rawTitle || 'Untitled Video';
  }

  static getActiveVideo(): HTMLVideoElement | null {
    // 1. YouTube direct fast-path
    const ytVideo = document.querySelector<HTMLVideoElement>('video.html5-main-video');
    if (ytVideo) return ytVideo;

    // 2. Fast top-level query first
    let videos = Array.from(document.querySelectorAll<HTMLVideoElement>('video'));

    // 3. Fallback: search open shadow roots and same-origin iframes if nothing found at top level
    if (videos.length === 0) {
      const visited = new Set<Document | ShadowRoot>();
      collectVideosFromRoot(document, videos, visited);
    }

    if (videos.length === 0) return null;

    // Prefer a visible playing video
    const playing = videos.find((v) => !v.paused && (v.offsetWidth > 50 || v.videoWidth > 50));
    if (playing) return playing;

    return videos.reduce((largest, curr) => {
      const lArea =
        (largest.offsetWidth || largest.videoWidth || 0) * (largest.offsetHeight || largest.videoHeight || 0);
      const cArea = (curr.offsetWidth || curr.videoWidth || 0) * (curr.offsetHeight || curr.videoHeight || 0);
      return cArea > lArea ? curr : largest;
    }, videos[0]);
  }

  static getVideoInfo(): DetectedVideoInfo | null {
    const video = this.getActiveVideo();
    if (!video) return null;

    const currentTime =
      Number.isFinite(video.currentTime) && video.currentTime >= 0 ? Math.floor(video.currentTime) : 0;
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? Math.floor(video.duration) : 0;

    return {
      element: video,
      title: this.detectTitle(),
      platform: this.detectPlatform(window.location.href),
      url: window.location.href,
      currentTime,
      duration,
      paused: video.paused,
      playbackRate: Number.isFinite(video.playbackRate) && video.playbackRate > 0 ? video.playbackRate : 1
    };
  }

  static getPageCaptions(): string | null {
    // 1. YouTube active subtitle line
    const ytSubtitle = document.querySelector('.ytp-caption-segment');
    if (ytSubtitle?.textContent?.trim()) {
      return ytSubtitle.textContent.trim();
    }

    // 2. Standard HTML5 track cues
    const video = this.getActiveVideo();
    if (video?.textTracks) {
      for (let i = 0; i < video.textTracks.length; i++) {
        const track = video.textTracks[i];
        if (track.mode === 'showing' && track.activeCues) {
          const cues: string[] = [];
          for (let j = 0; j < track.activeCues.length; j++) {
            const cue = track.activeCues[j] as VTTCue;
            if (cue?.text) cues.push(cue.text);
          }
          if (cues.length > 0) return cues.join(' ');
        }
      }
    }

    return null;
  }

  static startWatching(callback: (info: DetectedVideoInfo | null) => void) {
    this.onVideoChangeCallbacks.add(callback);

    if (!this.checkInterval) {
      this.checkInterval = window.setInterval(() => {
        const video = this.getActiveVideo();
        if (video !== this.currentVideo) {
          this.currentVideo = video;
          const info = this.getVideoInfo();
          this.onVideoChangeCallbacks.forEach((cb) => cb(info));
        }
      }, 1000);
    }

    callback(this.getVideoInfo());
  }

  static stopWatching(callback: (info: DetectedVideoInfo | null) => void) {
    this.onVideoChangeCallbacks.delete(callback);
    if (this.onVideoChangeCallbacks.size === 0 && this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }
}
