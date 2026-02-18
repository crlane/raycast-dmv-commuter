export const LINE_COLORS: Record<string, string> = {
  RD: "🔴",
  BL: "🔵",
  YL: "🟡",
  GR: "🟢",
  OR: "🟠",
  SV: "⚪",
};

export const LINE_NAMES: Record<string, string> = {
  RD: "Red",
  BL: "Blue",
  YL: "Yellow",
  GR: "Green",
  OR: "Orange",
  SV: "Silver",
};

export interface Train {
  Line: string;
  DestinationName: string;
  DestinationCode: string;
  Min: string;
  Car: string;
  Group: string;
}

export interface BusPrediction {
  RouteID: string;
  DirectionText: string;
  Minutes: number;
  VehicleID: string;
}

export interface Station {
  Code: string;
  Name: string;
  LineCode1: string;
  LineCode2: string | null;
  LineCode3: string | null;
}

export interface BusStop {
  StopID: string;
  Name: string;
  Lat: number;
  Lon: number;
  Routes: string[];
}

export interface RouteStop {
  type: "rail" | "bus";
  stationCode?: string;
  stationName?: string;
  stopId?: string;
  stopName?: string;
  lineCode?: string;
  routeId?: string;
}

export interface SavedRoute {
  name: string;
  label?: string;
  stops: RouteStop[];
}

export interface Preferences {
  apiKey: string;
}

export interface Incident {
  IncidentID: string;
  Description: string;
  DateUpdated: string;
  LinesAffected: string;
}

export function formatIncidentLines(linesAffected: string): string {
  if (!linesAffected) return "";
  const lines = linesAffected.split(";").map((l) => l.trim());
  return lines.map((line) => LINE_COLORS[line] || line).join(" ");
}

export function formatMinutes(min: string): string {
  if (min === "ARR") return "Arriving";
  if (min === "BRD") return "Boarding";
  if (min === "---" || !min) return "No data";
  return `${min} min`;
}

export function formatCars(car: string): string {
  if (!car || car === "-" || car === "null") return "";
  return `${car} cars`;
}

export function getRouteStopName(stop?: RouteStop): string {
  if (!stop) return "Unknown";
  if (stop.type === "rail") return stop.stationName || stop.stationCode || "Unknown";
  return stop.stopName || stop.stopId || "Unknown";
}

export function getRouteEndpointNames(route: SavedRoute): { first: string; last: string } {
  const first = getRouteStopName(route.stops[0]);
  const last = getRouteStopName(route.stops[route.stops.length - 1]);
  return { first, last };
}

export function getDefaultRouteName(route: SavedRoute): string {
  const { first, last } = getRouteEndpointNames(route);
  return `${first} -> ${last}`;
}

export function getRouteLabel(route: SavedRoute): string {
  const customLabel = route.label?.trim();
  if (customLabel) return customLabel;
  return getDefaultRouteName(route);
}
