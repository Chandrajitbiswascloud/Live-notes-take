import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { VideoDetector } from '../src/content/detector';

describe('VideoDetector Platform Detection', () => {
  it('detects YouTube from passed URL regardless of window.location', () => {
    assert.equal(VideoDetector.detectPlatform('https://www.youtube.com/watch?v=abc'), 'YouTube');
    assert.equal(VideoDetector.detectPlatform('https://youtu.be/abc'), 'YouTube');
  });

  it('detects Udemy, Coursera, and LinkedIn Learning', () => {
    assert.equal(VideoDetector.detectPlatform('https://www.udemy.com/course/test/'), 'Udemy');
    assert.equal(VideoDetector.detectPlatform('https://www.coursera.org/learn/ml'), 'Coursera');
    assert.equal(VideoDetector.detectPlatform('https://www.linkedin.com/learning/ts'), 'LinkedIn Learning');
  });

  it('detects Bilibili, Vimeo, Khan Academy, edX, Panopto, and Loom', () => {
    assert.equal(VideoDetector.detectPlatform('https://www.bilibili.com/video/BV1xx'), 'Bilibili');
    assert.equal(VideoDetector.detectPlatform('https://vimeo.com/123456'), 'Vimeo');
    assert.equal(VideoDetector.detectPlatform('https://www.khanacademy.org/math'), 'Khan Academy');
    assert.equal(VideoDetector.detectPlatform('https://learning.edx.org/course/1'), 'edX');
    assert.equal(VideoDetector.detectPlatform('https://university.hosted.panopto.com/Panopto'), 'Panopto');
    assert.equal(VideoDetector.detectPlatform('https://school.panopto.eu/Panopto'), 'Panopto');
    assert.equal(VideoDetector.detectPlatform('https://www.loom.com/share/abc'), 'Loom');
  });

  it('detects local video files', () => {
    assert.equal(VideoDetector.detectPlatform('file:///videos/lecture.mp4'), 'Local File');
  });

  it('falls back to custom hostname for unknown video sites', () => {
    assert.equal(VideoDetector.detectPlatform('https://myschool.edu/lecture/1'), 'myschool.edu');
  });
});
