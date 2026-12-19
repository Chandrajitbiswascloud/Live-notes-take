import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { FrameCapture } from '../src/content/capture';

describe('FrameCapture & DRM Black-Frame Detection', () => {
  it('formats seconds into clean mm:ss and h:mm:ss strings', () => {
    assert.equal(FrameCapture.formatTime(0), '0:00');
    assert.equal(FrameCapture.formatTime(75), '1:15');
    assert.equal(FrameCapture.formatTime(605), '10:05');
    assert.equal(FrameCapture.formatTime(3661), '1:01:01');
    assert.equal(FrameCapture.formatTime(Number.NaN), '0:00');
  });

  it('identifies an all-black frame (DRM/hardware acceleration protection)', () => {
    const blackBuffer = new Uint8ClampedArray(64 * 36 * 4);
    for (let i = 0; i < blackBuffer.length; i += 4) {
      blackBuffer[i] = 0;
      blackBuffer[i + 1] = 0;
      blackBuffer[i + 2] = 0;
      blackBuffer[i + 3] = 255;
    }

    assert.equal(FrameCapture.isBlackOrBlankPixels(blackBuffer), true);
  });

  it('identifies a transparent/blank frame', () => {
    const transparentBuffer = new Uint8ClampedArray(64 * 36 * 4);
    assert.equal(FrameCapture.isBlackOrBlankPixels(transparentBuffer), true);
  });

  it('passes visible lecture frames with slides and text', () => {
    const lectureBuffer = new Uint8ClampedArray(64 * 36 * 4);
    for (let i = 0; i < lectureBuffer.length; i += 4) {
      lectureBuffer[i] = 240;
      lectureBuffer[i + 1] = 240;
      lectureBuffer[i + 2] = 240;
      lectureBuffer[i + 3] = 255;
    }

    assert.equal(FrameCapture.isBlackOrBlankPixels(lectureBuffer), false);
  });
});
