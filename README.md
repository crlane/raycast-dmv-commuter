# DMV Commuter (Raycast Extension)

DMV Commuter is a Raycast extension for checking WMATA rail/bus commute status from saved routes.

## What it supports

- Saved commute routes with mixed rail and bus stops
- Optional custom route labels (for example `Morning`, `Work`)
- Default route naming/display from endpoints (`FIRST_STOP -> LAST_STOP`)
- Reverse route creation with suggested reversed endpoint name
- Commute checking from:
  - `Check My Commute`
  - `Manage Routes` (`Check Commute Time`)
    Both use the same shared commute view and logic
- Segment-aware route builder:
  - Line/route required for intermediate segments
  - Final stop does not require line/route
  - Auto-select line/route when only one option exists
  - Next-stop lists filtered by selected previous segment

## Raycast commands

- `Check My Commute`
- `Manage Commute Routes`
- `Check Station Trains`
- `Get Metro Incidents`
- `Refresh Rail Data`
- `Refresh Bus Data`

## Setup

See [`SETUP.md`](./SETUP.md) for API key setup and WMATA endpoint details.

## Development quick start

1. Install dependencies:

```bash
npm install
```

2. Run extension in Raycast dev mode:

```bash
npm run dev
```

3. Lint:

```bash
npm run lint
```

## Tests

This project includes logic tests for route-builder behaviors (auto-select, filtered next stops, segment validation).

Run tests:

```bash
npm test
```

Current test target:

- `src/__tests__/route-builder.test.ts`
