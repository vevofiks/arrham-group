"use client";

import React from "react";
import { ShieldCheck, Sparkles, SunMedium, Layers } from "lucide-react";

const THEME_MAP = {
  emerald: "from-emerald-950 via-teal-900/80 to-zinc-950 border-emerald-500/20",
  slate: "from-zinc-900 via-slate-800 to-black border-slate-500/20",
  cyan: "from-cyan-950 via-sky-900/70 to-zinc-950 border-cyan-500/20",
  amber: "from-amber-950 via-stone-900 to-zinc-950 border-amber-500/25",
  teal: "from-teal-950 via-cyan-900/60 to-zinc-950 border-teal-500/20",
  blue: "from-blue-950 via-slate-900 to-zinc-950 border-blue-500/20",
};

const ICON_MAP = {
  "Automotive Window Film": SunMedium,
  "Paint Protection Film (PPF)": ShieldCheck,
  "Architectural & DI-NOC": Layers,
  "Commercial Window Film": SunMedium,
  "Smart Glass & Safety": ShieldCheck,
  "Care & Accessories": Sparkles,
};

export default function FilmPreviewCard({
  image,
  name,
  brand = "3M",
  category,
  vlt,
  heatRejection,
  accentTheme = "emerald",
  className = "h-56",
}) {
  if (image) {
    return (
      <div className={`relative w-full overflow-hidden bg-zinc-950 ${className}`}>
        <img
          src={image}
          alt={name || "Arrham film product"}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-emerald-300 backdrop-blur border border-white/10">
            {brand}
          </span>
        </div>
      </div>
    );
  }

  const theme = THEME_MAP[accentTheme] || THEME_MAP.emerald;
  const Icon = ICON_MAP[category] || Sparkles;

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br border ${theme} ${className} flex flex-col justify-between p-5`}
    >
      {/* Subtle diagonal film sheen */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/5 blur-2xl" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,transparent_25%,rgba(255,255,255,0.06)_50%,transparent_75%)]" />

      <div className="relative z-10 flex items-center justify-between">
        <span className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white uppercase backdrop-blur">
          {brand} Authorized
        </span>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black/40 border border-white/10 text-[#2ec9a2]">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      {/* Swatch visual bars representing film tint layers */}
      <div className="relative z-10 my-3 flex items-center gap-1.5">
        <span className="h-2 w-10 rounded-full bg-white/90" />
        <span className="h-2 w-10 rounded-full bg-white/55" />
        <span className="h-2 w-10 rounded-full bg-white/30" />
        <span className="h-2 w-10 rounded-full bg-black/60 border border-white/15" />
      </div>

      <div className="relative z-10 flex items-end justify-between gap-2 text-xs text-white/80">
        <div>
          {vlt ? (
            <p className="font-mono text-[11px] text-white/70">
              VLT: <span className="text-white font-semibold">{vlt}</span>
            </p>
          ) : null}
          {heatRejection ? (
            <p className="font-mono text-[11px] text-[#2ec9a2]">{heatRejection}</p>
          ) : null}
        </div>
        <span className="text-[10px] uppercase tracking-widest text-white/40">
          GCC Spec
        </span>
      </div>
    </div>
  );
}
