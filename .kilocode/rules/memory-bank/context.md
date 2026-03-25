# Active Context: Construction ERP - Mini

## Current State

**Status**: Dashboard logic complete with cost accuracy, no double count

## Recently Completed

- [x] Core Data Model - 9 tables
- [x] API Routes - CRUD + Dashboard + Query
- [x] UI Pages: dashboard, procurement, inventory, costs, master
- [x] Dashboard Logic - Cost from materialIssues (NOT deliveries):
  - Material cost = SUM(issue.quantity × unitPrice from latest delivery)
  - Direct costs = labor + operation from costs table
  - Total = Material + Labor + Operation
- [x] Location Breakdown - per location material/labor/operation/total
- [x] Inventory Value - warehouse stock × unitPrice
- [x] Cashflow Tracking:
  - payments table added
  - /api/payments (GET/POST)
  - /api/dashboard/cashflow (totalOrdered/totalPaid/totalOutstanding)
  - /api/dashboard/vendor-balance?reference=INV-001
  - /api/dashboard/inventory-value?locationId=

## Query Commands Extended

- `project-cost` - now uses materialIssues
- `location-cost` - now includes material from issues
- `inventory-value` - new
- `inv-status` - new (per reference)
- `cashflow` - new

## Strict Separation Enforced

| Layer | Source |
|-------|--------|
| Cost | materialIssues + costs (labor/operation) |
| Inventory | deliveries + issues + adjustments |
| Cashflow | payments |

## Next Step

Directive #5 — Data validation & guardrails (anti chaos)

## Session History

| Date | Changes |
|------|---------|
| 2026-03-25 | Core Data Model created with 9 tables |
| 2026-03-25 | Core API endpoints + dashboard aggregations + query command |
| 2026-03-25 | UI pages: dashboard, procurement, inventory, costs, master |
| 2026-03-25 | Dashboard logic with cost accuracy + inventory value + cashflow |
