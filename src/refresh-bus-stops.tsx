import { showToast, Toast, getPreferenceValues, closeMainWindow } from "@raycast/api";
import { Preferences } from "./types";
import { refreshBusStopsCache } from "./busStopsCache";

export default async function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();

  try {
    await showToast(Toast.Style.Animated, "Refreshing bus stop data...");
    await refreshBusStopsCache(apiKey);
    await showToast(Toast.Style.Success, "Bus stop data refreshed");
    await closeMainWindow();
  } catch (error) {
    await showToast(Toast.Style.Failure, "Failed to refresh", String(error));
  }
}
