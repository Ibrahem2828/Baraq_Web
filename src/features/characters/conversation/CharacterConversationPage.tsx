"use client";

import { useTranslations } from "next-intl";
import { useActiveProject } from "@/features/projects/ActiveProjectContext";
import type { CharacterDefinition } from "@/config/characters";
import { CharacterAvatar } from "@/components/brand/CharacterAvatar";
import { PageHeader } from "@/components/ui/PageHeader";
import { CharacterConversation } from "./CharacterConversation";
import { CharacterViewSwitch } from "./CharacterViewSwitch";

export function CharacterConversationPage({ character }: { character: CharacterDefinition }) {
  const t = useTranslations();
  const { projectId } = useActiveProject();

  return (
    <div>
      <PageHeader
        title={t(`characters.${character.key}.name`)}
        description={t(`characters.${character.key}.role`)}
        actions={<CharacterAvatar character={character} size="lg" />}
      />
      <CharacterViewSwitch character={character.key} projectId={projectId} active="conversation" />
      <CharacterConversation character={character} />
    </div>
  );
}
