"use client";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";

interface Track { title: string; artist: string; bpm: number; }

const THEMES = [
  { main: "#00d4ff", dark: "#003d5c" },
  { main: "#ffd700", dark: "#5c4400" },
  { main: "#b8a0ff", dark: "#240056" },
  { main: "#00ff9d", dark: "#004428" },
  { main: "#ff6eb4", dark: "#580033" },
];

const BEAMS = [
  { x: 8,  w: 88,  dur: 3.9, delay: 0    },
  { x: 25, w: 78,  dur: 3.4, delay: -0.8 },
  { x: 50, w: 98,  dur: 4.4, delay: -1.6 },
  { x: 75, w: 78,  dur: 3.7, delay: -2.3 },
  { x: 92, w: 88,  dur: 4.1, delay: -0.4 },
];

const CROWD_Y   = [0,8,3,12,5,10,2,7,14,4,11,1,9,6,13,3,8,0,11,5];
const CROWD_DEL = [0,.15,.32,.08,.24,.40,.12,.28,.05,.20,.35,.10,.25,.42,.18,.30,.06,.22,.38,.14];
const CROWD_UP  = [true,false,true,true,false,true,true,true,false,true,true,false,true,true,false,true,false,true,true,false];

/* ── 150 small deterministic stars ── */
const STARS = Array.from({ length: 150 }, (_, i) => ({
  cx:  (i * 127 + 31) % 1000,
  cy:  (i * 83  + 17) % 390,
  r:    0.18 + ((i * 17) % 9)  / 10,   // 0.18–1.08 — much smaller
  op:   0.22 + ((i * 23) % 62) / 100,
  delay: -((i * 711) % 3400) / 1000,
  dur:    1.8 + ((i * 311) % 2400) / 1000,
}));

/* A few brighter accent stars */
const BRIGHT = [
  { cx: 162, cy: 48,  r: 1.8, color: "#ffffff"  },
  { cx: 440, cy: 24,  r: 2.0, color: "#ffffff"  },
  { cx: 625, cy: 38,  r: 1.7, color: "#cce8ff"  },
  { cx: 718, cy: 72,  r: 1.6, color: "#cce8ff"  },
  { cx: 875, cy: 108, r: 1.9, color: "#ffd88a"  },
  { cx:  88, cy: 188, r: 1.4, color: "#cce8ff"  },
  { cx: 298, cy: 130, r: 1.5, color: "#e0ccff"  },
  { cx: 540, cy: 155, r: 1.3, color: "#ffffff"  },
];

/* ── Buildings: gaps left for Tokyo Tower (x=265–318) and Skytree (x=590–602) ── */
const GY = 520;
const BUILDINGS: [number, number, number][] = [
  // Left waterfront (x=0–264)
  [0,   490, 21], [21,  474, 24], [45,  458, 22], [67,  470, 21],
  [88,  450, 27], [115, 434, 29], [144, 418, 29], [173, 400, 27],
  [200, 382, 28], [228, 364, 25], [253, 352, 11],
  // Minato / CBD (x=319–589)
  [319, 352, 29], [348, 338, 33], [381, 320, 32], [413, 304, 33],
  [446, 286, 33], [479, 268, 33], [512, 248, 36], [548, 230, 40],
  // Sumida / East (x=603+)
  [603, 224, 36], [639, 244, 37], [676, 264, 37], [713, 286, 37],
  [750, 308, 37], [787, 330, 37], [824, 352, 37], [861, 374, 37],
  [898, 396, 37], [935, 418, 65],
];

/* Distant back-row buildings for depth */
const BACK_BUILDINGS: [number, number, number][] = [
  [20,  415, 58], [110, 372, 72], [222, 348, 65],
  [365, 308, 78], [492, 272, 72], [645, 278, 76], [785, 324, 70], [905, 388, 72],
];

/* Window lights: tiny circles (r=1) on a tight grid */
const CITY_WINDOWS = BUILDINGS.flatMap(([bx, bTop, bw], bi) => {
  const fl  = Math.min(10, Math.floor((GY - bTop - 4) / 9));
  const co  = Math.max(1,  Math.floor((bw - 3) / 6));
  const out: { cx: number; cy: number; a: number; col: string; key: string }[] = [];
  for (let f = 0; f < fl; f++) {
    for (let c = 0; c < co; c++) {
      const k = bi * 7 + f * 13 + c * 5;
      if (k % 10 > 3) {
        const v = k % 5;
        const col = v === 0 ? "#fff4c0" : v === 1 ? "#ffe8a0" : v === 2 ? "#ffd870" : v === 3 ? "#fff8d8" : "#ffe090";
        out.push({ cx: bx + 2 + c * 6, cy: bTop + 5 + f * 9, a: 0.38 + (k % 32) / 100, col, key: `${bi}-${f}-${c}` });
      }
    }
  }
  return out;
});

/* Tokyo Tower polygon points (center x≈291.5, base x=266–317) */
const TOWER_PTS  = "266,520 272,420 278,320 281,248 284,196 286.5,158 288.5,118 289.5,80 290.5,54 291,35 292,35 292.5,54 293.5,80 294.5,118 297,158 299.5,196 302.5,248 305.5,320 311,420 317,520";
/* Skytree polygon points (center x≈596, base x=591–601) */
const TREE_PTS   = "591,520 592,400 592.5,280 593,180 593.5,100 594.5,52 595.5,16 596.5,12 597.5,16 598.5,52 599,100 599.5,180 600,280 600.5,400 601,520";

export default function StageVisuals({ isPlaying, track }: { isPlaying: boolean; track: Track }) {
  const [themeIdx, setThemeIdx] = useState(0);
  const [beat,     setBeat]     = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const t = setInterval(() => setThemeIdx(i => (i + 1) % THEMES.length), 5500);
    return () => clearInterval(t);
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const ms = 60_000 / track.bpm;
    const t  = setInterval(() => {
      setBeat(true);
      setTimeout(() => setBeat(false), 90);
    }, ms);
    return () => clearInterval(t);
  }, [isPlaying, track.bpm]);

  const theme = THEMES[themeIdx];

  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0 bg-[#030318]" />

      {/* ── Night-sky + city SVG ── */}
      <svg className="absolute inset-0 w-full h-full" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice">
        <defs>
          {/* Nebula wash */}
          <radialGradient id="sv-nebula" cx="45%" cy="35%" r="55%">
            <stop offset="0%"   stopColor="#18104a" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#030318"  stopOpacity="0"   />
          </radialGradient>
          {/* City warm ambient glow */}
          <linearGradient id="sv-cityglow" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#b05010" stopOpacity="0"    />
            <stop offset="50%"  stopColor="#b05010" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#d06018" stopOpacity="0.42" />
          </linearGradient>
          {/* Tokyo Tower gradient (orange bottom, darker orange top) */}
          <linearGradient id="sv-tower" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%"   stopColor="#e04000" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#a02800" stopOpacity="0.85" />
          </linearGradient>
          {/* Bay dark water surface */}
          <linearGradient id="sv-bay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#00183c" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#000c1e" stopOpacity="1"    />
          </linearGradient>
          {/* Bay horizontal shimmer stripe */}
          <linearGradient id="sv-shimmer" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%"   stopColor="#0070b0" stopOpacity="0"    />
            <stop offset="20%"  stopColor="#0090d0" stopOpacity="0.35" />
            <stop offset="50%"  stopColor="#00b0e8" stopOpacity="0.55" />
            <stop offset="80%"  stopColor="#0090d0" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#0070b0" stopOpacity="0"    />
          </linearGradient>
          {/* Moon path on water — vertical shimmer */}
          <linearGradient id="sv-moonpath" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="#e8eeff" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#e8eeff" stopOpacity="0"    />
          </linearGradient>
        </defs>

        {/* ── Nebula background ── */}
        <ellipse cx="480" cy="145" rx="490" ry="210" fill="url(#sv-nebula)" />

        {/* ── Faint aurora curtain ── */}
        <rect x="0" y="55" width="1000" height="110" fill={theme.main} opacity="0.03"
          style={{ animation: "aurora-drift 11s ease-in-out infinite" }} />

        {/* ── Stars (150, small) ── */}
        {STARS.map((s, i) => (
          <circle key={i} cx={s.cx} cy={s.cy} r={s.r} fill="#dde8ff" opacity={s.op}
            style={{ animation: `twinkle ${s.dur}s ${s.delay}s ease-in-out infinite` }} />
        ))}

        {/* ── Bright accent stars (with tiny glow) ── */}
        {BRIGHT.map((s, i) => (
          <circle key={`bs${i}`} cx={s.cx} cy={s.cy} r={s.r} fill={s.color}
            style={{ animation: `twinkle ${2.2 + i * 0.28}s ${-i * 0.65}s ease-in-out infinite`,
                     filter: `drop-shadow(0 0 3px ${s.color}bb)` }} />
        ))}

        {/* ── Moon — four concentric circles for realistic glow ── */}
        <circle cx="840" cy="60" r="58" fill="#0a2860" opacity="0.10" />
        <circle cx="840" cy="60" r="40" fill="#2050a0" opacity="0.14" />
        <circle cx="840" cy="60" r="26" fill="#8ab0e0" opacity="0.26" />
        <circle cx="840" cy="60" r="19" fill="#eef2ff" opacity="0.94"
          style={{ filter: "drop-shadow(0 0 6px #c0d4ffaa)" }} />
        {/* Subtle crater shading */}
        <circle cx="832" cy="55" r="5"   fill="#d8e0f8" opacity="0.32" />
        <circle cx="846" cy="67" r="3.5" fill="#d8e4fa" opacity="0.25" />
        <circle cx="843" cy="51" r="2.5" fill="#dce8fa" opacity="0.20" />

        {/* ── City warm glow ── */}
        <rect x="0" y="345" width="1000" height="200" fill="url(#sv-cityglow)"
          style={{ animation: "city-pulse 7s ease-in-out infinite" }} />

        {/* ── Back-row buildings (depth, very dark) ── */}
        {BACK_BUILDINGS.map(([x, yT, w], i) => (
          <rect key={`bg${i}`} x={x} y={yT} width={w} height={GY - yT} fill="#04040d" opacity="0.55" />
        ))}

        {/* ── Main building silhouettes (dark navy-charcoal) ── */}
        {BUILDINGS.map(([x, yT, w], i) => (
          <rect key={`b${i}`} x={x} y={yT} width={w} height={GY - yT}
            fill={i % 4 === 2 ? "#080820" : i % 4 === 1 ? "#07071c" : "#060618"} />
        ))}

        {/* ── Window lights: tiny warm dots (r=1) ── */}
        {CITY_WINDOWS.map(w => (
          <circle key={w.key} cx={w.cx} cy={w.cy} r={1.0} fill={w.col} opacity={w.a} />
        ))}

        {/* ══ TOKYO TOWER ══ (orange-red, clearly distinct from buildings) */}
        {/* Soft orange halo/glow behind the tower */}
        <polygon points={TOWER_PTS} fill="#ff4400" opacity="0.10"
          style={{ filter: "blur(6px)" }} />
        {/* Main tower body */}
        <polygon points={TOWER_PTS} fill="url(#sv-tower)" opacity="0.90" />
        {/* Main observation deck (visible bump at ~y=200) */}
        <rect x="278" y="190" width="27" height="9" rx="1.5" fill="#d03800" opacity="0.92" />
        {/* Upper special observation deck (~y=155) */}
        <rect x="283" y="151" width="17" height="6"  rx="1" fill="#c83400" opacity="0.88" />
        {/* Antenna rod above tower peak */}
        <line x1="291.5" y1="8" x2="291.5" y2="35" stroke="#881800" strokeWidth="1.8" strokeLinecap="round" opacity="0.80" />
        {/* Red aviation warning beacon */}
        <circle cx="291.5" cy="7" r="3" fill="#ff2200" opacity="0.95"
          style={{ filter: "drop-shadow(0 0 5px #ff3300cc)", animation: "city-pulse 2.1s ease-in-out infinite" }} />
        <circle cx="291.5" cy="7" r="5" fill="#ff2200" opacity="0.18"
          style={{ animation: "city-pulse 2.1s ease-in-out infinite" }} />
        {/* Observation-deck level marker lights */}
        <circle cx="291.5" cy="196" r="1.8" fill="#ff8800" opacity="0.70" />
        <circle cx="291.5" cy="154" r="1.4" fill="#ff8800" opacity="0.60" />

        {/* ══ TOKYO SKYTREE ══ (steel gray, extremely slim, cyan top) */}
        {/* Faint halo */}
        <polygon points={TREE_PTS} fill="#006080" opacity="0.07" style={{ filter: "blur(4px)" }} />
        {/* Main structure */}
        <polygon points={TREE_PTS} fill="#182840" opacity="0.92" />
        {/* Observation ring (Tembo Deck ~y=135) */}
        <rect x="589" y="130" width="14" height="5" rx="2" fill="#1c3050" opacity="0.88" />
        {/* Observation ring (Tembo Gallery ~y=175) */}
        <rect x="590" y="170" width="12" height="4" rx="2" fill="#1c3050" opacity="0.82" />
        {/* Cyan beacon at top */}
        <circle cx="596" cy="13" r="3" fill="#00d4ff" opacity="0.96"
          style={{ filter: "drop-shadow(0 0 7px #00d4ffaa)", animation: "city-pulse 1.8s ease-in-out infinite" }} />
        <circle cx="596" cy="13" r="6" fill="#00d4ff" opacity="0.12"
          style={{ animation: "city-pulse 1.8s ease-in-out infinite" }} />
        {/* Secondary deck marker */}
        <circle cx="596" cy="132" r="1.5" fill="#00d4ff" opacity="0.40" />

        {/* ── Tokyo Bay water ── */}
        <rect x="0" y="504" width="1000" height="28" fill="url(#sv-bay)" />
        {/* Three animated shimmer lines across the bay */}
        <rect x="0" y="507" width="1000" height="1.2" fill="url(#sv-shimmer)" opacity="0.50"
          style={{ animation: "ocean-shimmer 4.5s 0s ease-in-out infinite" }} />
        <rect x="0" y="513" width="1000" height="1.0" fill="url(#sv-shimmer)" opacity="0.38"
          style={{ animation: "ocean-shimmer 5.5s 1.2s ease-in-out infinite" }} />
        <rect x="0" y="519" width="1000" height="0.9" fill="url(#sv-shimmer)" opacity="0.28"
          style={{ animation: "ocean-shimmer 6.5s 2.4s ease-in-out infinite" }} />

        {/* ── Moon reflection on the bay — vertical shimmer path ── */}
        {/* Central bright pillar */}
        <rect x="828" y="505" width="24" height="27" fill="url(#sv-moonpath)" />
        {/* Horizontal feathered shimmer lines fanning out */}
        <line x1="830" y1="507" x2="850" y2="507" stroke="#eef2ff" strokeWidth="0.9" opacity="0.28" />
        <line x1="826" y1="511" x2="854" y2="511" stroke="#eef2ff" strokeWidth="0.7" opacity="0.20" />
        <line x1="822" y1="515" x2="858" y2="515" stroke="#eef2ff" strokeWidth="0.6" opacity="0.14" />
        <line x1="818" y1="519" x2="862" y2="519" stroke="#eef2ff" strokeWidth="0.5" opacity="0.09" />
        <line x1="814" y1="523" x2="866" y2="523" stroke="#eef2ff" strokeWidth="0.4" opacity="0.06" />

        {/* Rainbow Bridge — very faint arch over the bay */}
        <path d="M130,522 Q500,488 870,522" stroke="#2a3848" strokeWidth="1.8" fill="none" opacity="0.30" />
        <line x1="240" y1="522" x2="285" y2="498" stroke="#223040" strokeWidth="1" opacity="0.28" />
        <line x1="370" y1="492" x2="420" y2="489" stroke="#223040" strokeWidth="1" opacity="0.22" />
        <line x1="580" y1="489" x2="630" y2="492" stroke="#223040" strokeWidth="1" opacity="0.22" />
        <line x1="715" y1="498" x2="760" y2="522" stroke="#223040" strokeWidth="1" opacity="0.28" />

        {/* Rooftop deck fills the very bottom */}
        <rect x="0" y="525" width="1000" height="8"  fill="#0c0c20" opacity="0.88" />
        <rect x="0" y="533" width="1000" height="67" fill="#09091a" opacity="0.96" />
      </svg>

      {/* ── Ambient theme tint on sky ── */}
      {THEMES.map((th, i) => (
        <div key={i} className="absolute inset-0 pointer-events-none"
          style={{
            opacity: i === themeIdx ? (isPlaying ? 1 : 0.4) : 0,
            transition: "opacity 2.5s ease",
            background: `radial-gradient(ellipse 60% 40% at 50% 0%, ${th.main}12 0%, transparent 65%)`,
          }}
        />
      ))}

      {/* ── Beat flash ── */}
      <div className="absolute inset-0 pointer-events-none"
        style={{
          backgroundColor: theme.main,
          opacity: beat ? 0.055 : 0,
          transition: beat ? "none" : "opacity 0.2s",
        }}
      />

      {/* ── Spotlight beams ── */}
      {BEAMS.map((b, i) => (
        <div key={i} className="absolute top-0 pointer-events-none"
          style={{
            left: `${b.x}%`,
            width: b.w,
            height: "80%",
            marginLeft: -b.w / 2,
            transformOrigin: "50% 0",
            clipPath: "polygon(28% 0%, 72% 0%, 100% 100%, 0% 100%)",
            background: `linear-gradient(to bottom, ${theme.main}${isPlaying ? "50" : "18"} 0%, transparent 90%)`,
            animation: isPlaying ? `beam-sway ${b.dur}s ${b.delay}s ease-in-out infinite` : "none",
            opacity: isPlaying ? 1 : 0.3,
            transition: "opacity 1s, background 2.5s",
          }}
        />
      ))}

      {/* ── Stage floor glow ── */}
      <div className="absolute left-1/2 -translate-x-1/2 blur-2xl rounded-full"
        style={{
          bottom: "17%", width: "50%", height: "5%",
          backgroundColor: theme.main,
          opacity: isPlaying ? 0.18 : 0.06,
          transition: "opacity 1s, background-color 2.5s",
        }}
      />

      {/* ── Rooftop floor line ── */}
      <div className="absolute left-0 right-0 h-px bg-white/8" style={{ bottom: "19%" }} />

      {/* ── Fog at rooftop level ── */}
      <div className="absolute left-0 right-0 overflow-hidden" style={{ bottom: "14%", height: "7%" }}>
        <div className="absolute inset-0 blur-2xl"
          style={{ background: "radial-gradient(ellipse 80% 100% at 50% 50%, rgba(255,255,255,0.04) 0%, transparent 70%)", animation: "fog-drift 9s ease-in-out infinite" }} />
        <div className="absolute inset-0 blur-3xl"
          style={{ background: `radial-gradient(ellipse 60% 100% at 50% 50%, ${theme.main}0c 0%, transparent 70%)`, animation: "fog-drift 13s -5s ease-in-out infinite" }} />
      </div>

      {/* ── ENA Performer ── */}
      <div className="absolute left-1/2 -translate-x-1/2" style={{ bottom: "19%" }}>
        <PerformerVisual color={theme.main} isPlaying={isPlaying} />
      </div>

      {/* ── Crowd (on rooftop) ── */}
      <div className="absolute left-0 right-0 overflow-hidden" style={{ bottom: 0, height: "19%" }}>
        <svg viewBox="0 0 1060 115" className="w-full h-full" preserveAspectRatio="xMidYMax meet">
          {Array.from({ length: 20 }, (_, i) => {
            const cx     = i * 53 + 15;
            const yo     = CROWD_Y[i];
            const raised = CROWD_UP[i];
            return (
              <motion.g key={i}
                animate={isPlaying ? { y: [0, -5, 0] } : { y: 0 }}
                transition={{ duration: 1.1 + (i % 4) * 0.14, repeat: Infinity, delay: CROWD_DEL[i], ease: "easeInOut" }}
              >
                <ellipse cx={cx} cy={72 + yo} rx={11} ry={30} fill="#07071a" />
                <circle  cx={cx} cy={37 + yo} r={12} fill="#07071a" />
                {raised ? (
                  <>
                    <line x1={cx-10} y1={57+yo} x2={cx-20} y2={32+yo} stroke="#07071a" strokeWidth="8" strokeLinecap="round"/>
                    <line x1={cx+10} y1={57+yo} x2={cx+20} y2={32+yo} stroke="#07071a" strokeWidth="8" strokeLinecap="round"/>
                    <circle cx={cx-20} cy={28+yo} r={3} fill={theme.main} opacity={0.65}
                      style={{ filter: `drop-shadow(0 0 3px ${theme.main})` }} />
                    <circle cx={cx+20} cy={28+yo} r={3} fill={theme.main} opacity={0.65}
                      style={{ filter: `drop-shadow(0 0 3px ${theme.main})` }} />
                  </>
                ) : (
                  <>
                    <line x1={cx-10} y1={57+yo} x2={cx-18} y2={72+yo} stroke="#07071a" strokeWidth="8" strokeLinecap="round"/>
                    <line x1={cx+10} y1={57+yo} x2={cx+18} y2={72+yo} stroke="#07071a" strokeWidth="8" strokeLinecap="round"/>
                  </>
                )}
              </motion.g>
            );
          })}
          <defs>
            <linearGradient id="crowd-fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%"   stopColor="#030318" stopOpacity="0" />
              <stop offset="100%" stopColor="#030318" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect width="1060" height="115" fill="url(#crowd-fade)" />
        </svg>
      </div>

      {/* ── Scan line ── */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute left-0 right-0 h-px bg-white/6"
          style={{ animation: "scan-line 12s linear infinite" }} />
      </div>

      {/* ── Track name overlay ── */}
      <div className="absolute top-3 left-1/2 -translate-x-1/2 text-center pointer-events-none">
        <p className="text-[10px] tracking-[0.25em] uppercase font-light" style={{ color: `${theme.main}99` }}>Now Playing</p>
        <h2 className="text-sm font-semibold tracking-wider text-white/70 mt-0.5">{track.title}</h2>
      </div>
    </div>
  );
}

/* ── Performer Visual (unchanged) ── */
function PerformerVisual({ color, isPlaying }: { color: string; isPlaying: boolean }) {
  return (
    <motion.div
      className="relative flex flex-col items-center"
      animate={isPlaying ? { y: [0, -7, 0] } : { y: 0 }}
      transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
    >
      <div className="absolute rounded-full blur-3xl"
        style={{
          inset: "-2rem",
          backgroundColor: color,
          opacity: isPlaying ? 0.28 : 0.10,
          transition: "opacity 1s, background-color 2.5s",
          animation: isPlaying ? "glow-breathe 2s ease-in-out infinite" : "none",
        }}
      />
      <svg width="96" height="220" viewBox="0 0 96 220"
        style={{ filter: `drop-shadow(0 0 10px ${color}) drop-shadow(0 0 3px #ffffffaa)`, transition: "filter 2.5s" }}
      >
        <ellipse cx="48" cy="43" rx="31" ry="34" fill={color} opacity="0.88" />
        <rect x="15" y="52" width="11" height="58" rx="5.5" fill={color} opacity="0.78" />
        <rect x="70" y="52" width="11" height="58" rx="5.5" fill={color} opacity="0.78" />
        <ellipse cx="48" cy="41" rx="25" ry="28" fill="#f0f0ff" />
        <ellipse cx="37" cy="39" rx="6"  ry="7"  fill={color} />
        <ellipse cx="59" cy="39" rx="6"  ry="7"  fill={color} />
        <ellipse cx="37" cy="39" rx="3.5" ry="4.5" fill="#0a003a" />
        <ellipse cx="59" cy="39" rx="3.5" ry="4.5" fill="#0a003a" />
        <circle  cx="38.5" cy="37" r="1.3" fill="white" />
        <circle  cx="60.5" cy="37" r="1.3" fill="white" />
        <ellipse cx="28" cy="47" rx="7" ry="5" fill="#ff8fa8" opacity="0.32" />
        <ellipse cx="68" cy="47" rx="7" ry="5" fill="#ff8fa8" opacity="0.32" />
        <path d="M41 55 Q48 61 55 55" stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <rect x="40" y="67" width="16" height="14" rx="5" fill="#f0f0ff" />
        <path d="M22 80 Q48 73 74 80 L78 148 Q48 160 18 148 Z" fill="#0a1a3a" />
        <path d="M36 80 L48 94 L60 80" fill={color} opacity="0.6" />
        <rect x="18" y="140" width="60" height="7" rx="3" fill={color} opacity="0.5" />
        <path d="M18 143 Q48 156 78 143 L88 212 Q48 224 8 212 Z" fill="#050e28" />
        <line x1="31" y1="154" x2="22" y2="220" stroke={color} strokeWidth="0.9" opacity="0.25" />
        <line x1="48" y1="156" x2="48" y2="222" stroke={color} strokeWidth="0.9" opacity="0.25" />
        <line x1="65" y1="154" x2="74" y2="220" stroke={color} strokeWidth="0.9" opacity="0.25" />
        <path d="M22 88 Q5 114 8 150"  stroke="#f0f0ff" strokeWidth="11" strokeLinecap="round" fill="none" />
        <path d="M74 88 Q90 96 92 60"  stroke="#f0f0ff" strokeWidth="11" strokeLinecap="round" fill="none" />
        <circle cx="93" cy="51" r="10" fill={color} />
        <circle cx="93" cy="51" r="6"  fill={color} opacity="0.4" />
        <rect x="90" y="60" width="6" height="14" rx="2.5" fill={color} opacity="0.8" />
      </svg>
      <div className="relative z-10 mt-1.5 text-sm font-black tracking-[0.38em] uppercase"
        style={{ color, textShadow: `0 0 12px ${color}, 0 0 28px ${color}80` }}>
        ENA
      </div>
      <div className="w-24 h-3.5 blur-xl rounded-full mt-1"
        style={{ backgroundColor: color, opacity: 0.4, transition: "background-color 2.5s" }} />
    </motion.div>
  );
}
