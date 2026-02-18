import { LocalStorage } from "@raycast/api";
import { BusStop } from "./types";

const CACHE_KEY = "bus_stops_cache";
const CACHE_TIMESTAMP_KEY = "bus_stops_cache_timestamp";
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours in milliseconds

async function fetchBusStops(apiKey: string): Promise<BusStop[]> {
  const response = await fetch("https://api.wmata.com/Bus.svc/json/jStops", {
    headers: { api_key: apiKey },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch bus stops");
  }

  const data = await response.json();
  return data.Stops;
}

export async function getCachedBusStops(apiKey: string): Promise<BusStop[]> {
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
  const stops = await fetchBusStops(apiKey);

  // Update cache
  await LocalStorage.setItem(CACHE_KEY, JSON.stringify(stops));
  await LocalStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());

  return stops;
}

export async function refreshBusStopsCache(apiKey: string): Promise<BusStop[]> {
  const stops = await fetchBusStops(apiKey);
  const now = Date.now();

  await LocalStorage.setItem(CACHE_KEY, JSON.stringify(stops));
  await LocalStorage.setItem(CACHE_TIMESTAMP_KEY, now.toString());

  return stops;
}
