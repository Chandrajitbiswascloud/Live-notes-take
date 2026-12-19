import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { SlideDetector } from '../src/content/slideDetect';

describe('SlideDetector & Perceptual Hashing', () => {
  beforeEach(() => {
    SlideDetector.reset();
  });

  it('calculates 0 distance for identical hash', () => {
    const hash = '10101010'.repeat(8);
    assert.equal(SlideDetector.hammingDistance(hash, hash), 0);
  });

  it('measures minor compression jitter without triggering slide change', () => {
    const hash1 = '11110000'.repeat(8);
    const hash2 = '11110011' + '11110000'.repeat(7);

    const first = SlideDetector.evaluateHash(hash1, 12);
    assert.equal(first.isSlideChange, false);

    const second = SlideDetector.evaluateHash(hash2, 12);
    assert.equal(second.distance, 2);
    assert.equal(second.isSlideChange, false);
  });

  it('detects a major slide transition when Hamming distance >= threshold', () => {
    const slideA = '11111111'.repeat(4) + '00000000'.repeat(4);
    const slideB = '00000000'.repeat(4) + '11111111'.repeat(4);

    assert.equal(SlideDetector.evaluateHash(slideA, 12).isSlideChange, false);
    const transition = SlideDetector.evaluateHash(slideB, 12);
    assert.equal(transition.distance, 64);
    assert.equal(transition.isSlideChange, true);
  });

  it('ignores flat black/DRM frames when computing perceptual hash', () => {
    const black = new Uint8ClampedArray(64 * 4);
    for (let i = 0; i < black.length; i += 4) {
      black[i + 3] = 255;
    }
    assert.equal(SlideDetector.computeHashFromPixels(black), null);
    assert.equal(SlideDetector.evaluateHash(null).isSlideChange, false);
  });

  it('produces a 64-bit binary hash for frames with visual contrast', () => {
    const pixels = new Uint8ClampedArray(64 * 4);
    for (let i = 0; i < 64; i++) {
      const val = i < 32 ? 250 : 20;
      pixels[i * 4] = val;
      pixels[i * 4 + 1] = val;
      pixels[i * 4 + 2] = val;
      pixels[i * 4 + 3] = 255;
    }
    const hash = SlideDetector.computeHashFromPixels(pixels);
    assert.ok(hash);
    assert.equal(hash.length, 64);
    assert.equal(hash, '1'.repeat(32) + '0'.repeat(32));
  });
});
