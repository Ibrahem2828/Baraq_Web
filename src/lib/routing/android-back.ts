export function navigateAndroidBack(
  routeHistory: string[],
  goBack: () => void,
  minimizeApp: () => void,
) {
  if (routeHistory.length > 1) {
    routeHistory.pop();
    goBack();
    return;
  }

  minimizeApp();
}
