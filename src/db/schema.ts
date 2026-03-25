import { sqliteTable, text, integer, real } from "drizzle-orm/sqlite-core";

export const projects = sqliteTable("projects", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  startDate: integer("start_date", { mode: "timestamp" }).notNull(),
  endDate: integer("end_date", { mode: "timestamp" }),
  notes: text("notes"),
});

export const locations = sqliteTable("locations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["village", "warehouse", "workshop", "scrap"] }).notNull(),
  notes: text("notes"),
});

export const projectLocations = sqliteTable("project_locations", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  projectId: integer("project_id").notNull().references(() => projects.id, { onDelete: "cascade" }),
  locationId: integer("location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
});

export const materialClasses = sqliteTable("material_classes", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  unit: text("unit").notNull(),
});

export const deliveries = sqliteTable("deliveries", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  materialClassId: integer("material_class_id").notNull().references(() => materialClasses.id, { onDelete: "cascade" }),
  quantity: real("quantity").notNull(),
  unitPrice: real("unit_price"),
  toLocationId: integer("to_location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  reference: text("reference"),
  notes: text("notes"),
});

export const materialIssues = sqliteTable("material_issues", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  materialClassId: integer("material_class_id").notNull().references(() => materialClasses.id, { onDelete: "cascade" }),
  quantity: real("quantity").notNull(),
  fromLocationId: integer("from_location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  toLocationId: integer("to_location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  notes: text("notes"),
});

export const stockAdjustments = sqliteTable("stock_adjustments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  materialClassId: integer("material_class_id").notNull().references(() => materialClasses.id, { onDelete: "cascade" }),
  locationId: integer("location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  quantityDelta: real("quantity_delta").notNull(),
  referenceNote: text("reference_note").notNull(),
});

export const costs = sqliteTable("costs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  locationId: integer("location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["material", "labor", "operation"] }).notNull(),
  description: text("description").notNull(),
  amount: real("amount").notNull(),
  reference: text("reference"),
  notes: text("notes"),
});

export const teams = sqliteTable("teams", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  type: text("type", { enum: ["fabrikasi", "install", "sipil"] }).notNull(),
});

export const payments = sqliteTable("payments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: integer("date", { mode: "timestamp" }).notNull(),
  reference: text("reference").notNull(),
  amount: real("amount").notNull(),
  vendor: text("vendor"),
  notes: text("notes"),
});

export type Project = typeof projects.$inferSelect;
export type NewProject = typeof projects.$inferInsert;
export type Location = typeof locations.$inferSelect;
export type NewLocation = typeof locations.$inferInsert;
export type ProjectLocation = typeof projectLocations.$inferSelect;
export type NewProjectLocation = typeof projectLocations.$inferInsert;
export type MaterialClass = typeof materialClasses.$inferSelect;
export type NewMaterialClass = typeof materialClasses.$inferInsert;
export type Delivery = typeof deliveries.$inferSelect;
export type NewDelivery = typeof deliveries.$inferInsert;
export type MaterialIssue = typeof materialIssues.$inferSelect;
export type NewMaterialIssue = typeof materialIssues.$inferInsert;
export type StockAdjustment = typeof stockAdjustments.$inferSelect;
export type NewStockAdjustment = typeof stockAdjustments.$inferInsert;
export type Cost = typeof costs.$inferSelect;
export type NewCost = typeof costs.$inferInsert;
export type Team = typeof teams.$inferSelect;
export type NewTeam = typeof teams.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
