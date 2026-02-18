import { LocalStorage } from "@raycast/api";
import { Station } from "./types";

const CACHE_KEY = "stations_cache";
const CACHE_TIMESTAMP_KEY = "stations_cache_timestamp";
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

async function fetchStations(apiKey: string): Promise<Station[]> {
  const response = await fetch("https://api.wmata.com/Rail.svc/json/jStations", {
    headers: { api_key: apiKey },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch stations");
  }

  const data = await response.json();
  return data.Stations;
}

export async function getCachedStations(apiKey: string): Promise<Station[]> {
  const timestamp = await LocalStorage.getItem<string>(CACHE_TIMESTAMP_KEY);
  const now = Date.now();

  // Check if cache exists and is still valid
  if (timestamp && now - parseInt(timestamp) < CACHE_DURATION) {
    const cached = await LocalStorage.getItem<string>(CACHE_KEY);
    if (cached) {
      return JSON.parse(cached);
    }
  }

  // Fetch fresh data
  const stations = await fetchStations(apiKey);

  // Update cache
  await LocalStorage.setItem(CACHE_KEY, JSON.stringify(stations));
  await LocalStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());

  return stations;
}

export async function refreshStationsCache(apiKey: string): Promise<Station[]> {
  const stations = await fetchStations(apiKey);
  const now = Date.now();

  await LocalStorage.setItem(CACHE_KEY, JSON.stringify(stations));
  await LocalStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());

  return stations;
}
