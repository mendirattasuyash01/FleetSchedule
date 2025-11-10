import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb, index, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export type SiteScope = {
  siteId?: string;
  includeAll?: boolean;
};

export type SiteAccessContext = {
  userId: string;
  role: "owner" | "user";
  allowedSiteIds: string[];
  defaultSiteId: string;
};

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sites = pgTable("sites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  address: text("address"),
  ownerId: varchar("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const userSites = pgTable("user_sites", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  siteId: varchar("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => [
  index("IDX_user_sites_user_id").on(table.userId),
  index("IDX_user_sites_site_id").on(table.siteId),
]);

export const vehicles = pgTable("vehicles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: text("vehicle_id").notNull().unique(),
  category: text("category").notNull(),
  currentHours: integer("current_hours").notNull().default(0),
  siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
}, (table) => [
  index("IDX_vehicles_site_id").on(table.siteId),
]);

export const serviceRecords = pgTable("service_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  serviceType: text("service_type").notNull(),
  interval: integer("interval").notNull(),
  lastServiceHours: integer("last_service_hours").notNull().default(0),
  lastServiceDate: timestamp("last_service_date"),
  siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
}, (table) => [
  index("IDX_service_records_site_id").on(table.siteId),
]);

export const serviceHistory = pgTable("service_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  vehicleId: varchar("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
  serviceType: text("service_type").notNull(),
  serviceHours: integer("service_hours").notNull(),
  serviceDate: timestamp("service_date"),
  interval: integer("interval").notNull(),
  siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
}, (table) => ({
  vehicleServiceIdx: sql`CREATE INDEX IF NOT EXISTS idx_service_history_vehicle_service ON ${table} (vehicle_id, service_type, service_date DESC NULLS LAST)`,
  serviceDateIdx: sql`CREATE INDEX IF NOT EXISTS idx_service_history_date ON ${table} (service_date DESC NULLS LAST)`,
  siteIdx: index("IDX_service_history_site_id").on(table.siteId),
}));

export const cloudIntegrations = pgTable("cloud_integrations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  provider: text("provider").notNull().unique(),
  status: text("status").notNull().default("disconnected"),
  autoSyncEnabled: boolean("auto_sync_enabled").notNull().default(false),
  lastSyncedAt: timestamp("last_synced_at"),
  lastSyncStatus: text("last_sync_status"),
  connectorId: text("connector_id"),
  config: text("config"),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categoryServiceSchedules = pgTable("category_service_schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  categoryName: text("category_name").notNull().references(() => categories.name, { onDelete: "cascade" }),
  serviceType: text("service_type").notNull(),
  interval: integer("interval").notNull(),
});

export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

export const tyres = pgTable(
  "tyres",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    newTyreNo: text("new_tyre_no").unique(),
    oldTyreNo: text("old_tyre_no").unique(),
    fittingDate: timestamp("fitting_date").notNull(),
    purchaseDate: timestamp("purchase_date"),
    category: text("category").notNull(),
    vehicleId: varchar("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("IDX_tyres_fitting_date").on(table.fittingDate),
    index("IDX_tyres_site_id").on(table.siteId),
  ],
);

export const batteries = pgTable(
  "batteries",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    newBatteryNo: text("new_battery_no").unique(),
    oldBatteryNo: text("old_battery_no").unique(),
    fittingDate: timestamp("fitting_date").notNull(),
    purchaseDate: timestamp("purchase_date"),
    category: text("category").notNull(),
    vehicleId: varchar("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("IDX_batteries_fitting_date").on(table.fittingDate),
    index("IDX_batteries_site_id").on(table.siteId),
  ],
);

export const maintenance = pgTable(
  "maintenance",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    vehicleId: varchar("vehicle_id").notNull().references(() => vehicles.id, { onDelete: "cascade" }),
    partName: text("part_name").notNull(),
    price: numeric("price", { precision: 10, scale: 2 }),
    mechanicName: text("mechanic_name").notNull(),
    maintenanceDate: timestamp("maintenance_date").notNull(),
    category: text("category").notNull(),
    notes: text("notes"),
    siteId: varchar("site_id").references(() => sites.id, { onDelete: "restrict" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("IDX_maintenance_date").on(table.maintenanceDate),
    index("IDX_maintenance_site_id").on(table.siteId),
  ],
);

export const maintenanceParts = pgTable(
  "maintenance_parts",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    maintenanceId: varchar("maintenance_id").notNull().references(() => maintenance.id, { onDelete: "cascade" }),
    partName: text("part_name").notNull(),
    price: numeric("price", { precision: 10, scale: 2 }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [index("IDX_maintenance_parts_maintenance_id").on(table.maintenanceId)],
);

export const insertVehicleSchema = createInsertSchema(vehicles).omit({
  id: true,
});

export const insertServiceRecordSchema = createInsertSchema(serviceRecords).omit({
  id: true,
});

export const insertCloudIntegrationSchema = createInsertSchema(cloudIntegrations).omit({
  id: true,
});

export const updateCloudIntegrationSchema = z.object({
  status: z.enum(["connected", "disconnected", "error"]).optional(),
  autoSyncEnabled: z.boolean().optional(),
  lastSyncedAt: z.date().optional(),
  lastSyncStatus: z.string().optional(),
  connectorId: z.string().optional(),
  config: z.string().optional(),
});

export const insertCategorySchema = createInsertSchema(categories).omit({
  id: true,
  createdAt: true,
});

export const insertCategoryServiceScheduleSchema = createInsertSchema(categoryServiceSchedules).omit({
  id: true,
});

export const insertServiceHistorySchema = createInsertSchema(serviceHistory).omit({
  id: true,
  createdAt: true,
});

export const updateServiceRecordSchema = z.object({
  lastServiceHours: z.number().min(0).optional(),
  lastServiceDate: z.date().optional(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
}).extend({
  id: z.string().optional(),
});

export const insertTyreSchema = createInsertSchema(tyres).omit({
  id: true,
  createdAt: true,
}).extend({
  fittingDate: z.coerce.date(),
  purchaseDate: z.coerce.date().optional(),
  newTyreNo: z.string().optional(),
  oldTyreNo: z.string().optional(),
}).refine(
  (data) => data.newTyreNo || data.oldTyreNo,
  {
    message: "At least one tyre number (new or old) is required",
    path: ["newTyreNo"],
  }
);

export const insertBatterySchema = createInsertSchema(batteries).omit({
  id: true,
  createdAt: true,
}).extend({
  fittingDate: z.coerce.date(),
  purchaseDate: z.coerce.date().optional(),
  newBatteryNo: z.string().optional(),
  oldBatteryNo: z.string().optional(),
}).refine(
  (data) => data.newBatteryNo || data.oldBatteryNo,
  {
    message: "At least one battery number (new or old) is required",
    path: ["newBatteryNo"],
  }
);

export const insertMaintenanceSchema = createInsertSchema(maintenance).omit({
  id: true,
  createdAt: true,
}).extend({
  maintenanceDate: z.coerce.date(),
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Price must be a valid number with up to 2 decimal places").optional().or(z.literal("")),
  notes: z.string().optional(),
});

export const insertMaintenancePartSchema = createInsertSchema(maintenanceParts).omit({
  id: true,
  createdAt: true,
}).extend({
  price: z.string().regex(/^\d+(\.\d{1,2})?$/, "Price must be a valid number with up to 2 decimal places").optional().or(z.literal("")),
});

export const insertMaintenanceWithPartsSchema = insertMaintenanceSchema.extend({
  additionalParts: z.array(insertMaintenancePartSchema.omit({ maintenanceId: true })).default([]),
});

export const insertSiteSchema = createInsertSchema(sites).omit({
  id: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  name: z.string().min(1, "Name is required").max(120, "Name must be 120 characters or less"),
  code: z.string().min(3, "Code must be at least 3 characters").max(20, "Code must be 20 characters or less").regex(/^[A-Z0-9-_]+$/, "Code must be uppercase letters, numbers, hyphens, or underscores"),
  address: z.string().max(255, "Address must be 255 characters or less").optional().nullable(),
});

export const updateSiteSchema = insertSiteSchema.partial();

export const siteCreateInputSchema = insertSiteSchema.extend({
  ownerId: z.string(),
});

export const insertUserSiteSchema = createInsertSchema(userSites).omit({
  id: true,
  createdAt: true,
});

// AI Maintenance System Tables
export const errorEvents = pgTable(
  "error_events",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    errorType: text("error_type").notNull(), // 'server', 'database', 'frontend', 'websocket'
    severity: text("severity").notNull(), // 'critical', 'warning', 'info'
    message: text("message").notNull(),
    stackTrace: text("stack_trace"),
    context: jsonb("context"), // Additional error context (request, user, etc.)
    status: text("status").notNull().default("pending"), // 'pending', 'analyzed', 'fixed', 'ignored'
    isCritical: boolean("is_critical").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("IDX_error_events_created_at").on(table.createdAt),
    index("IDX_error_events_status").on(table.status),
    index("IDX_error_events_severity").on(table.severity),
  ]
);

export const aiAnalyses = pgTable(
  "ai_analyses",
  {
    id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
    errorEventId: varchar("error_event_id").references(() => errorEvents.id, { onDelete: "cascade" }),
    analysisType: text("analysis_type").notNull(), // 'auto-fix', 'suggestion'
    rootCause: text("root_cause"),
    suggestedFix: text("suggested_fix").notNull(),
    confidence: numeric("confidence", { precision: 5, scale: 2 }), // 0-100
    appliedAt: timestamp("applied_at"),
    status: text("status").notNull().default("pending"), // 'pending', 'applied', 'rejected', 'failed'
    failureReason: text("failure_reason"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => [
    index("IDX_ai_analyses_error_event").on(table.errorEventId),
    index("IDX_ai_analyses_created_at").on(table.createdAt),
  ]
);

export const insertErrorEventSchema = createInsertSchema(errorEvents).omit({
  id: true,
  createdAt: true,
});

export const insertAiAnalysisSchema = createInsertSchema(aiAnalyses).omit({
  id: true,
  createdAt: true,
});

export type InsertVehicle = z.infer<typeof insertVehicleSchema>;
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertServiceRecord = z.infer<typeof insertServiceRecordSchema>;
export type ServiceRecord = typeof serviceRecords.$inferSelect;
export type InsertServiceHistory = z.infer<typeof insertServiceHistorySchema>;
export type ServiceHistory = typeof serviceHistory.$inferSelect;
export type InsertCloudIntegration = z.infer<typeof insertCloudIntegrationSchema>;
export type UpdateCloudIntegration = z.infer<typeof updateCloudIntegrationSchema>;
export type CloudIntegration = typeof cloudIntegrations.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type CategoryServiceSchedule = typeof categoryServiceSchedules.$inferSelect;
export type InsertCategoryServiceSchedule = z.infer<typeof insertCategoryServiceScheduleSchema>;
export type UpdateServiceRecord = z.infer<typeof updateServiceRecordSchema>;
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Tyre = typeof tyres.$inferSelect;
export type InsertTyre = z.infer<typeof insertTyreSchema>;
export type Battery = typeof batteries.$inferSelect;
export type InsertBattery = z.infer<typeof insertBatterySchema>;
export type Maintenance = typeof maintenance.$inferSelect;
export type InsertMaintenance = z.infer<typeof insertMaintenanceSchema>;
export type InsertMaintenanceWithParts = z.infer<typeof insertMaintenanceWithPartsSchema>;
export type MaintenancePart = typeof maintenanceParts.$inferSelect;
export type InsertMaintenancePart = z.infer<typeof insertMaintenancePartSchema>;
export type Site = typeof sites.$inferSelect;
export type InsertSite = z.infer<typeof insertSiteSchema>;
export type SiteCreateInput = z.infer<typeof siteCreateInputSchema>;
export type UserSite = typeof userSites.$inferSelect;
export type InsertUserSite = z.infer<typeof insertUserSiteSchema>;
export type ErrorEvent = typeof errorEvents.$inferSelect;
export type InsertErrorEvent = z.infer<typeof insertErrorEventSchema>;
export type AiAnalysis = typeof aiAnalyses.$inferSelect;
export type InsertAiAnalysis = z.infer<typeof insertAiAnalysisSchema>;
