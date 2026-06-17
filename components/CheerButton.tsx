"use client";
import { useState, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface Ripple { id: number; x: number; y: number; }
interface Props { onCheer: (emoji: string) => void; totalCheers: number; }

const REACTIONS = [
  { emoji: "🔥", label: "Fire",  color: "#ff6e3c" },
  { emoji: "❤️",  label: "Love",  color: "#ff6eb4" },
  { emoji: "✨",  label: "Hype",  color: "#00d4ff" },
  { emoji: "🎵",  label: "Sing",  color: "#b8a0ff" },
  { emoji: "⭐",  label: "Star",  color: "#ffd700" },
];

function fmtCheers(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1000)      return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export default function CheerButton({ onCheer, totalCheers }: Props) {
  const [ripples,   setRipples]   = useState<Record<string, Ripple[]>>({});
  const rippleId = useRef(0);

  const handlePress = useCallback(
    (emoji: string, e: React.MouseEvent<HTMLButtonElement>) => {
      onCheer(emoji);
      const rect = e.currentTarget.getBoundingClientRect();
      const id   = ++rippleId.current;
      const x    = e.clientX - rect.left;
      const y    = e.clientY - rect.top;
      setRipples(prev => ({ ...prev, [emoji]: [...(prev[emoji] ?? []), { id, x, y }] }));
      setTimeout(() => {
        setRipples(prev => ({ ...prev, [emoji]: (prev[emoji] ?? []).filter(r => r.id !== id) }));
      }, 600);
    },
    [onCheer],
  );

  return (
    <div className="flex-shrink-0 border-t border-white/5 bg-[#030318]/70 backdrop-blur-sm px-4 py-3">
      <div className="flex items-center justify-center gap-2">

        {/* Counter */}
        <div className="flex flex-col items-center mr-1 min-w-[44px]">
          <motion.span
            key={totalCheers}
            className="text-sm font-bold tabular-nums leading-tight"
            style={{ color: "#00d4ff" }}
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0,  opacity: 1 }}
            transition={{ duration: 0.22 }}
          >
            {fmtCheers(totalCheers)}
          </motion.span>
          <span className="text-[10px] text-[#e8e8ff]/22 tracking-wide">cheers</span>
        </div>

        {/* Reaction buttons */}
        {REACTIONS.map(r => (
          <motion.button
            key={r.emoji}
            onMouseDown={e => handlePress(r.emoji, e)}
            whileTap={{ scale: 0.84 }}
            className="relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl border border-white/8 bg-white/4 hover:bg-white/8 active:bg-white/12 overflow-hidden cursor-pointer transition-colors"
            style={{ WebkitTapHighlightColor: "transparent" }}
            aria-label={`${r.label} reaction`}
          >
            <span className="text-xl leading-none pointer-events-none">{r.emoji}</span>
            <span className="text-[10px] text-[#e8e8ff]/32 pointer-events-none">{r.label}</span>

            {/* Ripples */}
            <AnimatePresence>
              {(ripples[r.emoji] ?? []).map(rp => (
                <motion.span
                  key={rp.id}
                  className="absolute rounded-full pointer-events-none"
                  style={{ left: rp.x - 16, top: rp.y - 16, width: 32, height: 32, backgroundColor: r.color }}
                  initial={{ opacity: 0.75, scale: 0 }}
                  animate={{ opacity: 0,    scale: 4.5 }}
                  exit={{}}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              ))}
            </AnimatePresence>
          </motion.button>
        ))}
      </div>
    </div>
  );
}
