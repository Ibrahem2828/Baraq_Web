"use client";

import { useEffect, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { usePathname } from "next/navigation";
import { navigateAndroidBack } from "@/lib/routing/android-back";

/** Keep Android system Back inside the SPA until its web history is exhausted. */
export function AndroidBackButtonHandler() {
  const pathname = usePathname();
  const routeHistory = useRef<string[]>([]);

  useEffect(() => {
    if (!pathname) return;
    const stack = routeHistory.current;
    if (stack.at(-1) !== pathname) stack.push(pathname);
  }, [pathname]);

  useEffect(() => {
    if (Capacitor.getPlatform() !== "android") return;

    let disposed = false;
    let removeListener: (() => void) | undefined;

    void import("@capacitor/app")
      .then(({ App }) =>
        App.addListener("backButton", () => {
          navigateAndroidBack(
            routeHistory.current,
            () => window.history.back(),
            () => {
              void App.minimizeApp().catch((error: unknown) => {
                if (!disposed) console.error("Could not minimize the app after Android Back.", error);
              });
            },
          );
        }),
      )
      .then((listener) => {
        if (disposed) {
          void listener.remove();
          return;
        }

        removeListener = () => {
          void listener.remove();
        };
      })
      .catch((error: unknown) => {
        if (!disposed) console.error("Could not register the Android Back handler.", error);
      });

    return () => {
      disposed = true;
      removeListener?.();
    };
  }, []);

  return null;
}
