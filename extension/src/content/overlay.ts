// Floating button overlay on video player using an isolated Shadow DOM (no innerHTML)

export class VideoOverlay {
  private static hostElement: HTMLElement | null = null;
  private static shadowRoot: ShadowRoot | null = null;
  private static buttonElement: HTMLElement | null = null;
  private static tooltipElement: HTMLElement | null = null;
  private static hintTimer: number | null = null;

  static inject(onTakeNotesClick: () => void) {
    if (this.hostElement) return;
    if (window !== window.top) return;

    this.hostElement = document.createElement('framenotes-overlay-host');
    this.hostElement.style.cssText = `
      position: fixed;
      z-index: 2147483647;
      pointer-events: none;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
    `;

    this.shadowRoot = this.hostElement.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      .fn-floating-btn {
        position: fixed;
        bottom: 80px;
        right: 24px;
        pointer-events: auto;
        display: flex;
        align-items: center;
        gap: 8px;
        background: linear-gradient(135deg, #7c3aed, #4c1d95);
        color: #ffffff;
        padding: 8px 14px;
        border-radius: 9999px;
        border: none;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 255, 255, 0.15);
        transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
        user-select: none;
      }
      .fn-floating-btn:hover {
        transform: translateY(-2px) scale(1.02);
        box-shadow: 0 6px 20px rgba(124, 58, 237, 0.45), 0 0 0 1px rgba(255, 255, 255, 0.3);
      }
      .fn-floating-btn:active {
        transform: translateY(0) scale(0.98);
      }
      .fn-icon {
        width: 16px;
        height: 16px;
      }
      .fn-tooltip {
        position: fixed;
        bottom: 125px;
        right: 24px;
        pointer-events: auto;
        background: #1e1b4b;
        color: #e0e7ff;
        border: 1px solid #6366f1;
        padding: 8px 14px;
        border-radius: 8px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 12px;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.5);
        display: none;
        max-width: 260px;
        line-height: 1.4;
      }
    `;

    // Build floating button safely using DOM APIs
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'fn-floating-btn';
    button.setAttribute('aria-label', 'Open FrameNotes');

    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'fn-icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');

    const path1 = document.createElementNS(svgNS, 'path');
    path1.setAttribute('d', 'M12 20h9');
    const path2 = document.createElementNS(svgNS, 'path');
    path2.setAttribute('d', 'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z');
    svg.appendChild(path1);
    svg.appendChild(path2);

    const label = document.createElement('span');
    label.textContent = 'Take Notes';

    button.appendChild(svg);
    button.appendChild(label);
    button.addEventListener('click', (e) => {
      e.stopPropagation();
      onTakeNotesClick();
    });
    this.buttonElement = button;

    this.tooltipElement = document.createElement('div');
    this.tooltipElement.className = 'fn-tooltip';
    this.tooltipElement.textContent = 'Click the FrameNotes icon in your browser toolbar to open the side panel!';

    this.shadowRoot.appendChild(style);
    this.shadowRoot.appendChild(this.buttonElement);
    this.shadowRoot.appendChild(this.tooltipElement);

    const targetParent = document.body || document.documentElement;
    if (targetParent) {
      targetParent.appendChild(this.hostElement);
    }
  }

  static showHint(text?: string) {
    if (!this.tooltipElement) return;
    if (text) this.tooltipElement.textContent = text;
    this.tooltipElement.style.display = 'block';
    if (this.hintTimer !== null) {
      clearTimeout(this.hintTimer);
    }
    this.hintTimer = window.setTimeout(() => {
      if (this.tooltipElement) this.tooltipElement.style.display = 'none';
      this.hintTimer = null;
    }, 4000);
  }

  static toggleButtonVisibility(visible: boolean) {
    if (this.buttonElement) {
      this.buttonElement.style.display = visible ? 'flex' : 'none';
    }
  }

  static remove() {
    if (this.hintTimer !== null) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    if (this.hostElement && this.hostElement.parentNode) {
      this.hostElement.parentNode.removeChild(this.hostElement);
      this.hostElement = null;
      this.shadowRoot = null;
      this.buttonElement = null;
      this.tooltipElement = null;
    }
  }
}
