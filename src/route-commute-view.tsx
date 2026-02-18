import { List } from "@raycast/api";
import { useFetch } from "@raycast/utils";
import {
  BusPrediction,
  Incident,
  LINE_COLORS,
  LINE_NAMES,
  RouteStop,
  SavedRoute,
  Train,
  formatCars,
  formatIncidentLines,
  formatMinutes,
  getRouteLabel,
} from "./types";

export function getRelevantRouteIncidents(route: SavedRoute, incidents?: Incident[]): Incident[] {
  if (!incidents) return [];
  const routeLines = [
    ...new Set(
      route.stops
        .filter((s) => s.type === "rail")
        .map((s) => s.lineCode!)
        .filter(Boolean),
    ),
  ];
  return incidents.filter((inc) => routeLines.some((line) => inc.LinesAffected?.includes(line)));
}

export function RouteCommuteView({
  route,
  apiKey,
  incidents,
}: {
  route: SavedRoute;
  apiKey: string;
  incidents: Incident[];
}) {
  if (route.stops.length === 0) {
    return (
      <List navigationTitle={getRouteLabel(route)}>
        <List.EmptyView title="No Stops in Route" description="Add stops in Manage Commute Routes, then try again" />
      </List>
    );
  }

  const segmentStops = route.stops.filter((stop) =>
    stop.type === "rail" ? Boolean(stop.lineCode) : Boolean(stop.routeId),
  );

  return (
    <List navigationTitle={getRouteLabel(route)}>
      {incidents.length > 0 && (
        <List.Section title="⚠️ Active Incidents">
          {incidents.map((incident) => (
            <List.Item
              key={incident.IncidentID}
              icon="⚠️"
              title={incident.Description}
              subtitle={formatIncidentLines(incident.LinesAffected)}
            />
          ))}
        </List.Section>
      )}
      {segmentStops.length === 0 && (
        <List.Section title="Commute">
          <List.Item title="No segments to check yet" subtitle="Add another stop to define a line/route segment" />
        </List.Section>
      )}
      {segmentStops.map((stop, index) => (
        <RouteStopSection
          key={`${stop.type}-${stop.stationCode || stop.stopId}-${index}`}
          stop={stop}
          apiKey={apiKey}
        />
      ))}
    </List>
  );
}

function RouteStopSection({ stop, apiKey }: { stop: RouteStop; apiKey: string }) {
  if (stop.type === "rail") {
    return <RailStopSection stop={stop} apiKey={apiKey} />;
  }
  return <BusStopSection stop={stop} apiKey={apiKey} />;
}

function RailStopSection({ stop, apiKey }: { stop: RouteStop; apiKey: string }) {
  const { data: trains, isLoading } = useFetch<{ Trains: Train[] }>(
    `https://api.wmata.com/StationPrediction.svc/json/GetPrediction/${stop.stationCode}`,
    {
      headers: { api_key: apiKey },
    },
  );

  const filteredTrains = trains?.Trains.filter((t) => t.Line === stop.lineCode).slice(0, 3) || [];

  return (
    <List.Section title={`${LINE_COLORS[stop.lineCode!]} ${LINE_NAMES[stop.lineCode!]} - ${stop.stationName}`}>
      {isLoading && <List.Item title="Loading..." />}
      {!isLoading && filteredTrains.length === 0 && <List.Item title="No trains scheduled" />}
      {filteredTrains.map((train, i) => {
        const carInfo = formatCars(train.Car);
        return (
          <List.Item
            key={i}
            icon={LINE_COLORS[train.Line]}
            title={train.DestinationName}
            accessories={[{ text: formatMinutes(train.Min) }, ...(carInfo ? [{ text: carInfo }] : [])]}
          />
        );
      })}
    </List.Section>
  );
}

function BusStopSection({ stop, apiKey }: { stop: RouteStop; apiKey: string }) {
  const { data: predictions, isLoading } = useFetch<{ Predictions: BusPrediction[] }>(
    `https://api.wmata.com/NextBusService.svc/json/jPredictions?StopID=${stop.stopId}`,
    {
      headers: { api_key: apiKey },
    },
  );

  const filteredBuses = predictions?.Predictions.filter((p) => p.RouteID === stop.routeId).slice(0, 3) || [];

  return (
    <List.Section title={`🚌 Route ${stop.routeId} - ${stop.stopName}`}>
      {isLoading && <List.Item title="Loading..." />}
      {!isLoading && filteredBuses.length === 0 && <List.Item title="No buses scheduled" />}
      {filteredBuses.map((bus, i) => (
        <List.Item
          key={i}
          icon="🚌"
          title={bus.DirectionText}
          accessories={[{ text: bus.Minutes === 0 ? "Arriving" : `${bus.Minutes} min` }]}
        />
      ))}
    </List.Section>
  );
}
