# Active Context: Construction ERP - Mini

## Current State

**Status**: Schema created, database ready for migrations

## Recently Completed

- [x] Core Data Model - 9 tables created:
  - `projects` - Project info with dates/notes
  - `locations` - Independent entity (village/warehouse/workshop)
  - `projectLocations` - Project ↔ Location mapping
  - `materialClasses` - Material types (NOT SKU)
  - `deliveries` - Incoming material to warehouse
  - `materialIssues` - Outbound material to site/team
  - `stockAdjustments` - Stock opname
  - `costs` - Unified cost table (material/labor/operation)
  - `teams` - Simple teams (fabrikasi/install/sipil)

## Schema Constraints Enforced

- No projectId in: locations, deliveries, materialIssues, costs
- Project linkage ONLY via projectLocations table
- locations.type = "warehouse" used for warehouses
- Teams have no enforced linkage to projects (optional)

## Core Logic Preserved

- Project cost = sum of costs at its locations
- Material becomes cost ONLY when issued to project location
- Warehouse stock = delivery - issue + adjustment

## Current Structure

| File | Purpose |
|------|---------|
| `src/db/schema.ts` | All 9 tables with types |
| `src/db/index.ts` | Database client |
| `src/db/migrations/` | Generated SQL migrations |
| `drizzle.config.ts` | Drizzle configuration |

## Next Step

Directive #2 — API routes (clean + minimal)

## Session History

| Date | Changes |
|------|---------|
| 2026-03-25 | Core Data Model created with 9 tables |
