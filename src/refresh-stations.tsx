import { showToast, Toast, getPreferenceValues, closeMainWindow } from "@raycast/api";
import { Preferences } from "./types";
import { refreshStationsCache } from "./stationsCache";

export default async function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();

  try {
    await showToast(Toast.Style.Animated, "Refreshing station data...");
    await refreshStationsCache(apiKey);
    await showToast(Toast.Style.Success, "Station data refreshed");
    await closeMainWindow();
  } catch (error) {
    await showToast(Toast.Style.Failure, "Failed to refresh", String(error));
  }
}
