# Active Context: Construction ERP - Mini

## Current State

**Status**: API routes complete, awaiting UI

## Recently Completed

- [x] Core Data Model - 9 tables created
- [x] API Routes - CRUD + Dashboard + Query endpoint:
  - `GET/POST /api/projects`
  - `GET/POST /api/locations`
  - `GET/POST /api/project-locations`
  - `GET/POST /api/material-classes`
  - `GET/POST /api/deliveries` (warehouse-only validation)
  - `GET/POST /api/material-issues` (warehouse-only source validation)
  - `GET/POST /api/stock-adjustments` (warehouse-only validation)
  - `GET/POST /api/costs`
  - `GET/POST /api/teams`
  - `GET /api/dashboard/project-cost`
  - `GET /api/dashboard/location-cost`
  - `GET /api/dashboard/inventory`
  - `GET /api/dashboard/material-usage`
  - `POST /api/query` (command-style: project-cost, inventory, material-usage, location-cost)

## Validation Rules Implemented

- Reject negative quantity (except adjustment)
- Enforce warehouse-only for deliveries (toLocationId)
- Enforce warehouse-only for material issues (fromLocationId)
- Enforce warehouse-only for stock adjustments (locationId)

## Next Step

Directive #3 — UI pages (minimal workflow, no clutter)

## Session History

| Date | Changes |
|------|---------|
| 2026-03-25 | Core Data Model created with 9 tables |
| 2026-03-25 | Core API endpoints + dashboard aggregations + query command |
