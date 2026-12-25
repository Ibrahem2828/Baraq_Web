"use client";

import { use } from "react";
import { CatalogSubjectView } from "@/features/catalog/components/CatalogSubjectView";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <CatalogSubjectView id={use(params).id} />;
}
