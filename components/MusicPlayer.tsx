"use client";
import { useState } from "react";
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, ListMusic, X } from "lucide-react";

type Track = { id: number; title: string; artist: string; src: string; bpm: number };

interface Props {
  track: Track;
  tracks: Track[];
  trackIndex: number;
  isPlaying: boolean;
  progress: number;   // 0–100
  duration: number;   // seconds from audio element
  volume: number;     // 0–100
  onPlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (p: number) => void;
  onVolumeChange: (v: number) => void;
  onTrackSelect: (i: number) => void;
}

function fmt(seconds: number) {
  if (!seconds || !isFinite(seconds)) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function MusicPlayer({
  track, tracks, trackIndex, isPlaying,
  progress, duration, volume,
  onPlay, onPrev, onNext, onSeek, onVolumeChange, onTrackSelect,
}: Props) {
  const [showList, setShowList] = useState(false);
  const elapsed = (progress / 100) * duration;

  return (
    <div className="flex-shrink-0 border-t border-white/5 bg-[#04040e]/80 backdrop-blur-md">

      {/* ── Track list ── */}
      {showList && (
        <div className="border-b border-white/5 bg-[#06061a] max-h-48 overflow-y-auto">
          {tracks.map((t, i) => (
            <button
              key={t.id}
              onClick={() => { onTrackSelect(i); setShowList(false); }}
              className={`w-full flex items-center gap-3 px-5 py-2 text-xs text-left transition-colors hover:bg-white/5 ${
                i === trackIndex ? "text-[#00d4ff] bg-white/5" : "text-[#e8e8ff]/40"
              }`}
            >
              <span className="w-4 text-center text-white/20 flex-shrink-0">{i + 1}</span>
              <span className="flex-1 truncate font-medium">{t.title}</span>
            </button>
          ))}
        </div>
      )}

      <div className="px-4 py-3">
        {/* ── Top row ── */}
        <div className="flex items-center gap-3">
          {/* Track info */}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-[#e8e8ff] truncate leading-tight">{track.title}</p>
            <p className="text-xs text-[#00d4ff]/60 mt-0.5">{track.artist}</p>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2.5">
            <button onClick={onPrev} className="text-[#e8e8ff]/35 hover:text-[#e8e8ff]/80 transition-colors" aria-label="Previous">
              <SkipBack size={17} />
            </button>
            <button
              onClick={onPlay}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-colors flex-shrink-0 shadow-lg"
              style={{ backgroundColor: "#00d4ff", boxShadow: "0 0 18px #00d4ff55" }}
              aria-label={isPlaying ? "Pause" : "Play"}
            >
              <span className="text-[#030318]">
                {isPlaying ? <Pause size={17} /> : <Play size={17} className="translate-x-0.5" />}
              </span>
            </button>
            <button onClick={onNext} className="text-[#e8e8ff]/35 hover:text-[#e8e8ff]/80 transition-colors" aria-label="Next">
              <SkipForward size={17} />
            </button>
          </div>

          {/* Volume */}
          <div className="hidden sm:flex items-center gap-2">
            <button
              onClick={() => onVolumeChange(volume > 0 ? 0 : 75)}
              className="text-[#e8e8ff]/28 hover:text-[#e8e8ff]/60 transition-colors"
              aria-label={volume === 0 ? "Unmute" : "Mute"}
            >
              {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={e => onVolumeChange(Number(e.target.value))}
              className="w-20 h-1 cursor-pointer"
              style={{ accentColor: "#00d4ff" }}
              aria-label="Volume"
            />
          </div>

          {/* Track list toggle */}
          <button
            onClick={() => setShowList(v => !v)}
            className="text-[#e8e8ff]/28 hover:text-[#e8e8ff]/60 transition-colors"
            aria-label="Toggle track list"
          >
            {showList ? <X size={16} /> : <ListMusic size={16} />}
          </button>
        </div>

        {/* ── Progress bar ── */}
        <div className="mt-3 flex items-center gap-2.5">
          <span className="text-[11px] text-[#e8e8ff]/22 tabular-nums w-9 text-right">{fmt(elapsed)}</span>

          <div
            className="flex-1 relative h-1 rounded-full cursor-pointer group"
            role="slider"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
            onClick={e => {
              const rect = e.currentTarget.getBoundingClientRect();
              onSeek(Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100)));
            }}
          >
            <div className="absolute inset-0 bg-white/8 rounded-full" />
            <div
              className="absolute inset-y-0 left-0 rounded-full transition-none"
              style={{ width: `${progress}%`, background: "linear-gradient(to right, #00d4ff, #00a8cc)" }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              style={{ left: `calc(${progress}% - 6px)`, boxShadow: "0 0 6px #00d4ff" }}
            />
          </div>

          <span className="text-[11px] text-[#e8e8ff]/22 tabular-nums w-9">{fmt(duration)}</span>
        </div>

        {/* ── Equalizer bars ── */}
        <div className="flex items-end gap-px justify-center mt-2 h-3 overflow-hidden">
          {Array.from({ length: 28 }, (_, i) => (
            <div
              key={i}
              className="w-0.5 rounded-t"
              style={{
                height: "100%",
                transformOrigin: "bottom",
                backgroundColor: isPlaying ? `rgba(0,212,255,${0.35 + (i % 4) * 0.1})` : "rgba(0,212,255,0.14)",
                animation: isPlaying
                  ? `eq-bar ${0.35 + (i % 7) * 0.07}s ${i * 0.03}s ease-in-out infinite alternate`
                  : "none",
                transform: isPlaying ? undefined : "scaleY(0.15)",
                transition: "background-color 0.5s",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
