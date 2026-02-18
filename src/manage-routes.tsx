import {
  List,
  ActionPanel,
  Action,
  showToast,
  Toast,
  getPreferenceValues,
  Form,
  useNavigation,
  LocalStorage,
} from "@raycast/api";
import { useFetch, usePromise } from "@raycast/utils";
import { Fragment, useState } from "react";
import {
  Incident,
  Preferences,
  SavedRoute,
  LINE_COLORS,
  LINE_NAMES,
  getDefaultRouteName,
  getRouteEndpointNames,
  getRouteLabel,
} from "./types";
import { getCachedStations } from "./stationsCache";
import { getCachedBusStops } from "./busStopsCache";
import { getRelevantRouteIncidents, RouteCommuteView } from "./route-commute-view";
import {
  DraftStop,
  getAutoSelectedSegmentOption,
  getBusRoutesByStopId,
  getFilteredBusStopsForNextStop,
  getFilteredStationsForNextStop,
  getStationLinesByCode,
  validateDraftStopsForSave,
} from "./route-builder";

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();
  const { data: savedRoutes, revalidate } = usePromise(async () => {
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

  return (
    <List>
      <List.Section title="Your Routes">
        {routes.map((route) => {
          const relevantIncidents = getRelevantRouteIncidents(route, incidents?.Incidents);
          return (
            <List.Item
              key={route.name}
              title={getRouteLabel(route)}
              subtitle={`${getRouteEndpointNames(route).first} -> ${getRouteEndpointNames(route).last}`}
              accessories={[
                { text: `${route.stops.length} stops` },
                {
                  text: route.stops
                    .map((s) => (s.type === "rail" ? (s.lineCode ? LINE_COLORS[s.lineCode] : "⬜") : "🚌"))
                    .join(" "),
                },
              ]}
              actions={
                <ActionPanel>
                  <Action.Push title="Edit Route" target={<CreateRoute onSave={revalidate} routeToEdit={route} />} />
                  <Action.Push
                    title="Check Commute Time"
                    target={<RouteCommuteView route={route} apiKey={apiKey} incidents={relevantIncidents} />}
                  />
                  <Action.Push title="Edit Route Label" target={<EditRouteLabel route={route} onSave={revalidate} />} />
                  <Action.Push
                    title="Save Reverse Route"
                    target={<SaveReverseRoute route={route} routes={routes} onSave={revalidate} />}
                  />
                  <Action.Push title="View Details" target={<RouteDetails route={route} />} />
                  <Action
                    title="Delete Route"
                    style={Action.Style.Destructive}
                    onAction={async () => {
                      const filtered = routes.filter((r) => r.name !== route.name);
                      await LocalStorage.setItem("savedRoutes", JSON.stringify(filtered));
                      await revalidate();
                      showToast(Toast.Style.Success, "Route deleted");
                    }}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
      <List.Section title="Actions">
        <List.Item
          icon="+"
          title="Create New Route"
          actions={
            <ActionPanel>
              <Action.Push title="Create Route" target={<CreateRoute onSave={revalidate} />} />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}

function RouteDetails({ route }: { route: SavedRoute }) {
  return (
    <List navigationTitle={getRouteLabel(route)}>
      {route.stops.map((stop, i) => {
        if (stop.type === "rail") {
          return (
            <List.Item
              key={i}
              icon={LINE_COLORS[stop.lineCode!]}
              title={stop.stationName!}
              subtitle={`${LINE_NAMES[stop.lineCode!]} Line`}
            />
          );
        } else {
          return <List.Item key={i} icon="🚌" title={stop.stopName!} subtitle={`Bus Route ${stop.routeId}`} />;
        }
      })}
    </List>
  );
}

function EditRouteLabel({ route, onSave }: { route: SavedRoute; onSave: () => void }) {
  const { pop } = useNavigation();
  const [label, setLabel] = useState(route.label || "");

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Label"
            onSubmit={async () => {
              const trimmedLabel = label.trim();
              if ((route.label || "") === trimmedLabel) {
                showToast(Toast.Style.Failure, "No changes to save");
                return;
              }

              const data = await LocalStorage.getItem<string>("savedRoutes");
              const routes: SavedRoute[] = data ? JSON.parse(data) : [];
              const filtered = routes.filter((r) => r.name !== route.name);
              filtered.push({ ...route, label: trimmedLabel || undefined });
              await LocalStorage.setItem("savedRoutes", JSON.stringify(filtered));

              onSave();
              showToast(Toast.Style.Success, "Route label updated");
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.Description text={`Default label: ${getDefaultRouteName(route)}`} />
      <Form.TextField
        id="label"
        title="Custom Label (Optional)"
        placeholder="Morning"
        value={label}
        onChange={setLabel}
      />
    </Form>
  );
}

function SaveReverseRoute({ route, routes, onSave }: { route: SavedRoute; routes: SavedRoute[]; onSave: () => void }) {
  const { pop } = useNavigation();
  const reversedStops = [...route.stops].reverse();
  const suggestedName =
    reversedStops.length > 0 ? getDefaultRouteName({ name: "", stops: reversedStops }) : `${route.name} (Return)`;
  const [name, setName] = useState(suggestedName);
  const [label, setLabel] = useState("");

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Save Reverse Route"
            onSubmit={async () => {
              const trimmedName = name.trim();
              if (!trimmedName) {
                showToast(Toast.Style.Failure, "Route name required");
                return;
              }

              const uniqueName = getUniqueRouteName(trimmedName, routes);
              const reversed: SavedRoute = {
                name: uniqueName,
                label: label.trim() || undefined,
                stops: reversedStops,
              };
              await saveRoute(reversed, routes);
              onSave();
              showToast(Toast.Style.Success, `Created: ${getRouteLabel(reversed)}`);
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField id="name" title="Route Name" value={name} onChange={setName} />
      <Form.TextField
        id="label"
        title="Custom Label (Optional)"
        placeholder="Evening"
        value={label}
        onChange={setLabel}
      />
    </Form>
  );
}

function CreateRoute({ onSave, routeToEdit }: { onSave: () => void; routeToEdit?: SavedRoute }) {
  const { apiKey } = getPreferenceValues<Preferences>();
  const { pop } = useNavigation();
  const [routeLabel, setRouteLabel] = useState(routeToEdit?.label || "");
  const [stops, setStops] = useState<DraftStop[]>(
    routeToEdit ? routeToDraftStops(routeToEdit) : [{ type: "rail", station: "", line: "" }],
  );

  const { data: stations } = usePromise(async () => {
    return await getCachedStations(apiKey);
  });

  const { data: busStops } = usePromise(async () => {
    return await getCachedBusStops(apiKey);
  });

  const stationList = stations || [];
  const busStopList = busStops || [];
  return (
    <Form
      navigationTitle={routeToEdit ? "Edit Route" : "Create Route"}
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title={routeToEdit ? "Update Route" : "Save Route"}
            onSubmit={async () => {
              const validation = validateDraftStopsForSave(stops);
              if (!validation.ok) {
                showToast(Toast.Style.Failure, validation.error || "Invalid route");
                return;
              }
              const trimmedStops = validation.trimmedStops;

              const builtStops = trimmedStops.map((s) => {
                if (s.type === "rail") {
                  const station = stationList.find((st) => st.Code === s.station);
                  return {
                    type: "rail" as const,
                    stationCode: s.station,
                    stationName: station?.Name || s.station,
                    lineCode: s.line || undefined,
                  };
                } else {
                  const busStop = busStopList.find((bs) => bs.StopID === s.station);
                  return {
                    type: "bus" as const,
                    stopId: s.station,
                    stopName: busStop?.Name || s.station,
                    routeId: s.line || undefined,
                  };
                }
              });

              const data = await LocalStorage.getItem<string>("savedRoutes");
              const routes: SavedRoute[] = data ? JSON.parse(data) : [];
              const routesExcludingEdited = routeToEdit ? routes.filter((r) => r.name !== routeToEdit.name) : routes;
              const defaultName = getDefaultRouteName({ name: "", stops: builtStops });
              const route: SavedRoute = {
                name: routeToEdit?.name || getUniqueRouteName(defaultName, routesExcludingEdited),
                label: routeLabel.trim() || undefined,
                stops: builtStops,
              };

              await saveRoute(route, routesExcludingEdited);
              onSave();
              showToast(
                Toast.Style.Success,
                `${routeToEdit ? "Route updated" : "Route saved"}: ${getRouteLabel(route)}`,
              );
              pop();
            }}
          />
          {stops.length < 10 && (
            <Action
              title="Add Stop"
              shortcut={{ modifiers: ["cmd"], key: "n" }}
              onAction={() => {
                const newStops = [...stops, { type: "rail" as const, station: "", line: "" }];
                const previousIndex = newStops.length - 2;
                const previousStop = newStops[previousIndex];
                if (previousStop && !previousStop.line && previousStop.station) {
                  previousStop.line = getAutoSelectedSegmentOption(newStops, previousIndex, stationList, busStopList);
                }
                setStops(newStops);
              }}
            />
          )}
        </ActionPanel>
      }
    >
      <Form.TextField
        id="label"
        title="Custom Label (Optional)"
        placeholder="Morning"
        value={routeLabel}
        onChange={setRouteLabel}
      />
      <Form.Description text="Default route name is generated from first and last stops." />
      <Form.Separator />
      {stops.map((stop, index) => {
        const previousStop = index > 0 ? stops[index - 1] : undefined;
        const filteredStationList = getFilteredStationsForNextStop(stationList, previousStop);
        const filteredBusStopList = getFilteredBusStopsForNextStop(busStopList, previousStop);

        return (
          <Fragment key={`stop-${index}`}>
            <Form.Dropdown
              id={`type-${index}`}
              title={`Stop ${index + 1} - Type`}
              value={stop.type}
              onChange={(value) => {
                const newStops = [...stops];
                newStops[index].type = value as "rail" | "bus";
                newStops[index].station = "";
                newStops[index].line = "";
                setStops(newStops);
              }}
            >
              <Form.Dropdown.Item value="rail" title="🚇 Rail Station" />
              <Form.Dropdown.Item value="bus" title="🚌 Bus Stop" />
            </Form.Dropdown>
            {stop.type === "rail" ? (
              <Fragment>
                <Form.Dropdown
                  id={`station-${index}`}
                  title={`Stop ${index + 1} - Station`}
                  value={stop.station}
                  onChange={(value) => {
                    const newStops = [...stops];
                    newStops[index].station = value;
                    const isSegmentStop = index < newStops.length - 1;
                    if (isSegmentStop) {
                      const availableLines = getStationLinesByCode(stationList, value);
                      newStops[index].line = availableLines.length === 1 ? availableLines[0] : "";
                    } else {
                      newStops[index].line = "";
                    }
                    setStops(newStops);
                  }}
                >
                  <Form.Dropdown.Item value="" title="Select Station" />
                  {filteredStationList.map((s) => {
                    const lines = [s.LineCode1, s.LineCode2, s.LineCode3]
                      .filter(Boolean)
                      .map((line) => LINE_COLORS[line!])
                      .join(" ");
                    return <Form.Dropdown.Item key={s.Code} value={s.Code} title={`${s.Name} ${lines}`} />;
                  })}
                </Form.Dropdown>
                {index < stops.length - 1 && (
                  <Form.Dropdown
                    id={`line-${index}`}
                    title={`Stop ${index + 1} - Line`}
                    value={stop.line}
                    onChange={(value) => {
                      const newStops = [...stops];
                      newStops[index].line = value;
                      if (newStops[index + 1]?.type === "rail" && newStops[index + 1].station) {
                        const nextStationLines = getStationLinesByCode(stationList, newStops[index + 1].station);
                        if (value && !nextStationLines.includes(value)) {
                          newStops[index + 1].station = "";
                          newStops[index + 1].line = "";
                        }
                      }
                      setStops(newStops);
                    }}
                  >
                    <Form.Dropdown.Item value="" title="Select Line" />
                    {stop.station &&
                      (() => {
                        const station = stationList.find((s) => s.Code === stop.station);
                        if (!station) return null;
                        const availableLines = [station.LineCode1, station.LineCode2, station.LineCode3].filter(
                          Boolean,
                        );
                        return availableLines.map((code) => (
                          <Form.Dropdown.Item
                            key={code}
                            value={code!}
                            title={`${LINE_COLORS[code!]} ${LINE_NAMES[code!]}`}
                          />
                        ));
                      })()}
                  </Form.Dropdown>
                )}
              </Fragment>
            ) : (
              <Fragment>
                <Form.Dropdown
                  id={`busstop-${index}`}
                  title={`Stop ${index + 1} - Bus Stop`}
                  value={stop.station}
                  onChange={(value) => {
                    const newStops = [...stops];
                    newStops[index].station = value;
                    const isSegmentStop = index < newStops.length - 1;
                    if (isSegmentStop) {
                      const availableRoutes = getBusRoutesByStopId(busStopList, value);
                      newStops[index].line = availableRoutes.length === 1 ? availableRoutes[0] : "";
                    } else {
                      newStops[index].line = "";
                    }
                    setStops(newStops);
                  }}
                >
                  <Form.Dropdown.Item value="" title="Select Bus Stop" />
                  {filteredBusStopList.map((bs) => {
                    const routes = bs.Routes.join(", ");
                    return <Form.Dropdown.Item key={bs.StopID} value={bs.StopID} title={`${bs.Name} [${routes}]`} />;
                  })}
                </Form.Dropdown>
                {index < stops.length - 1 && (
                  <Form.Dropdown
                    id={`route-${index}`}
                    title={`Stop ${index + 1} - Bus Route`}
                    value={stop.line}
                    onChange={(value) => {
                      const newStops = [...stops];
                      newStops[index].line = value;
                      if (newStops[index + 1]?.type === "bus" && newStops[index + 1].station) {
                        const nextStopRoutes = getBusRoutesByStopId(busStopList, newStops[index + 1].station);
                        if (value && !nextStopRoutes.includes(value)) {
                          newStops[index + 1].station = "";
                          newStops[index + 1].line = "";
                        }
                      }
                      setStops(newStops);
                    }}
                  >
                    <Form.Dropdown.Item value="" title="Select Route" />
                    {stop.station &&
                      (() => {
                        const busStop = busStopList.find((bs) => bs.StopID === stop.station);
                        if (!busStop) return null;
                        return busStop.Routes.map((route) => (
                          <Form.Dropdown.Item key={route} value={route} title={route} />
                        ));
                      })()}
                  </Form.Dropdown>
                )}
              </Fragment>
            )}
          </Fragment>
        );
      })}
      {stops.length < 10 && (
        <>
          <Form.Separator />
          <Form.Description text="Press Cmd+N to add another stop" />
        </>
      )}
    </Form>
  );
}

function routeToDraftStops(route: SavedRoute): Array<{ type: "rail" | "bus"; station: string; line: string }> {
  if (!route.stops.length) return [{ type: "rail", station: "", line: "" }];
  return route.stops.map((stop) => {
    if (stop.type === "rail") {
      return { type: "rail", station: stop.stationCode || "", line: stop.lineCode || "" };
    }
    return { type: "bus", station: stop.stopId || "", line: stop.routeId || "" };
  });
}

function getUniqueRouteName(baseName: string, routes: SavedRoute[]): string {
  if (!routes.some((route) => route.name === baseName)) return baseName;

  let suffix = 2;
  while (routes.some((route) => route.name === `${baseName} (${suffix})`)) {
    suffix += 1;
  }
  return `${baseName} (${suffix})`;
}

async function saveRoute(route: SavedRoute, routes: SavedRoute[]) {
  const filtered = routes.filter((r) => r.name !== route.name);
  filtered.push(route);
  await LocalStorage.setItem("savedRoutes", JSON.stringify(filtered));
}
