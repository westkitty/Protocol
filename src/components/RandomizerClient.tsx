"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Shuffle,
  Filter,
  Star,
  X,
  Clock,
  Sparkles,
  History,
  Layers,
  Copy,
  Timer,
} from "lucide-react";
import type { Scene, Intensity, ExperienceLevel } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { useApp } from "@/context/AppContext";

const INTENSITIES: Intensity[] = ["light", "medium", "heavy", "progressive"];
const EXPERIENCES: ExperienceLevel[] = ["beginner", "intermediate", "advanced"];
const DRAW_OPTIONS = [1, 3, 5] as const;
const DURATION_PRESETS = [
  { id: "short", label: "≤15 min", max: 15 },
  { id: "medium", label: "≤45 min", max: 45 },
  { id: "long", label: "≤90 min", max: 90 },
  { id: "any", label: "Any", max: Infinity },
];
const ROLE_FILTERS = [
  { id: "top", label: "Top-led", match: (s: Scene) => s.roles.some((r) => /top|handler|owner|dom/i.test(r)) },
  { id: "bottom", label: "Bottom-led", match: (s: Scene) => s.roles.some((r) => /bottom|sub|pup|owned/i.test(r)) },
  { id: "service", label: "Service", match: (s: Scene) => s.tags.some((t) => /service/i.test(t)) || /service/i.test(s.category) },
  { id: "protocol", label: "Protocol / Ownership", match: (s: Scene) => /ownership|protocol|collar/i.test(s.category + s.tags.join(" ")) },
  { id: "pup", label: "Pup", match: (s: Scene) => /pup/i.test(s.category + s.tags.join(" ")) },
];
const MOODS = [
  { id: "ritual", label: "Ritual", match: (s: Scene) => s.tags.some((t) => /ritual|ceremony|inspection/i.test(t)) },
  { id: "playful", label: "Playful", match: (s: Scene) => s.tags.some((t) => /play|tease|pup/i.test(t)) },
  { id: "strict", label: "Strict", match: (s: Scene) => s.intensity === "heavy" || s.tags.some((t) => /protocol|control|denial/i.test(t)) },
  { id: "teasing", label: "Teasing", match: (s: Scene) => s.tags.some((t) => /tease|denial|dialogue/i.test(t)) },
  { id: "service-heavy", label: "Service-heavy", match: (s: Scene) => /service/i.test(s.category + s.tags.join(" ")) },
];

const LS_FAV = "protocol-random-favs";
const LS_EXCL = "protocol-random-excl";
const LS_HIST = "protocol-random-hist";

function loadSet(key: string): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(key);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveSet(key: string, set: Set<string>) {
  localStorage.setItem(key, JSON.stringify([...set]));
}

export function RandomizerClient({ scenes }: { scenes: Scene[] }) {
  const { discreetMode } = useApp();

  const [categories, setCategories] = useState<Set<string>>(new Set());
  const [intensities, setIntensities] = useState<Set<Intensity>>(new Set());
  const [experiences, setExperiences] = useState<Set<ExperienceLevel>>(new Set());
  const [durationId, setDurationId] = useState("any");
  const [roles, setRoles] = useState<Set<string>>(new Set());
  const [moods, setMoods] = useState<Set<string>>(new Set());
  const [drawCount, setDrawCount] = useState<1 | 3 | 5>(1);
  const [surprise, setSurprise] = useState(false);

  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<string[]>([]);

  const [results, setResults] = useState<Scene[]>([]);
  const [sequence, setSequence] = useState<Scene[] | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    setFavorites(loadSet(LS_FAV));
    setExcluded(loadSet(LS_EXCL));
    try {
      const raw = localStorage.getItem(LS_HIST);
      setHistory(raw ? JSON.parse(raw) : []);
    } catch {
      /* ignore */
    }
  }, []);

  const presentCategories = useMemo(() => {
    const present = new Set(scenes.map((s) => s.category_slug));
    return CATEGORIES.filter((c) => present.has(c.slug));
  }, [scenes]);

  const toggleIn = <T,>(set: Set<T>, val: T, setter: (s: Set<T>) => void) => {
    const next = new Set(set);
    if (next.has(val)) next.delete(val);
    else next.add(val);
    setter(next);
  };

  const clearAllFilters = () => {
    setCategories(new Set());
    setIntensities(new Set());
    setExperiences(new Set());
    setDurationId("any");
    setRoles(new Set());
    setMoods(new Set());
  };

  const filteredPool = useMemo(() => {
    const dur = DURATION_PRESETS.find((d) => d.id === durationId)?.max ?? Infinity;
    return scenes.filter((s) => {
      if (excluded.has(s.id)) return false;
      if (categories.size && !categories.has(s.category_slug)) return false;
      if (intensities.size && !intensities.has(s.intensity)) return false;
      if (experiences.size && !experiences.has(s.experience_level)) return false;
      if (s.duration_max > dur) return false;
      if (roles.size) {
        const ok = [...roles].some((rid) => ROLE_FILTERS.find((r) => r.id === rid)?.match(s));
        if (!ok) return false;
      }
      if (moods.size) {
        const ok = [...moods].some((mid) => MOODS.find((m) => m.id === mid)?.match(s));
        if (!ok) return false;
      }
      return true;
    });
  }, [scenes, categories, intensities, experiences, durationId, roles, moods, excluded]);

  const weightedPick = (pool: Scene[], n: number): Scene[] => {
    if (pool.length === 0) return [];
    const weights = pool.map((s) => {
      let w = 1;
      if (surprise) {
        if (s.intensity === "heavy") w += 2;
        if (!history.includes(s.id)) w += 1.5;
        if (favorites.has(s.id)) w += 1;
      } else if (favorites.has(s.id)) {
        w += 2;
      }
      return w;
    });
    const picked: Scene[] = [];
    const available = [...pool];
    const wAvail = [...weights];
    for (let i = 0; i < n && available.length; i++) {
      const total = wAvail.reduce((a, b) => a + b, 0);
      let r = Math.random() * total;
      let idx = 0;
      for (; idx < wAvail.length; idx++) {
        r -= wAvail[idx];
        if (r <= 0) break;
      }
      picked.push(available[idx]);
      available.splice(idx, 1);
      wAvail.splice(idx, 1);
    }
    return picked;
  };

  const randomize = () => {
    const picks = weightedPick(filteredPool, drawCount);
    setResults(picks);
    setSequence(null);
    if (picks.length) {
      const nextHist = [...picks.map((p) => p.id), ...history].slice(0, 30);
      setHistory(nextHist);
      localStorage.setItem(LS_HIST, JSON.stringify(nextHist));
    }
  };

  const buildNight = () => {
    if (filteredPool.length < 2) return;
    const warm = filteredPool.filter((s) => s.intensity === "light" || s.duration_max <= 30);
    const main = filteredPool.filter((s) => s.intensity !== "light");
    const cool = filteredPool.filter((s) => /aftercare|debrief|close|service/i.test(s.tags.join(" ") + s.title));
    const seq: Scene[] = [];
    if (warm.length) seq.push(warm[Math.floor(Math.random() * warm.length)]);
    if (main.length) seq.push(main[Math.floor(Math.random() * main.length)]);
    if (cool.length && cool[0].id !== seq[seq.length - 1]?.id) {
      seq.push(cool[Math.floor(Math.random() * cool.length)]);
    }
    if (seq.length < 2) {
      const extra = weightedPick(filteredPool.filter((s) => !seq.find((x) => x.id === s.id)), 3 - seq.length);
      seq.push(...extra);
    }
    setSequence(seq.slice(0, 3));
    setResults([]);
  };

  const toggleFav = (id: string) => {
    const next = new Set(favorites);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setFavorites(next);
    saveSet(LS_FAV, next);
  };

  const toggleExcl = (id: string) => {
    const next = new Set(excluded);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExcluded(next);
    saveSet(LS_EXCL, next);
    setResults((prev) => prev.filter((s) => s.id !== id));
  };

  const copyTitle = async (scene: Scene) => {
    const text = discreetMode ? scene.discreet_title : scene.title;
    await navigator.clipboard.writeText(text);
    setCopied(scene.id);
    setTimeout(() => setCopied(null), 1500);
  };

  const remix = () => {
    if (!results.length) return;
    const locked = results[0];
    const rest = weightedPick(
      filteredPool.filter((s) => s.id !== locked.id),
      Math.max(0, drawCount - 1)
    );
    setResults([locked, ...rest]);
  };

  const Chip = ({
    active,
    onClick,
    children,
  }: {
    active: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
        active ? "bg-[#6B2D3C] border-[#6B2D3C] text-white" : "border-[#27272F] text-[#A6A6B2] hover:border-[#A6A6B2]"
      }`}
    >
      {children}
    </button>
  );

  const SceneCard = ({ scene, extra }: { scene: Scene; extra?: React.ReactNode }) => (
    <div className="border border-[#27272F] rounded-lg p-5 space-y-3 bg-[#0F0F0F]">
      <div className="flex items-start justify-between gap-3">
        <div className="text-xs uppercase tracking-wider text-[#A6A6B2]">
          {scene.category} · {scene.intensity} · {scene.experience_level}
        </div>
        <div className="flex gap-1">
          <button type="button" onClick={() => toggleFav(scene.id)} title="Favorite" className="p-1.5 rounded hover:bg-[#1A1A1A]">
            <Star className={`w-4 h-4 ${favorites.has(scene.id) ? "fill-yellow-400 text-yellow-400" : "text-[#A6A6B2]"}`} />
          </button>
          <button type="button" onClick={() => toggleExcl(scene.id)} title="Exclude" className="p-1.5 rounded hover:bg-[#1A1A1A]">
            <X className="w-4 h-4 text-[#A6A6B2]" />
          </button>
        </div>
      </div>
      <h3 className="font-heading text-xl font-bold">
        {discreetMode ? scene.discreet_title : scene.title}
      </h3>
      <p className="text-sm text-[#A6A6B2]">
        {scene.duration_min}–{scene.duration_max} min
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <Link href={`/scenes/${scene.id}`} className="text-sm underline">
          Open
        </Link>
        <button type="button" onClick={() => copyTitle(scene)} className="text-sm text-[#A6A6B2] hover:text-white flex items-center gap-1">
          <Copy className="w-3.5 h-3.5" />
          {copied === scene.id ? "Copied" : "Copy title"}
        </button>
        <Link href={`/scenes/${scene.id}#timer`} className="text-sm text-[#A6A6B2] hover:text-white flex items-center gap-1">
          <Timer className="w-3.5 h-3.5" />
          Timer
        </Link>
      </div>
      {extra}
    </div>
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-wide uppercase">
          {discreetMode ? "Session Picker" : "Randomizer"}
        </h1>
        <p className="text-[#A6A6B2] mt-2 max-w-2xl">
          Filter, draw one or several, build a short sequence, or remix. Favorites and excludes persist locally.
        </p>
      </div>

      {/* Filters */}
      <section className="space-y-5">
        <div className="flex items-center gap-2 text-sm font-medium text-[#A6A6B2]">
          <Filter className="w-4 h-4" />
          <span>Filters</span>
          <button type="button" onClick={clearAllFilters} className="ml-auto text-xs underline hover:text-white">
            Clear all
          </button>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2">Categories</div>
          <div className="flex flex-wrap gap-2">
            {presentCategories.map((cat) => (
              <Chip key={cat.slug} active={categories.has(cat.slug)} onClick={() => toggleIn(categories, cat.slug, setCategories)}>
                {discreetMode ? cat.discreetName : cat.name}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2">Intensity</div>
          <div className="flex flex-wrap gap-2">
            {INTENSITIES.map((i) => (
              <Chip key={i} active={intensities.has(i)} onClick={() => toggleIn(intensities, i, setIntensities)}>
                {i}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2">Experience</div>
          <div className="flex flex-wrap gap-2">
            {EXPERIENCES.map((e) => (
              <Chip key={e} active={experiences.has(e)} onClick={() => toggleIn(experiences, e, setExperiences)}>
                {e}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Duration
          </div>
          <div className="flex flex-wrap gap-2">
            {DURATION_PRESETS.map((d) => (
              <Chip key={d.id} active={durationId === d.id} onClick={() => setDurationId(d.id)}>
                {d.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2">Role / dynamic</div>
          <div className="flex flex-wrap gap-2">
            {ROLE_FILTERS.map((r) => (
              <Chip key={r.id} active={roles.has(r.id)} onClick={() => toggleIn(roles, r.id, setRoles)}>
                {r.label}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs text-[#A6A6B2] mb-2">Mood</div>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <Chip key={m.id} active={moods.has(m.id)} onClick={() => toggleIn(moods, m.id, setMoods)}>
                {m.label}
              </Chip>
            ))}
          </div>
        </div>

        <p className="text-xs text-[#A6A6B2]">
          Pool: {filteredPool.length} scene{filteredPool.length === 1 ? "" : "s"}
          {excluded.size > 0 && ` · ${excluded.size} excluded`}
          {favorites.size > 0 && ` · ${favorites.size} favorited`}
        </p>
      </section>

      {/* Controls */}
      <section className="flex flex-wrap items-center gap-3">
        <div className="flex rounded-md border border-[#27272F] overflow-hidden">
          {DRAW_OPTIONS.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setDrawCount(n)}
              className={`px-4 py-2 text-sm ${drawCount === n ? "bg-[#6B2D3C] text-white" : "text-[#A6A6B2]"}`}
            >
              Draw {n}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setSurprise((s) => !s)}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-md text-sm border ${
            surprise ? "bg-[#6B2D3C] border-[#6B2D3C] text-white" : "border-[#27272F] text-[#A6A6B2]"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Surprise me
        </button>

        <button type="button" onClick={randomize} className="btn-red flex items-center gap-2 px-6 py-2.5 rounded-md font-medium">
          <Shuffle className="w-5 h-5" />
          {discreetMode ? "Pick" : "Randomize"}
        </button>

        <button type="button" onClick={buildNight} className="flex items-center gap-2 px-4 py-2.5 rounded-md border border-[#27272F] text-sm hover:border-[#A6A6B2]">
          <Layers className="w-4 h-4" />
          Build a night
        </button>

        {results.length > 1 && (
          <button type="button" onClick={remix} className="text-sm underline text-[#A6A6B2] hover:text-white">
            Remix (keep first)
          </button>
        )}
      </section>

      {/* Results */}
      {results.length > 0 && (
        <div className={`grid gap-4 ${results.length > 1 ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}>
          {results.map((s) => (
            <SceneCard key={s.id} scene={s} />
          ))}
        </div>
      )}

      {/* Sequence */}
      {sequence && sequence.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-heading text-xl font-bold flex items-center gap-2">
            <Layers className="w-5 h-5" /> Suggested sequence
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {sequence.map((s, i) => (
              <SceneCard
                key={s.id}
                scene={s}
                extra={
                  <div className="text-xs uppercase tracking-wider text-[#6B2D3C]">
                    {i === 0 ? "Warm-up" : i === sequence.length - 1 ? "Close" : "Main"}
                  </div>
                }
              />
            ))}
          </div>
          <p className="text-sm text-[#A6A6B2]">
            Estimated total: {sequence.reduce((a, s) => a + s.duration_max, 0)} min (max)
          </p>
        </div>
      )}

      {results.length === 0 && sequence === null && filteredPool.length === 0 && (
        <p className="text-sm text-[#A6A6B2]">No scenes match the current filters.</p>
      )}

      {/* History */}
      {history.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-medium text-[#A6A6B2] flex items-center gap-1.5">
            <History className="w-4 h-4" /> Recent draws
          </h2>
          <div className="flex flex-wrap gap-2">
            {history.slice(0, 12).map((id) => {
              const s = scenes.find((x) => x.id === id);
              if (!s) return null;
              return (
                <Link
                  key={id}
                  href={`/scenes/${id}`}
                  className="text-xs px-2.5 py-1 rounded-full border border-[#27272F] text-[#A6A6B2] hover:text-white"
                >
                  {discreetMode ? s.discreet_title : s.title}
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
