import { List, getPreferenceValues, ActionPanel, Action, LocalStorage } from "@raycast/api";
import { useFetch, usePromise } from "@raycast/utils";
import { Preferences, SavedRoute, Incident, LINE_COLORS, getRouteEndpointNames, getRouteLabel } from "./types";
import { getRelevantRouteIncidents, RouteCommuteView } from "./route-commute-view";

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();

  const { data: savedRoutes } = usePromise(async () => {
    const data = await LocalStorage.getItem<string>("savedRoutes");
    return data ? JSON.parse(data) : [];
  });

  const { data: incidents } = useFetch<{ Incidents: Incident[] }>(
    "https://api.wmata.com/Incidents.svc/json/Incidents",
    {
      headers: { api_key: apiKey },
    },
  );

  const routes: SavedRoute[] = savedRoutes || [];

  if (routes.length === 0) {
    return (
      <List>
        <List.EmptyView title="No Routes Found" description="Use 'Manage Commute Routes' to create a route first" />
      </List>
    );
  }

  return (
    <List navigationTitle="Select Commute">
      <List.Section title="Saved Commutes">
        {routes.map((route) => {
          const relevantIncidents = getRelevantRouteIncidents(route, incidents?.Incidents);
          const routeSymbols = route.stops
            .map((s) => (s.type === "rail" ? (s.lineCode ? LINE_COLORS[s.lineCode] : "⬜") : "🚌"))
            .join(" ");

          return (
            <List.Item
              key={route.name}
              icon={route.stops[0]?.type === "rail" ? LINE_COLORS[route.stops[0].lineCode!] : "🚌"}
              title={getRouteLabel(route)}
              subtitle={`${getRouteEndpointNames(route).first} -> ${getRouteEndpointNames(route).last}`}
              accessories={[
                { text: `${route.stops.length} stops` },
                { text: routeSymbols },
                ...(relevantIncidents.length > 0
                  ? [{ text: `${relevantIncidents.length} incident${relevantIncidents.length === 1 ? "" : "s"}` }]
                  : []),
              ]}
              actions={
                <ActionPanel>
                  <Action.Push
                    title="Check Commute"
                    target={<RouteCommuteView route={route} apiKey={apiKey} incidents={relevantIncidents} />}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
    </List>
  );
}
