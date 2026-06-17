"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { AnimatePresence, motion } from "framer-motion";
import StageVisuals from "./StageVisuals";
import MusicPlayer from "./MusicPlayer";
import CheerButton from "./CheerButton";

export const TRACKS = [
  { id: 1, title: "願いがひとつ叶うなら思い出を消してください (ver.5.5 cover)", artist: "ENA", src: "/music/願いがひとつ叶うなら思い出を消してください-(ver.5.5-cover).mp3", bpm: 128 },
  { id: 2, title: "Chocolate Love (ver.5.5 cover)",          artist: "ENA", src: "/music/chocolate-love-(ver.5.5-cover).mp3",               bpm: 140 },
  { id: 3, title: "I Remember the Scent of Gardenia",        artist: "ENA", src: "/music/-i-remember-the-scent-of-gardenia.mp3",            bpm: 115 },
  { id: 4, title: "Train to Somewhere",                      artist: "ENA", src: "/music/-train-to-somewhere.mp3",                          bpm: 120 },
  { id: 5, title: "Melencolia",                              artist: "ENA", src: "/music/-melencolia.mp3",                                  bpm: 95  },
  { id: 6, title: "Le Brun's Afterimage",                    artist: "ENA", src: "/music/-le-brun's-afterimage.mp3",                        bpm: 130 },
  { id: 7, title: "私の静かなゲームプラン",                  artist: "ENA", src: "/music/-私の静かなゲームプラン.mp3",                      bpm: 110 },
];

export type Track = (typeof TRACKS)[number];
export interface FlyingReaction { id: number; emoji: string; x: number; }

export default function LivehouseApp() {
  const [isPlaying,   setIsPlaying]   = useState(false);
  const [trackIndex,  setTrackIndex]  = useState(0);
  const [progress,    setProgress]    = useState(0);
  const [duration,    setDuration]    = useState(0);
  const [volume,      setVolume]      = useState(75);
  const [totalCheers, setTotalCheers] = useState(0);
  const [reactions,   setReactions]   = useState<FlyingReaction[]>([]);
  const [viewers,     setViewers]     = useState(8421);

  const audioRef     = useRef<HTMLAudioElement | null>(null);
  const reactionId   = useRef(0);
  const isPlayingRef = useRef(false);
  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);

  const track = TRACKS[trackIndex];

  /* ── Audio element (created once) ── */
  useEffect(() => {
    const audio = new Audio();
    audio.volume = 0.75;
    audio.preload = "metadata";
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (audio.duration && isFinite(audio.duration))
        setProgress((audio.currentTime / audio.duration) * 100);
    };
    const onLoadedMetadata = () => {
      if (isFinite(audio.duration)) setDuration(audio.duration);
    };
    const onEnded = () => setTrackIndex(i => (i + 1) % TRACKS.length);

    audio.addEventListener("timeupdate",     onTimeUpdate);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("ended",          onEnded);
    return () => {
      audio.removeEventListener("timeupdate",     onTimeUpdate);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("ended",          onEnded);
      audio.pause();
      audio.src = "";
    };
  }, []);

  /* ── Track change ── */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.src = TRACKS[trackIndex].src;
    audio.load();
    setProgress(0);
    setDuration(0);
    if (isPlayingRef.current) audio.play().catch(() => {});
  }, [trackIndex]);

  /* ── Play / pause ── */
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      if (!audio.src || audio.src === window.location.href) {
        audio.src = track.src;
        audio.load();
      }
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying, track.src]);

  /* ── Volume ── */
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume / 100;
  }, [volume]);

  /* ── Viewer count grows while playing ── */
  useEffect(() => {
    if (!isPlaying) return;
    const t = setInterval(() => setViewers(v => v + Math.floor(Math.random() * 3)), 5000);
    return () => clearInterval(t);
  }, [isPlaying]);

  const handlePlay = () => setIsPlaying(p => !p);
  const handlePrev = () => setTrackIndex(i => (i - 1 + TRACKS.length) % TRACKS.length);
  const handleNext = () => setTrackIndex(i => (i + 1) % TRACKS.length);

  const handleSeek = useCallback((p: number) => {
    setProgress(p);
    const audio = audioRef.current;
    if (audio && audio.duration && isFinite(audio.duration))
      audio.currentTime = (p / 100) * audio.duration;
  }, []);

  const handleCheer = useCallback((emoji: string) => {
    setTotalCheers(c => c + 1);
    const id = ++reactionId.current;
    const x  = 20 + Math.random() * 60;
    setReactions(r => [...r, { id, emoji, x }]);
    setTimeout(() => setReactions(r => r.filter(rx => rx.id !== id)), 1600);
  }, []);

  const fmtCount = (n: number) =>
    n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000    ? `${(n / 1000).toFixed(1)}k`
    : String(n);

  return (
    <div className="flex flex-col h-dvh bg-[#030318] text-[#e8e8ff] select-none overflow-hidden">

      {/* ── Header ── */}
      <header className="flex items-center justify-between px-5 py-2.5 border-b border-white/5 bg-black/30 backdrop-blur-sm flex-shrink-0 z-10">
        <div className="flex items-center gap-2.5">
          {/* Cosmos / orbit icon */}
          <svg width="20" height="20" viewBox="0 0 20 20" className="flex-shrink-0" aria-hidden>
            <circle cx="10" cy="10" r="8.5" stroke="#00d4ff" strokeWidth="0.8" fill="none" opacity="0.5" />
            <ellipse cx="10" cy="10" rx="8.5" ry="3.2" stroke="#00d4ff" strokeWidth="0.7" fill="none" opacity="0.4" transform="rotate(-35 10 10)" />
            <circle  cx="10" cy="10" r="2.2"  fill="#00d4ff" opacity="0.85" />
            {/* Orbiting dot */}
            <circle  cx="17.5" cy="7.5" r="1.1" fill="#ffd700" opacity="0.9" />
          </svg>

          <span className="text-lg font-extralight tracking-[0.28em] text-[#e8e8ff]">
            UNIVERSE
          </span>
          <span className="hidden sm:block text-[10px] text-[#00d4ff]/50 tracking-[0.22em] uppercase font-light mt-0.5">
            TOKYO · MINATO-KU
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-white/25">
            <span className="text-[#00d4ff]/70 font-medium">{fmtCount(viewers + totalCheers)}</span> watching
          </span>
          <span className="flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold tracking-widest bg-red-600/90 text-white rounded-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
            LIVE
          </span>
        </div>
      </header>

      {/* ── Stage ── */}
      <div className="flex-1 relative overflow-hidden min-h-0">
        <StageVisuals isPlaying={isPlaying} track={track} />

        {/* Flying reactions */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <AnimatePresence>
            {reactions.map(r => (
              <motion.div
                key={r.id}
                className="absolute text-3xl leading-none"
                style={{ left: `${r.x}%`, bottom: "28%" }}
                initial={{ y: 0, opacity: 1, scale: 1 }}
                animate={{ y: -200, opacity: 0, scale: 1.7 }}
                exit={{}}
                transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
              >
                {r.emoji}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      {/* ── Music Player ── */}
      <MusicPlayer
        track={track}
        tracks={TRACKS}
        trackIndex={trackIndex}
        isPlaying={isPlaying}
        progress={progress}
        duration={duration}
        volume={volume}
        onPlay={handlePlay}
        onPrev={handlePrev}
        onNext={handleNext}
        onSeek={handleSeek}
        onVolumeChange={setVolume}
        onTrackSelect={setTrackIndex}
      />

      {/* ── Cheer Section ── */}
      <CheerButton onCheer={handleCheer} totalCheers={totalCheers} />
    </div>
  );
}
