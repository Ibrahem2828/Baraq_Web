import { LoadingScreen } from "@/components/feedback/LoadingScreen";

/** Branded route-transition fallback for public and authenticated surfaces. */
export default function LocaleLoading() {
  return <LoadingScreen scope="route" />;
}
