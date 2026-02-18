import { List, showToast, Toast, getPreferenceValues, ActionPanel, Action } from "@raycast/api";
import { useFetch, usePromise } from "@raycast/utils";
import { useState } from "react";
import { Preferences, Train, Station, LINE_COLORS, LINE_NAMES, formatMinutes, formatCars } from "./types";
import { getCachedStations } from "./stationsCache";

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();
  const [selectedStation, setSelectedStation] = useState<string>("");
  const [lineFilter, setLineFilter] = useState<string>("all");

  const { data: stations, isLoading: stationsLoading } = usePromise(
    async () => {
      return await getCachedStations(apiKey);
    },
    [],
    {
      onError: () => showToast(Toast.Style.Failure, "Failed to load stations"),
    },
  );

  const { data: trains, isLoading: trainsLoading } = useFetch<{ Trains: Train[] }>(
    selectedStation ? `https://api.wmata.com/StationPrediction.svc/json/GetPrediction/${selectedStation}` : "",
    {
      headers: { api_key: apiKey },
      execute: !!selectedStation,
    },
  );

  const filteredTrains = trains?.Trains.filter((t) => lineFilter === "all" || t.Line === lineFilter) || [];

  return (
    <List
      isLoading={stationsLoading || trainsLoading}
      searchBarPlaceholder="Search stations..."
      onSelectionChange={setSelectedStation}
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Line" value={lineFilter} onChange={setLineFilter}>
          <List.Dropdown.Item title="All Lines" value="all" />
          <List.Dropdown.Item title="🔴 Red Line" value="RD" />
          <List.Dropdown.Item title="🔵 Blue Line" value="BL" />
          <List.Dropdown.Item title="🟠 Orange Line" value="OR" />
          <List.Dropdown.Item title="⚪ Silver Line" value="SV" />
          <List.Dropdown.Item title="🟢 Green Line" value="GR" />
          <List.Dropdown.Item title="🟡 Yellow Line" value="YL" />
        </List.Dropdown>
      }
    >
      {stations?.map((station) => (
        <List.Item
          key={station.Code}
          id={station.Code}
          title={station.Name}
          subtitle={[station.LineCode1, station.LineCode2, station.LineCode3]
            .filter(Boolean)
            .map((line) => LINE_COLORS[line!])
            .join(" ")}
          accessories={
            selectedStation === station.Code && filteredTrains.length > 0
              ? [{ text: `${filteredTrains.length} trains` }]
              : undefined
          }
          actions={
            selectedStation === station.Code && filteredTrains.length > 0 ? (
              <ActionPanel>
                <Action.Push
                  title="View Train Details"
                  target={<TrainDetails station={station} trains={filteredTrains} lineFilter={lineFilter} />}
                />
              </ActionPanel>
            ) : undefined
          }
          detail={
            selectedStation === station.Code ? (
              <List.Item.Detail
                markdown={
                  filteredTrains.length
                    ? filteredTrains
                        .map((t) => {
                          const carInfo = formatCars(t.Car);
                          return `${LINE_COLORS[t.Line] || ""} **${LINE_NAMES[t.Line]}** to **${t.DestinationName}** - ${formatMinutes(t.Min)}${carInfo ? ` (${carInfo})` : ""}`;
                        })
                        .join("\n\n")
                    : lineFilter === "all"
                      ? "No trains scheduled"
                      : `No ${LINE_NAMES[lineFilter]} line trains scheduled`
                }
              />
            ) : undefined
          }
        />
      ))}
    </List>
  );
}

function TrainDetails({
  station,
  trains,
  lineFilter,
}: {
  station: Station;
  trains: Train[];
  lineFilter: string;
}) {
  const title =
    lineFilter === "all"
      ? `${station.Name} - All Trains`
      : `${station.Name} - ${LINE_COLORS[lineFilter]} ${LINE_NAMES[lineFilter]}`;

  return (
    <List navigationTitle={title}>
      {trains.map((train, i) => {
        const carInfo = formatCars(train.Car);
        return (
          <List.Item
            key={i}
            icon={LINE_COLORS[train.Line]}
            title={train.DestinationName}
            subtitle={`${LINE_NAMES[train.Line]} Line - Group ${train.Group}`}
            accessories={[{ text: formatMinutes(train.Min) }, ...(carInfo ? [{ text: carInfo }] : [])]}
          />
        );
      })}
    </List>
  );
}
