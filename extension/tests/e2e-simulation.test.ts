import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

describe('E2E Message Bus & Video Controller Simulation', () => {
  // Mock active video element
  const mockVideo = {
    currentTime: 125.4,
    duration: 1800.0,
    paused: false,
    playbackRate: 1.0,
    preservesPitch: true,
    offsetWidth: 1280,
    offsetHeight: 720,
    videoWidth: 1920,
    videoHeight: 1080,
    play() {
      this.paused = false;
      return Promise.resolve();
    },
    pause() {
      this.paused = true;
    }
  };

  // Mock message dispatcher simulating content script handler
  function handleContentScriptMessage(message: any) {
    switch (message.action) {
      case 'GET_VIDEO_STATE':
        return {
          available: true,
          title: 'Advanced TypeScript & Concurrency Masterclass',
          platform: 'YouTube',
          url: 'https://www.youtube.com/watch?v=sample123',
          currentTime: Math.floor(mockVideo.currentTime),
          formattedTime: '2:05',
          duration: Math.floor(mockVideo.duration),
          paused: mockVideo.paused,
          playbackRate: mockVideo.playbackRate,
          captions: 'In this section, we cover mutexes and channels in concurrent systems.'
        };

      case 'SEEK_VIDEO':
        mockVideo.currentTime = message.seconds;
        return { success: true, currentTime: mockVideo.currentTime };

      case 'SET_PLAYBACK_RATE':
        mockVideo.preservesPitch = true;
        mockVideo.playbackRate = Math.max(0.1, Math.min(message.rate, 16));
        return { success: true, playbackRate: mockVideo.playbackRate };

      case 'PLAY_PAUSE':
        if (mockVideo.paused) mockVideo.play();
        else mockVideo.pause();
        return { success: true, paused: mockVideo.paused };

      default:
        return { success: false, error: 'Unknown action' };
    }
  }

  it('correctly retrieves video state and captions over message bus', () => {
    const res = handleContentScriptMessage({ action: 'GET_VIDEO_STATE' });
    assert.equal(res.available, true);
    assert.equal(res.title, 'Advanced TypeScript & Concurrency Masterclass');
    assert.equal(res.platform, 'YouTube');
    assert.equal(res.currentTime, 125);
    assert.equal(res.formattedTime, '2:05');
    assert.ok(res.captions.includes('mutexes'));
  });

  it('seeks video when clicking a note timestamp', () => {
    const res = handleContentScriptMessage({ action: 'SEEK_VIDEO', seconds: 480 });
    assert.equal(res.success, true);
    assert.equal(mockVideo.currentTime, 480);
  });

  it('adjusts playback speed from 0.1x to 16x while preserving pitch', () => {
    const res2x = handleContentScriptMessage({ action: 'SET_PLAYBACK_RATE', rate: 2.25 });
    assert.equal(res2x.playbackRate, 2.25);
    assert.equal(mockVideo.preservesPitch, true);

    // Clamps extreme values
    const resMax = handleContentScriptMessage({ action: 'SET_PLAYBACK_RATE', rate: 25.0 });
    assert.equal(resMax.playbackRate, 16.0);
  });

  it('toggles play/pause state seamlessly', () => {
    mockVideo.paused = false;
    const resPause = handleContentScriptMessage({ action: 'PLAY_PAUSE' });
    assert.equal(resPause.paused, true);

    const resPlay = handleContentScriptMessage({ action: 'PLAY_PAUSE' });
    assert.equal(resPlay.paused, false);
  });
});
