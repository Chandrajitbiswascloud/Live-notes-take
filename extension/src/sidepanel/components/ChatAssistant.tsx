import React, { useState } from 'react';
import { Send, Sparkles, Plus, Image as ImageIcon, Check } from 'lucide-react';
import { GeminiService } from '@/services/gemini';
import { VideoBridge, VideoStatePayload } from '@/services/videoBridge';
import { MarkdownSanitizer } from '@/services/sanitize';

interface ChatAssistantProps {
  videoState: VideoStatePayload;
  notes: string;
  onAppendToNotes: (content: string) => void;
}

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  frameUrl?: string;
  timestamp: string;
}

export const ChatAssistant: React.FC<ChatAssistantProps> = ({ videoState, notes, onAppendToNotes }) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'init',
      role: 'assistant',
      content:
        'Hi! I am your FrameNotes Study Assistant. Ask me to clarify anything from this lecture, explain the code on screen, or break down formulas.',
      timestamp: 'Just now'
    }
  ]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [attachCurrentFrame, setAttachCurrentFrame] = useState<boolean>(true);
  const [addedIds, setAddedIds] = useState<Set<string>>(new Set());

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput('');

    let currentFrameUrl: string | undefined;
    if (attachCurrentFrame && videoState.available) {
      const captureResult = await VideoBridge.captureFrame(0.75);
      if (captureResult.success && captureResult.dataUrl) {
        currentFrameUrl = captureResult.dataUrl;
      }
    }

    const userMsg: Message = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: userText,
      frameUrl: currentFrameUrl,
      timestamp: videoState.formattedTime || 'Now'
    };

    const historySnapshot = messages
      .filter((m) => m.id !== 'init' && !m.id.startsWith('err_'))
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const reply = await GeminiService.askAssistant({
        question: userText,
        currentNotes: notes,
        videoTitle: videoState.title || 'Video',
        frameDataUrl: currentFrameUrl,
        history: historySnapshot
      });

      const assistantMsg: Message = {
        id: `ast_${Date.now()}`,
        role: 'assistant',
        content: reply,
        timestamp: videoState.formattedTime || 'Now'
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to reach Gemini API.';
      const errorMsg: Message = {
        id: `err_${Date.now()}`,
        role: 'assistant',
        content: `Sorry, I encountered an error: ${message}`,
        timestamp: 'Error'
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddToNotes = (msg: Message) => {
    const formatted = `\n\n### [${msg.timestamp}] Assistant Explanation\n${msg.content}\n`;
    onAppendToNotes(formatted);
    setAddedIds((prev) => new Set(prev).add(msg.id));
  };

  return (
    <div className="flex flex-col h-full space-y-3">
      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`p-3 rounded-xl text-sm ${
              msg.role === 'user'
                ? 'bg-brand-600 text-white ml-6 shadow-md shadow-brand-600/10'
                : 'bg-slate-900 border border-slate-800 text-slate-200 mr-2 shadow'
            }`}
          >
            {msg.frameUrl && (
              <div className="mb-2 max-w-[200px] rounded-lg overflow-hidden border border-white/20">
                <img src={msg.frameUrl} alt="Frame attachment" className="w-full object-cover" />
              </div>
            )}

            <div
              dangerouslySetInnerHTML={{
                __html: MarkdownSanitizer.renderToSafeHtml(msg.content)
              }}
              className="prose prose-invert prose-sm max-w-none prose-pre:bg-slate-950 prose-pre:border prose-pre:border-slate-800"
            />

            {msg.role === 'assistant' && msg.id !== 'init' && !msg.id.startsWith('err_') && (
              <div className="mt-2 pt-2 border-t border-slate-800/80 flex justify-end">
                <button
                  onClick={() => handleAddToNotes(msg)}
                  disabled={addedIds.has(msg.id)}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs text-brand-300 font-medium transition disabled:opacity-50"
                >
                  {addedIds.has(msg.id) ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Added to notes</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add to notes</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-400 flex items-center gap-2">
            <Sparkles className="w-4 h-4 animate-spin text-brand-400" />
            <span>Study Assistant is thinking...</span>
          </div>
        )}
      </div>

      <form onSubmit={(e) => void handleSendMessage(e)} className="space-y-2 pt-2 border-t border-slate-800">
        <div className="flex items-center justify-between text-xs text-slate-400 px-1">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={attachCurrentFrame}
              onChange={(e) => setAttachCurrentFrame(e.target.checked)}
              className="rounded bg-slate-800 border-slate-700 text-brand-600 focus:ring-0"
            />
            <ImageIcon className="w-3.5 h-3.5 text-brand-400" />
            <span>Attach active video frame</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a question about this video..."
            className="flex-1 px-3 py-2 bg-slate-900 border border-slate-800 rounded-lg text-sm text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-brand-500"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2 rounded-lg bg-brand-600 hover:bg-brand-500 text-white disabled:opacity-50 transition shadow"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
};
