# GeoWeave Dashboard

A production-style hierarchical geographic data exploration dashboard with drill-down routing, interactive maps, dynamic charts, and normalized data aggregation.

## Overview

GeoWeave is a full-stack application for exploring normalized geographic hierarchy data. Navigate through continents, countries, states, and districts with dynamic route-based content, real-time data visualization, and responsive UI components.

**Tech Stack:**
- **Backend:** Node.js + Express.js (^5.2.1) + SQLite
- **Frontend:** Vanilla JavaScript (ES6 modules) + Chart.js + Leaflet.js
- **Architecture:** Single Page Application (SPA) with client-side routing

## Features

- **Hierarchical Navigation:** Explore geographic data across multiple levels (Continents → Countries → States → Districts)
- **Drill-Down Routing:** Client-side routing with URL-based state management for seamless navigation
- **Dynamic Data Visualization:**
  - Interactive charts powered by Chart.js
  - Geographic maps using Leaflet.js
  - Data tables with sortable columns
  - Entity cards with key metrics
- **Tree View Navigation:** Expandable hierarchical tree for quick navigation
- **Global Search:** Full-text search across all geographic entities with keyboard navigation
- **Responsive Design:** Mobile-friendly sidebar toggle and adaptive layout
- **Data Aggregation:** Dynamic calculation of statistics and metrics at each hierarchy level
- **API Caching:** Client-side caching for optimized performance

## Project Structure

```
code/
├── backend/
│   ├── server.js                 # Express server entry point
│   ├── db.js                     # SQLite database initialization & queries
│   ├── seedData.js               # Database seeding with geographic data
│   └── routes/
│       └── geoRoutes.js          # API routes for geographic entities
├── frontend/
│   ├── index.html                # HTML entry point
│   ├── app.js                    # Main application logic & state management
│   ├── router.js                 # Client-side SPA router
│   ├── styles.css                # Application styling
│   ├── charts/
│   │   └── chartManager.js       # Chart.js initialization & management
│   ├── components/
│   │   ├── cards.js              # Entity card components
│   │   ├── table.js              # Data table component
│   │   └── treeView.js           # Hierarchical tree view component
│   └── map/
│       └── mapManager.js         # Leaflet map initialization & management
└── package.json                  # Project dependencies & scripts
```

## Installation

### Prerequisites
- Node.js (v16 or higher)

### Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

## Usage

### Development

Run the server with auto-reload on file changes:
```bash
npm run dev
```

The server will watch for changes and restart automatically.

### Production

Start the server:
```bash
npm start
```

### Access the Application

Open your browser and navigate to:
```
http://localhost:3000
```

The application will serve the frontend and API on the same port.

## API Endpoints

The backend provides RESTful endpoints for geographic data:

- `GET /api/continents` - List all continents
- `GET /api/countries?continent_id=X` - Get countries by continent
- `GET /api/states?country_id=X` - Get states by country
- `GET /api/districts?state_id=X` - Get districts by state

All endpoints return JSON responses with hierarchical data, supporting drill-down queries based on parent IDs.

## Database

The application uses SQLite with the following normalized structure:

- **Continent** - Top-level geographic division
- **Country** - Belongs to a continent
- **State** - Belongs to a country
- **District** - Belongs to a state

Database is automatically initialized on server startup. Seed data can be loaded via `seedData.js`.

## Frontend Architecture

### State Management
The frontend uses a centralized state object (`state`) containing:
- Current route and router instance
- API cache for avoiding redundant requests
- View data by route
- Tree expansion state
- Search results and keyboard navigation indices
- UI managers (MapManager, ChartManager)

### Data Flow
1. User interaction triggers route navigation
2. Router updates URL and provides context
3. App fetches data from API (or cache)
4. Components re-render with new data
5. Charts and maps update based on displayed data

### Component System
- **Cards:** Display key metrics for the current entity
- **Table:** Show child entities in a tabular format
- **TreeView:** Hierarchical navigation with expand/collapse
- **Charts:** Visualize aggregated data across dimensions
- **Map:** Display geographic entities on an interactive map

## Formatting & Localization

The frontend uses JavaScript's `Intl.NumberFormat` API for consistent data presentation:
- Standard number formatting with thousands separators
- Compact notation for large numbers
- Currency formatting (USD)
- Decimal precision based on data type

## Security Features

HTTP security headers are implemented:
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Content-Type-Options: nosniff`

Payload size is limited to 1MB for JSON requests.

## Error Handling

- Server provides JSON error responses for API routes and HTML fallback for SPA navigation
- Client-side error handling for failed API calls with graceful degradation

## Browser Compatibility

The application uses modern ES6 features and requires a modern browser with support for:
- ES6 modules
- Fetch API
- LocalStorage (for caching)
- CSS Grid and Flexbox

## Development Notes

- The frontend is a vanilla JavaScript SPA with no build step required
- All frontend modules use ES6 import/export syntax
- The backend serves static frontend files and API routes from the same Express instance
- URL routing on the client reflects the hierarchical data structure for bookmarkability
