import React from "react";
import { getAllScenes } from "@/lib/scenes";
import { RandomizerClient } from "@/components/RandomizerClient";

export default function RandomPage() {
  const scenes = getAllScenes();
  return <RandomizerClient scenes={scenes} />;
}
