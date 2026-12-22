"use client";

import type { ReactNode } from "react";
import { useActiveProject } from "@/features/projects/ActiveProjectContext";
import type { CharacterKey } from "@/config/characters";
import { CharacterViewSwitch } from "./CharacterViewSwitch";

/** Adds the hub/conversation switch above a live character's hub, inside the project gate. */
export function CharacterHubFrame({
  character,
  children,
}: {
  character: CharacterKey;
  children: ReactNode;
}) {
  const { projectId } = useActiveProject();
  return (
    <>
      <div className="-mb-2">
        <CharacterViewSwitch character={character} projectId={projectId} active="hub" />
      </div>
      {children}
    </>
  );
}
