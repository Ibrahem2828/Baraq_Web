import { LoadingScreen } from "@/components/feedback/LoadingScreen";

/** Section fallback: the app shell is already drawn, so only the column waits. */
export default function AppSectionLoading() {
  return <LoadingScreen scope="section" />;
}
