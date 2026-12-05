import { describe, expect, it, vi } from "vitest";
import { navigateAndroidBack } from "@/lib/routing/android-back";

describe("Android back navigation", () => {
  it("returns to the previous in-app route", () => {
    const routeHistory = ["/ar/login", "/ar/register", "/ar/login"];
    const goBack = vi.fn();
    const minimizeApp = vi.fn();

    navigateAndroidBack(routeHistory, goBack, minimizeApp);

    expect(routeHistory).toEqual(["/ar/login", "/ar/register"]);
    expect(goBack).toHaveBeenCalledOnce();
    expect(minimizeApp).not.toHaveBeenCalled();
  });

  it("minimizes the app when already at the root route", () => {
    const routeHistory = ["/ar/login"];
    const goBack = vi.fn();
    const minimizeApp = vi.fn();

    navigateAndroidBack(routeHistory, goBack, minimizeApp);

    expect(routeHistory).toEqual(["/ar/login"]);
    expect(goBack).not.toHaveBeenCalled();
    expect(minimizeApp).toHaveBeenCalledOnce();
  });
});
