import { List, showToast, Toast, getPreferenceValues, ActionPanel, Action } from "@raycast/api";
import { useFetch } from "@raycast/utils";
import { Preferences, Incident, LINE_COLORS, formatIncidentLines } from "./types";

export default function Command() {
  const { apiKey } = getPreferenceValues<Preferences>();

  const { data: incidents, isLoading } = useFetch<{ Incidents: Incident[] }>(
    "https://api.wmata.com/Incidents.svc/json/Incidents",
    {
      headers: { api_key: apiKey },
      onError: () => showToast(Toast.Style.Failure, "Failed to load incidents"),
    },
  );

  const incidentList = incidents?.Incidents || [];

  return (
    <List isLoading={isLoading}>
      {incidentList.length === 0 && !isLoading && (
        <List.EmptyView title="No Active Incidents" description="All systems operating normally" icon="✅" />
      )}
      {incidentList.map((incident) => (
        <List.Item
          key={incident.IncidentID}
          icon="⚠️"
          title={incident.Description}
          subtitle={formatIncidentLines(incident.LinesAffected)}
          accessories={[{ text: new Date(incident.DateUpdated).toLocaleString() }]}
          actions={
            <ActionPanel>
              <Action.Push title="View Details" target={<IncidentDetail incident={incident} />} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}

function IncidentDetail({ incident }: { incident: Incident }) {
  const lines = incident.LinesAffected ? incident.LinesAffected.split(";").map((l) => l.trim()) : [];
  
  const markdown = `
# Incident Details

${incident.Description}

## Lines Affected
${lines.map((line) => `- ${line}`).join("\n")}

## Last Updated
${new Date(incident.DateUpdated).toLocaleString()}
  `;
  
  return (
    <List navigationTitle="Incident Details" isShowingDetail>
      <List.Item
        title={incident.Description.substring(0, 50) + "..."}
        detail={<List.Item.Detail markdown={markdown} />}
      />
    </List>
  );
}
