import test from "node:test";
import assert from "node:assert/strict";
import {
  DraftStop,
  getAutoSelectedSegmentOption,
  getFilteredBusStopsForNextStop,
  getFilteredStationsForNextStop,
  validateDraftStopsForSave,
} from "../route-builder";
import { BusStop, Station } from "../types";

const stations: Station[] = [
  { Code: "A01", Name: "Metro Center", LineCode1: "RD", LineCode2: "OR", LineCode3: "BL" },
  { Code: "A02", Name: "Farragut North", LineCode1: "RD", LineCode2: null, LineCode3: null },
  { Code: "N01", Name: "Gallery Place", LineCode1: "GR", LineCode2: "YL", LineCode3: "RD" },
];

const busStops: BusStop[] = [
  { StopID: "1000", Name: "Main St", Lat: 0, Lon: 0, Routes: ["S1"] },
  { StopID: "1001", Name: "Broad St", Lat: 0, Lon: 0, Routes: ["S1", "S2"] },
  { StopID: "1002", Name: "Elm St", Lat: 0, Lon: 0, Routes: ["X2"] },
];

test("auto-selects only available rail line when adding next stop", () => {
  const stops: DraftStop[] = [
    { type: "rail", station: "A02", line: "" },
    { type: "rail", station: "", line: "" },
  ];
  const auto = getAutoSelectedSegmentOption(stops, 0, stations, busStops);
  assert.equal(auto, "RD");
});

test("does not auto-select when multiple rail lines are available", () => {
  const stops: DraftStop[] = [
    { type: "rail", station: "A01", line: "" },
    { type: "rail", station: "", line: "" },
  ];
  const auto = getAutoSelectedSegmentOption(stops, 0, stations, busStops);
  assert.equal(auto, "");
});

test("auto-selects only available bus route when adding next stop", () => {
  const stops: DraftStop[] = [
    { type: "bus", station: "1000", line: "" },
    { type: "bus", station: "", line: "" },
  ];
  const auto = getAutoSelectedSegmentOption(stops, 0, stations, busStops);
  assert.equal(auto, "S1");
});

test("filters next rail stops by selected line from previous stop", () => {
  const filtered = getFilteredStationsForNextStop(stations, { type: "rail", station: "A01", line: "RD" });
  assert.deepEqual(
    filtered.map((s) => s.Code),
    ["A01", "A02", "N01"],
  );
  const onlyGreen = getFilteredStationsForNextStop(stations, { type: "rail", station: "N01", line: "GR" });
  assert.deepEqual(
    onlyGreen.map((s) => s.Code),
    ["N01"],
  );
});

test("filters next bus stops by selected route from previous stop", () => {
  const filtered = getFilteredBusStopsForNextStop(busStops, { type: "bus", station: "1001", line: "S1" });
  assert.deepEqual(
    filtered.map((s) => s.StopID),
    ["1000", "1001"],
  );
});

test("validation allows final stop without line/route but enforces prior segments", () => {
  const valid = validateDraftStopsForSave([
    { type: "rail", station: "A02", line: "RD" },
    { type: "rail", station: "A01", line: "" },
  ]);
  assert.equal(valid.ok, true);

  const invalid = validateDraftStopsForSave([
    { type: "rail", station: "A02", line: "" },
    { type: "rail", station: "A01", line: "" },
  ]);
  assert.equal(invalid.ok, false);
  assert.equal(invalid.error, "Select a line/route for each segment before the final stop");
});

test("validation trims trailing empty placeholder stop", () => {
  const result = validateDraftStopsForSave([
    { type: "bus", station: "1001", line: "" },
    { type: "bus", station: "", line: "" },
  ]);
  assert.equal(result.ok, true);
  assert.equal(result.trimmedStops.length, 1);
});
