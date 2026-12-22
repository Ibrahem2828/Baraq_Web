import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CHARACTERS, type CharacterKey } from "@/config/characters";
import { CharacterConversationPage } from "@/features/characters/conversation/CharacterConversationPage";
import { ActiveProjectProvider } from "@/features/projects/ActiveProjectContext";
import { RequireProject } from "@/features/projects/components/RequireProject";
import { LoadingState } from "@/components/feedback/LoadingState";

function isCharacterKey(value: string): value is CharacterKey {
  return value in CHARACTERS;
}

export function generateStaticParams() {
  return Object.keys(CHARACTERS).map((character) => ({ character }));
}

export default async function CharacterConversationRoute({
  params,
}: {
  params: Promise<{ character: string }>;
}) {
  const { character } = await params;
  if (!isCharacterKey(character) || !CHARACTERS[character].isLive) notFound();

  return (
    <Suspense fallback={<LoadingState />}>
      <ActiveProjectProvider>
        <RequireProject>
          <CharacterConversationPage character={CHARACTERS[character]} />
        </RequireProject>
      </ActiveProjectProvider>
    </Suspense>
  );
}
