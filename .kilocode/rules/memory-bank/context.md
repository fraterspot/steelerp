# Active Context: Construction ERP - Mini

## Current State

**Status**: ALL 6 DIRECTIVES COMPLETE - Production Ready

## Completed Directives

### Directive #1: Core Data Model
- 10 tables: projects, locations, projectLocations, materialClasses, deliveries, materialIssues, stockAdjustments, costs, teams, payments
- Added: `scrap` location type

### Directive #2: API Routes
- CRUD: All tables
- Dashboard: project-cost, location-cost, inventory, material-usage, inventory-value, cashflow, vendor-balance, inventory-summary, material-flow
- Query command endpoint with all commands

### Directive #3: UI Pages
- /dashboard, /procurement, /inventory, /costs, /master

### Directive #4: Dashboard Logic
- Material cost from materialIssues
- Strict layer separation

### Directive #5: Validation & Guardrails
- All validation rules implemented

### Directive #6: Reporting + Material Return & Waste
**Material Flow:**
- Issue → site = becomes cost
- Return → warehouse = inventory only (no cost reversal)
- Scrap → scrap location = retained value
- Loss → stock adjustment with negative delta

**Reporting:**
- `/api/dashboard/inventory-summary` - warehouseValue, scrapValue, totalValue
- `/api/dashboard/material-flow` - delivered, issued, returned, lost, scrap
- Query commands: `material-flow`, `inventory-summary`

## Query Commands Available
- project-cost, inventory, material-usage, location-cost, inventory-value, inv-status, cashflow, inventory-summary, material-flow

## Session History

| Date | Changes |
|------|---------|
| 2026-03-25 | Core Data Model created |
| 2026-03-25 | API routes + dashboard |
| 2026-03-25 | UI pages |
| 2026-03-25 | Dashboard logic |
| 2026-03-25 | Validation & guardrails |
| 2026-03-25 | Reporting + material return/waste |
