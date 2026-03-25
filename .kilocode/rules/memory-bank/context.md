# Active Context: Construction ERP - Mini

## Current State

**Status**: All 5 directives complete - ready for production use

## Completed Directives

### Directive #1: Core Data Model
- 10 tables: projects, locations, projectLocations, materialClasses, deliveries, materialIssues, stockAdjustments, costs, teams, payments

### Directive #2: API Routes
- CRUD: projects, locations, project-locations, material-classes, deliveries, material-issues, stock-adjustments, costs, teams, payments
- Dashboard: project-cost, location-cost, inventory, material-usage, inventory-value, cashflow, vendor-balance
- Query command endpoint

### Directive #3: UI Pages
- /dashboard, /procurement, /inventory, /costs, /master

### Directive #4: Dashboard Logic
- Material cost from materialIssues (NOT deliveries)
- Strict separation: Cost/Inventory/Cashflow layers
- Inventory value: stock × unitPrice
- Cashflow tracking via payments table

### Directive #5: Validation & Guardrails
**Quantity Rules:**
- Deliveries: quantity > 0
- Material Issues: quantity > 0, stock check (BLOCK if exceeds)
- Stock Adjustments: quantityDelta can be +/-, referenceNote REQUIRED

**Location Rules:**
- Deliveries: toLocationId must be warehouse
- Material Issues: fromLocationId = warehouse, toLocationId NOT warehouse
- Stock Adjustments: warehouse only
- Costs: locationId must exist

**Material Rules:**
- materialClassId must exist in master
- unitPrice required for deliveries

**Cost Rules:**
- amount > 0
- type: material/labor/operation

**Payment Rules:**
- amount > 0
- reference required

**Duplicate Prevention:**
- Deliveries: reference uniqueness check

## Session History

| Date | Changes |
|------|---------|
| 2026-03-25 | Core Data Model created |
| 2026-03-25 | API routes + dashboard |
| 2026-03-25 | UI pages |
| 2026-03-25 | Dashboard logic |
| 2026-03-25 | Validation & guardrails |
