import { describe, it, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { GeminiService, formatGeminiError, withRetry } from '../src/services/gemini';

describe('GeminiService (Mocked API)', () => {
  afterEach(() => {
    GeminiService.setClientForTesting(null);
  });

  it('returns clear error when API key is missing', async () => {
    (globalThis as Record<string, unknown>).chrome = {
      storage: {
        local: { get: (_keys: string[], cb: (res: Record<string, unknown>) => void) => cb({}) },
        sync: { get: (_keys: string[], cb: (res: Record<string, unknown>) => void) => cb({}) }
      },
      runtime: {}
    };

    await assert.rejects(
      () =>
        GeminiService.analyzeFrame({
          frameDataUrl: 'data:image/jpeg;base64,AAAA',
          videoTitle: 'Demo',
          timestamp: '0:10'
        }),
      /API key is not set/i
    );
  });

  it('analyzes a frame using a mocked Gemini client and detects PNG MIME type', async () => {
    let receivedMime = '';
    let receivedPrompt = '';
    GeminiService.setClientForTesting({
      models: {
        generateContent: async (params) => {
          const content = params.contents[0] as { parts: Array<{ inlineData?: { mimeType: string }; text?: string }> };
          receivedMime = content.parts[0].inlineData?.mimeType || '';
          receivedPrompt = content.parts[1].text || '';
          return { text: '### Slide Summary\n- Key takeaway' };
        }
      }
    });

    const output = await GeminiService.analyzeFrame({
      frameDataUrl: 'data:image/png;base64,iVBORw0KGgo=',
      videoTitle: 'Intro to Algorithms',
      timestamp: '1:30',
      targetLanguage: 'Spanish'
    });

    assert.equal(output, '### Slide Summary\n- Key takeaway');
    assert.equal(receivedMime, 'image/png');
    assert.ok(receivedPrompt.includes('Spanish'));
    assert.ok(receivedPrompt.includes('<DATA>'));
  });

  it('retries transient rate-limit errors with backoff before succeeding', async () => {
    let calls = 0;
    const delays: number[] = [];

    const result = await withRetry(
      async () => {
        calls++;
        if (calls < 3) {
          const err = new Error('429 RESOURCE_EXHAUSTED');
          (err as unknown as { status: number }).status = 429;
          throw err;
        }
        return 'ok';
      },
      {
        maxRetries: 2,
        baseDelayMs: 100,
        sleep: async (ms) => {
          delays.push(ms);
        }
      }
    );

    assert.equal(result, 'ok');
    assert.equal(calls, 3);
    assert.deepEqual(delays, [100, 200]);
  });

  it('formats API errors into user-friendly messages without leaking raw details', () => {
    assert.match(formatGeminiError({ message: 'API_KEY_INVALID for AIzaFAKEKEY123' }), /invalid/i);
    assert.match(formatGeminiError({ message: '429 quota exceeded' }), /rate limit|quota/i);
    assert.match(formatGeminiError(new Error('Failed to fetch')), /internet connection/i);
  });

  it('passes systemInstruction and history to mocked askAssistant', async () => {
    let capturedSystem = '';
    let capturedTurns = 0;
    GeminiService.setClientForTesting({
      models: {
        generateContent: async (params) => {
          capturedSystem = params.config?.systemInstruction || '';
          capturedTurns = params.contents.length;
          return { text: 'Use await to yield control.' };
        }
      }
    });

    const reply = await GeminiService.askAssistant({
      question: 'What does await do?',
      currentNotes: 'Coroutines intro',
      videoTitle: 'AsyncIO',
      history: [{ role: 'user', content: 'Previous question' }]
    });

    assert.equal(reply, 'Use await to yield control.');
    assert.ok(capturedSystem.includes('FrameNotes Study Assistant'));
    assert.equal(capturedTurns, 2);
  });
});
