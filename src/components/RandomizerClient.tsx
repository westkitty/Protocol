"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Shuffle, Filter } from "lucide-react";
import type { Scene } from "@/lib/types";
import { CATEGORIES } from "@/lib/constants";
import { useApp } from "@/context/AppContext";

export function RandomizerClient({ scenes }: { scenes: Scene[] }) {
  const { discreetMode } = useApp();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [result, setResult] = useState<Scene | null>(null);

  const categories = useMemo(() => {
    const present = new Set(scenes.map((s) => s.category_slug));
    return CATEGORIES.filter((c) => present.has(c.slug));
  }, [scenes]);

  const toggle = (slug: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(slug)) next.delete(slug);
      else next.add(slug);
      return next;
    });
  };

  const clearFilters = () => setSelected(new Set());

  const randomize = () => {
    const pool =
      selected.size === 0
        ? scenes
        : scenes.filter((s) => selected.has(s.category_slug));
    if (pool.length === 0) {
      setResult(null);
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setResult(pick);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-wide uppercase">
          {discreetMode ? "Session Picker" : "Randomizer"}
        </h1>
        <p className="text-[#A6A6B2] mt-2 max-w-2xl">
          {discreetMode
            ? "Filter by category and draw a random planning template."
            : "Select categories to narrow the pool, then draw a random scene."}
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-medium text-[#A6A6B2]">
          <Filter className="w-4 h-4" />
          <span>Category filters</span>
          {selected.size > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto text-xs underline hover:text-[#F5F5F7]"
            >
              Clear
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const active = selected.has(cat.slug);
            return (
              <button
                key={cat.slug}
                type="button"
                onClick={() => toggle(cat.slug)}
                className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                  active
                    ? "bg-[#6B2D3C] border-[#6B2D3C] text-white"
                    : "border-[#27272F] text-[#A6A6B2] hover:border-[#A6A6B2]"
                }`}
              >
                {discreetMode ? cat.discreetName : cat.name}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#A6A6B2]">
          {selected.size === 0
            ? "No filters — drawing from the full library."
            : `Drawing from ${selected.size} categor${selected.size === 1 ? "y" : "ies"}.`}
        </p>
      </section>

      <button
        type="button"
        onClick={randomize}
        className="btn-red flex items-center gap-2 px-6 py-3 rounded-md font-medium"
      >
        <Shuffle className="w-5 h-5" />
        {discreetMode ? "Pick One" : "Randomize"}
      </button>

      {result && (
        <div className="border border-[#27272F] rounded-lg p-6 space-y-3 bg-[#0F0F0F]">
          <div className="text-xs uppercase tracking-wider text-[#A6A6B2]">
            {discreetMode ? result.category : result.category} · {result.intensity}
          </div>
          <h2 className="font-heading text-2xl font-bold">
            {discreetMode ? result.discreet_title : result.title}
          </h2>
          <p className="text-sm text-[#A6A6B2]">
            {result.duration_min}–{result.duration_max} min · {result.experience_level}
          </p>
          <Link
            href={`/scenes/${result.id}`}
            className="inline-block mt-2 text-sm font-medium text-[#F5F5F7] underline"
          >
            Open scene →
          </Link>
        </div>
      )}

      {result === null && selected.size > 0 && (
        <p className="text-sm text-[#A6A6B2]">No scenes match the current filters.</p>
      )}
    </div>
  );
}
