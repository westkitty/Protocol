import React from "react";
import { notFound } from "next/navigation";
import { getAllScenes, getSceneById } from "@/lib/scenes";
import { SceneWorkspace } from "@/components/SceneWorkspace";
import type { Scene } from "@/lib/types";

export function generateStaticParams() {
  return getAllScenes().map((scene) => ({ id: scene.id }));
}

function normalizeScene(raw: Scene): Scene {
  const s = { ...raw } as Scene;
  s.materials = Array.isArray(s.materials) ? s.materials.filter((m) => typeof m === "string") : [];
  s.risk_notes = Array.isArray(s.risk_notes) ? s.risk_notes : [];
  s.roles = Array.isArray(s.roles) ? s.roles : [];
  s.tags = Array.isArray(s.tags) ? s.tags : [];
  s.beats = Array.isArray(s.beats) ? s.beats : [];
  s.negotiation = s.negotiation || { checklist: [], scripts: [] };
  s.negotiation.checklist = Array.isArray(s.negotiation.checklist) ? s.negotiation.checklist : [];
  s.negotiation.scripts = Array.isArray(s.negotiation.scripts) ? s.negotiation.scripts : [];
  s.pre_scene = s.pre_scene || { steps: [], headspace: "" };
  s.pre_scene.steps = Array.isArray(s.pre_scene.steps) ? s.pre_scene.steps : [];
  s.variations = s.variations || {
    lighter: { title: "Lighter", summary: "", adjustments: [] },
    heavier: { title: "Heavier", summary: "", adjustments: [] },
  };
  s.variations.lighter = s.variations.lighter || { title: "Lighter", summary: "", adjustments: [] };
  s.variations.heavier = s.variations.heavier || { title: "Heavier", summary: "", adjustments: [] };
  s.variations.lighter.adjustments = Array.isArray(s.variations.lighter.adjustments)
    ? s.variations.lighter.adjustments
    : [];
  s.variations.heavier.adjustments = Array.isArray(s.variations.heavier.adjustments)
    ? s.variations.heavier.adjustments
    : [];
  s.aftercare = s.aftercare || { immediate: [], physical: [], emotional: [], next_day: [] };
  for (const key of ["immediate", "physical", "emotional", "next_day"] as const) {
    s.aftercare[key] = Array.isArray(s.aftercare[key]) ? s.aftercare[key] : [];
  }
  s.debrief = s.debrief || { prompts: [], check_in_window: "" };
  s.debrief.prompts = Array.isArray(s.debrief.prompts) ? s.debrief.prompts : [];
  return s;
}

export default async function SceneDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const scenes = getAllScenes();
  const scene = scenes.find((item) => item.id === id) ?? getSceneById(id);
  if (!scene) {
    notFound();
  }

  return <SceneWorkspace scene={normalizeScene(scene)} librarySize={scenes.length} />;
}
