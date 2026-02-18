# WMATA Next Train Setup

## API Key

You need a WMATA API key to use this extension.

1. Get your API key from: https://developer.wmata.com/
2. Configure it in Raycast preferences for this extension (stored securely)

## Features

- **Check My Commute**: View real-time predictions for saved rail and bus routes
- **Manage Routes**: Create, edit, and organize commute routes with mixed rail/bus stops
- **Check Station Trains**: Browse any Metro station and filter by line
- **Get Incidents**: View active Metro incidents affecting your routes
- **Refresh Data**: Force refresh station and bus stop cache (24-hour auto-refresh)

## API Endpoints Used

### Rail
- **Stations**: `GET /Rail.svc/json/jStations` - All Metro stations with line information
- **Train Predictions**: `GET /StationPrediction.svc/json/GetPrediction/{StationCode}` - Real-time train arrivals
- **Incidents**: `GET /Incidents.svc/json/Incidents` - Active Metro incidents and delays

### Bus
- **Bus Stops**: `GET /Bus.svc/json/jStops` - All bus stops with route information
- **Bus Predictions**: `GET /NextBusService.svc/json/jPredictions?StopID={StopID}` - Real-time bus arrivals

All endpoints require `api_key` header with your WMATA API key.
