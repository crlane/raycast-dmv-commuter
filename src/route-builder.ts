import { BusStop, Station } from "./types";

export type DraftStop = { type: "rail" | "bus"; station: string; line: string };

export function getStationLinesByCode(stations: Station[], stationCode: string): string[] {
  const station = stations.find((s) => s.Code === stationCode);
  if (!station) return [];
  return [station.LineCode1, station.LineCode2, station.LineCode3].filter(Boolean) as string[];
}

export function getBusRoutesByStopId(busStops: BusStop[], stopId: string): string[] {
  const busStop = busStops.find((bs) => bs.StopID === stopId);
  return busStop?.Routes || [];
}

export function getAutoSelectedSegmentOption(
  stops: DraftStop[],
  index: number,
  stations: Station[],
  busStops: BusStop[],
): string {
  const stop = stops[index];
  if (!stop || !stop.station || index >= stops.length - 1) return "";
  if (stop.type === "rail") {
    const lines = getStationLinesByCode(stations, stop.station);
    return lines.length === 1 ? lines[0] : "";
  }
  const routes = getBusRoutesByStopId(busStops, stop.station);
  return routes.length === 1 ? routes[0] : "";
}

export function getFilteredStationsForNextStop(stations: Station[], previousStop?: DraftStop): Station[] {
  if (!previousStop || previousStop.type !== "rail" || !previousStop.line) return stations;
  return stations.filter((s) => getStationLinesByCode(stations, s.Code).includes(previousStop.line));
}

export function getFilteredBusStopsForNextStop(busStops: BusStop[], previousStop?: DraftStop): BusStop[] {
  if (!previousStop || previousStop.type !== "bus" || !previousStop.line) return busStops;
  return busStops.filter((bs) => bs.Routes.includes(previousStop.line));
}

export function trimTrailingEmptyStops(stops: DraftStop[]): DraftStop[] {
  const trimmedStops = [...stops];
  while (trimmedStops.length > 1 && !trimmedStops[trimmedStops.length - 1].station) {
    trimmedStops.pop();
  }
  return trimmedStops;
}

export function validateDraftStopsForSave(stops: DraftStop[]): {
  ok: boolean;
  trimmedStops: DraftStop[];
  error?: string;
} {
  const trimmedStops = trimTrailingEmptyStops(stops);
  if (trimmedStops.length === 0 || !trimmedStops[0].station) {
    return { ok: false, trimmedStops, error: "Add at least one stop" };
  }
  if (trimmedStops.some((s) => !s.station)) {
    return { ok: false, trimmedStops, error: "Select a station/stop for each route stop" };
  }
  if (trimmedStops.slice(0, -1).some((s) => !s.line)) {
    return { ok: false, trimmedStops, error: "Select a line/route for each segment before the final stop" };
  }
  return { ok: true, trimmedStops };
}
