import React from 'react';
import { Play, Pause, RotateCcw, RotateCw, FastForward, Rewind } from 'lucide-react';
import { VideoBridge, VideoStatePayload } from '@/services/videoBridge';

interface VideoControlsProps {
  videoState: VideoStatePayload;
  onRefresh: () => void;
}

export const VideoControls: React.FC<VideoControlsProps> = ({ videoState, onRefresh }) => {
  const currentRate = videoState.playbackRate || 1;
  const rates = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0];

  const handlePlayPause = async () => {
    await VideoBridge.playPause();
    onRefresh();
  };

  const handleSeekRelative = async (deltaSeconds: number) => {
    const target = (videoState.currentTime || 0) + deltaSeconds;
    await VideoBridge.seekTo(target);
    onRefresh();
  };

  const handleSetRate = async (rate: number) => {
    await VideoBridge.setPlaybackRate(rate);
    onRefresh();
  };

  return (
    <div className="p-4 space-y-4 bg-slate-900/50 rounded-xl border border-slate-800">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold text-slate-300">Video Playback Controller</span>
        <span>{videoState.formattedTime || '00:00'}</span>
      </div>

      {/* Main Transport Buttons */}
      <div className="flex items-center justify-center gap-2">
        <button
          onClick={() => handleSeekRelative(-30)}
          title="Rewind 30 seconds"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        >
          <Rewind className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleSeekRelative(-10)}
          title="Rewind 10 seconds"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={handlePlayPause}
          title={videoState.paused ? 'Play' : 'Pause'}
          className="p-3 rounded-full bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-500/30 transition transform active:scale-95"
        >
          {videoState.paused ? <Play className="w-5 h-5 fill-current" /> : <Pause className="w-5 h-5 fill-current" />}
        </button>

        <button
          onClick={() => handleSeekRelative(10)}
          title="Fast forward 10 seconds"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        >
          <RotateCw className="w-4 h-4" />
        </button>

        <button
          onClick={() => handleSeekRelative(30)}
          title="Fast forward 30 seconds"
          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
        >
          <FastForward className="w-4 h-4" />
        </button>
      </div>

      {/* Speed Selector (Preserves pitch) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">Playback Speed</span>
          <span className="font-mono font-semibold text-brand-400">{currentRate.toFixed(2)}x</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {rates.map((rate) => (
            <button
              key={rate}
              onClick={() => handleSetRate(rate)}
              className={`px-2 py-1 rounded text-xs font-mono transition ${
                Math.abs(currentRate - rate) < 0.05
                  ? 'bg-brand-500 text-white font-bold'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
              }`}
            >
              {rate}x
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
