import { 
  type Vehicle, 
  type InsertVehicle,
  type ServiceRecord,
  type InsertServiceRecord,
  type ServiceHistory,
  type InsertServiceHistory,
  type CloudIntegration,
  type InsertCloudIntegration,
  type UpdateCloudIntegration,
  type Category,
  type InsertCategory,
  type CategoryServiceSchedule,
  type InsertCategoryServiceSchedule,
  type UpdateServiceRecord,
  type User,
  type UpsertUser,
  type Tyre,
  type InsertTyre,
  type Battery,
  type InsertBattery,
  type Maintenance,
  type InsertMaintenance,
  type MaintenancePart,
  type InsertMaintenancePart,
  type Site,
  type InsertSite,
  type SiteCreateInput,
  type UserSite,
  type InsertUserSite,
  type SiteScope,
  type SiteAccessContext,
  type ErrorEvent,
  type InsertErrorEvent,
  type AiAnalysis,
  type InsertAiAnalysis,
  vehicles,
  serviceRecords,
  serviceHistory,
  cloudIntegrations,
  categories,
  categoryServiceSchedules,
  users,
  sites,
  userSites,
  tyres,
  batteries,
  maintenance,
  maintenanceParts,
  errorEvents,
  aiAnalyses
} from "@shared/schema";
import { db } from "./db";
import { eq, and, inArray, desc, sql, type SQL, type AnyColumn } from "drizzle-orm";
import type { PgSelect, PgUpdate, PgDelete } from "drizzle-orm/pg-core";

export interface IStorage {
  // Site operations
  listSites(context: SiteAccessContext & { includeInactive?: boolean }): Promise<Site[]>;
  getSite(id: string, context: SiteAccessContext): Promise<Site | undefined>;
  getSitesForUser(userId: string): Promise<Site[]>;
  getSiteById(id: string): Promise<Site | undefined>;
  createSite(site: SiteCreateInput, context: SiteAccessContext): Promise<Site>;
  createUserSite(data: InsertUserSite): Promise<UserSite>;
  updateSite(id: string, data: Partial<InsertSite>, context: SiteAccessContext): Promise<Site | undefined>;
  deleteSite(id: string, context: SiteAccessContext): Promise<boolean>;
  
  // User-Site membership operations
  getUserSites(userId: string, context: SiteAccessContext): Promise<UserSite[]>;
  getSiteUsers(siteId: string, context: SiteAccessContext): Promise<User[]>;
  addUserToSite(userId: string, siteId: string, context: SiteAccessContext): Promise<UserSite>;
  removeUserFromSite(userId: string, siteId: string, context: SiteAccessContext): Promise<boolean>;

  // Vehicle operations
  getAllVehicles(scope: SiteScope): Promise<Vehicle[]>;
  getVehicle(id: string, context: SiteAccessContext): Promise<Vehicle | undefined>;
  getVehicleByVehicleId(vehicleId: string, context: SiteAccessContext): Promise<Vehicle | undefined>;
  createVehicle(vehicle: InsertVehicle, context: SiteAccessContext): Promise<Vehicle>;
  createManyVehicles(vehicles: InsertVehicle[], context: SiteAccessContext): Promise<{ created: Vehicle[]; errors: Array<{ row: number; vehicleId: string; error: string }> }>;
  updateVehicleHours(id: string, currentHours: number, context: SiteAccessContext): Promise<Vehicle | undefined>;
  deleteVehicle(id: string, context: SiteAccessContext): Promise<boolean>;
  
  // Service record operations
  getAllServiceRecords(scope: SiteScope): Promise<ServiceRecord[]>;
  getServiceRecordsByVehicle(vehicleId: string, context: SiteAccessContext): Promise<ServiceRecord[]>;
  createServiceRecord(record: InsertServiceRecord, context: SiteAccessContext): Promise<ServiceRecord>;
  updateServiceRecord(id: string, data: UpdateServiceRecord, context: SiteAccessContext): Promise<ServiceRecord | undefined>;
  
  // Service history operations
  getServiceHistory(vehicleId: string, scope: SiteScope): Promise<ServiceHistory[]>;
  createServiceHistory(history: InsertServiceHistory, context: SiteAccessContext): Promise<ServiceHistory>;
  
  // Cloud integration operations
  getAllCloudIntegrations(): Promise<CloudIntegration[]>;
  getCloudIntegration(provider: string): Promise<CloudIntegration | undefined>;
  createCloudIntegration(integration: InsertCloudIntegration): Promise<CloudIntegration>;
  updateCloudIntegration(provider: string, data: UpdateCloudIntegration): Promise<CloudIntegration | undefined>;
  deleteCloudIntegration(provider: string): Promise<boolean>;
  
  // Category operations
  getAllCategories(): Promise<Category[]>;
  getCategory(name: string): Promise<Category | undefined>;
  createCategory(category: InsertCategory): Promise<Category>;
  deleteCategory(id: string): Promise<boolean>;
  
  // Category service schedule operations
  getCategoryServiceSchedules(categoryName: string): Promise<CategoryServiceSchedule[]>;
  createCategoryServiceSchedule(schedule: InsertCategoryServiceSchedule): Promise<CategoryServiceSchedule>;
  updateCategoryServiceSchedule(id: string, schedule: Partial<InsertCategoryServiceSchedule>): Promise<CategoryServiceSchedule | undefined>;
  deleteCategoryServiceSchedule(id: string): Promise<boolean>;
  deleteCategoryServiceSchedules(categoryName: string): Promise<boolean>;
  
  // User operations
  getAllUsers(): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Tyre operations
  getAllTyres(scope: SiteScope): Promise<Tyre[]>;
  getTyre(id: string, context: SiteAccessContext): Promise<Tyre | undefined>;
  createTyre(tyre: InsertTyre, context: SiteAccessContext): Promise<Tyre>;
  deleteTyre(id: string, context: SiteAccessContext): Promise<boolean>;
  getTyreStats(scope: SiteScope): Promise<{ recent: number; medium: number; old: number }>;
  
  // Tyre analytics operations
  getTyreTimeSeries(days: number, scope: SiteScope): Promise<Array<{
    date: string;
    count: number;
  }>>;
  getTyreCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>>;
  getTyreInsights(scope: SiteScope): Promise<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newTyreNo: string; fittingDate: Date; daysAgo: number }>;
  }>;
  
  // Battery operations
  getAllBatteries(scope: SiteScope): Promise<Battery[]>;
  getBattery(id: string, context: SiteAccessContext): Promise<Battery | undefined>;
  createBattery(battery: InsertBattery, context: SiteAccessContext): Promise<Battery>;
  deleteBattery(id: string, context: SiteAccessContext): Promise<boolean>;
  getBatteryStats(scope: SiteScope): Promise<{ recent: number; medium: number; old: number }>;
  
  // Battery analytics operations
  getBatteryTimeSeries(days: number, scope: SiteScope): Promise<Array<{
    date: string;
    count: number;
  }>>;
  getBatteryCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>>;
  getBatteryInsights(scope: SiteScope): Promise<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newBatteryNo: string; fittingDate: Date; daysAgo: number }>;
  }>;
  
  // Maintenance operations
  getAllMaintenance(scope: SiteScope): Promise<Maintenance[]>;
  getMaintenance(id: string, scope: SiteScope): Promise<Maintenance | undefined>;
  getMaintenanceByVehicleId(vehicleId: string, scope: SiteScope): Promise<Maintenance[]>;
  createMaintenance(record: InsertMaintenance, context: SiteAccessContext): Promise<Maintenance>;
  createMaintenanceWithParts(mainData: InsertMaintenance, additionalParts: Array<Omit<InsertMaintenancePart, 'maintenanceId'>>, context: SiteAccessContext): Promise<{ maintenance: Maintenance; parts: MaintenancePart[] }>;
  updateMaintenance(id: string, record: Partial<InsertMaintenance>, context: SiteAccessContext): Promise<Maintenance | undefined>;
  deleteMaintenance(id: string, context: SiteAccessContext): Promise<boolean>;
  getMaintenanceCostSummary(vehicleId: string | undefined, scope: SiteScope): Promise<{
    totalCost: number;
    averageCostPerVehicle: number;
    vehicleCount: number;
    recordCount: number;
    costsByVehicle: Array<{
      vehicleId: string;
      category: string;
      totalCost: number;
      recordCount: number;
      lastMaintenanceDate: Date | null;
      currentHours: number;
    }>;
  }>;
  getVehicleMaintenanceBreakdown(vehicleId: string, scope: SiteScope): Promise<Array<{
    id: string;
    partName: string;
    price: number;
    mechanicName: string;
    maintenanceDate: Date;
    notes: string | null;
  }>>;
  
  // Maintenance parts operations
  getMaintenanceParts(maintenanceId: string, scope: SiteScope): Promise<MaintenancePart[]>;
  getMaintenancePart(id: string, scope: SiteScope): Promise<MaintenancePart | undefined>;
  createMaintenancePart(part: InsertMaintenancePart, context: SiteAccessContext): Promise<MaintenancePart>;
  deleteMaintenancePart(id: string, context: SiteAccessContext): Promise<boolean>;
  
  // Maintenance analytics operations
  getMaintenanceTimeSeries(days: number, scope: SiteScope): Promise<Array<{
    date: string;
    cost: number;
  }>>;
  getMaintenanceCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalCost: number;
    recordCount: number;
    vehicleCount: number;
  }>>;
  getMaintenanceMechanicStats(scope: SiteScope): Promise<Array<{
    mechanicName: string;
    totalCost: number;
    recordCount: number;
    avgCostPerRecord: number;
  }>>;
  getMaintenanceInsights(scope: SiteScope): Promise<{
    topCostVehicles: Array<{ vehicleId: string; category: string; totalCost: number; recordCount: number }>;
    topCostCategories: Array<{ category: string; totalCost: number; vehicleCount: number }>;
    recentHighCostRecords: Array<{ vehicleId: string; partName: string; cost: number; date: Date; daysAgo: number }>;
  }>;
  
  // AI Maintenance operations
  createErrorEvent(event: InsertErrorEvent): Promise<ErrorEvent>;
  getErrorEvents(limit?: number): Promise<ErrorEvent[]>;
  getErrorEventById(id: string): Promise<ErrorEvent | null>;
  updateErrorEventStatus(id: string, status: string): Promise<void>;
  createAiAnalysis(analysis: InsertAiAnalysis): Promise<AiAnalysis>;
  getAiAnalysesByErrorId(errorEventId: string): Promise<AiAnalysis[]>;
  getAllAiAnalyses(limit?: number): Promise<AiAnalysis[]>;
  updateAiAnalysisStatus(id: string, status: string, appliedAt?: Date, failureReason?: string): Promise<void>;
  getErrorEventsWithAnalyses(limit?: number): Promise<Array<ErrorEvent & { analyses: AiAnalysis[] }>>;
}

export class DatabaseStorage implements IStorage {
  private buildSiteFilter(table: { siteId: AnyColumn }, scope: SiteScope): SQL | undefined {
    if (scope.includeAll) {
      return undefined;
    }
    if (scope.siteId) {
      return eq(table.siteId, scope.siteId);
    }
    throw new Error("Site scope must specify either siteId or includeAll");
  }

  private assertSiteAccess(context: SiteAccessContext, targetSiteId?: string): void {
    if (context.role === "owner") {
      return;
    }
    if (targetSiteId && !context.allowedSiteIds.includes(targetSiteId)) {
      throw new Error("Access denied: User does not have permission for this site");
    }
  }

  async listSites(context: SiteAccessContext & { includeInactive?: boolean }): Promise<Site[]> {
    if (context.role === "owner") {
      return await db.select().from(sites).orderBy(sites.name);
    }
    return await db.select().from(sites)
      .where(inArray(sites.id, context.allowedSiteIds))
      .orderBy(sites.name);
  }

  async getSite(id: string, context: SiteAccessContext): Promise<Site | undefined> {
    this.assertSiteAccess(context, id);
    const result = await db.select().from(sites).where(eq(sites.id, id));
    return result[0];
  }

  async getSitesForUser(userId: string): Promise<Site[]> {
    const userSiteRecords = await db.select({ siteId: userSites.siteId })
      .from(userSites)
      .where(eq(userSites.userId, userId));
    
    if (userSiteRecords.length === 0) {
      return [];
    }
    
    const siteIds = userSiteRecords.map(r => r.siteId);
    return await db.select().from(sites)
      .where(inArray(sites.id, siteIds))
      .orderBy(sites.name);
  }

  async getSiteById(id: string): Promise<Site | undefined> {
    const result = await db.select().from(sites)
      .where(eq(sites.id, id))
      .limit(1);
    return result[0];
  }

  async createSite(site: SiteCreateInput, context: SiteAccessContext): Promise<Site> {
    if (context.role !== "owner") {
      throw new Error("Only owners can create sites");
    }
    const result = await db.insert(sites).values(site).returning();
    return result[0];
  }

  async updateSite(id: string, data: Partial<InsertSite>, context: SiteAccessContext): Promise<Site | undefined> {
    if (context.role !== "owner") {
      throw new Error("Only owners can update sites");
    }
    const result = await db.update(sites)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(sites.id, id))
      .returning();
    return result[0];
  }

  async deleteSite(id: string, context: SiteAccessContext): Promise<boolean> {
    if (context.role !== "owner") {
      throw new Error("Only owners can delete sites");
    }
    const result = await db.delete(sites).where(eq(sites.id, id)).returning();
    return result.length > 0;
  }

  async getUserSites(userId: string, context: SiteAccessContext): Promise<UserSite[]> {
    if (context.role !== "owner" && context.userId !== userId) {
      throw new Error("Access denied: Cannot view other users' site assignments");
    }
    return await db.select().from(userSites).where(eq(userSites.userId, userId));
  }

  async getSiteUsers(siteId: string, context: SiteAccessContext): Promise<User[]> {
    this.assertSiteAccess(context, siteId);
    const userSiteRecords = await db.select({ userId: userSites.userId })
      .from(userSites)
      .where(eq(userSites.siteId, siteId));
    
    if (userSiteRecords.length === 0) {
      return [];
    }
    
    const userIds = userSiteRecords.map(r => r.userId);
    return await db.select().from(users).where(inArray(users.id, userIds));
  }

  async createUserSite(data: InsertUserSite): Promise<UserSite> {
    const result = await db.insert(userSites).values(data).returning();
    return result[0];
  }

  async addUserToSite(userId: string, siteId: string, context: SiteAccessContext): Promise<UserSite> {
    if (context.role !== "owner") {
      throw new Error("Only owners can assign users to sites");
    }
    const result = await db.insert(userSites).values({ userId, siteId }).returning();
    return result[0];
  }

  async removeUserFromSite(userId: string, siteId: string, context: SiteAccessContext): Promise<boolean> {
    if (context.role !== "owner") {
      throw new Error("Only owners can remove users from sites");
    }
    const result = await db.delete(userSites)
      .where(and(eq(userSites.userId, userId), eq(userSites.siteId, siteId)))
      .returning();
    return result.length > 0;
  }

  async getAllVehicles(scope: SiteScope): Promise<Vehicle[]> {
    const siteFilter = this.buildSiteFilter(vehicles, scope);
    if (siteFilter) {
      return await db.select().from(vehicles).where(siteFilter);
    }
    return await db.select().from(vehicles);
  }

  async getVehicle(id: string, context: SiteAccessContext): Promise<Vehicle | undefined> {
    const result = await db.select().from(vehicles).where(eq(vehicles.id, id));
    const vehicle = result[0];
    if (vehicle && vehicle.siteId) {
      this.assertSiteAccess(context, vehicle.siteId);
    }
    return vehicle;
  }

  async getVehicleByVehicleId(vehicleId: string, context: SiteAccessContext): Promise<Vehicle | undefined> {
    const result = await db.select().from(vehicles).where(eq(vehicles.vehicleId, vehicleId));
    const vehicle = result[0];
    if (vehicle && vehicle.siteId) {
      this.assertSiteAccess(context, vehicle.siteId);
    }
    return vehicle;
  }

  async createVehicle(vehicle: InsertVehicle, context: SiteAccessContext): Promise<Vehicle> {
    const siteId = vehicle.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(vehicles).values({ ...vehicle, siteId }).returning();
    return result[0];
  }

  async updateVehicleHours(id: string, currentHours: number, context: SiteAccessContext): Promise<Vehicle | undefined> {
    const vehicle = await this.getVehicle(id, context);
    if (!vehicle) return undefined;
    
    const result = await db
      .update(vehicles)
      .set({ currentHours })
      .where(eq(vehicles.id, id))
      .returning();
    return result[0];
  }

  async createManyVehicles(vehiclesToCreate: InsertVehicle[], context: SiteAccessContext): Promise<{ created: Vehicle[]; errors: Array<{ row: number; vehicleId: string; error: string }> }> {
    const created: Vehicle[] = [];
    const errors: Array<{ row: number; vehicleId: string; error: string }> = [];
    const siteId = context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);

    for (let i = 0; i < vehiclesToCreate.length; i++) {
      const vehicle = vehiclesToCreate[i];
      try {
        const existingVehicles = await db.select().from(vehicles).where(eq(vehicles.vehicleId, vehicle.vehicleId));
        if (existingVehicles.length > 0) {
          errors.push({
            row: i + 1,
            vehicleId: vehicle.vehicleId,
            error: "Vehicle ID already exists"
          });
          continue;
        }

        const result = await db.insert(vehicles).values({ ...vehicle, siteId }).returning();
        created.push(result[0]);
      } catch (error) {
        errors.push({
          row: i + 1,
          vehicleId: vehicle.vehicleId,
          error: error instanceof Error ? error.message : "Unknown error"
        });
      }
    }

    return { created, errors };
  }

  async deleteVehicle(id: string, context: SiteAccessContext): Promise<boolean> {
    const vehicle = await this.getVehicle(id, context);
    if (!vehicle) return false;
    
    const result = await db.delete(vehicles).where(eq(vehicles.id, id)).returning();
    return result.length > 0;
  }

  async getAllServiceRecords(scope: SiteScope): Promise<ServiceRecord[]> {
    const siteFilter = this.buildSiteFilter(serviceRecords, scope);
    if (siteFilter) {
      return await db.select().from(serviceRecords).where(siteFilter);
    }
    return await db.select().from(serviceRecords);
  }

  async getServiceRecordsByVehicle(vehicleId: string, context: SiteAccessContext): Promise<ServiceRecord[]> {
    return await db.select().from(serviceRecords).where(eq(serviceRecords.vehicleId, vehicleId));
  }

  async createServiceRecord(record: InsertServiceRecord, context: SiteAccessContext): Promise<ServiceRecord> {
    const siteId = record.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(serviceRecords).values({ ...record, siteId }).returning();
    return result[0];
  }

  async updateServiceRecord(id: string, data: UpdateServiceRecord, context: SiteAccessContext): Promise<ServiceRecord | undefined> {
    console.log(`[Storage] Updating service record ${id} with data:`, data);
    
    const currentRecord = await db
      .select()
      .from(serviceRecords)
      .where(eq(serviceRecords.id, id))
      .limit(1);
    
    console.log(`[Storage] Current record:`, currentRecord[0]);
    
    if (currentRecord.length > 0 && currentRecord[0]) {
      const record = currentRecord[0];
      const shouldCreateHistory = record.lastServiceHours > 0 || record.lastServiceDate;
      console.log(`[Storage] Should create history: ${shouldCreateHistory} (hours: ${record.lastServiceHours}, date: ${record.lastServiceDate})`);
      
      if (shouldCreateHistory) {
        console.log(`[Storage] Creating history entry for service type: ${record.serviceType}`);
        try {
          const historyEntry = await this.createServiceHistory({
            vehicleId: record.vehicleId,
            serviceType: record.serviceType,
            serviceHours: record.lastServiceHours,
            serviceDate: record.lastServiceDate,
            interval: record.interval,
            siteId: record.siteId,
          }, context);
          console.log(`[Storage] History entry created:`, historyEntry.id);
        } catch (error) {
          console.error(`[Storage] Error creating history:`, error);
          throw error;
        }
      }
    }
    
    const result = await db
      .update(serviceRecords)
      .set(data)
      .where(eq(serviceRecords.id, id))
      .returning();
    console.log(`[Storage] Service record updated:`, result[0]);
    return result[0];
  }

  async getServiceHistory(vehicleId: string, scope: SiteScope): Promise<ServiceHistory[]> {
    const siteFilter = this.buildSiteFilter(serviceHistory, scope);
    const conditions = [eq(serviceHistory.vehicleId, vehicleId)];
    if (siteFilter) {
      conditions.push(siteFilter);
    }
    return await db
      .select()
      .from(serviceHistory)
      .where(and(...conditions))
      .orderBy(desc(serviceHistory.createdAt));
  }

  async createServiceHistory(history: InsertServiceHistory, context: SiteAccessContext): Promise<ServiceHistory> {
    const siteId = history.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(serviceHistory).values({ ...history, siteId }).returning();
    return result[0];
  }

  async getAllCloudIntegrations(): Promise<CloudIntegration[]> {
    return await db.select().from(cloudIntegrations);
  }

  async getCloudIntegration(provider: string): Promise<CloudIntegration | undefined> {
    const result = await db.select().from(cloudIntegrations).where(eq(cloudIntegrations.provider, provider));
    return result[0];
  }

  async createCloudIntegration(integration: InsertCloudIntegration): Promise<CloudIntegration> {
    const result = await db.insert(cloudIntegrations).values(integration).returning();
    return result[0];
  }

  async updateCloudIntegration(provider: string, data: UpdateCloudIntegration): Promise<CloudIntegration | undefined> {
    const result = await db
      .update(cloudIntegrations)
      .set(data)
      .where(eq(cloudIntegrations.provider, provider))
      .returning();
    return result[0];
  }

  async deleteCloudIntegration(provider: string): Promise<boolean> {
    const result = await db.delete(cloudIntegrations).where(eq(cloudIntegrations.provider, provider)).returning();
    return result.length > 0;
  }

  async getAllCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async getCategory(name: string): Promise<Category | undefined> {
    const result = await db.select().from(categories).where(eq(categories.name, name));
    return result[0];
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const result = await db.insert(categories).values(category).returning();
    return result[0];
  }

  async deleteCategory(id: string): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id)).returning();
    return result.length > 0;
  }

  async getCategoryServiceSchedules(categoryName: string): Promise<CategoryServiceSchedule[]> {
    return await db.select().from(categoryServiceSchedules).where(eq(categoryServiceSchedules.categoryName, categoryName));
  }

  async createCategoryServiceSchedule(schedule: InsertCategoryServiceSchedule): Promise<CategoryServiceSchedule> {
    const result = await db.insert(categoryServiceSchedules).values(schedule).returning();
    return result[0];
  }

  async updateCategoryServiceSchedule(id: string, schedule: Partial<InsertCategoryServiceSchedule>): Promise<CategoryServiceSchedule | undefined> {
    const result = await db.update(categoryServiceSchedules)
      .set(schedule)
      .where(eq(categoryServiceSchedules.id, id))
      .returning();
    return result[0] || undefined;
  }

  async deleteCategoryServiceSchedule(id: string): Promise<boolean> {
    const result = await db.delete(categoryServiceSchedules).where(eq(categoryServiceSchedules.id, id)).returning();
    return result.length > 0;
  }

  async deleteCategoryServiceSchedules(categoryName: string): Promise<boolean> {
    const result = await db.delete(categoryServiceSchedules).where(eq(categoryServiceSchedules.categoryName, categoryName)).returning();
    return result.length > 0;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.email,
        set: {
          firstName: userData.firstName,
          lastName: userData.lastName,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async getAllTyres(scope: SiteScope): Promise<Tyre[]> {
    const siteFilter = this.buildSiteFilter(tyres, scope);
    return siteFilter ? await db.select().from(tyres).where(siteFilter) : await db.select().from(tyres);
  }

  async getTyre(id: string, context: SiteAccessContext): Promise<Tyre | undefined> {
    const result = await db.select().from(tyres).where(eq(tyres.id, id));
    const tyre = result[0];
    if (tyre && tyre.siteId) {
      this.assertSiteAccess(context, tyre.siteId);
    }
    return tyre;
  }

  async createTyre(tyre: InsertTyre, context: SiteAccessContext): Promise<Tyre> {
    const siteId = tyre.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(tyres).values({ ...tyre, siteId }).returning();
    return result[0];
  }

  async deleteTyre(id: string, context: SiteAccessContext): Promise<boolean> {
    const tyre = await this.getTyre(id, context);
    if (!tyre) return false;
    const result = await db.delete(tyres).where(eq(tyres.id, id)).returning();
    return result.length > 0;
  }

  async getTyreStats(scope: SiteScope): Promise<{ recent: number; medium: number; old: number }> {
    const siteFilter = this.buildSiteFilter(tyres, scope);
    const query = db.select({
      recent: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '1 month')`,
      medium: sql<number>`COUNT(*) FILTER (WHERE fitting_date > NOW() - INTERVAL '6 months' AND fitting_date < NOW() - INTERVAL '1 month')`,
      old: sql<number>`COUNT(*) FILTER (WHERE fitting_date <= NOW() - INTERVAL '6 months')`,
    }).from(tyres);
    
    const result = siteFilter ? await query.where(siteFilter) : await query;
    
    return {
      recent: Number(result[0]?.recent || 0),
      medium: Number(result[0]?.medium || 0),
      old: Number(result[0]?.old || 0),
    };
  }

  async getTyreTimeSeries(days: number, scope: SiteScope): Promise<Array<{ date: string; count: number }>> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const siteFilter = this.buildSiteFilter(tyres, scope);

    const recordsQuery = db
      .select({
        fittingDate: tyres.fittingDate,
      })
      .from(tyres)
      .where(sql`${tyres.fittingDate} >= ${cutoffDate}`)
      .$dynamic();
    
    const records = siteFilter 
      ? await recordsQuery.where(and(sql`${tyres.fittingDate} >= ${cutoffDate}`, siteFilter))
      : await recordsQuery;

    const countByDate = new Map<string, number>();

    for (const record of records) {
      const dateStr = record.fittingDate.toISOString().split('T')[0];
      countByDate.set(dateStr, (countByDate.get(dateStr) || 0) + 1);
    }

    const result = Array.from(countByDate.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  async getTyreCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>> {
    const siteFilter = this.buildSiteFilter(tyres, scope);
    const query = db
      .select({
        category: tyres.category,
        totalReplacements: sql<number>`COUNT(*)`,
        recentReplacements: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '30 days')`,
        vehicleCount: sql<number>`COUNT(DISTINCT vehicle_id)`,
      })
      .from(tyres)
      .groupBy(tyres.category)
      .$dynamic();

    const result = siteFilter ? await query.where(siteFilter) : await query;

    return result.map(r => ({
      category: r.category,
      totalReplacements: Number(r.totalReplacements),
      recentReplacements: Number(r.recentReplacements),
      vehicleCount: Number(r.vehicleCount),
    }));
  }

  async getTyreInsights(scope: SiteScope): Promise<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newTyreNo: string; fittingDate: Date; daysAgo: number }>;
  }> {
    const siteFilter = this.buildSiteFilter(tyres, scope);

    const topVehiclesQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalReplacements: sql<number>`COUNT(${tyres.id})`,
      })
      .from(tyres)
      .leftJoin(vehicles, eq(tyres.vehicleId, vehicles.id))
      .groupBy(vehicles.vehicleId, vehicles.category)
      .orderBy(desc(sql<number>`COUNT(${tyres.id})`))
      .limit(10)
      .$dynamic();

    const topVehicles = siteFilter 
      ? await topVehiclesQuery.where(siteFilter)
      : await topVehiclesQuery;

    const topCategoriesQuery = db
      .select({
        category: tyres.category,
        totalReplacements: sql<number>`COUNT(*)`,
        vehicleCount: sql<number>`COUNT(DISTINCT vehicle_id)`,
      })
      .from(tyres)
      .groupBy(tyres.category)
      .orderBy(desc(sql<number>`COUNT(*)`))
      .limit(5)
      .$dynamic();

    const topCategories = siteFilter 
      ? await topCategoriesQuery.where(siteFilter)
      : await topCategoriesQuery;

    const recentQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        newTyreNo: tyres.newTyreNo,
        fittingDate: tyres.fittingDate,
        daysAgo: sql<number>`EXTRACT(DAY FROM NOW() - ${tyres.fittingDate})`,
      })
      .from(tyres)
      .leftJoin(vehicles, eq(tyres.vehicleId, vehicles.id))
      .orderBy(desc(tyres.fittingDate))
      .limit(10)
      .$dynamic();

    const recentReplacements = siteFilter 
      ? await recentQuery.where(siteFilter)
      : await recentQuery;

    return {
      topReplacementVehicles: topVehicles.map(v => ({
        vehicleId: v.vehicleId || '',
        category: v.category || '',
        totalReplacements: Number(v.totalReplacements),
      })),
      topReplacementCategories: topCategories.map(c => ({
        category: c.category,
        totalReplacements: Number(c.totalReplacements),
        vehicleCount: Number(c.vehicleCount),
      })),
      recentReplacements: recentReplacements.map(r => ({
        vehicleId: r.vehicleId || '',
        newTyreNo: r.newTyreNo || '',
        fittingDate: r.fittingDate,
        daysAgo: Number(r.daysAgo),
      })),
    };
  }

  async getAllBatteries(scope: SiteScope): Promise<Battery[]> {
    const siteFilter = this.buildSiteFilter(batteries, scope);
    return siteFilter ? await db.select().from(batteries).where(siteFilter) : await db.select().from(batteries);
  }

  async getBattery(id: string, context: SiteAccessContext): Promise<Battery | undefined> {
    const result = await db.select().from(batteries).where(eq(batteries.id, id));
    const battery = result[0];
    if (battery && battery.siteId) {
      this.assertSiteAccess(context, battery.siteId);
    }
    return battery;
  }

  async createBattery(battery: InsertBattery, context: SiteAccessContext): Promise<Battery> {
    const siteId = battery.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(batteries).values({ ...battery, siteId }).returning();
    return result[0];
  }

  async deleteBattery(id: string, context: SiteAccessContext): Promise<boolean> {
    const battery = await this.getBattery(id, context);
    if (!battery) return false;
    const result = await db.delete(batteries).where(eq(batteries.id, id)).returning();
    return result.length > 0;
  }

  async getBatteryStats(scope: SiteScope): Promise<{ recent: number; medium: number; old: number }> {
    const siteFilter = this.buildSiteFilter(batteries, scope);
    const query = db.select({
      recent: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '1 month')`,
      medium: sql<number>`COUNT(*) FILTER (WHERE fitting_date > NOW() - INTERVAL '6 months' AND fitting_date < NOW() - INTERVAL '1 month')`,
      old: sql<number>`COUNT(*) FILTER (WHERE fitting_date <= NOW() - INTERVAL '6 months')`,
    }).from(batteries);
    
    const result = siteFilter ? await query.where(siteFilter) : await query;
    
    return {
      recent: Number(result[0]?.recent || 0),
      medium: Number(result[0]?.medium || 0),
      old: Number(result[0]?.old || 0),
    };
  }

  async getBatteryTimeSeries(days: number, scope: SiteScope): Promise<Array<{ date: string; count: number }>> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const siteFilter = this.buildSiteFilter(batteries, scope);

    const recordsQuery = db
      .select({
        fittingDate: batteries.fittingDate,
      })
      .from(batteries)
      .where(sql`${batteries.fittingDate} >= ${cutoffDate}`)
      .$dynamic();
    
    const records = siteFilter 
      ? await recordsQuery.where(and(sql`${batteries.fittingDate} >= ${cutoffDate}`, siteFilter))
      : await recordsQuery;

    const countByDate = new Map<string, number>();

    for (const record of records) {
      const dateStr = record.fittingDate.toISOString().split('T')[0];
      countByDate.set(dateStr, (countByDate.get(dateStr) || 0) + 1);
    }

    const result = Array.from(countByDate.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  async getBatteryCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalReplacements: number;
    recentReplacements: number;
    vehicleCount: number;
  }>> {
    const siteFilter = this.buildSiteFilter(batteries, scope);
    const query = db
      .select({
        category: batteries.category,
        totalReplacements: sql<number>`COUNT(*)`,
        recentReplacements: sql<number>`COUNT(*) FILTER (WHERE fitting_date >= NOW() - INTERVAL '30 days')`,
        vehicleCount: sql<number>`COUNT(DISTINCT vehicle_id)`,
      })
      .from(batteries)
      .groupBy(batteries.category)
      .$dynamic();

    const result = siteFilter ? await query.where(siteFilter) : await query;

    return result.map(r => ({
      category: r.category,
      totalReplacements: Number(r.totalReplacements),
      recentReplacements: Number(r.recentReplacements),
      vehicleCount: Number(r.vehicleCount),
    }));
  }

  async getBatteryInsights(scope: SiteScope): Promise<{
    topReplacementVehicles: Array<{ vehicleId: string; category: string; totalReplacements: number }>;
    topReplacementCategories: Array<{ category: string; totalReplacements: number; vehicleCount: number }>;
    recentReplacements: Array<{ vehicleId: string; newBatteryNo: string; fittingDate: Date; daysAgo: number }>;
  }> {
    const siteFilter = this.buildSiteFilter(batteries, scope);

    const topVehiclesQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalReplacements: sql<number>`COUNT(${batteries.id})`,
      })
      .from(batteries)
      .leftJoin(vehicles, eq(batteries.vehicleId, vehicles.id))
      .groupBy(vehicles.vehicleId, vehicles.category)
      .orderBy(desc(sql<number>`COUNT(${batteries.id})`))
      .limit(10)
      .$dynamic();

    const topVehicles = siteFilter 
      ? await topVehiclesQuery.where(siteFilter)
      : await topVehiclesQuery;

    const topCategoriesQuery = db
      .select({
        category: batteries.category,
        totalReplacements: sql<number>`COUNT(*)`,
        vehicleCount: sql<number>`COUNT(DISTINCT vehicle_id)`,
      })
      .from(batteries)
      .groupBy(batteries.category)
      .orderBy(desc(sql<number>`COUNT(*)`))
      .limit(5)
      .$dynamic();

    const topCategories = siteFilter 
      ? await topCategoriesQuery.where(siteFilter)
      : await topCategoriesQuery;

    const recentQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        newBatteryNo: batteries.newBatteryNo,
        fittingDate: batteries.fittingDate,
        daysAgo: sql<number>`EXTRACT(DAY FROM NOW() - ${batteries.fittingDate})`,
      })
      .from(batteries)
      .leftJoin(vehicles, eq(batteries.vehicleId, vehicles.id))
      .orderBy(desc(batteries.fittingDate))
      .limit(10)
      .$dynamic();

    const recentReplacements = siteFilter 
      ? await recentQuery.where(siteFilter)
      : await recentQuery;

    return {
      topReplacementVehicles: topVehicles.map(v => ({
        vehicleId: v.vehicleId || '',
        category: v.category || '',
        totalReplacements: Number(v.totalReplacements),
      })),
      topReplacementCategories: topCategories.map(c => ({
        category: c.category,
        totalReplacements: Number(c.totalReplacements),
        vehicleCount: Number(c.vehicleCount),
      })),
      recentReplacements: recentReplacements.map(r => ({
        vehicleId: r.vehicleId || '',
        newBatteryNo: r.newBatteryNo || '',
        fittingDate: r.fittingDate,
        daysAgo: Number(r.daysAgo),
      })),
    };
  }

  async getAllMaintenance(scope: SiteScope): Promise<Maintenance[]> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const query = db.select().from(maintenance).orderBy(desc(maintenance.maintenanceDate));
    return siteFilter ? await query.where(siteFilter) : await query;
  }

  async getMaintenance(id: string, scope: SiteScope): Promise<Maintenance | undefined> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const conditions = [eq(maintenance.id, id)];
    if (siteFilter) {
      conditions.push(siteFilter);
    }
    const result = await db.select().from(maintenance).where(and(...conditions));
    return result[0];
  }

  async createMaintenance(record: InsertMaintenance, context: SiteAccessContext): Promise<Maintenance> {
    const siteId = record.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    const result = await db.insert(maintenance).values({ ...record, siteId }).returning();
    return result[0];
  }

  async createMaintenanceWithParts(mainData: InsertMaintenance, additionalParts: Array<Omit<InsertMaintenancePart, 'maintenanceId'>>, context: SiteAccessContext): Promise<{ maintenance: Maintenance; parts: MaintenancePart[] }> {
    const siteId = mainData.siteId || context.defaultSiteId;
    if (!siteId) {
      throw new Error("Site ID is required");
    }
    this.assertSiteAccess(context, siteId);
    
    return await db.transaction(async (tx) => {
      const maintenanceResult = await tx.insert(maintenance).values({ ...mainData, siteId }).returning();
      const maintenanceRecord = maintenanceResult[0];

      let createdParts: MaintenancePart[] = [];
      if (additionalParts && additionalParts.length > 0) {
        const partsToInsert = additionalParts.map(part => ({
          ...part,
          maintenanceId: maintenanceRecord.id,
          siteId,
        }));
        
        createdParts = await tx.insert(maintenanceParts).values(partsToInsert).returning();
      }

      return { maintenance: maintenanceRecord, parts: createdParts };
    });
  }

  async updateMaintenance(id: string, record: Partial<InsertMaintenance>, context: SiteAccessContext): Promise<Maintenance | undefined> {
    const scope = { siteId: context.defaultSiteId, includeAll: context.role === "owner" };
    const existing = await this.getMaintenance(id, scope);
    if (!existing) return undefined;
    if (existing.siteId) {
      this.assertSiteAccess(context, existing.siteId);
    }
    
    const result = await db
      .update(maintenance)
      .set(record)
      .where(eq(maintenance.id, id))
      .returning();
    return result[0];
  }

  async deleteMaintenance(id: string, context: SiteAccessContext): Promise<boolean> {
    const scope = { siteId: context.defaultSiteId, includeAll: context.role === "owner" };
    const existing = await this.getMaintenance(id, scope);
    if (!existing) return false;
    if (existing.siteId) {
      this.assertSiteAccess(context, existing.siteId);
    }
    
    const result = await db.delete(maintenance).where(eq(maintenance.id, id)).returning();
    return result.length > 0;
  }

  async getMaintenanceByVehicleId(vehicleId: string, scope: SiteScope): Promise<Maintenance[]> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const conditions = [eq(maintenance.vehicleId, vehicleId)];
    if (siteFilter) {
      conditions.push(siteFilter);
    }
    return await db
      .select()
      .from(maintenance)
      .where(and(...conditions))
      .orderBy(desc(maintenance.maintenanceDate));
  }

  async getMaintenanceCostSummary(vehicleId: string | undefined, scope: SiteScope): Promise<{
    totalCost: number;
    averageCostPerVehicle: number;
    vehicleCount: number;
    recordCount: number;
    costsByVehicle: Array<{
      vehicleId: string;
      category: string;
      totalCost: number;
      recordCount: number;
      lastMaintenanceDate: Date | null;
      currentHours: number;
    }>;
  }> {
    let query = db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}::numeric), 0)`,
        recordCount: sql<number>`COUNT(${maintenance.id})`,
        lastMaintenanceDate: sql<Date | null>`MAX(${maintenance.maintenanceDate})`,
        currentHours: vehicles.currentHours,
      })
      .from(vehicles)
      .leftJoin(maintenance, eq(vehicles.id, maintenance.vehicleId))
      .groupBy(vehicles.id, vehicles.vehicleId, vehicles.category, vehicles.currentHours)
      .orderBy(sql`SUM(${maintenance.price}::numeric) DESC NULLS LAST`)
      .$dynamic();

    const siteFilter = this.buildSiteFilter(vehicles, scope);
    if (siteFilter) {
      query = query.where(siteFilter);
    }

    if (vehicleId) {
      query = query.where(eq(vehicles.id, vehicleId));
    }

    const costsByVehicle = await query;

    const totalCost = costsByVehicle.reduce((sum, v) => sum + Number(v.totalCost), 0);
    const vehiclesWithMaintenance = costsByVehicle.filter(v => Number(v.recordCount) > 0);
    const totalRecords = costsByVehicle.reduce((sum, v) => sum + Number(v.recordCount), 0);

    return {
      totalCost: Number(totalCost.toFixed(2)),
      averageCostPerVehicle: vehiclesWithMaintenance.length > 0 
        ? Number((totalCost / vehiclesWithMaintenance.length).toFixed(2))
        : 0,
      vehicleCount: vehiclesWithMaintenance.length,
      recordCount: totalRecords,
      costsByVehicle: costsByVehicle.map(v => ({
        vehicleId: v.vehicleId,
        category: v.category,
        totalCost: Number(Number(v.totalCost).toFixed(2)),
        recordCount: Number(v.recordCount),
        lastMaintenanceDate: v.lastMaintenanceDate,
        currentHours: v.currentHours,
      })),
    };
  }

  async getVehicleMaintenanceBreakdown(vehicleId: string, scope: SiteScope): Promise<Array<{
    id: string;
    partName: string;
    price: number;
    mechanicName: string;
    maintenanceDate: Date;
    notes: string | null;
  }>> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const conditions = [eq(maintenance.vehicleId, vehicleId)];
    if (siteFilter) {
      conditions.push(siteFilter);
    }
    
    const records = await db
      .select({
        id: maintenance.id,
        partName: maintenance.partName,
        price: maintenance.price,
        mechanicName: maintenance.mechanicName,
        maintenanceDate: maintenance.maintenanceDate,
        notes: maintenance.notes,
      })
      .from(maintenance)
      .where(and(...conditions))
      .orderBy(desc(maintenance.maintenanceDate));

    return records.map(r => ({
      ...r,
      price: Number(r.price),
    }));
  }

  async getMaintenanceParts(maintenanceId: string, scope: SiteScope): Promise<MaintenancePart[]> {
    return await db.select().from(maintenanceParts).where(eq(maintenanceParts.maintenanceId, maintenanceId));
  }

  async getMaintenancePart(id: string, scope: SiteScope): Promise<MaintenancePart | undefined> {
    const result = await db.select().from(maintenanceParts).where(eq(maintenanceParts.id, id));
    return result[0];
  }

  async createMaintenancePart(part: InsertMaintenancePart, context: SiteAccessContext): Promise<MaintenancePart> {
    const result = await db.insert(maintenanceParts).values(part).returning();
    return result[0];
  }

  async deleteMaintenancePart(id: string, context: SiteAccessContext): Promise<boolean> {
    const result = await db.delete(maintenanceParts).where(eq(maintenanceParts.id, id)).returning();
    return result.length > 0;
  }

  async getMaintenanceTimeSeries(days: number, scope: SiteScope): Promise<Array<{ date: string; cost: number }>> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const siteFilter = this.buildSiteFilter(maintenance, scope);

    // Get main maintenance records
    const recordsQuery = db
      .select({
        maintenanceDate: maintenance.maintenanceDate,
        price: maintenance.price,
      })
      .from(maintenance)
      .where(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`)
      .$dynamic();
    
    const records = siteFilter 
      ? await recordsQuery.where(and(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`, siteFilter))
      : await recordsQuery;

    // Get parts costs by joining with maintenance table to get dates
    const partsQuery = db
      .select({
        maintenanceDate: maintenance.maintenanceDate,
        price: maintenanceParts.price,
      })
      .from(maintenanceParts)
      .innerJoin(maintenance, eq(maintenanceParts.maintenanceId, maintenance.id))
      .where(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`)
      .$dynamic();
      
    const parts = siteFilter
      ? await partsQuery.where(and(sql`${maintenance.maintenanceDate} >= ${cutoffDate}`, siteFilter))
      : await partsQuery;

    const costByDate = new Map<string, number>();

    for (const record of records) {
      const dateStr = record.maintenanceDate.toISOString().split('T')[0];
      costByDate.set(dateStr, (costByDate.get(dateStr) || 0) + Number(record.price));
    }

    for (const part of parts) {
      const dateStr = part.maintenanceDate.toISOString().split('T')[0];
      costByDate.set(dateStr, (costByDate.get(dateStr) || 0) + Number(part.price));
    }

    const result = Array.from(costByDate.entries())
      .map(([date, cost]) => ({ date, cost: Number(cost.toFixed(2)) }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return result;
  }

  async getMaintenanceCategoryStats(scope: SiteScope): Promise<Array<{
    category: string;
    totalCost: number;
    recordCount: number;
    vehicleCount: number;
  }>> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const query = db
      .select({
        category: maintenance.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(*)`,
        vehicleCount: sql<number>`COUNT(DISTINCT ${maintenance.vehicleId})`,
      })
      .from(maintenance)
      .groupBy(maintenance.category)
      .$dynamic();
    
    const stats = siteFilter ? await query.where(siteFilter) : await query;

    return stats.map(s => ({
      category: s.category,
      totalCost: Number(Number(s.totalCost).toFixed(2)),
      recordCount: Number(s.recordCount),
      vehicleCount: Number(s.vehicleCount),
    }));
  }

  async getMaintenanceMechanicStats(scope: SiteScope): Promise<Array<{
    mechanicName: string;
    totalCost: number;
    recordCount: number;
    avgCostPerRecord: number;
  }>> {
    const siteFilter = this.buildSiteFilter(maintenance, scope);
    const query = db
      .select({
        mechanicName: maintenance.mechanicName,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(*)`,
      })
      .from(maintenance)
      .groupBy(maintenance.mechanicName)
      .$dynamic();
    
    const stats = siteFilter ? await query.where(siteFilter) : await query;

    return stats.map(s => ({
      mechanicName: s.mechanicName,
      totalCost: Number(Number(s.totalCost).toFixed(2)),
      recordCount: Number(s.recordCount),
      avgCostPerRecord: Number((Number(s.totalCost) / Number(s.recordCount)).toFixed(2)),
    })).sort((a, b) => b.totalCost - a.totalCost);
  }

  async getMaintenanceInsights(scope: SiteScope): Promise<{
    topCostVehicles: Array<{ vehicleId: string; category: string; totalCost: number; recordCount: number }>;
    topCostCategories: Array<{ category: string; totalCost: number; vehicleCount: number }>;
    recentHighCostRecords: Array<{ vehicleId: string; partName: string; cost: number; date: Date; daysAgo: number }>;
  }> {
    const vehicleFilter = this.buildSiteFilter(vehicles, scope);
    const maintenanceFilter = this.buildSiteFilter(maintenance, scope);
    
    const topVehiclesQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        category: vehicles.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        recordCount: sql<number>`COUNT(${maintenance.id})`,
      })
      .from(vehicles)
      .leftJoin(maintenance, eq(vehicles.id, maintenance.vehicleId))
      .groupBy(vehicles.id, vehicles.vehicleId, vehicles.category)
      .orderBy(sql`COALESCE(SUM(${maintenance.price}), 0) DESC`)
      .limit(5)
      .$dynamic();
    
    const topCostVehicles = vehicleFilter 
      ? await topVehiclesQuery.where(vehicleFilter) 
      : await topVehiclesQuery;

    const topCategoriesQuery = db
      .select({
        category: maintenance.category,
        totalCost: sql<number>`COALESCE(SUM(${maintenance.price}), 0)`,
        vehicleCount: sql<number>`COUNT(DISTINCT ${maintenance.vehicleId})`,
      })
      .from(maintenance)
      .groupBy(maintenance.category)
      .orderBy(sql`COALESCE(SUM(${maintenance.price}), 0) DESC`)
      .limit(5)
      .$dynamic();
    
    const topCostCategories = maintenanceFilter
      ? await topCategoriesQuery.where(maintenanceFilter)
      : await topCategoriesQuery;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentQuery = db
      .select({
        vehicleId: vehicles.vehicleId,
        partName: maintenance.partName,
        price: maintenance.price,
        maintenanceDate: maintenance.maintenanceDate,
      })
      .from(maintenance)
      .leftJoin(vehicles, eq(maintenance.vehicleId, vehicles.id))
      .where(sql`${maintenance.maintenanceDate} >= ${thirtyDaysAgo}`)
      .orderBy(desc(maintenance.price))
      .limit(5)
      .$dynamic();
    
    const recentRecords = maintenanceFilter
      ? await recentQuery.where(and(sql`${maintenance.maintenanceDate} >= ${thirtyDaysAgo}`, maintenanceFilter))
      : await recentQuery;

    return {
      topCostVehicles: topCostVehicles.map(v => ({
        vehicleId: v.vehicleId,
        category: v.category,
        totalCost: Number(Number(v.totalCost).toFixed(2)),
        recordCount: Number(v.recordCount),
      })),
      topCostCategories: topCostCategories.map(c => ({
        category: c.category,
        totalCost: Number(Number(c.totalCost).toFixed(2)),
        vehicleCount: Number(c.vehicleCount),
      })),
      recentHighCostRecords: recentRecords.map(r => {
        const daysAgo = Math.floor((new Date().getTime() - r.maintenanceDate.getTime()) / (1000 * 60 * 60 * 24));
        return {
          vehicleId: r.vehicleId || 'Unknown',
          partName: r.partName,
          cost: Number(r.price),
          date: r.maintenanceDate,
          daysAgo,
        };
      }),
    };
  }

  async createErrorEvent(event: InsertErrorEvent): Promise<ErrorEvent> {
    const result = await db.insert(errorEvents).values(event).returning();
    return result[0];
  }

  async getErrorEvents(limit: number = 100): Promise<ErrorEvent[]> {
    return await db
      .select()
      .from(errorEvents)
      .orderBy(desc(errorEvents.createdAt))
      .limit(limit);
  }

  async getErrorEventById(id: string): Promise<ErrorEvent | null> {
    const result = await db
      .select()
      .from(errorEvents)
      .where(eq(errorEvents.id, id))
      .limit(1);
    return result[0] || null;
  }

  async updateErrorEventStatus(id: string, status: string): Promise<void> {
    await db
      .update(errorEvents)
      .set({ status })
      .where(eq(errorEvents.id, id));
  }

  async createAiAnalysis(analysis: InsertAiAnalysis): Promise<AiAnalysis> {
    const result = await db.insert(aiAnalyses).values(analysis).returning();
    return result[0];
  }

  async getAiAnalysesByErrorId(errorEventId: string): Promise<AiAnalysis[]> {
    return await db
      .select()
      .from(aiAnalyses)
      .where(eq(aiAnalyses.errorEventId, errorEventId))
      .orderBy(desc(aiAnalyses.createdAt));
  }

  async getAllAiAnalyses(limit: number = 100): Promise<AiAnalysis[]> {
    return await db
      .select()
      .from(aiAnalyses)
      .orderBy(desc(aiAnalyses.createdAt))
      .limit(limit);
  }

  async updateAiAnalysisStatus(
    id: string,
    status: string,
    appliedAt?: Date,
    failureReason?: string
  ): Promise<void> {
    await db
      .update(aiAnalyses)
      .set({
        status,
        appliedAt: appliedAt || null,
        failureReason: failureReason || null,
      })
      .where(eq(aiAnalyses.id, id));
  }

  async getErrorEventsWithAnalyses(limit: number = 50): Promise<Array<ErrorEvent & { analyses: AiAnalysis[] }>> {
    const events = await this.getErrorEvents(limit);
    
    const eventsWithAnalyses = await Promise.all(
      events.map(async (event) => {
        const analyses = await this.getAiAnalysesByErrorId(event.id);
        return {
          ...event,
          analyses,
        };
      })
    );

    return eventsWithAnalyses;
  }
}

export const storage = new DatabaseStorage();
